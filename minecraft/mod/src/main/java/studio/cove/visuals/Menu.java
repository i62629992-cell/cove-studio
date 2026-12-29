package studio.cove.visuals;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.input.CharacterEvent;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import org.lwjgl.glfw.GLFW;

/**
 * Меню визуалов: окно, разделы слева и страница справа.
 * Размер не зависит от «масштаба интерфейса» игры. Мир за меню не размыт: видно, что меняется.
 */
final class Menu extends Ui {
    static final int W = 700, H = 420, RAIL = 148;
    private static final int TAB = 26, STEP = 28;
    // Последнее открытое место сохраняется, пока игра запущена
    private static String page = "home";

    private final Catalog catalog = new Catalog(this);
    private final Home home = new Home(this);
    private final Looks looks = new Looks(this);
    private final Songs songs = new Songs(this);
    private float open, peek;
    private int left, top;

    Menu() {
        super("Cove Visuals");
    }

    Songs songs() {
        return songs;
    }

    static String page() {
        return page;
    }

    @Override
    public void renderBackground(GuiGraphics g, int x, int y, float t) {
        float k = open * (1 - peek);
        g.fillGradient(0, 0, width, height, Draw.alpha(0x050A16, 0.3f * k), Draw.alpha(0x050A16, 0.5f * k));
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float t) {
        begin(mouseX, mouseY, W, H);
        left = Math.round((width / scale - W) / 2);
        top = Math.round((height / scale - H) / 2);
        open += (1 - open) * (1 - (float) Math.exp(-15 * dt));
        // Пока зажат Alt, меню исчезает и видно игру
        boolean hide = minecraft.hasAltDown() && !catalog.typing && !catalog.binding;
        peek += ((hide ? 1 : 0) - peek) * (1 - (float) Math.exp(-18 * dt));
        if (peek > 0.05f) {
            Draw.fade = peek;
            String s = "Отпустите Alt, чтобы вернуться в меню";
            int w = Draw.width(s) + 24;
            Draw.round(g, (width - w) / 2, height - 78, w, 20, 7, Draw.PANEL);
            Draw.center(g, s, width / 2, height - 72, Draw.INK);
            Draw.fade = 1;
        }
        if (peek < 0.95f) {
            Draw.fade = open * (1 - peek);
            float grow = spring("grow", 1, 260, 0.35f) - 0.03f * peek;
            g.pose().pushMatrix();
            g.pose().translate(width / 2f, height / 2f + 10 * (1 - open));
            g.pose().scale(grow);
            g.pose().translate(-width / 2f, -height / 2f);
            g.pose().scale(scale);
            window(g);
            end(g);
            g.pose().popMatrix();
            Draw.fade = 1;
        }
        if (peek > 0.5f) deaf();
        Hud.notices(g);
    }

    @Override
    protected void init() {
        if (open == 0) start("grow", 0.93f);
    }

