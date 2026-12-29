package studio.cove.visuals;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.util.Mth;

/** Настройки одного визуала: переключатели, ползунки, варианты и цвета. */
final class Controls {
    private static final int[] SWATCHES = {0xFFFFFF, 0xFF4B4B, 0xFF9F43, 0xFFD84D, 0x5BE584, 0x46D9E8, 0x5A8CFF, 0xB07CFF, 0xFF7AC6, 0x101522};
    /** Цвет плашки, на которой лежат настройки: им закрываются углы у цветных полей. */
    private static final int CARD = Draw.mix(Ui.BACK, 0xFFFFFFFF, 0.05f);
    private static final int PICK = 96;
    private final Ui ui;
    /** Открытые палитры и цвет, который в них выбран: оттенок, сочность, яркость. */
    private final Set<String> open = new HashSet<>();
    private final Map<String, float[]> hsv = new HashMap<>();

    Controls(Ui ui) {
        this.ui = ui;
    }

    /** Рисует настройку и возвращает, где начинается следующая. */
    int draw(GuiGraphics g, Config.Module m, Config.Setting s, int x, int y, int w) {
        String id = m.id + "." + s.id;
        return switch (s.type) {
            case "bool" -> bool(g, id, s, x, y, w);
            case "num" -> num(g, id, s, x, y, w);
            case "enum" -> m.id.equals("sky") ? skies(g, id, s, x, y, w) : options(g, id, s, x, y, w);
            default -> color(g, id, s, x, y, w);
        };
    }

    static void name(GuiGraphics g, String s, int x, int y, int w) {
        Draw.text(g, Draw.fit(s, w), x, y, 0xFFD3DDF0);
    }

    private int bool(GuiGraphics g, String id, Config.Setting s, int x, int y, int w) {
        name(g, s.name, x, y + 10, w - 36);
        ui.toggle(g, id, x + w - 28, y + 6, s.bool);
        ui.zone(x, y + 2, w, 24, () -> {
            ui.click();
            s.bool = !s.bool;
            Config.saveSoon();
        });
        return y + 28;
    }

    private int num(GuiGraphics g, String id, Config.Setting s, int x, int y, int w) {
        String v = s.step >= 1 ? Integer.toString(Math.round(s.num)) : String.format(Locale.ROOT, s.step < 0.1 ? "%.2f" : "%.1f", s.num);
        name(g, s.name, x, y + 8, w - Draw.width(v) - 10);
        Draw.right(g, v, x + w, y + 8, Draw.INK);
        ui.slider(g, id, x, y + 27, w, (float) ((s.num - s.min) / (s.max - s.min)), false, v, k -> {
            s.setNum(s.min + (s.max - s.min) * k);
            Config.saveSoon();
        });
        return y + 40;
    }

    private void choose(Config.Setting s, String v) {
        ui.click();
        s.str = v;
        Config.saveSoon();
    }

    /** Варианты: в одну строку, если помещаются, иначе плитками в два столбца. Подсветка переезжает. */
    private int options(GuiGraphics g, String id, Config.Setting s, int x, int y, int w) {
        name(g, s.name, x, y + 8, w);
        int n = s.options.size(), sum = 0, wide = 0, top = y + 21, h = 20;
        for (String[] o : s.options) {
            sum += Draw.width(o[1]);
            wide = Math.max(wide, Draw.width(o[1]));
        }
        boolean line = sum + n * 10 <= w, even = wide + 8 <= (w - 4) / n;
        int cols = line ? n : wide + 12 <= (w - 4) / 3 && n != 4 ? 3 : 2, rows = (n + cols - 1) / cols;
        int all = rows * h + 4;
        Draw.round(g, x, top, w, all, 8, 0x14FFFFFF);
        int[][] box = new int[n][];
        int cx = x + 2, spare = w - 4 - sum;
        for (int i = 0; i < n; i++) {
            int cw = line && !even ? Draw.width(s.options.get(i)[1]) + spare * (i + 1) / n - spare * i / n : (w - 4) * (i % cols + 1) / cols - (w - 4) * (i % cols) / cols;
            if (i % cols == 0) cx = x + 2;
            box[i] = new int[] {cx, top + 2 + i / cols * h, cw};
            cx += cw;
        }
        for (int i = 0; i < n; i++) if (s.is(s.options.get(i)[0])) {
            float bx = ui.glide(id + ".x", box[i][0] - x), by = ui.glide(id + ".y", box[i][1] - top), bw = ui.glide(id + ".w", box[i][2]);
            g.pose().pushMatrix();
            g.pose().translate(x + bx, top + by);
            g.pose().scale(0.25f);
            Draw.round(g, 0, 0, Math.round(bw * 4), h * 4, 26, Draw.alpha(Config.accent, 1));
            g.pose().popMatrix();
        }
        for (int i = 0; i < n; i++) {
            String[] o = s.options.get(i);
            int bx = box[i][0], by = box[i][1], bw = box[i][2];
            boolean on = s.is(o[0]);
            float hot = ui.hot(id + i, bx, by, bw, h);
            Draw.center(g, Draw.fit(o[1], bw - 4), bx + bw / 2, by + 6, on ? Draw.inkOn(Config.accent) : Draw.mix(Draw.DIM, Draw.INK, hot));
            if (!on) ui.zone(bx, by, bw, h, () -> choose(s, o[0]));
        }
        return top + all + 8;
    }

