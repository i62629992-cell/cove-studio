package studio.cove.visuals;

/** Столбики эквалайзера. Считаются по самой песне и показываются в тот момент, когда звук дошёл до колонок. */
final class Bars {
    static final int COUNT = 16;
    private static final int N = 512, KEEP = 96;
    private static final int[] EDGE = new int[COUNT + 1];
    private static final float[] WINDOW = new float[N], COS = new float[N / 2], SIN = new float[N / 2];

    static {
        for (int i = 0; i <= COUNT; i++) EDGE[i] = Math.max(i + 1, (int) Math.round(Math.pow(150, i / (double) COUNT)));
        for (int i = 0; i < N; i++) WINDOW[i] = (float) (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
        for (int i = 0; i < N / 2; i++) {
            COS[i] = (float) Math.cos(2 * Math.PI * i / N);
            SIN[i] = (float) -Math.sin(2 * Math.PI * i / N);
        }
    }

    private final float[][] level = new float[KEEP][COUNT];
    private final double[] when = new double[KEEP];
    private final float[] re = new float[N], im = new float[N], shown = new float[COUNT];
    private int head;
    private long last = System.nanoTime();

    synchronized void clear() {
        java.util.Arrays.fill(when, -1);
    }

    /** Кусок песни, который начинается с этой секунды. */
    void feed(short[] data, int frames, int rate, double at) {
        for (int i = 0; i < N; i++) {
            re[i] = i < frames ? (data[i * 2] + data[i * 2 + 1]) / 65536f * WINDOW[i] : 0;
            im[i] = 0;
        }
        fft();
        float[] out = new float[COUNT];
        for (int b = 0; b < COUNT; b++) {
            float top = 0;
            for (int i = EDGE[b]; i < Math.max(EDGE[b] + 1, EDGE[b + 1]); i++) top = Math.max(top, re[i] * re[i] + im[i] * im[i]);
            // Высокие звуки тише низких, поэтому их немного поднимаем
            double db = 10 * Math.log10(top + 1e-9) - 36 + b * 1.6;
            out[b] = (float) Math.clamp((db + 42) / 44, 0, 1);
        }
        synchronized (this) {
            level[head] = out;
            when[head] = at;
            head = (head + 1) % KEEP;
        }
    }

    private void fft() {
        for (int i = 1, j = 0; i < N; i++) {
            int bit = N >> 1;
            for (; (j & bit) != 0; bit >>= 1) j ^= bit;
            j ^= bit;
            if (i >= j) continue;
            float t = re[i];
            re[i] = re[j];
            re[j] = t;
        }
        for (int len = 2; len <= N; len <<= 1) {
            int half = len / 2, step = N / len;
            for (int i = 0; i < N; i += len) for (int k = 0; k < half; k++) {
                float c = COS[k * step], s = SIN[k * step];
                int a = i + k, b = a + half;
                float x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
                re[b] = re[a] - x;
                im[b] = im[a] - y;
                re[a] += x;
                im[a] += y;
            }
        }
    }

    /** Высоты столбиков от 0 до 1 для этой секунды песни: вверх быстро, вниз плавно. */
    float[] at(double second, boolean playing) {
        long now = System.nanoTime();
        float dt = Math.min(0.1f, (now - last) / 1e9f);
        if (dt < 0.002f) return shown;
        last = now;
        float[] to = null;
        if (playing) synchronized (this) {
            double best = 0.35;
            for (int i = 0; i < KEEP; i++) {
                double d = Math.abs(when[i] - second);
                if (when[i] >= 0 && d < best) {
                    best = d;
                    to = level[i];
                }
            }
        }
        for (int i = 0; i < COUNT; i++) {
            float v = to == null ? 0 : to[i];
            shown[i] += (v - shown[i]) * (1 - (float) Math.exp(-(v > shown[i] ? 28 : 7) * dt));
        }
        return shown;
    }
}
