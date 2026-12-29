package studio.cove.visuals;

import java.util.HashMap;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.FontDescription;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.Identifier;
import net.minecraft.util.FormattedCharSequence;

/** Рисование интерфейса: скруглённые плашки, гладкий шрифт, смешивание цветов. */
public final class Draw {
    public static final int INK = 0xFFF1F6FF, DIM = 0xFFA6B4CF, PANEL = 0xF00A1122, PILL = 0xB80A1122;
    private static final Identifier ROUND = Cove.id("textures/gui/round.png"), ROUND_BIG = Cove.id("textures/gui/round_big.png");
    static final Identifier LIGHT = Cove.id("textures/gui/light.png");
    private static final Identifier LOGO = Cove.id("textures/gui/logo.png");
    private static final Identifier OUTLINE = Cove.id("textures/gui/outline.png"), RAMP = Cove.id("textures/gui/ramp.png");
    private static final Style STYLE = Style.EMPTY.withFont(new FontDescription.Resource(Cove.id("onest"))), BIG = Style.EMPTY.withFont(new FontDescription.Resource(Cove.id("onest_big")));
    private static final Map<String, Component> CACHE = new HashMap<>(), TITLES = new HashMap<>();
    /** Общая прозрачность всего, что рисуется сейчас. Нужна для плавного появления меню и страниц. */
    static float fade = 1;

    private Draw() {}

    public static int alpha(int rgb, float a) {
        return Math.clamp(Math.round(a * 255), 0, 255) << 24 | rgb & 0xFFFFFF;
    }

    /** Делает цвет прозрачнее в k раз. */
    public static int soft(int argb, float k) {
        return k >= 1 ? argb : Math.round((argb >>> 24) * Math.max(0, k)) << 24 | argb & 0xFFFFFF;
    }

    public static int mix(int a, int b, float t) {
        int r = 0;
        for (int s = 0; s <= 24; s += 8) {
            int x = a >>> s & 255, y = b >>> s & 255;
            r |= Math.round(x + (y - x) * t) << s;
        }
        return r;
    }

    /** Чёрный или белый: что лучше читается на этом цвете. */
    public static int inkOn(int rgb) {
        float l = (rgb >> 16 & 255) * 0.3f + (rgb >> 8 & 255) * 0.59f + (rgb & 255) * 0.11f;
        return l > 105 ? 0xFF061029 : 0xFFFFFFFF;
    }

    public static void round(GuiGraphics g, int x, int y, int w, int h, int r, int color) {
        if (color >>> 24 == 0 || w <= 0 || h <= 0) return;
        r = Math.min(r, Math.min(w, h) / 2);
        boolean big = r > 5;
        Identifier t = big ? ROUND_BIG : ROUND;
        int c = big ? 32 : 16, s = c * 2;
        part(g, t, x, y, 0, 0, r, r, c, c, s, color);
        part(g, t, x + w - r, y, c, 0, r, r, c, c, s, color);
        part(g, t, x, y + h - r, 0, c, r, r, c, c, s, color);
        part(g, t, x + w - r, y + h - r, c, c, r, r, c, c, s, color);
        part(g, t, x + r, y, c - 1, c - 1, w - 2 * r, r, 1, 1, s, color);
        part(g, t, x, y + r, c - 1, c - 1, w, h - 2 * r, 1, 1, s, color);
        part(g, t, x + r, y + h - r, c - 1, c - 1, w - 2 * r, r, 1, 1, s, color);
    }

    private static void part(GuiGraphics g, Identifier t, int x, int y, int u, int v, int w, int h, int uw, int vh, int size, int color) {
        if (w > 0 && h > 0) g.blit(RenderPipelines.GUI_TEXTURED, t, x, y, u, v, w, h, uw, vh, size, size, soft(color, fade));
    }

    public static void fill(GuiGraphics g, int x, int y, int w, int h, int color) {
        g.fill(x, y, x + w, y + h, soft(color, fade));
    }

    /** Переход цвета сверху вниз. */
    public static void fall(GuiGraphics g, int x, int y, int w, int h, int top, int bottom) {
        g.fillGradient(x, y, x + w, y + h, soft(top, fade), soft(bottom, fade));
    }

    /** Переход прозрачности: слева цвета нет, справа он полный. back разворачивает наоборот. */
    public static void ramp(GuiGraphics g, int x, int y, int w, int h, int color, boolean back) {
        if (w > 0 && h > 0) g.blit(RenderPipelines.GUI_TEXTURED, RAMP, x, y, back ? 256 : 0, 0, w, h, back ? -256 : 256, 4, 256, 4, soft(color, fade));
    }

