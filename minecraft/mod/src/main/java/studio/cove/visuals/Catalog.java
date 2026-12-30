package studio.cove.visuals;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.input.CharacterEvent;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.util.FormattedCharSequence;
import org.lwjgl.glfw.GLFW;

/** Страница раздела: слева список визуалов с поиском, справа настройки выбранного. */
final class Catalog {
    static final int LIST = 246;
    private static final int PAD = 12, ROW = 36, STEP = 38;
    private static String picked = "hitboxes";

    private final Menu ui;
    private final Controls controls;
    /** Высота плашек с настройками с прошлого кадра: фон рисуется раньше содержимого. */
    private final Map<String, Integer> tall = new HashMap<>();
    String search = "";
    boolean typing, binding;
    private boolean wasBinding;
    private int paneHeight;

    Catalog(Menu ui) {
        this.ui = ui;
        controls = new Controls(ui);
    }

    static String picked() {
        return picked;
    }

    void pick(Config.Module m) {
        if (!picked.equals(m.id)) ui.start("pane", 0);
        picked = m.id;
        binding = false;
        ui.top("pane");
    }

    void draw(GuiGraphics g, int x, int y, int w, int h) {
        list(g, x, y, h);
        Draw.fill(g, x + LIST, y + 14, 1, h - 28, Ui.LINE);
        // При смене визуала правая часть коротко въезжает сбоку
        float k = ui.ease("pane", 1, 15), was = Draw.fade;
        Draw.fade = was * k;
        g.pose().pushMatrix();
        g.pose().translate((1 - k) * 10, 0);
        pane(g, x + LIST + 1, y, w - LIST - 1, h);
        g.pose().popMatrix();
        Draw.fade = was;
    }

    // ------------------------------------------------------------ список

    private List<Config.Module> shown() {
        List<Config.Module> r = new ArrayList<>();
        String q = search.toLowerCase(Locale.ROOT).strip();
        for (Config.Module m : Config.MODULES.values()) {
            if (q.isEmpty() ? m.cat.equals(Menu.page()) : (m.name + " " + m.desc).toLowerCase(Locale.ROOT).contains(q)) r.add(m);
        }
        return r;
    }

    private void list(GuiGraphics g, int x, int y, int h) {
        int fx = x + PAD, fw = LIST - PAD * 2;
        float hot = ui.hot("search", fx, y + PAD, fw, 24), on = ui.ease("typing", typing ? 1 : 0, 16);
        Draw.round(g, fx, y + PAD, fw, 24, 8, Draw.mix(0x10FFFFFF, 0x1CFFFFFF, Math.max(hot, on)));
        Draw.outline(g, fx, y + PAD, fw, 24, 8, Draw.mix(0x18FFFFFF, Draw.alpha(Config.accent, 0.8f), on));
        Draw.icon(g, "search", fx + 8, y + PAD + 7, 10, Draw.mix(Draw.DIM, Draw.alpha(Config.accent, 1), on));
        if (search.isEmpty() && !typing) Draw.text(g, "Поиск", fx + 24, y + PAD + 8, Draw.DIM);
        else Draw.text(g, search, fx + 24, y + PAD + 8, Draw.INK);
        if (typing) Draw.fill(g, fx + 25 + Draw.width(search), y + PAD + 6, 1, 12, Draw.alpha(Config.accent, Cove.now() / 500 % 2 == 0 ? 1 : 0.15f));
        ui.zone(fx, y + PAD, fw, 24, () -> typing = true);
        if (!search.isEmpty()) {
            Draw.icon(g, "close", fx + fw - 19, y + PAD + 6, 12, ui.over(fx + fw - 24, y + PAD, 24, 24) ? Draw.INK : Draw.DIM);
            ui.zone(fx + fw - 24, y + PAD, 24, 24, () -> {
                search = "";
                typing = false;
                ui.top("list");
            });
        }
        List<Config.Module> all = shown();
        int from = y + PAD + 32, view = h - PAD - 32 - 8, rx = fx - 4, rw = fw + 8;
        boolean gpu = Menu.page().equals("perf") && search.isEmpty();
        int content = all.size() * STEP - 2 + (gpu ? 78 : 0) + 4;
        float at = ui.scroll("list", content, view);
        ui.clip(g, x, from, LIST, view);
        if (all.isEmpty()) {
            Draw.icon(g, "search", x + LIST / 2 - 9, from + 44, 18, 0x60FFFFFF);
            Draw.center(g, "Ничего не нашлось", x + LIST / 2, from + 72, Draw.DIM);
        }
        g.pose().pushMatrix();
        // Дробную часть прокрутки двигает сама картинка: список едет без рывков
        int whole = (int) Math.floor(at);
        g.pose().translate(0, whole - at);
        int now = -1;
        for (int i = 0; i < all.size(); i++) if (all.get(i).id.equals(picked)) now = i;
        if (now >= 0) {
            float hy = ui.glide("row", now * STEP);
            g.pose().pushMatrix();
            g.pose().translate(0, from - whole + hy);
            Draw.grad(g, rx, 0, rw, ROW, 9, Draw.alpha(Config.accent, 0.2f), Draw.alpha(Config.accent, 0.07f));
            Draw.outline(g, rx, 0, rw, ROW, 9, Draw.alpha(Config.accent, 0.45f));
            g.pose().popMatrix();
        }
        for (int i = 0; i < all.size(); i++) {
            int ry = from - whole + i * STEP;
            if (ry + ROW > from && ry < from + view) row(g, all.get(i), rx, ry, rw, i == now);
        }
        if (gpu) gpu(g, fx, from - whole + all.size() * STEP + 4, fw);
        g.pose().popMatrix();
        ui.unclip(g);
        ui.edges(g, "list", x, from, LIST - 8, view);
        ui.bar(g, x + LIST - 5, from, view, content, "list");
    }

