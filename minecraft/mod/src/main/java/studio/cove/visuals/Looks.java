package studio.cove.visuals;

import com.google.gson.JsonElement;
import java.util.List;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.util.FormattedCharSequence;

/** Страница «Наборы и цвета». */
final class Looks {
    private static final int CARD = 154;
    private final Menu ui;

    Looks(Menu ui) {
        this.ui = ui;
    }

    /** Два цвета темы, которую ставит набор. */
    static int[] colors(Config.Preset p) {
        for (Config.Theme t : Config.THEMES) if (t.id().equals(p.theme())) return new int[] {t.accent(), t.accent2()};
        return new int[] {Config.accent, Config.accent2};
    }

    static void dots(GuiGraphics g, int x, int y, int[] c) {
        Draw.round(g, x + 8, y, 12, 12, 6, Draw.alpha(c[1], 1));
        Draw.round(g, x, y, 12, 12, 6, Draw.alpha(c[0], 1));
    }

    static void apply(Config.Preset p) {
        Config.apply(p);
        Hud.notice("Набор «" + p.name() + "»", true);
    }

    void draw(GuiGraphics g, int x, int y, int w) {
        int ix = x + 16, iw = w - 32, at = y + 18, n = Config.PRESETS.size(), cw = (iw - 8 * (n - 1)) / n;
        Draw.big(g, "Готовые наборы", ix, at, 14, Draw.INK);
        Draw.text(g, "Включают подходящие визуалы одним нажатием", ix, at + 17, Draw.DIM);
        at += 36;
        for (int i = 0; i < n; i++) preset(g, Config.PRESETS.get(i), ix + i * (cw + 8), at, i == n - 1 ? iw - (n - 1) * (cw + 8) : cw);
        at += CARD + 20;
        Draw.big(g, "Цвета темы", ix, at, 14, Draw.INK);
        Draw.text(g, "Меняют всё, где выбран «цвет темы»", ix, at + 17, Draw.DIM);
        at += 36;
        int tw = (iw - 16) / 3;
        for (int i = 0; i < Config.THEMES.size(); i++) theme(g, Config.THEMES.get(i), ix + i % 3 * (tw + 8), at + i / 3 * 46, i % 3 == 2 ? iw - 2 * (tw + 8) : tw);
        at += 46 * ((Config.THEMES.size() + 2) / 3) + 6;
        Draw.text(g, "Правая кнопка по строке сразу включает визуал. Зажатый Alt прячет меню.", ix, at, Draw.alpha(Draw.DIM, 0.85f));
    }

    private void preset(GuiGraphics g, Config.Preset p, int x, int y, int w) {
        int[] c = colors(p);
        float hot = ui.hot("look." + p.id(), x, y, w, CARD), on = ui.ease("look.on." + p.id(), Config.active(p) ? 1 : 0, 14);
        int back = Draw.mix(Draw.mix(0xFF141C30, 0xFF202A44, hot), Draw.mix(0xFF141C30, 0xFF000000 | c[0], 0.22f), on);
        int lift = Math.round(2 * hot);
        g.pose().pushMatrix();
        g.pose().translate(0, -2 * hot);
        if (on > 0.02f) Draw.shadow(g, x + 4, y + 6, w - 8, CARD - 8, 0.4f * on);
        Draw.round(g, x, y, w, CARD, 10, back);
        JsonElement style = p.values().get("sky.style");
        if (style != null) {
            // Один вид неба бывает у разных наборов, поэтому картинка подкрашена цветом набора
            Controls.sky(g, style.getAsString(), x + 5, y + 5, w - 10, 62, 7, back, 0.4f + 0.05f * hot);
            Draw.grad(g, x + 5, y + 5, w - 10, 62, 7, Draw.alpha(c[0], 0.6f), Draw.alpha(c[1], 0.08f));
        } else {
            Draw.round(g, x + 5, y + 5, w - 10, 62, 7, 0xFF2A3247);
            Draw.icon(g, "perf", x + w / 2 - 13, y + 23, 26, Draw.INK);
        }
        Draw.outline(g, x, y, w, CARD, 10, Draw.mix(Draw.mix(0x18FFFFFF, 0x38FFFFFF, hot), Draw.alpha(Draw.mix(c[0], 0xFFFFFF, 0.2f), 1), on));
        Draw.text(g, Draw.fit(p.name(), w - 44), x + 10, y + 76, Draw.INK);
        dots(g, x + w - 30, y + 74, c);
        int ly = y + 92;
        List<FormattedCharSequence> text = Draw.wrap(p.desc(), w - 18);
        for (int i = 0; i < Math.min(5, text.size()); i++) Draw.line(g, text.get(i), x + 10, ly + i * 11, Draw.mix(Draw.DIM, 0xFFD3DDF0, on));
        g.pose().popMatrix();
        ui.zone(x, y - lift, w, CARD, () -> {
            ui.click();
            apply(p);
        });
    }

    private void theme(GuiGraphics g, Config.Theme t, int x, int y, int w) {
        boolean now = Config.accent == t.accent() && Config.accent2 == t.accent2();
        float hot = ui.hot("theme." + t.id(), x, y, w, 38), on = ui.ease("theme.on." + t.id(), now ? 1 : 0, 14);
        ui.card(g, x, y, w, 38, 9, hot);
        if (on > 0.01f) Draw.grad(g, x, y, w, 38, 9, Draw.alpha(t.accent(), 0.4f * on), Draw.alpha(t.accent(), 0.1f * on));
        Draw.outline(g, x, y, w, 38, 9, Draw.alpha(t.accent(), 0.8f * on));
        Draw.round(g, x + 10, y + 11, 16, 16, 8, Draw.alpha(t.accent(), 1));
        Draw.round(g, x + 20, y + 11, 16, 16, 8, Draw.alpha(t.accent2(), 1));
        Draw.text(g, t.name(), x + 46, y + 15, Draw.INK);
        ui.zone(x, y, w, 38, () -> {
            ui.click();
            Config.setTheme(t);
        });
    }
}
