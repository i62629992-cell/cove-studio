package studio.cove.visuals;

import com.mojang.blaze3d.platform.cursor.CursorTypes;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.Mth;

/** Основа меню: свой размер, нажатия, плавные движения и прокрутка. Всё движение считается по времени, а не по кадрам. */
abstract class Ui extends Screen {
    static final int BACK = 0xFF0A1122, LINE = 0x14FFFFFF, SOFT = 0x10FFFFFF, HOVER = 0x1CFFFFFF, EDGE = 0x18FFFFFF;

    interface Act {
        void at(double x, double y);
    }

    private record Zone(int x, int y, int w, int h, int button, Act act, boolean drag) {
        boolean has(double px, double py) {
            return px >= x && px < x + w && py >= y && py < y + h;
        }
    }

    /** Прокрутка: колёсико даёт толчок, дальше список едет сам и плавно останавливается. */
    private static final class Scroll {
        float at, speed;
        int max;
    }

    private static final Map<String, Scroll> SCROLL = new HashMap<>();
    private final Map<String, float[]> anim = new HashMap<>();
    private final List<Zone> zones = new ArrayList<>();
    private Zone held;
    double mx, my;
    float scale = 1, dt;
    private int clipTop = Integer.MIN_VALUE, clipBottom = Integer.MAX_VALUE;
    private String tip = "", tipWas = "";
    private float tipAge, tipWait;
    private long last = System.nanoTime();