    private void row(GuiGraphics g, Config.Module m, int x, int y, int w, boolean now) {
        float hot = ui.hot("row." + m.id, x, y, w, ROW), on = ui.ease("rowon." + m.id, m.on ? 1 : 0, 16);
        if (!now) Draw.round(g, x, y, w, ROW, 9, Draw.alpha(0xFFFFFF, 0.06f * hot));
        int tx = x + 11;
        if (!search.isEmpty()) {
            Draw.icon(g, m.cat, tx, y + 12, 12, Draw.mix(Draw.DIM, Draw.alpha(Config.accent, 1), on));
            tx += 20;
        }
        Draw.text(g, m.name, tx, y + 8, Draw.mix(0xFFB9C5DC, Draw.INK, Math.max(on, hot * 0.6f)));
        if (m.key >= 0) {
            String k = key(m.key);
            int kx = tx + Draw.width(m.name) + 7, kw = Draw.tinyWidth(k) + 8;
            if (kx + kw < x + w - 58) {
                Draw.round(g, kx, y + 6, kw, 12, 4, Draw.alpha(Config.accent, 0.25f));
                Draw.tiny(g, k, kx + 4, y + 8.6f, Draw.INK);
            }
        }
        Draw.tiny(g, Draw.fit(m.desc, Math.round((x + w - 60 - tx) / 0.8f)), tx, y + 21.5f, Draw.DIM);
        toggle(g, m, x + w - 38, y + 10, "list.");
        ui.zone(x, y, w, ROW, () -> {
            ui.click();
            pick(m);
        });
        ui.zone(x, y, w, ROW, 1, (px, py) -> ui.flip(m), false);
        ui.zone(x + w - 42, y, 42, ROW, () -> ui.flip(m));
        // Звезда видна у избранных, у остальных появляется под мышью
        star(g, m, x + w - 56, y + 11, hot);
    }

    void toggle(GuiGraphics g, Config.Module m, int x, int y, String where) {
        ui.toggle(g, where + m.id, x, y, m.on);
    }

