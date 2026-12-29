package studio.cove.visuals;

import java.util.function.BooleanSupplier;
import javax.sound.sampled.AudioFormat;
import javax.sound.sampled.AudioSystem;
import javax.sound.sampled.DataLine;
import javax.sound.sampled.SourceDataLine;

/**
 * Вывод звука в устройство по умолчанию. Если устройства нет или оно пропало, игра не страдает:
 * песня идёт дальше без звука, а раз в несколько секунд пробуем открыть вывод снова.
 */
final class Speaker {
    /** Сколько секунд звука держим впереди: подвисание игры не должно его прервать. */
    private static final double AHEAD = 0.3;
    private volatile SourceDataLine line;
    private volatile int rate;
    /** Без устройства: момент, до которого уже «проиграно». */
    private volatile long due;
    private volatile boolean held;
    private volatile long left;
    private long retryAt;
    private boolean told;

    boolean silent() {
        return line == null && rate > 0;
    }

    double queued() {
        SourceDataLine l = line;
        if (l != null) return Math.max(0, l.getBufferSize() - l.available()) / 4.0 / rate;
        return held ? left / 1e9 : Math.max(0, due - System.nanoTime()) / 1e9;
    }

    private void open() {
        retryAt = System.nanoTime() + 4_000_000_000L;
        SourceDataLine l = null;
        try {
            AudioFormat f = new AudioFormat(rate, 16, 2, true, false);
            l = (SourceDataLine) AudioSystem.getLine(new DataLine.Info(SourceDataLine.class, f));
            l.open(f, (int) (rate * AHEAD) * 4);
            l.start();
            line = l;
            told = false;
        } catch (Exception | LinkageError e) {
            if (l != null) shut(l);
            line = null;
            due = System.nanoTime();
            if (!told) Cove.LOG.info("Музыка: нет устройства вывода звука ({})", e.getClass().getSimpleName());
            told = true;
        }
    }

    /** Закрытие пропавшего устройства может зависнуть, поэтому не ждём его. */
    private static void shut(SourceDataLine l) {
        Thread t = new Thread(() -> {
            try {
                l.close();
            } catch (RuntimeException ignored) { /* устройство уже пропало */ }
        }, "Cove Music close");
        t.setDaemon(true);
        t.start();
    }

    /** Пишет звук, пока не примут всё или не скажут остановиться. Возвращает, сколько байтов принято. */
    int write(byte[] raw, int from, int len, int hz, BooleanSupplier stop) throws InterruptedException {
        if (hz != rate) {
            close();
            rate = hz;
            retryAt = 0;
        }
        int done = 0;
        long moved = System.nanoTime();
        while (done < len) {
            long now = System.nanoTime();
            if (line == null && now >= retryAt) open();
            SourceDataLine l = line;
            if (l == null) {
                due = Math.max(due, now) + (len - done) * 1_000_000_000L / 4 / rate;
                while (due - System.nanoTime() > AHEAD * 1e9) {
                    if (stop.getAsBoolean()) return len;
                    Thread.sleep(10);
                }
                return len;
            }
            int n = Math.min(l.available(), len - done) & ~3;
            if (n > 0) {
                done += l.write(raw, from + done, n);
                moved = now;
            } else if (stop.getAsBoolean()) {
                return done;
            } else if (now - moved > 2_000_000_000L || !l.isOpen()) {
                // Устройство отключили: буфер больше не убывает
                line = null;
                shut(l);
                retryAt = 0;
            } else {
                Thread.sleep(8);
            }
        }
        return done;
    }

    /** Ждёт, пока доиграет хвост. */
    void drain(BooleanSupplier stop) throws InterruptedException {
        long until = System.nanoTime() + (long) (AHEAD * 1.5e9);
        while (queued() > 0.01 && System.nanoTime() < until && !stop.getAsBoolean()) Thread.sleep(8);
    }

    void pause() {
        left = Math.max(0, due - System.nanoTime());
        held = true;
        if (line != null) line.stop();
    }

    void resume() {
        due = System.nanoTime() + left;
        held = false;
        if (line != null) line.start();
    }

    /** Выбрасывает то, что ещё не прозвучало. */
    void flush() {
        due = System.nanoTime();
        left = 0;
        SourceDataLine l = line;
        if (l == null) return;
        l.stop();
        l.flush();
        l.start();
    }

    void close() {
        SourceDataLine l = line;
        line = null;
        if (l != null) shut(l);
    }
}