    /** Скруглённая плашка с переходом цвета слева направо. */
    public static void grad(GuiGraphics g, int x, int y, int w, int h, int r, int a, int b) {
        if (w <= 0 || h <= 0) return;
        r = Math.min(r, Math.min(w, h) / 2);
        Identifier t = r > 5 ? ROUND_BIG : ROUND;
        int c = r > 5 ? 32 : 16, s = c * 2, in = h - 2 * r;
        part(g, t, x, y, 0, 0, r, r, c, c, s, a);
        part(g, t, x, y + h - r, 0, c, r, r, c, c, s, a);
        part(g, t, x, y + r, c - 1, c - 1, r, in, 1, 1, s, a);
        part(g, t, x + w - r, y, c, 0, r, r, c, c, s, b);
        part(g, t, x + w - r, y + h - r, c, c, r, r, c, c, s, b);
        part(g, t, x + w - r, y + r, c - 1, c - 1, r, in, 1, 1, s, b);
        if (a >>> 24 == 255) part(g, t, x + r, y, c - 1, c - 1, w - 2 * r, h, 1, 1, s, a);
        else ramp(g, x + r, y, w - 2 * r, h, a, true);
        ramp(g, x + r, y, w - 2 * r, h, b, false);
    }

    /** Тонкая рамка по краю плашки. Толщина растёт вместе со скруглением: при 8 это одна единица. */
    public static void outline(GuiGraphics g, int x, int y, int w, int h, int r, int color) {
        if (color >>> 24 == 0 || w <= 0 || h <= 0) return;
        r = Math.min(r, Math.min(w, h) / 2);
        part(g, OUTLINE, x, y, 0, 0, r, r, 32, 32, 64, color);
        part(g, OUTLINE, x + w - r, y, 32, 0, r, r, 32, 32, 64, color);
        part(g, OUTLINE, x, y + h - r, 0, 32, r, r, 32, 32, 64, color);
        part(g, OUTLINE, x + w - r, y + h - r, 32, 32, r, r, 32, 32, 64, color);
        part(g, OUTLINE, x + r, y, 31, 0, w - 2 * r, r, 1, 32, 64, color);
        part(g, OUTLINE, x + r, y + h - r, 31, 32, w - 2 * r, r, 1, 32, 64, color);
        part(g, OUTLINE, x, y + r, 0, 31, r, h - 2 * r, 32, 1, 64, color);
        part(g, OUTLINE, x + w - r, y + r, 32, 31, r, h - 2 * r, 32, 1, 64, color);
    }

    /** То же, что round, но с точностью до четверти единицы: для плавного движения. */
    public static void fine(GuiGraphics g, float x, float y, float w, float h, float r, int color) {
        g.pose().pushMatrix();
        g.pose().translate(x, y);
        g.pose().scale(0.25f);
        round(g, 0, 0, Math.round(w * 4), Math.round(h * 4), Math.round(r * 4), color);
        g.pose().popMatrix();
    }

    /** Мягкое круглое сияние с центром в точке. */
    public static void glow(GuiGraphics g, int cx, int cy, int r, int color) {
        g.blit(RenderPipelines.GUI_TEXTURED, LIGHT, cx - r, cy - r, 0, 0, r * 2, r * 2, 256, 256, 256, 256, soft(color, fade));
    }