    /** Вид неба выбирается картинкой. */
    private int skies(GuiGraphics g, String id, Config.Setting s, int x, int y, int w) {
        name(g, s.name, x, y + 8, w);
        int pw = (w - 8) / 2, ph = 50, top = y + 22;
        for (int i = 0; i < s.options.size(); i++) {
            String[] o = s.options.get(i);
            int px = x + i % 2 * (pw + 8), py = top + i / 2 * (ph + 8);
            float on = ui.ease(id + i, s.is(o[0]) ? 1 : 0, 16), hot = ui.hot(id + i, px, py, pw, ph);
            sky(g, o[0], px, py, pw, ph, 7, CARD, 0.5f + 0.02f * (hot + on));
            Draw.outline(g, px, py, pw, ph, 8, Draw.mix(Draw.mix(0x28FFFFFF, 0x70FFFFFF, hot), Draw.alpha(Config.accent, 1), on));
            if (on > 0.02f) Draw.outline(g, px - 1, py - 1, pw + 2, ph + 2, 9, Draw.alpha(Config.accent, on));
            Draw.text(g, o[1], px + 8, py + ph - 14, Draw.INK);
            ui.zone(px, py, pw, ph, () -> choose(s, o[0]));
        }
        return top + (s.options.size() + 1) / 2 * (ph + 8) + 2;
    }

    /** Кусочек неба: вырезан из той же картинки, что рисуется в мире. zoom от 0 до 1 приближает. */
    static void sky(GuiGraphics g, String style, int x, int y, int w, int h, int r, int back, float zoom) {
        float uw = 1080 * (1 - zoom), vh = uw * h / w;
        Draw.picture(g, Cove.id("textures/sky/" + style + ".png"), x, y, w, h, 640 + (560 - uw) / 2, 640 - vh / 2, uw, vh, 1280, r, back, -1, true);
    }

    // ------------------------------------------------------------ цвет

    private int color(GuiGraphics g, String id, Config.Setting s, int x, int y, int w) {
        String hex = s.is("theme") ? "Цвет темы" : s.is("theme2") ? "Второй цвет" : s.str.toUpperCase(Locale.ROOT);
        int cw = Draw.width(hex) + 26, bx = x + w - cw;
        name(g, s.name, x, y + 10, w - cw - 8);
        float hot = ui.hot(id, bx, y + 5, cw, 18), k = ui.ease(id + ".open", open.contains(id) ? 1 : 0, 16);
        Draw.round(g, bx, y + 5, cw, 18, 7, Draw.mix(Draw.mix(0x10FFFFFF, 0x20FFFFFF, hot), Draw.alpha(Config.accent, 0.3f), k));
        Draw.round(g, bx + 5, y + 9, 10, 10, 5, 0x50FFFFFF);
        Draw.fine(g, bx + 5.5f, y + 9.5f, 9, 9, 4.5f, Draw.alpha(s.color(), 1));
        Draw.text(g, hex, bx + 20, y + 10, Draw.INK);
        ui.zone(bx, y + 5, cw, 18, () -> {
            ui.click();
            if (!open.remove(id)) open.add(id);
        });
        int n = SWATCHES.length + 2, top = y + 29;
        for (int i = 0; i < n; i++) {
            String v = i == 0 ? "theme" : i == 1 ? "theme2" : String.format("#%06X", SWATCHES[i - 2]);
            int c = i == 0 ? Config.accent : i == 1 ? Config.accent2 : SWATCHES[i - 2], cx = x + 1 + (w - 16) * i / (n - 1);
            float on = ui.spring(id + ".sw" + i, s.str.equalsIgnoreCase(v) ? 1 : 0, 420, 0.4f), over = ui.hot(id + ".sw" + i, cx - 2, top - 2, 18, 18);
            float r = 7 + over * 0.8f - on * 1.6f;
            if (on > 0.02f) {
                Draw.fine(g, cx - 1.5f, top - 1.5f, 17, 17, 8.5f, Draw.alpha(0xFFFFFF, 0.95f * Math.clamp(on, 0, 1)));
                Draw.fine(g, cx, top, 14, 14, 7, CARD);
            }
            if (dark(c)) Draw.fine(g, cx + 6.2f - r, top + 6.2f - r, r * 2 + 1.6f, r * 2 + 1.6f, r + 0.8f, 0x60FFFFFF);
            Draw.fine(g, cx + 7 - r, top + 7 - r, r * 2, r * 2, r, Draw.alpha(c, 1));
            if (i < 2) Draw.fine(g, cx + 5, top + 5, 4, 4, 2, Draw.inkOn(c));
            ui.zone(cx - 2, top - 3, 18, 20, () -> {
                ui.click();
                s.setColor(v);
                Config.saveSoon();
            });
        }
        if (k > 0.01f) picker(g, id, s, x, top + 22, w, k);
        return top + 24 + Math.round(PICK * k);
    }

