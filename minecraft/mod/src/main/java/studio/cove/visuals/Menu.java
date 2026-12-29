package studio.cove.visuals;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.DoubleConsumer;
import com.google.gson.JsonElement;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.CharacterEvent;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.FormattedCharSequence;
import net.minecraft.util.Mth;
import org.lwjgl.glfw.GLFW;

import com.mojang.blaze3d.platform.InputConstants;

/**
 * Меню визуалов. Слева разделы, посередине список, справа настройки выбранного.
 * Размер не зависит от «масштаба интерфейса» игры. Мир за меню не размыт: видно, что меняется.
 */
final class Menu extends Screen {
    private static final int W = 640, H = 400, RAIL = 132, LIST = 236, ROW = 34, PAD = 12;
    private static final int BACK = 0xFF0A1122;
    private static final Identifier GLOW = Cove.id("textures/particle/glow.png");
    private static final int LINE = 0x18FFFFFF, SOFT = 0x12FFFFFF, HOVER = 0x1EFFFFFF;
    private static final int[] SWATCHES = {0xFFFFFF, 0xFF4B4B, 0xFF9F43, 0xFFD84D, 0x5BE584, 0x46D9E8, 0x5A8CFF, 0xB07CFF, 0xFF7AC6, 0x101522};

    private record Zone(int x, int y, int w, int h, int button, DoubleConsumer act, boolean drag) {
        boolean has(double px, double py) {
            return px >= x && px < x + w && py >= y && py < y + h;
        }
    }

    // Последнее открытое место сохраняется, пока игра запущена
    private static String category = "combat", picked = "hitboxes";
    private static final Map<String, Float> SCROLL = new HashMap<>();

    private final List<Zone> zones = new ArrayList<>();
    private final Map<String, Float> anim = new HashMap<>();
    private String search = "";
    private boolean typing, binding;
    private Zone held;
    private double mx, my;
    private float scale = 1, dt, open, peek;
    private int left, top, clipTop, clipBottom, listBottom, paneBottom;
    private boolean wasBinding;
    private long last = System.nanoTime();

    Menu() {
        super(Component.literal("Cove Visuals"));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics g, int x, int y, float t) {
        g.fillGradient(0, 0, width, height, 0x40050A16, 0x70050A16);
    }

    private void measure() {
        // Сколько настоящих пикселей в одной единице меню. Шаг в четверть сохраняет буквы ровными
        float real = Math.min(minecraft.getWindow().getWidth() / (W + 90f), minecraft.getWindow().getHeight() / (H + 60f));
        real = real >= 1 ? (float) Math.floor(real * 4) / 4 : real;
        scale = real / (float) minecraft.getWindow().getGuiScale();
        left = Math.round((width / scale - W) / 2);
        top = Math.round((height / scale - H) / 2);
    }

    private float ease(String key, float to, float speed) {
        float v = anim.getOrDefault(key, to);
        v += (to - v) * (1 - (float) Math.exp(-speed * dt));
        anim.put(key, v);
        return v;
    }

    private boolean over(int x, int y, int w, int h) {
        return held == null && mx >= x && mx < x + w && my >= Math.max(y, clipTop) && my < Math.min(y + h, clipBottom);
    }

    private void zone(int x, int y, int w, int h, Runnable act) {
        zone(x, y, w, h, 0, v -> act.run(), false);
    }

    private void zone(int x, int y, int w, int h, int button, DoubleConsumer act, boolean drag) {
        int y1 = Math.max(y, clipTop), y2 = Math.min(y + h, clipBottom);
        if (y2 > y1) zones.add(new Zone(x, y1, w, y2 - y1, button, act, drag));
    }