    /** Мягкая тень вокруг прямоугольника. */
    public static void shadow(GuiGraphics g, int x, int y, int w, int h, float a) {
        Identifier t = Cove.id("textures/gui/shadow.png");
        int c = alpha(0x02050E, a), o = 24, k = 40;
        int[] xs = {x - o, x - o + k, x + w + o - k, x + w + o}, ys = {y - o, y - o + k, y + h + o - k, y + h + o}, us = {0, k, 96 - k, 96};
        for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) part(g, t, xs[i], ys[j], us[i], us[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j], us[i + 1] - us[i], us[j + 1] - us[j], 96, c);
    }

    /** Картинка со скруглёнными углами: углы закрываются цветом фона back. */
    public static void picture(GuiGraphics g, Identifier t, int x, int y, int w, int h, float u, float v, float uw, float vh, int size, int r, int back, int tint, boolean shade) {
        g.blit(RenderPipelines.GUI_TEXTURED, t, x, y, u, v, w, h, Math.round(uw), Math.round(vh), size, size, soft(tint, fade));
        if (shade) fall(g, x, y + h - 22, w, 22, 0x00060C1C, 0xC0060C1C);
        corners(g, x, y, w, h, r, back);
    }

    /** Скругляет уже нарисованный прямоугольник: закрывает углы цветом фона. */
    public static void corners(GuiGraphics g, int x, int y, int w, int h, int r, int back) {
        Identifier c = Cove.id("textures/gui/corner.png");
        part(g, c, x, y, 0, 0, r, r, 32, 32, 64, back);
        part(g, c, x + w - r, y, 32, 0, r, r, 32, 32, 64, back);
        part(g, c, x, y + h - r, 0, 32, r, r, 32, 32, 64, back);
        part(g, c, x + w - r, y + h - r, 32, 32, r, r, 32, 32, 64, back);
    }

    public static void icon(GuiGraphics g, String name, int x, int y, int size, int color) {
        image(g, Cove.id("textures/gui/icon/" + name + ".png"), x, y, size, color);
    }

    public static void image(GuiGraphics g, Identifier t, int x, int y, int size, int color) {
        g.blit(RenderPipelines.GUI_TEXTURED, t, x, y, 0, 0, size, size, 64, 64, 64, 64, soft(color, fade));
    }

    public static void logo(GuiGraphics g, int x, int y, int size, int color) {
        image(g, LOGO, x, y, size, color);
    }

    public static Component of(String s) {
        if (CACHE.size() > 512) CACHE.clear();
        return CACHE.computeIfAbsent(s, k -> Component.literal(k).withStyle(STYLE));
    }

    private static Font font() {
        return Minecraft.getInstance().font;
    }

    public static int width(String s) {
        return font().width(of(s));
    }

    public static void text(GuiGraphics g, String s, int x, int y, int color) {
        g.drawString(font(), of(s), x, y, soft(color, fade), false);
    }

    public static void center(GuiGraphics g, String s, int x, int y, int color) {
        text(g, s, x - width(s) / 2, y, color);
    }

    public static void right(GuiGraphics g, String s, int x, int y, int color) {
        text(g, s, x - width(s), y, color);
    }

    private static Component big(String s) {
        if (TITLES.size() > 256) TITLES.clear();
        return TITLES.computeIfAbsent(s, k -> Component.literal(k).withStyle(BIG));
    }

    /** Есть ли все буквы в крупном шрифте. Остальные, например иероглифы, рисует обычный. */
    private static boolean known(String s) {
        return s.chars().allMatch(c -> c < 0x530 || c >= 0x2010 && c <= 0x2030);
    }

    /** Ширина крупной надписи высотой size. */
    public static int bigWidth(String s, float size) {
        return Math.round(known(s) ? font().width(big(s)) * size / 16 : width(s) * size / 9);
    }

    /** Крупная чёткая надпись. y это верх заглавных букв. */
    public static void big(GuiGraphics g, String s, float x, float y, float size, int color) {
        boolean known = known(s);
        float k = size / (known ? 16 : 9);
        // У шрифтов игры нижняя линия букв на семь единиц ниже точки рисования
        pose(g, x, y + size * 0.7f - 7 * k, k, () -> g.drawString(font(), known ? big(s) : of(s), 0, 0, soft(color, fade), false));
    }

    /** Крупная надпись, которая уменьшается, если не помещается. */
    public static void bigFit(GuiGraphics g, String s, float x, float y, float size, int w, int color) {
        int full = bigWidth(s, size);
        float k = full > w ? Math.max(0.7f, w / (float) full) : 1;
        String t = s;
        while (t.length() > 2 && bigWidth(t.equals(s) ? t : t + "…", size * k) > w) t = t.substring(0, t.length() - 1);
        big(g, t.equals(s) ? t : t.stripTrailing() + "…", x, y + size * 0.35f * (1 - k), size * k, color);
    }

    /** Мелкая подпись. Мельче этого в меню ничего нет. */
    public static void tiny(GuiGraphics g, String s, float x, float y, int color) {
        pose(g, x, y, 0.8f, () -> text(g, s, 0, 0, color));
    }

    public static int tinyWidth(String s) {
        return Math.round(width(s) * 0.8f);
    }

    /** Рисует что-то в другом масштабе от точки x, y. */
    public static void pose(GuiGraphics g, float x, float y, float scale, Runnable draw) {
        g.pose().pushMatrix();
        g.pose().translate(x, y);
        g.pose().scale(scale);
        draw.run();
        g.pose().popMatrix();
    }

    /** Обрезает строку по ширине. */
    public static String fit(String s, int w) {
        return FITTED.computeIfAbsent(w + "|" + s, k -> {
            if (width(s) <= w) return s;
            int n = s.length();
            while (n > 1 && width(s.substring(0, n) + "…") > w) n--;
            return s.substring(0, n) + "…";
        });
    }

    private static final Map<String, String> FITTED = new LinkedHashMap<>() {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, String> e) {
            return size() > 256;
        }
    };

    public static List<FormattedCharSequence> wrap(String s, int w) {
        return font().split(of(s), w);
    }

    public static void line(GuiGraphics g, FormattedCharSequence s, int x, int y, int color) {
        g.drawString(font(), s, x, y, soft(color, fade), false);
    }
}