    private static boolean dark(int c) {
        return (c >> 16 & 255) + (c >> 8 & 255) + (c & 255) < 160;
    }

    /** Палитра: поле сочности и яркости, под ним полоса оттенков. */
    private void picker(GuiGraphics g, String id, Config.Setting s, int x, int y, int w, float k) {
        float[] c = hsv.computeIfAbsent(id, i -> new float[] {0, 1, 1});
        // Чёрный и белый не помнят оттенок, поэтому берём свой, пока цвет не сменили в другом месте
        if ((Mth.hsvToRgb(Math.min(c[0], 0.9999f), c[1], c[2]) & 0xFFFFFF) != (s.color() & 0xFFFFFF)) split(s.color(), c);
        int h = 68, bar = y + h + 8;
        g.enableScissor(x - 6, y - 6, x + w + 6, y - 6 + Math.round((PICK + 6) * k));
        Draw.fill(g, x, y, w, h, 0xFF000000 | Mth.hsvToRgb(Math.min(c[0], 0.9999f), 1, 1));
        Draw.ramp(g, x, y, w, h, 0xFFFFFFFF, true);
        Draw.fall(g, x, y, w, h, 0x00000000, 0xFF000000);
        Draw.corners(g, x, y, w, h, 6, CARD);
        knob(g, x + w * c[1], y + h * (1 - c[2]), s.color());
        for (int i = 0; i < 6; i++) {
            int a = x + w * i / 6, b = x + w * (i + 1) / 6;
            Draw.fill(g, a, bar, b - a, 10, 0xFF000000 | Mth.hsvToRgb(i / 6f, 1, 1));
            Draw.ramp(g, a, bar, b - a, 10, 0xFF000000 | Mth.hsvToRgb((i + 1) % 6 / 6f, 1, 1), false);
        }
        Draw.corners(g, x, bar, w, 10, 5, CARD);
        knob(g, x + 5 + (w - 10) * c[0], bar + 5, Mth.hsvToRgb(Math.min(c[0], 0.9999f), 1, 1));
        g.disableScissor();
        if (k < 0.9f) return;
        ui.zone(x - 3, y - 3, w + 6, h + 5, 0, (px, py) -> {
            c[1] = (float) Math.clamp((px - x) / w, 0, 1);
            c[2] = (float) Math.clamp(1 - (py - y) / h, 0, 1);
            paint(s, c);
        }, true);
        ui.zone(x - 3, bar - 3, w + 6, 16, 0, (px, py) -> {
            c[0] = (float) Math.clamp((px - x - 5) / (w - 10), 0, 1);
            if (c[1] < 0.05f) c[1] = 0.75f;
            if (c[2] < 0.2f) c[2] = 1;
            paint(s, c);
        }, true);
    }

    private static void paint(Config.Setting s, float[] c) {
        s.setColor(String.format("#%06X", Mth.hsvToRgb(Math.min(c[0], 0.9999f), c[1], c[2]) & 0xFFFFFF));
        Config.saveSoon();
    }

    private static void split(int rgb, float[] out) {
        float r = (rgb >> 16 & 255) / 255f, g = (rgb >> 8 & 255) / 255f, b = (rgb & 255) / 255f;
        float max = Math.max(r, Math.max(g, b)), d = max - Math.min(r, Math.min(g, b));
        if (d > 0.01f) out[0] = ((max == r ? (g - b) / d : max == g ? 2 + (b - r) / d : 4 + (r - g) / d) / 6 + 1) % 1;
        out[1] = max == 0 ? 0 : d / max;
        out[2] = max;
    }

    private static void knob(GuiGraphics g, float cx, float cy, int rgb) {
        Draw.fine(g, cx - 7, cy - 6.5f, 14, 14, 7, 0x40000000);
        Draw.fine(g, cx - 6, cy - 6, 12, 12, 6, 0xFFFFFFFF);
        Draw.fine(g, cx - 4, cy - 4, 8, 8, 4, Draw.alpha(rgb, 1));
    }
}
