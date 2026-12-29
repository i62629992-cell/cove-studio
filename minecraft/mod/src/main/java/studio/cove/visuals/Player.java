package studio.cove.visuals;

import java.io.IOException;
import java.nio.file.Path;
import java.util.function.BooleanSupplier;
import java.util.function.Consumer;

/**
 * Поток, который играет одну песню за другой. Со звуками игры не связан: миры, пауза и меню его не касаются.
 * Команды приходят из игры, решение «что дальше» принимает тот, кто дал finished.
 */
final class Player extends Thread {
    private record Job(Path file, double from) {}

    private final Consumer<IOException> finished;
    private final Speaker out = new Speaker();
    final Bars bars = new Bars();
    private Job next;
    private boolean stop;
    private volatile boolean paused = true;
    private volatile double seek = -1, decoded, length;
    private volatile float volume = 0.5f;

    /** finished получает null, если песня доиграла, или ошибку, если файл не читается. */
    Player(Consumer<IOException> finished) {
        super("Cove Music");
        this.finished = finished;
        setDaemon(true);
        setPriority(NORM_PRIORITY + 1);
    }

    synchronized void open(Path file, double from, boolean play) {
        next = new Job(file, from);
        seek = -1;
        decoded = from;
        length = 0;
        paused = !play;
        notifyAll();
    }

    synchronized void pause(boolean v) {
        paused = v;
        notifyAll();
    }

    synchronized void seek(double second) {
        seek = Math.max(0, second);
        decoded = seek;
        notifyAll();
    }

    /** Останавливает поток совсем, при выходе из игры. */
    synchronized void quit() {
        stop = true;
        notifyAll();
    }

    void volume(float v) {
        volume = v;
    }

    double length() {
        return length;
    }

    /** Секунда, которая звучит прямо сейчас: то, что ещё лежит в буфере, не считается. */
    double position() {
        return seek >= 0 ? seek : Math.max(0, decoded - out.queued());
    }

    /** Звук идёт в никуда: устройства вывода нет. */
    boolean silent() {
        return out.silent();
    }

    private boolean stale() {
        return stop || next != null || paused || seek >= 0;
    }

    @Override
    public void run() {
        try {
            while (true) {
                Job job;
                synchronized (this) {
                    while (next == null && !stop) wait();
                    if (stop) return;
                    job = next;
                    next = null;
                }
                IOException bad = null;
                try {
                    if (!play(job)) continue;
                } catch (IOException e) {
                    bad = e;
                } catch (RuntimeException e) {
                    bad = new IOException(e);
                }
                synchronized (this) {
                    if (next != null) continue;
                }
                finished.accept(bad);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } finally {
            out.close();
        }
    }

    /** True, если песня доиграла сама, false, если её сменили. */
    private boolean play(Job job) throws IOException, InterruptedException {
        out.flush();
        bars.clear();
        BooleanSupplier stale = this::stale;
        try (Decoder d = Decoder.open(job.file)) {
            length = d.length;
            double at = job.from > 0 ? d.seek(job.from) : 0;
            float gain = 0;
            byte[] raw = new byte[8192];
            while (true) {
                synchronized (this) {
                    if (stop || next != null) return false;
                    if (seek < 0) decoded = at;
                }
                if (paused) {
                    out.pause();
                    synchronized (this) {
                        while (paused && next == null && !stop && seek < 0) wait();
                    }
                    if (!paused) out.resume();
                }
                double to = seek;
                if (to >= 0) {
                    out.flush();
                    bars.clear();
                    at = d.seek(length > 0 ? Math.min(to, Math.max(0, length - 0.5)) : to);
                    synchronized (this) {
                        if (seek == to) {
                            seek = -1;
                            decoded = at;
                        }
                    }
                    gain = 0;
                    continue;
                }
                if (paused) continue;
                if (!d.next()) {
                    out.drain(stale);
                    if (!stale()) return true;
                    if (paused || seek >= 0) continue;
                    return false;
                }
                if (d.frames == 0) continue;
                // Громкость на слух растёт как квадрат. Меняется плавно, чтобы не щёлкало
                float want = volume * volume;
                if (raw.length < d.frames * 4) raw = new byte[d.frames * 4];
                for (int i = 0; i < d.frames; i++) {
                    gain += (want - gain) * 0.002f;
                    for (int c = 0; c < 2; c++) {
                        int s = Math.round(d.data[i * 2 + c] * gain), o = i * 4 + c * 2;
                        raw[o] = (byte) s;
                        raw[o + 1] = (byte) (s >> 8);
                    }
                }
                bars.feed(d.data, d.frames, d.rate, at);
                at += d.frames / (double) d.rate;
                int done = 0, len = d.frames * 4;
                while (done < len) {
                    done += out.write(raw, done, len - done, d.rate, stale);
                    if (done >= len || !stale()) continue;
                    if (stop || next != null) return false;
                    if (seek >= 0) break;
                    // Пауза посреди куска: дописываем остаток после неё
                    out.pause();
                    synchronized (this) {
                        while (paused && next == null && !stop && seek < 0) wait();
                    }
                    out.resume();
                }
            }
        }
    }
}
