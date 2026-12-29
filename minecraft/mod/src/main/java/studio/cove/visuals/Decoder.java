package studio.cove.visuals;

import com.jcraft.jogg.Packet;
import com.jcraft.jogg.Page;
import com.jcraft.jogg.StreamState;
import com.jcraft.jogg.SyncState;
import com.jcraft.jorbis.Block;
import com.jcraft.jorbis.Comment;
import com.jcraft.jorbis.DspState;
import com.jcraft.jorbis.Info;
import java.io.BufferedInputStream;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.channels.SeekableByteChannel;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import javax.sound.sampled.AudioFormat;
import javax.sound.sampled.AudioInputStream;
import javax.sound.sampled.AudioSystem;
import javazoom.jl.decoder.Bitstream;
import javazoom.jl.decoder.Header;
import javazoom.jl.decoder.JavaLayerException;
import javazoom.jl.decoder.SampleBuffer;

/** Читает песню по кускам: ogg, mp3 или wav. Каждый кусок это пары «левый, правый». Вся песня в памяти не лежит. */
abstract class Decoder implements Closeable {
    int rate;
    /** Длина в секундах, 0 если неизвестна. */
    double length;
    /** Последний прочитанный кусок и сколько в нём пар. */
    short[] data = new short[4096];
    int frames;

    static Decoder open(Path file) throws IOException {
        try {
            return switch (type(file)) {
                case "ogg" -> new Ogg(file);
                case "mp3" -> new Mp3(file);
                default -> new Wav(file);
            };
        } catch (RuntimeException e) {
            throw new IOException("Не похоже на музыку: " + e, e);
        }
    }

    static String type(Path file) {
        String s = file.getFileName().toString().toLowerCase(Locale.ROOT);
        return s.substring(s.lastIndexOf('.') + 1);
    }

    /** Читает следующий кусок. False, когда песня закончилась. */
    abstract boolean next() throws IOException;

    /** Переходит примерно на эту секунду и возвращает, куда получилось попасть. */
    abstract double seek(double second) throws IOException;

    final void room(int pairs) {
        if (data.length < pairs * 2) data = new short[pairs * 2];
    }

    static int little(ByteBuffer b, int at) {
        return b.get(at) & 255 | (b.get(at + 1) & 255) << 8 | (b.get(at + 2) & 255) << 16 | (b.get(at + 3) & 255) << 24;
    }

    // ------------------------------------------------------------ ogg

    private static final class Ogg extends Decoder {
        private final SeekableByteChannel in;
        private final Page page = new Page();
        private final Packet packet = new Packet();
        private final Info info = new Info();
        private SyncState sync;
        private StreamState stream;
        private DspState dsp;
        private Block block;
        private long total, played, body, used;
        private final float[][][] pcm = new float[1][][];
        private int[] from;

        Ogg(Path file) throws IOException {
            in = Files.newByteChannel(file);
            try {
                sync = new SyncState();
                sync.init();
                Comment comment = new Comment();
                info.init();
                comment.init();
                for (int i = 0; i < 3; i++) if (!packet() || info.synthesis_headerin(comment, packet) < 0) throw new IOException("Это не ogg vorbis");
                body = used;
                rate = info.rate;
                from = new int[info.channels];
                fresh();
                total = last();
                length = total / (double) rate;
            } catch (IOException | RuntimeException e) {
                in.close();
                throw e;
            }
        }

        private void fresh() {
            dsp = new DspState();
            dsp.synthesis_init(info);
            block = new Block(dsp);
        }

        /** Номер последнего отсчёта записан в последней странице файла. */
        private long last() throws IOException {
            long back = in.position(), size = in.size();
            ByteBuffer b = ByteBuffer.allocate((int) Math.min(size, 1 << 17));
            in.position(size - b.capacity());
            while (b.hasRemaining() && in.read(b) > 0) { /* дочитываем хвост */ }
            in.position(back);
            for (int i = b.position() - 27; i >= 0; i--) if (mark(b, i)) return Math.max(0, granule(b, i));
            return 0;
        }

        private static boolean mark(ByteBuffer b, int i) {
            return b.get(i) == 'O' && b.get(i + 1) == 'g' && b.get(i + 2) == 'g' && b.get(i + 3) == 'S' && b.get(i + 4) == 0;
        }