    private void window(GuiGraphics g) {
        Draw.shadow(g, left, top + 8, W, H, 0.8f);
        Draw.round(g, left - 1, top - 1, W + 2, H + 2, 15, Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.5f), 0.26f));
        Draw.round(g, left, top, W, H, 14, BACK);
        light(g, left + 30, top, 250, Draw.alpha(Config.accent, 0.2f));
        light(g, left + W - 40, top + H + 20, 300, Draw.alpha(Draw.mix(Config.accent, Config.accent2, 0.4f), 0.05f));
        rail(g, left, top);
        Draw.fall(g, left + RAIL, top + 8, 1, H / 2 - 8, 0x00FFFFFF, 0x1CFFFFFF);
        Draw.fall(g, left + RAIL, top + H / 2, 1, H / 2 - 8, 0x1CFFFFFF, 0x00FFFFFF);
        int x = left + RAIL + 1, w = W - RAIL - 1;
        // Новая страница проявляется и чуть подъезжает снизу
        float k = ease("page", 1, 13), was = Draw.fade;
        Draw.fade = was * k;
        g.enableScissor(x, top, left + W, top + H);
        g.pose().pushMatrix();
        g.pose().translate(0, (1 - k) * 12);
        if (list()) catalog.draw(g, x, top, w, H);
        else if (page.equals("home")) home.draw(g, x, top, w, H);
        else if (page.equals("looks")) looks.draw(g, x, top, w);
        else songs.draw(g, x, top, w, H);
        g.pose().popMatrix();
        g.disableScissor();
        Draw.fade = was;
    }

    /** Открыт список визуалов: раздел или поиск. */
    private boolean list() {
        return !catalog.search.isEmpty() || !page.equals("home") && !page.equals("looks") && !page.equals("music");
    }

    /** Сияние внутри окна. Углы окна круглые, поэтому крайние строки обрезаются по дуге. */
    private void light(GuiGraphics g, int cx, int cy, int r, int color) {
        int y1 = Math.max(top, cy - r), y2 = Math.min(top + H, cy + r);
        for (int y = y1; y < y2; ) {
            int edge = Math.min(y - top, top + H - 1 - y), n = edge < 14 ? 1 : Math.min(y2, top + H - 14) - y;
            int in = edge < 14 ? (int) Math.ceil(14 - Math.sqrt(196 - (13.5 - edge) * (13.5 - edge))) : 0;
            int x1 = Math.max(left + in, cx - r), x2 = Math.min(left + W - in, cx + r);
            g.blit(net.minecraft.client.renderer.RenderPipelines.GUI_TEXTURED, Draw.LIGHT, x1, y, x1 - (cx - r), y - (cy - r), x2 - x1, n, x2 - x1, n, r * 2, r * 2, Draw.soft(color, Draw.fade));
            y += n;
        }
    }

    // ------------------------------------------------------------ разделы

    private void rail(GuiGraphics g, int x, int y) {
        Draw.glow(g, x + 27, y + 27, 26, Draw.alpha(Config.accent, 0.35f));
        Draw.grad(g, x + 14, y + 14, 26, 26, 8, Draw.alpha(Config.accent, 1), Draw.alpha(Draw.mix(Config.accent, Config.accent2, 0.55f), 1));
        Draw.logo(g, x + 17, y + 17, 20, Draw.inkOn(Config.accent));
        Draw.big(g, "Cove", x + 48, y + 17, 13, Draw.INK);
        Draw.tiny(g, "Visuals 1.21.11", x + 48, y + 31.5f, Draw.DIM);
        int at = y + 54, now = at;
        String[] ids = tabs();
        for (int i = 0; i < ids.length; i++) {
            if (ids[i].equals(page)) now = at - y;
            at += STEP + (gap(i) ? 9 : 0);
        }
        // Подсветка одна и переезжает между разделами. Во время поиска раздел не выбран
        float hy = glide("tab", now), seen = ease("tab.seen", catalog.search.isEmpty() ? 1 : 0, 16);
        g.pose().pushMatrix();
        g.pose().translate(0, y + hy);
        Draw.grad(g, x + 8, 0, RAIL - 16, TAB, 8, Draw.alpha(Config.accent, 0.34f * seen), Draw.alpha(Config.accent, 0.1f * seen));
        Draw.outline(g, x + 8, 0, RAIL - 16, TAB, 8, Draw.alpha(Config.accent, 0.4f * seen));
        g.pose().popMatrix();
        at = y + 54;
        for (int i = 0; i < ids.length; i++) {
            tab(g, x + 8, at, ids[i], seen * Math.max(0, 1 - Math.abs(at - y - hy) / STEP));
            at += STEP + (gap(i) ? 9 : 0);
        }
        int by = y + H - 12 - 26, cy = by - 8 - 46, w = RAIL - 24;
        card(g, x + 12, cy, w, 46, 8, 0);
        Draw.icon(g, "clock", x + 20, cy + 6, 11, Draw.alpha(Config.accent, 1));
        Draw.text(g, Playtime.session(), x + 35, cy + 8, Draw.INK);
        Draw.tiny(g, "Сегодня " + Playtime.today(), x + 21, cy + 21.5f, Draw.DIM);
        Draw.tiny(g, "Всего " + Playtime.total(), x + 21, cy + 32.5f, Draw.DIM);
        button(g, "layout", "Расположение", x + 12, by, w, 26, () -> {
            Config.save();
            minecraft.setScreen(new Editor());
        });
    }

    private static String[] tabs() {
        String[] r = new String[Config.CATEGORIES.size() + 3];
        r[0] = "home";
        for (int i = 0; i < Config.CATEGORIES.size(); i++) r[i + 1] = Config.CATEGORIES.get(i).id();
        r[r.length - 2] = "looks";
        r[r.length - 1] = "music";
        return r;
    }

    /** После этих разделов отступ больше. */
    private static boolean gap(int i) {
        return i == 0 || i == Config.CATEGORIES.size();
    }

    private void tab(GuiGraphics g, int x, int y, String id, float k) {
        int w = RAIL - 16, on = 0, all = 0;
        String name = id.equals("home") ? "Главная" : id.equals("looks") ? "Наборы и цвета" : "Музыка";
        for (Config.Category c : Config.CATEGORIES) if (c.id().equals(id)) name = c.name();
        for (Config.Module m : Config.MODULES.values()) if (m.cat.equals(id)) {
            all++;
            if (m.on) on++;
        }
        float hot = hot("tab." + id, x, y, w, TAB);
        Draw.round(g, x, y, w, TAB, 8, Draw.alpha(0xFFFFFF, 0.07f * hot * (1 - k)));
        Draw.icon(g, id, x + 9, y + 7, 12, Draw.mix(Draw.mix(Draw.DIM, Draw.INK, hot * 0.6f), Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.35f), 1), k));
        Draw.text(g, name, x + 28, y + 9, Draw.mix(Draw.DIM, Draw.INK, Math.max(k, hot * 0.7f)));
        if (all > 0) Draw.tiny(g, on + "/" + all, x + w - 9 - Draw.tinyWidth(on + "/" + all), y + 9.8f, Draw.alpha(Draw.DIM, 0.75f));
        else if (id.equals("music") && Music.playing()) equalizer(g, x + w - 24, y + 7, 14, 11, 4, Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.2f), 1));
        zone(x, y, w, TAB, () -> {
            click();
            go(id);
        });
    }

    /** Открывает раздел. */
    void go(String id) {
        if (!id.equals(page) || !catalog.search.isEmpty()) start("page", 0);
        page = id;
        catalog.search = "";
        catalog.typing = false;
        top("list");
        forget("row");
        for (Config.Module m : Config.MODULES.values()) if (m.cat.equals(id)) {
            catalog.pick(m);
            forget("pane");
            break;
        }
    }

    /** Открывает настройки одного визуала. */
    void show(Config.Module m) {
        go(m.cat);
        catalog.pick(m);
        forget("pane");
    }

    void flip(Config.Module m) {
        click();
        m.on = !m.on;
        Config.saveSoon();
    }

    // ------------------------------------------------------------ ввод

    @Override
    public boolean mouseClicked(MouseButtonEvent e, boolean twice) {
        catalog.pressed();
        return super.mouseClicked(e, twice);
    }

    @Override
    public boolean mouseScrolled(double x, double y, double dx, double dy) {
        double px = x / scale - left;
        if (px < RAIL) return false;
        push(!list() ? page : px < RAIL + Catalog.LIST ? "list" : "pane", dy);
        return true;
    }

    @Override
    public boolean keyPressed(KeyEvent e) {
        if (catalog.key(e)) return true;
        if (Cove.MENU.matches(e)) {
            onClose();
            return true;
        }
        if (e.key() == GLFW.GLFW_KEY_F && e.hasControlDown()) {
            if (!list()) go(Config.CATEGORIES.getFirst().id());
            catalog.typing = true;
            return true;
        }
        return super.keyPressed(e);
    }

    @Override
    public boolean charTyped(CharacterEvent e) {
        return catalog.type(e);
    }

    @Override
    public void onClose() {
        Config.save();
        super.onClose();
    }
}
