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
    private static final Identifier LOGO = Cove.id("textures/gui/logo.png");
    private static final Style STYLE = Style.EMPTY.withFont(new FontDescription.Resource(Cove.id("onest")));
    private static final Map<String, Component> CACHE = new HashMap<>();

    private Draw() {}

    public static int alpha(int rgb, float a) {
        return Math.clamp(Math.round(a * 255), 0, 255) << 24 | rgb & 0xFFFFFF;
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
        if (w > 0 && h > 0) g.blit(RenderPipelines.GUI_TEXTURED, t, x, y, u, v, w, h, uw, vh, size, size, color);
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
        g.blit(RenderPipelines.GUI_TEXTURED, t, x, y, u, v, w, h, Math.round(uw), Math.round(vh), size, size, tint);
        if (shade) g.fillGradient(x, y + h - 22, x + w, y + h, 0x00060C1C, 0xC0060C1C);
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
        g.blit(RenderPipelines.GUI_TEXTURED, t, x, y, 0, 0, size, size, 64, 64, 64, 64, color);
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
        g.drawString(font(), of(s), x, y, color, false);
    }

    public static void center(GuiGraphics g, String s, int x, int y, int color) {
        text(g, s, x - width(s) / 2, y, color);
    }

    public static void right(GuiGraphics g, String s, int x, int y, int color) {
        text(g, s, x - width(s), y, color);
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
        g.drawString(font(), s, x, y, color, false);
    }
}