        private static long granule(ByteBuffer b, int i) {
            return little(b, i + 6) & 0xFFFFFFFFL | (long) little(b, i + 10) << 32;
        }

        private boolean page() throws IOException {
            while (true) {
                int r = sync.pageout(page);
                if (r > 0) {
                    used += page.header_len + page.body_len;
                    return true;
                }
                // Меньше нуля: начало страницы ещё не найдено, просто читаем дальше
                if (r < 0) continue;
                int at = sync.buffer(8192), n = in.read(ByteBuffer.wrap(sync.data, at, 8192));
                if (n <= 0) return false;
                sync.wrote(n);
            }
        }

        private boolean packet() throws IOException {
            while (true) {
                int r = stream == null ? 0 : stream.packetout(packet);
                if (r > 0) return true;
                // Пропуск после перемотки: берём следующий пакет
                if (r < 0) continue;
                if (!page()) return false;
                if (stream == null) {
                    stream = new StreamState();
                    stream.init(page.serialno());
                }
                stream.pagein(page);
            }
        }

        @Override
        boolean next() throws IOException {
            frames = 0;
            while (frames == 0) {
                if (!packet()) return false;
                if (block.synthesis(packet) != 0) continue;
                dsp.synthesis_blockin(block);
                int n;
                while ((n = dsp.synthesis_pcmout(pcm, from)) > 0) {
                    int take = total > 0 ? (int) Math.min(n, Math.max(0, total - played)) : n;
                    if ((frames + take) * 2 > data.length) data = java.util.Arrays.copyOf(data, (frames + take) * 2);
                    float[] l = pcm[0][0], r = pcm[0][info.channels > 1 ? 1 : 0];
                    int a = from[0], b = from[info.channels > 1 ? 1 : 0];
                    for (int i = 0; i < take; i++) {
                        data[(frames + i) * 2] = (short) Math.clamp(Math.round(l[a + i] * 32767), -32768, 32767);
                        data[(frames + i) * 2 + 1] = (short) Math.clamp(Math.round(r[b + i] * 32767), -32768, 32767);
                    }
                    frames += take;
                    played += n;
                    dsp.synthesis_read(n);
                }
            }
            return true;
        }

        /** Ищет страницу с нужным временем: делит файл пополам, номер отсчёта есть в заголовке каждой страницы. */
        @Override
        double seek(double second) throws IOException {
            long want = (long) (second * rate), lo = body, hi = in.size(), best = body, at = 0;
            ByteBuffer b = ByteBuffer.allocate(1 << 17);
            while (hi - lo > 4096) {
                long mid = (lo + hi) / 2, found = -1, g = -1;
                b.clear();
                in.position(mid);
                while (b.hasRemaining() && in.read(b) > 0) { /* читаем кусок целиком */ }
                for (int i = 0; i < b.position() - 27; i++) if (mark(b, i) && granule(b, i) >= 0) {
                    found = mid + i;
                    g = granule(b, i);
                    break;
                }
                if (found >= 0 && found < hi && g <= want) {
                    lo = Math.max(found + 1, mid);
                    best = found;
                    at = g;
                } else {
                    hi = mid;
                }
            }
            in.position(best);
            sync = new SyncState();
            sync.init();
            stream = null;
            fresh();
            played = at;
            // Страница длится около секунды, остаток до нужного места читаем вхолостую
            while (played < want && next()) { /* пропускаем */ }
            return played / (double) rate;
        }

        @Override
        public void close() throws IOException {
            in.close();
        }
    }

    // ------------------------------------------------------------ mp3

    private static final class Mp3 extends Decoder {
        private final Path file;
        private Bitstream in;
        private javazoom.jl.decoder.Decoder mp3;
        private Header ready;
        /** Размер подписей в начале файла и число кадров, если оно записано. */
        private long tag, count;

        Mp3(Path file) throws IOException {
            this.file = file;
            start();
            if (ready == null) {
                close();
                throw new IOException("Это не mp3");
            }
            rate = ready.frequency();
            length = (count > 0 ? count * ready.ms_per_frame() : ready.total_ms((int) Math.min(Integer.MAX_VALUE, Files.size(file) - tag))) / 1000.0;
        }