    private void click() {
        minecraft.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK.value(), 1.3f, 0.12f));
    }

    private void clip(GuiGraphics g, int x, int y, int w, int h) {
        clipTop = y;
        clipBottom = y + h;
        g.enableScissor(x, y, x + w, y + h);
    }

    private void unclip(GuiGraphics g) {
        g.disableScissor();
        clipTop = Integer.MIN_VALUE;
        clipBottom = Integer.MAX_VALUE;
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float t) {
        long now = System.nanoTime();
        dt = Math.min(0.1f, (now - last) / 1e9f);
        last = now;
        open += (1 - open) * (1 - (float) Math.exp(-16 * dt));
        measure();
        mx = mouseX / scale;
        my = mouseY / scale;
        zones.clear();
        clipTop = Integer.MIN_VALUE;
        clipBottom = Integer.MAX_VALUE;
        // Пока зажат Alt, меню исчезает и видно игру
        peek += ((minecraft.hasAltDown() && !typing && !binding ? 1 : 0) - peek) * (1 - (float) Math.exp(-20 * dt));
        if (peek > 0.5f) {
            String s = "Отпустите Alt, чтобы вернуться в меню";
            int w = Draw.width(s) + 20;
            Draw.round(g, (width - w) / 2, height / 2 + 60, w, 18, 6, Draw.PILL);
            Draw.center(g, s, width / 2, height / 2 + 65, Draw.INK);
            return;
        }
        g.pose().pushMatrix();
        g.pose().translate(width / 2f, height / 2f);
        g.pose().scale(0.96f + 0.04f * open);
        g.pose().translate(-width / 2f, -height / 2f);
        g.pose().scale(scale);
        Draw.shadow(g, left, top + 6, W, H, 0.75f * open);
        Draw.round(g, left - 1, top - 1, W + 2, H + 2, 15, Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.55f), 0.22f));
        Draw.round(g, left, top, W, H, 14, BACK);
        glow(g, left, top);
        rail(g, left, top);
        g.fill(left + RAIL, top + 14, left + RAIL + 1, top + H - 14, LINE);
        if (category.equals("looks") && search.isEmpty()) {
            looks(g, left + RAIL + 1, top);
        } else {
            list(g, left + RAIL + 1, top);
            g.fill(left + RAIL + LIST, top + 14, left + RAIL + LIST + 1, top + H - 14, LINE);
            pane(g, left + RAIL + LIST + 1, top, W - RAIL - LIST - 1);
        }
        g.pose().popMatrix();
        Hud.notices(g);
    }

    /** Мягкое сияние цвета темы в углу. Угол панели круглый, поэтому верхние строки обрезаются по дуге. */
    private static void glow(GuiGraphics g, int left, int top) {
        int c = Draw.alpha(Config.accent, 0.15f), n = 440, x0 = 170, y0 = 200, w = n - x0;
        for (int i = 0; i < 14; i++) {
            int in = (int) Math.ceil(14 - Math.sqrt(196 - (13.5 - i) * (13.5 - i)));
            g.blit(net.minecraft.client.renderer.RenderPipelines.GUI_TEXTURED, GLOW, left + in, top + i, x0 + in, y0 + i, w - in, 1, w - in, 1, n, n, c);
        }
        g.blit(net.minecraft.client.renderer.RenderPipelines.GUI_TEXTURED, GLOW, left, top + 14, x0, y0 + 14, w, n - y0 - 14, w, n - y0 - 14, n, n, c);
    }

    // ------------------------------------------------------------ разделы

    private void rail(GuiGraphics g, int x, int y) {
        Draw.logo(g, x + PAD, y + PAD + 1, 22, Draw.alpha(Config.accent, 1));
        Draw.text(g, "Cove Visuals", x + PAD + 28, y + PAD + 3, Draw.INK);
        Hud.small(g, "1.21.11", x + PAD + 28 + Draw.width("1.21.11") * 0.4f, y + PAD + 14, 0.8f, Draw.DIM);
        int at = y + 50;
        for (Config.Category c : Config.CATEGORIES) {
            int on = 0, all = 0;
            for (Config.Module m : Config.MODULES.values()) {
                if (!m.cat.equals(c.id())) continue;
                all++;
                if (m.on) on++;
            }
            at = tab(g, x, at, c.id(), c.name(), on + "/" + all);
        }
        at = tab(g, x, at + 5, "looks", "Наборы и цвета", "");
        int by = y + H - PAD - 24, cy = by - 56;
        Draw.round(g, x + PAD, cy, RAIL - PAD * 2, 48, 8, SOFT);
        Draw.icon(g, "clock", x + PAD + 8, cy + 7, 11, Draw.alpha(Config.accent, 1));
        Draw.text(g, Playtime.session(), x + PAD + 23, cy + 8, Draw.INK);
        Draw.pose(g, x + PAD + 9, cy + 23, 0.8f, () -> Draw.text(g, "Сегодня " + Playtime.today(), 0, 0, Draw.DIM));
        Draw.pose(g, x + PAD + 9, cy + 34, 0.8f, () -> Draw.text(g, "Всего " + Playtime.total(), 0, 0, Draw.DIM));
        boolean hot = over(x + PAD, by, RAIL - PAD * 2, 24);
        Draw.round(g, x + PAD, by, RAIL - PAD * 2, 24, 7, hot ? HOVER : SOFT);
        Draw.icon(g, "layout", x + PAD + 9, by + 6, 12, Draw.alpha(Config.accent, 1));
        Draw.text(g, "Расположение", x + PAD + 26, by + 8, Draw.INK);
        zone(x + PAD, by, RAIL - PAD * 2, 24, () -> {
            click();
            Config.save();
            minecraft.setScreen(new Editor());
        });
    }

    private int tab(GuiGraphics g, int x, int y, String id, String name, String count) {
        boolean now = category.equals(id) && search.isEmpty();
        int bx = x + 8, w = RAIL - 16;
        float k = ease("tab." + id, now ? 1 : 0, 18);
        if (over(bx, y, w, 24) && !now) Draw.round(g, bx, y, w, 24, 7, SOFT);
        Draw.round(g, bx, y, w, 24, 7, Draw.alpha(Config.accent, 0.2f * k));
        Draw.round(g, bx, y + 7, 3, 10, 1, Draw.alpha(Config.accent, k));
        Draw.icon(g, id, bx + 9, y + 6, 12, Draw.mix(Draw.DIM, Draw.alpha(Config.accent, 1), k));
        Draw.text(g, name, bx + 26, y + 8, Draw.mix(Draw.DIM, Draw.INK, Math.max(k, over(bx, y, w, 24) ? 0.7f : 0)));
        if (!count.isEmpty()) Hud.small(g, count, bx + w - 14, y + 8.8f, 0.8f, Draw.alpha(Draw.DIM, 0.8f));
        zone(bx, y, w, 24, () -> {
            click();
            search = "";
            typing = false;
            category = id;
            for (Config.Module m : Config.MODULES.values()) {
                if (!m.cat.equals(id)) continue;
                pick(m);
                break;
            }
        });
        return y + 27;
    }

    private void pick(Config.Module m) {
        picked = m.id;
        binding = false;
        SCROLL.remove("pane");
    }

    // ------------------------------------------------------------ список

    private List<Config.Module> shown() {
        List<Config.Module> r = new ArrayList<>();
        String q = search.toLowerCase(Locale.ROOT).strip();
        for (Config.Module m : Config.MODULES.values()) {
            if (q.isEmpty() ? m.cat.equals(category) : (m.name + " " + m.desc).toLowerCase(Locale.ROOT).contains(q)) r.add(m);
        }
        return r;
    }

    private void list(GuiGraphics g, int x, int y) {
        int w = LIST - 1, fx = x + PAD, fw = w - PAD * 2;
        Draw.round(g, fx, y + PAD, fw, 22, 7, typing ? HOVER : SOFT);
        boolean blink = typing && Cove.now() / 500 % 2 == 0;
        Draw.icon(g, "search", fx + 7, y + PAD + 6, 10, Draw.DIM);
        if (search.isEmpty() && !typing) Draw.text(g, "Поиск", fx + 22, y + PAD + 7, Draw.DIM);
        else Draw.text(g, search + (blink ? "|" : ""), fx + 22, y + PAD + 7, Draw.INK);
        zone(fx, y + PAD, fw, 22, () -> typing = true);
        if (!search.isEmpty()) {
            Draw.text(g, "×", fx + fw - 14, y + PAD + 7, over(fx + fw - 20, y + PAD, 20, 22) ? Draw.INK : Draw.DIM);
            zone(fx + fw - 20, y + PAD, 20, 22, () -> search = "");
        }
        List<Config.Module> all = shown();
        int from = y + PAD + 30, h = H - PAD * 2 - 30;
        listBottom = all.size() * (ROW + 3) - 3;
        int at = from - Math.round(scroll("list", listBottom, h));
        clip(g, x, from, w, h);
        if (all.isEmpty()) Draw.center(g, "Ничего не нашлось", x + w / 2, from + 40, Draw.DIM);
        for (Config.Module m : all) {
            if (at + ROW > from && at < from + h) row(g, m, fx - 4, at, fw + 8);
            at += ROW + 3;
        }
        if (category.equals("perf") && search.isEmpty()) gpu(g, fx, at + 6, fw);
        unclip(g);
        bar(g, x + w - 4, from, h, listBottom, "list");
    }

    /** На какой видеокарте идёт игра. На ноутбуках её часто запускают на слабой встроенной. */
    private void gpu(GuiGraphics g, int x, int y, int w) {
        String name = com.mojang.blaze3d.systems.RenderSystem.getDevice().getRenderer().replaceAll("(?i)\\s*(/PCIe.*|\\(.*|Laptop GPU.*|Direct3D.*)", "").strip();
        boolean weak = name.matches("(?i).*(intel|uhd|iris).*") && !name.matches("(?i).*arc.*");
        List<FormattedCharSequence> text = Draw.wrap(weak ? "Это встроенная видеокарта. Если в ноутбуке есть вторая, включите «Мощная видеокарта» в настройках лаунчера." : "Игра идёт на этой видеокарте.", w - 20);
        Draw.round(g, x, y, w, 32 + text.size() * 11, 8, weak ? 0x33FFB454 : SOFT);
        Draw.icon(g, "perf", x + 9, y + 9, 11, weak ? 0xFFFFB454 : Draw.alpha(Config.accent, 1));
        Draw.text(g, Draw.fit(name, w - 34), x + 25, y + 10, Draw.INK);
        for (int i = 0; i < text.size(); i++) Draw.line(g, text.get(i), x + 10, y + 25 + i * 11, Draw.DIM);
    }

    private void row(GuiGraphics g, Config.Module m, int x, int y, int w) {
        boolean now = m.id.equals(picked), hot = over(x, y, w, ROW);
        float k = ease("row." + m.id, now ? 1 : 0, 18);
        if (hot && !now) Draw.round(g, x, y, w, ROW, 8, SOFT);
        Draw.round(g, x, y, w, ROW, 8, Draw.alpha(0xFFFFFF, 0.1f * k));
        Draw.text(g, m.name, x + 9, y + 7, m.on ? Draw.INK : Draw.mix(Draw.DIM, Draw.INK, 0.35f));
        String note = m.key >= 0 ? key(m.key) : "";
        Draw.pose(g, x + 9, y + 19.5f, 0.8f, () -> Draw.text(g, Draw.fit(m.desc, Math.round((w - 52) / 0.8f)), 0, 0, Draw.DIM));
        if (!note.isEmpty()) Hud.small(g, note, x + w - 44 - Draw.width(note) * 0.4f, y + 7.8f, 0.8f, Draw.alpha(Config.accent, 1));
        toggle(g, "on." + m.id, x + w - 34, y + 10, m.on);
        zone(x, y, w, ROW, () -> {
            click();
            pick(m);
        });
        zone(x, y, w, ROW, 1, v -> flip(m), false);
        zone(x + w - 42, y, 42, ROW, () -> flip(m));
    }

    private void flip(Config.Module m) {
        click();
        m.on = !m.on;
        Config.saveSoon();
    }

    private void toggle(GuiGraphics g, String key, int x, int y, boolean on) {
        float k = ease(key, on ? 1 : 0, 20);
        Draw.round(g, x, y, 26, 14, 7, Draw.mix(0x30FFFFFF, Draw.alpha(Config.accent, 1), k));
        int c = Draw.mix(0xFFC4D0E6, Draw.inkOn(Config.accent), k);
        g.pose().pushMatrix();
        g.pose().translate(x + 2 + 12 * k, y + 2);
        Draw.round(g, 0, 0, 10, 10, 5, c);
        g.pose().popMatrix();
    }

    // ------------------------------------------------------------ настройки выбранного

    private void pane(GuiGraphics g, int x, int y, int w) {
        Config.Module m = Config.module(picked);
        int from = y + PAD, h = H - PAD * 2, ix = x + PAD, iw = w - PAD * 2;
        int at = from - Math.round(scroll("pane", paneBottom, h));
        int start = at;
        clip(g, x, from - 4, w, h + 4);
        Draw.round(g, ix, at - 3, 20, 20, 6, Draw.alpha(Config.accent, 0.2f));
        Draw.icon(g, m.cat, ix + 4, at + 1, 12, Draw.alpha(Config.accent, 1));
        Draw.text(g, m.name, ix + 27, at + 3, Draw.INK);
        toggle(g, "big." + m.id, ix + iw - 26, at, m.on);
        zone(ix + iw - 34, at - 4, 38, 22, () -> flip(m));
        at += 25;
        for (FormattedCharSequence s : Draw.wrap(m.desc, iw)) {
            Draw.line(g, s, ix, at, Draw.DIM);
            at += 11;
        }
        at += 8;
        String key = binding ? "нажмите клавишу…" : m.key < 0 ? "не назначена" : key(m.key);
        at = head(g, ix, at, iw, m.id.equals("zoom") ? "Включать визуал" : "Клавиша");
        int kw = Draw.width(key) + 16;
        Draw.round(g, ix + iw - kw, at - 16, kw, 17, 6, binding ? Draw.alpha(Config.accent, 0.35f) : over(ix + iw - kw, at - 16, kw, 17) ? HOVER : SOFT);
        Draw.center(g, key, ix + iw - kw / 2, at - 12, Draw.INK);
        zone(ix + iw - kw, at - 16, kw, 17, () -> {
            click();
            binding = !wasBinding;
        });
        at += 8;
        if (m.id.equals("zoom")) at = note(g, "Приближение держится, пока нажата клавиша из настроек управления (по умолчанию C). Колёсико меняет силу.", ix, at, iw);
        for (Config.Setting s : m.settings.values()) at = setting(g, m, s, ix, at, iw);
        if (!m.settings.isEmpty()) {
            boolean hot = over(ix, at, iw, 18);
            Draw.round(g, ix, at, iw, 18, 6, hot ? HOVER : SOFT);
            Draw.center(g, "Сбросить настройки", ix + iw / 2, at + 5, hot ? Draw.INK : Draw.DIM);
            zone(ix, at, iw, 18, () -> {
                click();
                for (Config.Setting s : m.settings.values()) s.reset();
                Config.saveSoon();
            });
            at += 26;
        }
        if (m.hud) at = note(g, "Место и размер меняются в «Расположении».", ix, at, iw);
        paneBottom = at - start;
        unclip(g);
        bar(g, x + w - 4, from, h, paneBottom, "pane");
    }

    private int note(GuiGraphics g, String s, int x, int y, int w) {
        for (FormattedCharSequence l : Draw.wrap(s, w)) {
            Draw.line(g, l, x, y, Draw.alpha(Draw.DIM, 0.85f));
            y += 11;
        }
        return y + 8;
    }

    private int head(GuiGraphics g, int x, int y, int w, String name) {
        Draw.text(g, Draw.fit(name, w - 40), x, y + 4, Draw.mix(Draw.DIM, Draw.INK, 0.6f));
        return y + 16;
    }

    private int setting(GuiGraphics g, Config.Module m, Config.Setting s, int x, int y, int w) {
        String id = m.id + "." + s.id;
        switch (s.type) {
            case "bool" -> {
                head(g, x, y, w, s.name);
                toggle(g, id, x + w - 26, y + 1, s.bool);
                zone(x, y - 2, w, 20, () -> {
                    click();
                    s.bool = !s.bool;
                    Config.saveSoon();
                });
                return y + 24;
            }
            case "num" -> {
                String v = s.step >= 1 ? Integer.toString(Math.round(s.num)) : String.format(Locale.ROOT, s.step < 0.1 ? "%.2f" : "%.1f", s.num);
                y = head(g, x, y, w, s.name);
                Draw.right(g, v, x + w, y - 12, Draw.INK);
                float k = (float) ((s.num - s.min) / (s.max - s.min));
                Draw.round(g, x, y + 3, w, 4, 2, 0x26FFFFFF);
                Draw.round(g, x, y + 3, Math.max(4, Math.round(w * k)), 4, 2, Draw.alpha(Config.accent, 1));
                knob(g, x + Math.round((w - 10) * k), y, over(x, y - 3, w, 16));
                zone(x, y - 3, w, 16, 0, px -> {
                    s.setNum(s.min + (s.max - s.min) * Math.clamp((px - x - 5) / (w - 10), 0, 1));
                    Config.saveSoon();
                }, true);
                return y + 18;
            }
            case "enum" -> {
                y = head(g, x, y, w, s.name) + 2;
                if (m.id.equals("sky")) {
                    int pw = (w - 8) / 2, ph = 46;
                    for (int i = 0; i < s.options.size(); i++) {
                        String[] o = s.options.get(i);
                        int px = x + i % 2 * (pw + 8), py = y + i / 2 * (ph + 8);
                        boolean on = s.is(o[0]), hot = over(px, py, pw, ph);
                        if (on || hot) Draw.round(g, px - 2, py - 2, pw + 4, ph + 4, 8, on ? Draw.alpha(Config.accent, 1) : 0x50FFFFFF);
                        sky(g, o[0], px, py, pw, ph, on ? 0xFF000000 | Config.accent : hot ? 0xFF525A6C : 0xFF0A1122);
                        Draw.text(g, o[1], px + 7, py + ph - 13, Draw.INK);
                        zone(px, py, pw, ph, () -> {
                            click();
                            s.str = o[0];
                            Config.saveSoon();
                        });
                    }
                    return y + (s.options.size() + 1) / 2 * (ph + 8) + 4;
                }
                int cx = x;
                for (String[] o : s.options) {
                    int cw = Draw.width(o[1]) + 14;
                    if (cx + cw > x + w) {
                        cx = x;
                        y += 20;
                    }
                    boolean on = s.is(o[0]);
                    Draw.round(g, cx, y, cw, 17, 6, on ? Draw.alpha(Config.accent, 1) : over(cx, y, cw, 17) ? HOVER : SOFT);
                    Draw.text(g, o[1], cx + 7, y + 4, on ? Draw.inkOn(Config.accent) : Draw.INK);
                    zone(cx, y, cw, 17, () -> {
                        click();
                        s.str = o[0];
                        Config.saveSoon();
                    });
                    cx += cw + 4;
                }
                return y + 25;
            }
            default -> {
                y = head(g, x, y, w, s.name) + 2;
                Draw.round(g, x + w - 24, y - 17, 24, 12, 4, Draw.alpha(s.color(), 1));
                int cx = x, n = SWATCHES.length + 2, step = Math.min(19, w / n);
                for (int i = 0; i < n; i++) {
                    String v = i == 0 ? "theme" : i == 1 ? "theme2" : String.format("#%06X", SWATCHES[i - 2]);
                    int c = i == 0 ? Config.accent : i == 1 ? Config.accent2 : SWATCHES[i - 2];
                    boolean on = s.str.equalsIgnoreCase(v);
                    if (on) Draw.round(g, cx - 2, y - 2, 16, 16, 8, 0xE0FFFFFF);
                    if (on) Draw.round(g, cx - 1, y - 1, 14, 14, 7, 0xFF0A1122);
                    else if (((c >> 16 & 255) + (c >> 8 & 255) + (c & 255)) < 160) Draw.round(g, cx - 1, y - 1, 14, 14, 7, 0x60FFFFFF);
                    Draw.round(g, cx, y, 12, 12, 6, Draw.alpha(c, 1));
                    if (i < 2) Draw.round(g, cx + 4, y + 4, 4, 4, 2, Draw.inkOn(c));
                    zone(cx - 2, y - 2, step, 16, () -> {
                        click();
                        s.setColor(v);
                        Config.saveSoon();
                    });
                    cx += step;
                }
                y += 19;
                int parts = 60;
                for (int i = 0; i < parts; i++) {
                    int a = x + w * i / parts, b = x + w * (i + 1) / parts;
                    g.fill(a, y, b, y + 6, 0xFF000000 | Mth.hsvToRgb((i + 0.5f) / parts, 0.72f, 1));
                }
                Draw.corners(g, x, y, w, 6, 3, BACK | 0xFF000000);
                float hue = hue(s.color());
                if (hue >= 0) knob(g, x + Math.round((w - 10) * hue), y - 2, over(x, y - 3, w, 12));
                zone(x, y - 4, w, 14, 0, px -> {
                    s.setColor(String.format("#%06X", Mth.hsvToRgb((float) Math.clamp((px - x - 5) / (w - 10), 0, 0.999), 0.72f, 1) & 0xFFFFFF));
                    Config.saveSoon();
                }, true);
                return y + 17;
            }
        }
    }

    /** Кусочек неба: вырезан из той же картинки, что рисуется в мире. */
    private static void sky(GuiGraphics g, String style, int x, int y, int w, int h, int back) {
        int uw = 560, vh = Math.round(uw * h / (float) w);
        Draw.picture(g, Cove.id("textures/sky/" + style + ".png"), x, y, w, h, 640, 640 - vh / 2f, uw, vh, 1280, 6, back, -1, true);
    }

    private static float hue(int rgb) {
        int r = rgb >> 16 & 255, gr = rgb >> 8 & 255, b = rgb & 255, max = Math.max(r, Math.max(gr, b)), min = Math.min(r, Math.min(gr, b));
        if (max - min < 12) return -1;
        float d = max - min, h = max == r ? (gr - b) / d : max == gr ? 2 + (b - r) / d : 4 + (r - gr) / d;
        return (h / 6 + 1) % 1;
    }

    private void knob(GuiGraphics g, int x, int y, boolean hot) {
        if (hot) Draw.round(g, x - 2, y - 2, 14, 14, 7, 0x30FFFFFF);
        Draw.round(g, x, y, 10, 10, 5, 0xFFFFFFFF);
    }

    static String key(int code) {
        return InputConstants.Type.KEYSYM.getOrCreate(code).getDisplayName().getString();
    }

    // ------------------------------------------------------------ наборы и цвета

    private void looks(GuiGraphics g, int x, int y) {
        int w = W - RAIL - 1, ix = x + PAD + 4, iw = w - PAD * 2 - 8, at = y + PAD + 4;
        Draw.text(g, "Готовые наборы", ix, at, Draw.INK);
        Draw.text(g, "Включают подходящие визуалы одним нажатием", ix, at + 12, Draw.DIM);
        at += 32;
        int n = Config.PRESETS.size(), cw = (iw - 10 * (n - 1)) / n;
        for (int i = 0; i < n; i++) {
            Config.Preset p = Config.PRESETS.get(i);
            int cx = ix + i * (cw + 10), a = Config.accent, b = Config.accent2;
            for (Config.Theme t : Config.THEMES) if (t.id().equals(p.theme())) {
                a = t.accent();
                b = t.accent2();
            }
            boolean hot = over(cx, at, cw, 128);
            int back = hot ? 0xFF252D42 : 0xFF1A2236;
            if (Config.active(p)) Draw.round(g, cx - 1, at - 1, cw + 2, 130, 10, Draw.alpha(Config.accent, 1));
            Draw.round(g, cx, at, cw, 128, 9, back);
            JsonElement style = p.values().get("sky.style");
            if (style != null) {
                sky(g, style.getAsString(), cx + 5, at + 5, cw - 10, 54, back);
            } else {
                Draw.round(g, cx + 5, at + 5, cw - 10, 54, 6, 0xFF2A3247);
                Draw.icon(g, "perf", cx + cw / 2 - 12, at + 20, 24, Draw.INK);
            }
            Draw.round(g, cx + cw - 30, at + 65, 12, 12, 6, Draw.alpha(a, 1));
            Draw.round(g, cx + cw - 22, at + 65, 12, 12, 6, Draw.alpha(b, 1));
            Draw.text(g, p.name(), cx + 10, at + 67, Draw.INK);
            int ly = at + 82;
            for (FormattedCharSequence s : Draw.wrap(p.desc(), cw - 20)) {
                Draw.line(g, s, cx + 10, ly, Draw.DIM);
                ly += 11;
            }
            zone(cx, at, cw, 128, () -> {
                click();
                Config.apply(p);
                Hud.notice("Набор «" + p.name() + "»", true);
            });
        }
        at += 128 + 18;
        Draw.text(g, "Цвета темы", ix, at, Draw.INK);
        Draw.text(g, "Меняют всё, где выбран «цвет темы»", ix, at + 12, Draw.DIM);
        at += 32;
        int tw = (iw - 10 * 2) / 3;
        for (int i = 0; i < Config.THEMES.size(); i++) {
            Config.Theme t = Config.THEMES.get(i);
            int cx = ix + i % 3 * (tw + 10), cy = at + i / 3 * 40;
            boolean on = Config.accent == t.accent() && Config.accent2 == t.accent2();
            Draw.round(g, cx, cy, tw, 32, 8, on ? Draw.alpha(t.accent(), 0.28f) : over(cx, cy, tw, 32) ? HOVER : SOFT);
            Draw.round(g, cx + 10, cy + 9, 14, 14, 7, Draw.alpha(t.accent(), 1));
            Draw.round(g, cx + 19, cy + 9, 14, 14, 7, Draw.alpha(t.accent2(), 1));
            Draw.text(g, t.name(), cx + 42, cy + 12, Draw.INK);
            zone(cx, cy, tw, 32, () -> {
                click();
                Config.setTheme(t);
            });
        }
        at += 88;
        Draw.text(g, "Правая кнопка по строке сразу включает визуал. Зажатый Alt прячет меню.", ix, at, Draw.alpha(Draw.DIM, 0.8f));
    }

    // ------------------------------------------------------------ прокрутка

    private float scroll(String id, int content, int view) {
        float max = Math.max(0, content - view), to = Math.clamp(SCROLL.getOrDefault(id, 0f), 0, max);
        SCROLL.put(id, to);
        return ease("scroll." + id, to, 22);
    }

    private void bar(GuiGraphics g, int x, int y, int view, int content, String id) {
        if (content <= view) return;
        int h = Math.max(20, view * view / content);
        float k = anim.getOrDefault("scroll." + id, 0f) / (content - view);
        Draw.round(g, x, y + Math.round((view - h) * Math.clamp(k, 0, 1)), 2, h, 1, 0x50FFFFFF);
    }

    // ------------------------------------------------------------ ввод

    @Override
    public boolean mouseClicked(MouseButtonEvent e, boolean twice) {
        double px = e.x() / scale, py = e.y() / scale;
        typing = false;
        wasBinding = binding;
        binding = false;
        for (int i = zones.size() - 1; i >= 0; i--) {
            Zone z = zones.get(i);
            if (z.button != e.button() || !z.has(px, py)) continue;
            if (z.drag) held = z;
            z.act.accept(px);
            return true;
        }
        return super.mouseClicked(e, twice);
    }

    @Override
    public boolean mouseDragged(MouseButtonEvent e, double dx, double dy) {
        if (held == null) return false;
        held.act.accept(e.x() / scale);
        return true;
    }

    @Override
    public boolean mouseReleased(MouseButtonEvent e) {
        held = null;
        return super.mouseReleased(e);
    }

    @Override
    public boolean mouseScrolled(double x, double y, double dx, double dy) {
        double px = x / scale - left;
        if (px < RAIL) return false;
        SCROLL.merge(px < RAIL + LIST ? "list" : "pane", (float) (-dy * 30), Float::sum);
        return true;
    }

    @Override
    public boolean keyPressed(KeyEvent e) {
        int k = e.key();
        if (binding) {
            // Клавиши самого меню и приближения заняты
            if (Cove.MENU.matches(e) || Cove.ZOOM.matches(e)) return true;
            Config.module(picked).key = k == GLFW.GLFW_KEY_ESCAPE || k == GLFW.GLFW_KEY_BACKSPACE || k == GLFW.GLFW_KEY_DELETE || k < 0 ? -1 : k;
            binding = false;
            Config.saveSoon();
            return true;
        }
        if (typing) {
            if (k == GLFW.GLFW_KEY_BACKSPACE) {
                if (!search.isEmpty()) search = search.substring(0, search.length() - 1);
                found();
                return true;
            }
            if (k == GLFW.GLFW_KEY_ESCAPE || k == GLFW.GLFW_KEY_ENTER) {
                typing = false;
                if (k == GLFW.GLFW_KEY_ESCAPE) search = "";
                return true;
            }
            return true;
        }
        if (Cove.MENU.matches(e)) {
            onClose();
            return true;
        }
        return super.keyPressed(e);
    }

    /** После поиска справа открыт визуал из найденных, а не прежний. */
    private void found() {
        List<Config.Module> all = shown();
        if (!all.isEmpty() && all.stream().noneMatch(m -> m.id.equals(picked))) pick(all.getFirst());
    }

    @Override
    public boolean charTyped(CharacterEvent e) {
        if (!typing || !e.isAllowedChatCharacter()) return false;
        if (search.length() < 24) search += e.codepointAsString();
        SCROLL.remove("list");
        found();
        return true;
    }

    @Override
    public void onClose() {
        Config.save();
        super.onClose();
    }
}