    Ui(String title) {
        super(Component.literal(title));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    /** Начало кадра: время, размер и место мыши. */
    void begin(int mouseX, int mouseY, int w, int h) {
        long now = System.nanoTime();
        dt = Math.min(0.1f, (now - last) / 1e9f);
        last = now;
        // Сколько настоящих пикселей в одной единице меню. Шаг в четверть сохраняет буквы ровными
        float real = Math.min(minecraft.getWindow().getWidth() / (w + 60f), minecraft.getWindow().getHeight() / (h + 50f));
        real = real >= 1 ? (float) Math.floor(real * 4) / 4 : real;
        scale = real / (float) minecraft.getWindow().getGuiScale();
        mx = mouseX / scale;
        my = mouseY / scale;
        zones.clear();
        tip = "";
        clipTop = Integer.MIN_VALUE;
        clipBottom = Integer.MAX_VALUE;
    }

    /** Конец кадра: указатель мыши и подсказка у кнопок без подписи. */
    void end(GuiGraphics g) {
        for (Zone z : zones) if (z.button == 0 && z.has(mx, my)) {
            g.requestCursor(CursorTypes.POINTING_HAND);
            break;
        }
        tipAge = !tip.isEmpty() && tip.equals(tipWas) ? tipAge + dt : 0;
        tipWas = tip;
        float k = Math.clamp((tipAge - tipWait) * 8, 0, 1);
        if (k <= 0) return;
        int w = Draw.width(tip) + 14, x = (int) Math.clamp(mx - w / 2f, 4, Math.max(4, width / scale - w - 4)), y = (int) my - 24;
        float was = Draw.fade;
        Draw.fade = was * k;
        Draw.round(g, x, y, w, 17, 6, 0xF21B2640);
        Draw.outline(g, x, y, w, 17, 6, 0x30FFFFFF);
        Draw.text(g, tip, x + 7, y + 5, Draw.INK);
        Draw.fade = was;
    }

    /** Подсказка у мыши, если та стоит на месте дольше wait секунд. */
    void tip(String s, float wait) {
        tip = s;
        tipWait = wait;
    }

    // ------------------------------------------------------------ движение

    private float[] state(String key, float to) {
        return anim.computeIfAbsent(key, k -> new float[] {to, 0});
    }

    /** Плавно подводит значение к цели. Чем больше speed, тем быстрее. */
    float ease(String key, float to, float speed) {
        float[] v = state(key, to);
        v[0] += (to - v[0]) * (1 - (float) Math.exp(-speed * dt));
        if (Math.abs(to - v[0]) < 0.0005f) v[0] = to;
        return v[0];
    }

    /** Пружина: чуть проскакивает цель и возвращается. bounce от 0 (без отскока) до 1. */
    float spring(String key, float to, float power, float bounce) {
        float[] v = state(key, to);
        float damp = 2 * (float) Math.sqrt(power) * (1 - 0.55f * bounce);
        int n = Math.max(1, Mth.ceil(dt / 0.006f));
        float h = dt / n;
        for (int i = 0; i < n; i++) {
            v[1] += ((to - v[0]) * power - v[1] * damp) * h;
            v[0] += v[1] * h;
        }
        if (Math.abs(to - v[0]) < 0.001f && Math.abs(v[1]) < 0.01f) {
            v[0] = to;
            v[1] = 0;
        }
        return v[0];
    }

    /** Скользящая подсветка: одна на весь список. */
    float glide(String key, float to) {
        return spring(key, to, 520, 0.25f);
    }

    void start(String key, float from) {
        anim.put(key, new float[] {from, 0});
    }

    void forget(String key) {
        anim.remove(key);
    }

    /** Наведение: 0 нет мыши, 1 мышь на месте. */
    float hot(String key, int x, int y, int w, int h) {
        return ease("hot." + key, over(x, y, w, h) ? 1 : 0, 16);
    }

    // ------------------------------------------------------------ нажатия

    boolean over(int x, int y, int w, int h) {
        return held == null && mx >= x && mx < x + w && my >= Math.max(y, clipTop) && my < Math.min(y + h, clipBottom);
    }

    void zone(int x, int y, int w, int h, Runnable act) {
        zone(x, y, w, h, 0, (px, py) -> act.run(), false);
    }

    void zone(int x, int y, int w, int h, int button, Act act, boolean drag) {
        int y1 = Math.max(y, clipTop), y2 = Math.min(y + h, clipBottom);
        if (y2 > y1) zones.add(new Zone(x, y1, w, y2 - y1, button, act, drag));
    }

    /** Меню спрятано: нажимать нечего. */
    void deaf() {
        zones.clear();
    }

    /** Тащат ли сейчас что-то в этом месте. */
    boolean dragging(int x, int y) {
        return held != null && held.x == x && held.y == y;
    }

    void click() {
        minecraft.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK.value(), 1.3f, 0.12f));
    }

    void clip(GuiGraphics g, int x, int y, int w, int h) {
        clipTop = y;
        clipBottom = y + h;
        g.enableScissor(x, y, x + w, y + h);
    }

    void unclip(GuiGraphics g) {
        g.disableScissor();
        clipTop = Integer.MIN_VALUE;
        clipBottom = Integer.MAX_VALUE;
    }

    // ------------------------------------------------------------ прокрутка

    /** Сколько прокручено. content это высота всего содержимого, view высота окна. */
    float scroll(String id, int content, int view) {
        Scroll s = SCROLL.computeIfAbsent(id, k -> new Scroll());
        s.max = Math.max(0, content - view);
        float k = 9;
        s.at += s.speed * (1 - (float) Math.exp(-k * dt)) / k;
        s.speed *= (float) Math.exp(-k * dt);
        // За краем толчок гаснет, и список возвращается
        float to = Math.clamp(s.at, 0, s.max);
        if (to != s.at) {
            s.speed *= (float) Math.exp(-24 * dt);
            s.at += (to - s.at) * (1 - (float) Math.exp(-18 * dt));
            if (Math.abs(s.at - to) < 0.3f) s.at = to;
        }
        return s.at;
    }

    /** Содержимое у верхнего и нижнего края окна мягко исчезает, если за краем есть что-то ещё. */
    void edges(GuiGraphics g, String id, int x, int y, int w, int view) {
        Scroll s = SCROLL.get(id);
        if (s == null || s.max == 0) return;
        float up = Math.clamp(s.at / 14, 0, 1), down = Math.clamp((s.max - s.at) / 14, 0, 1);
        if (up > 0.02f) Draw.fall(g, x, y, w, 14, Draw.alpha(BACK, up), Draw.alpha(BACK, 0));
        if (down > 0.02f) Draw.fall(g, x, y + view - 18, w, 18, Draw.alpha(BACK, 0), Draw.alpha(BACK, down));
    }

    void push(String id, double dy) {
        Scroll s = SCROLL.get(id);
        if (s != null && s.max > 0) s.speed += (float) (-dy * 42 * 9);
    }

    void top(String id) {
        SCROLL.remove(id);
    }

    /** Полоса прокрутки. Её можно тащить. */
    void bar(GuiGraphics g, int x, int y, int view, int content, String id) {
        Scroll s = SCROLL.get(id);
        if (s == null || content <= view) return;
        int h = Math.max(24, view * view / content);
        boolean drag = dragging(x - 4, y);
        float hot = ease("bar." + id, drag || over(x - 4, y, 10, view) ? 1 : 0, 14), at = Math.clamp(s.at / s.max, 0, 1);
        Draw.fine(g, x - hot * 0.75f, y + (view - h) * at, 2 + hot * 1.5f, h, 1.5f, Draw.alpha(0xFFFFFF, 0.2f + 0.25f * hot));
        zone(x - 4, y, 10, view, 0, (px, py) -> {
            s.at = (float) Math.clamp((py - y - h / 2.0) / (view - h), 0, 1) * s.max;
            s.speed = 0;
        }, true);
    }

    // ------------------------------------------------------------ мышь

    @Override
    public boolean mouseClicked(MouseButtonEvent e, boolean twice) {
        double px = e.x() / scale, py = e.y() / scale;
        for (int i = zones.size() - 1; i >= 0; i--) {
            Zone z = zones.get(i);
            if (z.button != e.button() || !z.has(px, py)) continue;
            if (z.drag) held = z;
            z.act.at(px, py);
            return true;
        }
        return super.mouseClicked(e, twice);
    }

    @Override
    public boolean mouseDragged(MouseButtonEvent e, double dx, double dy) {
        if (held == null) return false;
        held.act.at(e.x() / scale, e.y() / scale);
        return true;
    }

    @Override
    public boolean mouseReleased(MouseButtonEvent e) {
        held = null;
        return super.mouseReleased(e);
    }

    // ------------------------------------------------------------ общие части

    /** Плашка с тонким краем. hot от 0 до 1 подсвечивает её. */
    void card(GuiGraphics g, int x, int y, int w, int h, int r, float hot) {
        Draw.round(g, x, y, w, h, r, Draw.mix(0x0CFFFFFF, 0x1AFFFFFF, hot));
        Draw.outline(g, x, y, w, h, r, Draw.mix(0x14FFFFFF, 0x30FFFFFF, hot));
    }

    /** Кнопка со значком и подписью. */
    void button(GuiGraphics g, String icon, String name, int x, int y, int w, int h, Runnable act) {
        float hot = hot("button." + name, x, y, w, h);
        card(g, x, y, w, h, 7, hot);
        int tw = Draw.width(name) + (icon.isEmpty() ? 0 : 17), tx = x + (w - tw) / 2;
        if (!icon.isEmpty()) {
            Draw.icon(g, icon, tx, y + h / 2 - 6, 12, Draw.alpha(Config.accent, 1));
            tx += 17;
        }
        Draw.text(g, name, tx, y + h / 2 - 4, Draw.mix(0xFFD3DDF0, Draw.INK, hot));
        zone(x, y, w, h, () -> {
            click();
            act.run();
        });
    }

    /** Переключатель 28 на 16. Кружок пружинит и вытягивается на ходу. */
    void toggle(GuiGraphics g, String key, int x, int y, boolean on) {
        float k = spring("toggle." + key, on ? 1 : 0, 420, 0.5f), c = Math.clamp(k, 0, 1), long_ = 4 * (float) Math.sin(Math.PI * c);
        Draw.round(g, x, y, 28, 16, 8, Draw.mix(0x2CFFFFFF, Draw.alpha(Config.accent, 1), c));
        if (c < 1) Draw.outline(g, x, y, 28, 16, 8, Draw.alpha(0xFFFFFF, 0.12f * (1 - c)));
        Draw.fine(g, x + 2 + 12 * k - long_ * c, y + 2, 12 + long_, 12, 6, Draw.mix(0xFFC4D0E6, Draw.inkOn(Config.accent), c));
    }

    /**
     * Ползунок: y это середина дорожки, part от 0 до 1. Пока его тащат, над кружком видно значение bubble.
     * low значит, что в покое кружка не видно, как у полосы песни.
     */
    void slider(GuiGraphics g, String id, int x, int y, int w, float part, boolean low, String bubble, java.util.function.DoubleConsumer set) {
        boolean drag = dragging(x - 5, y - 8), over = over(x - 5, y - 8, w + 10, 16);
        float k = drag ? part : ease("slide." + id, part, 26), hot = ease("slide.hot." + id, drag ? 1 : over ? 0.6f : 0, 16);
        if (drag) start("slide." + id, part);
        float at = (w - 12) * Math.clamp(k, 0, 1), th = low ? 3 + hot * 1.5f : 4, size = low ? 10 * Math.min(1, hot * 2) : 12;
        Draw.fine(g, x, y - th / 2, w, th, th / 2, 0x26FFFFFF);
        g.pose().pushMatrix();
        g.pose().translate(x, y - th / 2);
        g.pose().scale(0.25f);
        Draw.grad(g, 0, 0, Math.round((low ? w * Math.clamp(k, 0, 1) : at + 6) * 4), Math.round(th * 4), Math.round(th * 2), Draw.alpha(Config.accent, 1), Draw.alpha(Draw.mix(Config.accent, Config.accent2, 0.65f), 1));
        g.pose().popMatrix();
        float cx = low ? x + w * Math.clamp(k, 0, 1) : x + at + 6;
        if (size > 1) {
            float halo = size + 8 * hot;
            Draw.fine(g, cx - halo / 2, y - halo / 2, halo, halo, halo / 2, Draw.alpha(Config.accent, 0.28f * hot));
            Draw.fine(g, cx - size / 2, y - size / 2, size, size, size / 2, 0xFFFFFFFF);
        }
        float b = bubble == null ? 0 : ease("slide.bubble." + id, drag ? 1 : 0, 20);
        if (b > 0.02f) {
            int bw = Draw.width(bubble) + 12;
            float was = Draw.fade;
            Draw.fade = was * b;
            g.pose().pushMatrix();
            g.pose().translate(cx, y - 9 + 3 * (1 - b));
            g.pose().scale(0.8f + 0.2f * b);
            Draw.round(g, -bw / 2, -16, bw, 15, 5, Draw.alpha(Config.accent, 1));
            Draw.center(g, bubble, 0, -12, Draw.inkOn(Config.accent));
            g.pose().popMatrix();
            Draw.fade = was;
        }
        zone(x - 5, y - 8, w + 10, 16, 0, (px, py) -> set.accept(Math.clamp(low ? (px - x) / w : (px - x - 6) / (w - 12), 0, 1)), true);
    }

    /** Столбики эквалайзера: берут настоящую громкость песни. */
    static void equalizer(GuiGraphics g, float x, float y, float w, float h, int n, int color) {
        equalizer(g, x, y, w, h, n, color, Music.bars());
    }

    static void equalizer(GuiGraphics g, float x, float y, float w, float h, int n, int color, float[] v) {
        float gap = w / n * 0.38f, one = (w - gap * (n - 1)) / n;
        for (int i = 0; i < n; i++) {
            float k = 0, all = 0;
            for (int j = i * Bars.COUNT / n; j < Math.max(i * Bars.COUNT / n + 1, (i + 1) * Bars.COUNT / n); j++, all++) k += v[j];
            float bar = Math.max(one, h * Math.clamp(k / all, 0, 1));
            Draw.fine(g, x + i * (one + gap), y + h - bar, one, bar, Math.min(one / 2, 2), color);
        }
    }
}