    private void star(GuiGraphics g, Config.Module m, int x, int y, float seen) {
        boolean pin = Extra.PINS.contains(m.id), over = ui.over(x - 3, y - 3, 19, 20);
        float k = ui.spring("star." + m.id, pin ? 1 : 0, 500, 0.7f), a = Math.max(seen, Math.clamp(k, 0, 1));
        if (a > 0.02f) {
            float size = 1 + 0.25f * (float) Math.sin(Math.PI * Math.clamp(k, 0, 1));
            int c = pin ? Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.25f), a) : Draw.alpha(over ? Draw.INK : Draw.DIM, a * (over ? 1 : 0.7f));
            g.pose().pushMatrix();
            g.pose().translate(x + 6.5f, y + 7);
            g.pose().scale(size);
            Draw.icon(g, pin ? "starred" : "star", -6, -6, 12, c);
            g.pose().popMatrix();
        }
        ui.zone(x - 3, y - 3, 18, 20, () -> {
            ui.click();
            Extra.pin(m.id);
        });
        if (over) ui.tip(pin ? "Убрать с главной" : "Добавить на главную", 0.35f);
    }

    /** На какой видеокарте идёт игра. На ноутбуках её часто запускают на слабой встроенной. */
    private void gpu(GuiGraphics g, int x, int y, int w) {
        String name = com.mojang.blaze3d.systems.RenderSystem.getDevice().getRenderer().replaceAll("(?i)\\s*(/PCIe.*|\\(.*|Laptop GPU.*|Direct3D.*)", "").strip();
        boolean weak = name.matches("(?i).*(intel|uhd|iris).*") && !name.matches("(?i).*arc.*");
        List<FormattedCharSequence> text = Draw.wrap(weak ? "Это встроенная видеокарта. Если в ноутбуке есть вторая, включите «Мощная видеокарта» в настройках лаунчера." : "Игра идёт на этой видеокарте.", w - 20);
        int h = 32 + text.size() * 11;
        if (weak) {
            Draw.round(g, x, y, w, h, 8, 0x26FFB454);
            Draw.outline(g, x, y, w, h, 8, 0x60FFB454);
        } else {
            ui.card(g, x, y, w, h, 8, 0);
        }
        Draw.icon(g, "perf", x + 9, y + 9, 11, weak ? 0xFFFFB454 : Draw.alpha(Config.accent, 1));
        Draw.text(g, Draw.fit(name, w - 34), x + 25, y + 10, Draw.INK);
        for (int i = 0; i < text.size(); i++) Draw.line(g, text.get(i), x + 10, y + 25 + i * 11, Draw.DIM);
    }

    // ------------------------------------------------------------ настройки выбранного

    private void pane(GuiGraphics g, int x, int y, int w, int h) {
        Config.Module m = Config.module(picked);
        int from = y + PAD, view = h - PAD * 2, ix = x + 14, iw = w - 28;
        float scrolled = ui.scroll("pane", paneHeight, view);
        int whole = (int) Math.floor(scrolled), start = from - whole, at = start;
        ui.clip(g, x, from - 6, w, view + 10);
        g.pose().pushMatrix();
        g.pose().translate(0, whole - scrolled);
        float on = ui.ease("pane.on." + m.id, m.on ? 1 : 0, 14);
        Draw.grad(g, ix, at, 28, 28, 8, Draw.mix(0x1CFFFFFF, Draw.alpha(Config.accent, 0.42f), on), Draw.mix(0x12FFFFFF, Draw.alpha(Config.accent, 0.16f), on));
        Draw.outline(g, ix, at, 28, 28, 8, Draw.mix(0x20FFFFFF, Draw.alpha(Config.accent, 0.5f), on));
        Draw.icon(g, m.cat, ix + 7, at + 7, 14, Draw.mix(Draw.DIM, Draw.INK, on));
        Draw.bigFit(g, m.name, ix + 38, at + 9.5f, 13.5f, iw - 38 - 54, Draw.INK);
        toggle(g, m, ix + iw - 28, at + 6, "pane.");
        ui.zone(ix + iw - 34, at, 38, 28, () -> ui.flip(m));
        star(g, m, ix + iw - 49, at + 7, 1);
        at += 38;
        for (FormattedCharSequence s : Draw.wrap(m.desc, iw)) {
            Draw.line(g, s, ix, at, Draw.DIM);
            at += 12;
        }
        at += 8;
        ui.card(g, ix, at, iw, 30, 9, 0);
        keyRow(g, m, ix + 10, at, iw - 20);
        at += 38;
        if (m.id.equals("zoom")) at = note(g, "Приближение держится, пока нажата клавиша из настроек управления (по умолчанию C). Колёсико меняет силу.", ix, at, iw);
        if (m.act) at = note(g, "Одно нажатие, один свап. На некоторых серверах свап клавишей запрещён правилами, проверьте их.", ix, at, iw);
        if (!m.settings.isEmpty()) {
            int top = at, box = tall.getOrDefault(m.id, 0);
            if (box > 0) ui.card(g, ix, top, iw, box, 9, 0);
            boolean first = true;
            at += 2;
            for (Config.Setting s : m.settings.values()) {
                if (!first) Draw.fill(g, ix + 10, at, iw - 20, 1, 0x0EFFFFFF);
                first = false;
                at = controls.draw(g, m, s, ix + 10, at, iw - 20) + 2;
            }
            tall.put(m.id, at - top + 2);
            at += 10;
            float hot = ui.hot("reset", ix, at, iw, 22);
            Draw.round(g, ix, at, iw, 22, 8, Draw.alpha(0xFFFFFF, 0.04f + 0.06f * hot));
            Draw.center(g, "Сбросить настройки", ix + iw / 2, at + 7, Draw.mix(Draw.DIM, Draw.INK, hot));
            ui.zone(ix, at, iw, 22, () -> {
                ui.click();
                for (Config.Setting s : m.settings.values()) s.reset();
                Config.saveSoon();
            });
            at += 30;
        }
        if (m.hud) at = note(g, "Место и размер меняются в «Расположении».", ix, at, iw);
        paneHeight = at - start - 6;
        g.pose().popMatrix();
        ui.unclip(g);
        ui.edges(g, "pane", x + 2, from - 6, w - 10, view + 10);
        ui.bar(g, x + w - 6, from, view, paneHeight, "pane");
    }

    private void keyRow(GuiGraphics g, Config.Module m, int x, int y, int w) {
        String key = binding ? "нажмите клавишу…" : m.key < 0 ? "не назначена" : key(m.key);
        int kw = Draw.width(key) + 16, kx = x + w - kw + 4;
        Controls.name(g, m.id.equals("zoom") ? "Включать визуал" : m.act ? "Клавиша свапа" : "Клавиша", x, y + 11, w - kw - 8);
        float hot = ui.hot("key", kx, y + 5, kw, 20), k = ui.ease("binding", binding ? 1 : 0, 18);
        Draw.round(g, kx, y + 5, kw, 20, 7, Draw.mix(Draw.mix(0x14FFFFFF, 0x28FFFFFF, hot), Draw.alpha(Config.accent, 0.35f), k));
        if (k > 0.02f) Draw.outline(g, kx, y + 5, kw, 20, 7, Draw.alpha(Config.accent, k * (0.6f + 0.4f * (float) Math.sin(Cove.now() / 160.0))));
        Draw.center(g, key, kx + kw / 2, y + 11, m.key < 0 && !binding ? 0xFFC3CEE4 : Draw.INK);
        ui.zone(kx, y + 5, kw, 20, () -> {
            ui.click();
            binding = !wasBinding;
        });
    }

    private static int note(GuiGraphics g, String s, int x, int y, int w) {
        for (FormattedCharSequence l : Draw.wrap(s, w)) {
            Draw.line(g, l, x, y, Draw.alpha(Draw.DIM, 0.85f));
            y += 11;
        }
        return y + 8;
    }

    static String key(int code) {
        return InputConstants.Type.KEYSYM.getOrCreate(code).getDisplayName().getString();
    }

    // ------------------------------------------------------------ ввод

    /** Любое нажатие мыши заканчивает поиск и ожидание клавиши. */
    void pressed() {
        typing = false;
        wasBinding = binding;
        binding = false;
    }

    boolean key(KeyEvent e) {
        int k = e.key();
        if (binding) {
            // Клавиши самого меню и приближения заняты
            if (Cove.MENU.matches(e) || Cove.ZOOM.matches(e)) return true;
            Config.module(picked).key = k == GLFW.GLFW_KEY_ESCAPE || k == GLFW.GLFW_KEY_BACKSPACE || k == GLFW.GLFW_KEY_DELETE || k < 0 ? -1 : k;
            binding = false;
            Config.saveSoon();
            return true;
        }
        if (!typing) return false;
        if (k == GLFW.GLFW_KEY_BACKSPACE) {
            if (!search.isEmpty()) search = search.substring(0, search.offsetByCodePoints(search.length(), -1));
            found();
        } else if (k == GLFW.GLFW_KEY_ESCAPE || k == GLFW.GLFW_KEY_ENTER) {
            typing = false;
            if (k == GLFW.GLFW_KEY_ESCAPE) search = "";
        }
        return true;
    }

    boolean type(CharacterEvent e) {
        if (!typing || !e.isAllowedChatCharacter()) return false;
        if (search.length() < 24) search += e.codepointAsString();
        ui.top("list");
        found();
        return true;
    }

    /** После поиска справа открыт визуал из найденных, а не прежний. */
    private void found() {
        List<Config.Module> all = shown();
        if (!all.isEmpty() && all.stream().noneMatch(m -> m.id.equals(picked))) pick(all.getFirst());
        ui.forget("row");
    }
}