        private void start() throws IOException {
            InputStream raw = new BufferedInputStream(Files.newInputStream(file), 1 << 15);
            // Обложка и подписи в начале файла бывают на мегабайты, их пропускаем сами
            raw.mark(16);
            byte[] h = raw.readNBytes(10);
            raw.reset();
            if (h.length == 10 && h[0] == 'I' && h[1] == 'D' && h[2] == '3') raw.skipNBytes(tag = 10 + (h[6] << 21 | h[7] << 14 | h[8] << 7 | h[9]));
            raw.mark(256);
            ByteBuffer b = ByteBuffer.wrap(raw.readNBytes(200));
            raw.reset();
            for (int i = 0; i + 12 <= b.limit(); i++) if ((b.getInt(i) == 0x58696E67 || b.getInt(i) == 0x496E666F) && (b.get(i + 7) & 1) != 0) count = b.getInt(i + 8);
            in = new Bitstream(raw);
            mp3 = new javazoom.jl.decoder.Decoder();
            ready = header();
        }

        private Header header() throws IOException {
            try {
                return in.readFrame();
            } catch (JavaLayerException e) {
                throw new IOException(e);
            }
        }

        @Override
        boolean next() throws IOException {
            Header h = ready != null ? ready : header();
            ready = null;
            if (h == null) return false;
            try {
                SampleBuffer out = (SampleBuffer) mp3.decodeFrame(h, in);
                in.closeFrame();
                int ch = out.getChannelCount();
                short[] s = out.getBuffer();
                frames = out.getBufferLength() / ch;
                room(frames);
                for (int i = 0; i < frames; i++) {
                    data[i * 2] = s[i * ch];
                    data[i * 2 + 1] = s[i * ch + ch - 1];
                }
                return true;
            } catch (JavaLayerException | RuntimeException e) {
                // Одна битая часть не должна обрывать песню
                in.closeFrame();
                frames = 0;
                return true;
            }
        }

        @Override
        double seek(double second) throws IOException {
            close();
            start();
            double at = 0;
            while (at < second) {
                Header h = ready != null ? ready : header();
                ready = null;
                if (h == null) break;
                at += h.ms_per_frame() / 1000;
                in.closeFrame();
            }
            return at;
        }

        @Override
        public void close() throws IOException {
            try {
                if (in != null) in.close();
            } catch (JavaLayerException e) {
                throw new IOException(e);
            }
        }
    }

    // ------------------------------------------------------------ wav

    private static final class Wav extends Decoder {
        private final Path file;
        private AudioInputStream in;
        private byte[] raw;
        private int channels;

        Wav(Path file) throws IOException {
            this.file = file;
            start();
        }

        private void start() throws IOException {
            InputStream s = new BufferedInputStream(Files.newInputStream(file), 1 << 15);
            try {
                AudioInputStream a = AudioSystem.getAudioInputStream(s);
                AudioFormat f = a.getFormat();
                rate = Math.round(f.getSampleRate());
                channels = f.getChannels();
                length = a.getFrameLength() > 0 ? a.getFrameLength() / (double) rate : 0;
                in = AudioSystem.getAudioInputStream(new AudioFormat(rate, 16, channels, true, false), a);
                raw = new byte[2048 * channels * 2];
            } catch (javax.sound.sampled.UnsupportedAudioFileException | RuntimeException e) {
                s.close();
                throw new IOException("Это не wav", e);
            }
        }

        @Override
        boolean next() throws IOException {
            int n = in.readNBytes(raw, 0, raw.length), step = channels * 2;
            frames = n / step;
            if (frames == 0) return false;
            room(frames);
            for (int i = 0; i < frames; i++) {
                int l = i * step, r = channels > 1 ? l + 2 : l;
                data[i * 2] = (short) (raw[l] & 255 | raw[l + 1] << 8);
                data[i * 2 + 1] = (short) (raw[r] & 255 | raw[r + 1] << 8);
            }
            return true;
        }

        @Override
        double seek(double second) throws IOException {
            in.close();
            start();
            long left = (long) (second * rate) * channels * 2;
            while (left > 0) {
                int n = in.read(raw, 0, (int) Math.min(raw.length, left));
                if (n <= 0) break;
                left -= n;
            }
            return second;
        }

        @Override
        public void close() throws IOException {
            in.close();
        }
    }
}
