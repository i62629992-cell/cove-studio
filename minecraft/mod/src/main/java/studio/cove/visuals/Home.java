package studio.cove.visuals;

import java.util.ArrayList;
import java.util.List;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.util.FormattedCharSequence;

/** Главная страница: набор, FPS и пинг, избранные визуалы и музыка. */
final class Home {
    private static final int HERO = 150, TILE = 46;
    private final Menu ui;

    Home(Menu ui) {
        this.ui = ui;
    }

    void draw(GuiGraphics g, int x, int y, int w, int h) {
        List<Config.Module> pins = new ArrayList<>();
        for (String id : Extra.PINS) pins.add(Config.module(id));
        int rows = Math.max(1, (pins.size() + 2) / 3), content = 16 + HERO + 40 + rows * (TILE + 8) + 8 + 68 + 16;
        float at = ui.scroll("home", content, h);
        int whole = (int) Math.floor(at), ix = x + 16, iw = w - 32, cy = y + 16 - whole;
        ui.clip(g, x, y, w, h);
        g.pose().pushMatrix();
        g.pose().translate(0, whole - at);
        hero(g, ix, cy, iw);
        cy += HERO + 18;
        Draw.big(g, "Быстрый доступ", ix, cy, 11.5f, Draw.INK);
        String hint = "Звезда в списке добавляет визуал сюда";
        Draw.tiny(g, hint, ix + iw - Draw.tinyWidth(hint), cy + 1.5f, Draw.DIM);
        cy += 22;
        if (pins.isEmpty()) {
            ui.card(g, ix, cy, iw, TILE, 9, 0);
            Draw.center(g, "Здесь будут визуалы, которые вы отметите звездой", ix + iw / 2, cy + TILE / 2 - 4, Draw.DIM);
        }
        int tw = (iw - 16) / 3;
        for (int i = 0; i < pins.size(); i++) tile(g, pins.get(i), ix + i % 3 * (tw + 8), cy + i / 3 * (TILE + 8), i % 3 == 2 ? iw - 2 * (tw + 8) : tw);
        cy += rows * (TILE + 8) + 8;
        player(g, ix, cy, iw);
        g.pose().popMatrix();
        ui.unclip(g);
        ui.edges(g, "home", x + 1, y + 1, w - 14, h - 2);
        ui.bar(g, x + w - 6, y + 14, h - 28, content - 28, "home");
    }

    // ------------------------------------------------------------ верх

    private void hero(GuiGraphics g, int x, int y, int w) {
        Config.Module sky = Config.module("sky");
        // Картинка медленно плывёт, как небо в мире
        float drift = 0.36f + 0.05f * (float) Math.sin(Cove.now() / 9000.0);
        Controls.sky(g, sky.on ? sky.get("style").str : "night", x, y, w, HERO, 12, Ui.BACK, drift);
        Draw.grad(g, x, y, w, HERO, 12, 0xD80A1122, 0x500A1122);
        Draw.outline(g, x, y, w, HERO, 12, 0x30FFFFFF);
        Config.Preset now = null;
        for (Config.Preset p : Config.PRESETS) if (Config.active(p)) now = p;
        Draw.text(g, "Набор", x + 18, y + 18, 0xFFC3CEE4);
        Draw.bigFit(g, now == null ? "Свой набор" : now.name(), x + 17, y + 34, 22, 240, Draw.INK);
        Draw.icon(g, "clock", x + 18, y + 67, 11, 0xFFC3CEE4);
        Draw.text(g, "Сегодня " + Playtime.today() + "   ·   Всего " + Playtime.total(), x + 34, y + 69, 0xFFD3DDF0);
        Minecraft mc = Minecraft.getInstance();
        int right = x + w - 18;
        PlayerInfo me = mc.getConnection() == null || mc.player == null || mc.isLocalServer() ? null : mc.getConnection().getPlayerInfo(mc.player.getUUID());
        if (me != null) right = stat(g, Integer.toString(me.getLatency()), "мс пинг", right, y + 20, me.getLatency() > 150 ? Hud.WARN : Draw.INK) - 24;
        int fps = mc.getFps();
        stat(g, Integer.toString(fps), "FPS", right, y + 20, fps < 40 ? Hud.WARN : Draw.INK);
        int n = Config.PRESETS.size(), gap = 8, bw = (w - 24 - gap * (n - 1)) / n;
        for (int i = 0; i < n; i++) preset(g, Config.PRESETS.get(i), x + 12 + i * (bw + gap), y + HERO - 12 - 34, i == n - 1 ? w - 24 - (n - 1) * (bw + gap) : bw, Config.PRESETS.get(i) == now);
    }

    /** Число с подписью, прижатое вправо. Возвращает левый край. */
    private static int stat(GuiGraphics g, String v, String name, int right, int y, int color) {
        int w = Math.max(Draw.bigWidth(v.replaceAll("[0-9]", "0"), 24), Draw.width(name));
        Draw.big(g, v, right - Draw.bigWidth(v, 24), y, 24, color);
        Draw.right(g, name, right, y + 24, 0xFFC3CEE4);
        return right - w;
    }

    private void preset(GuiGraphics g, Config.Preset p, int x, int y, int w, boolean now) {
        int[] c = Looks.colors(p);
        float hot = ui.hot("home." + p.id(), x, y, w, 34), k = ui.ease("home.on." + p.id(), now ? 1 : 0, 14);
        Draw.round(g, x, y, w, 34, 9, Draw.mix(0xB0141D33, 0xD0263152, hot));
        if (k > 0.01f) Draw.grad(g, x, y, w, 34, 9, Draw.alpha(c[0], 0.75f * k), Draw.alpha(c[0], 0.25f * k));
        Draw.outline(g, x, y, w, 34, 9, Draw.mix(Draw.mix(0x24FFFFFF, 0x50FFFFFF, hot), Draw.alpha(Draw.mix(c[0], 0xFFFFFF, 0.4f), 1), k));
        Looks.dots(g, x + 10, y + 11, c);
        Draw.text(g, Draw.fit(p.name(), w - 42), x + 36, y + 13, Draw.INK);
        ui.zone(x, y, w, 34, () -> {
            ui.click();
            Looks.apply(p);
        });
    }

    // ------------------------------------------------------------ избранное

    private void tile(GuiGraphics g, Config.Module m, int x, int y, int w) {
        float hot = ui.hot("pin." + m.id, x, y, w, TILE), on = ui.ease("pin.on." + m.id, m.on ? 1 : 0, 14);
        ui.card(g, x, y, w, TILE, 9, hot);
        if (on > 0.01f) {
            Draw.grad(g, x, y, w, TILE, 9, Draw.alpha(Config.accent, 0.2f * on), Draw.alpha(Config.accent, 0.04f * on));
            Draw.outline(g, x, y, w, TILE, 9, Draw.alpha(Config.accent, 0.35f * on));
        }
        Draw.round(g, x + 9, y + 10, 26, 26, 8, Draw.mix(0x14FFFFFF, Draw.alpha(Config.accent, 0.3f), on));
        Draw.icon(g, m.cat, x + 15, y + 16, 14, Draw.mix(Draw.DIM, Draw.INK, on));
        List<FormattedCharSequence> name = Draw.wrap(m.name, w - 43 - 42);
        int lines = Math.min(2, name.size()), ty = y + TILE / 2 - lines * 11 / 2 + 1;
        for (int i = 0; i < lines; i++) Draw.line(g, name.get(i), x + 43, ty + i * 11, Draw.mix(0xFFB9C5DC, Draw.INK, Math.max(on, hot)));
        ui.toggle(g, "home." + m.id, x + w - 38, y + 15, m.on);
        ui.zone(x, y, w, TILE, () -> ui.flip(m));
        ui.zone(x, y, w, TILE, 1, (px, py) -> {
            ui.click();
            ui.show(m);
        }, false);
        if (hot > 0.5f) ui.tip("Правая кнопка открывает настройки", 0.9f);
    }

    // ------------------------------------------------------------ музыка

    private void player(GuiGraphics g, int x, int y, int w) {
        Music.Track t = Music.now();
        float hot = ui.hot("home.music", x, y, w, 68);
        ui.card(g, x, y, w, 68, 10, hot);
        ui.zone(x, y, w, 68, () -> {
            ui.click();
            ui.go("music");
        });
        Songs.cover(g, t, x + 9, y + 9, 50, 8, Draw.mix(Ui.BACK, 0xFFFFFFFF, 0.05f));
        int tx = x + 72, tw = w - 72 - 128;
        Draw.bigFit(g, t == null ? "Музыка" : t.name(), tx, y + 13, 12.5f, tw, Draw.INK);
        Draw.text(g, t == null ? "Песен пока нет" : Songs.mood(t), tx, y + 27, Draw.DIM);
        if (t != null) {
            double len = Music.length(), pos = Music.position();
            Draw.tiny(g, Music.time(pos), tx, y + 48.5f, Draw.DIM);
            String all = len > 0 ? Music.time(len) : "";
            Draw.tiny(g, all, tx + tw - Draw.tinyWidth(all), y + 48.5f, Draw.DIM);
            ui.slider(g, "home.song", tx + 28, y + 52, tw - 56, len > 0 ? (float) (pos / len) : 0, true, null, Music::seek);
        }
        ui.songs().buttons(g, x + w - 62, y + 34, 32, 34);
    }
}
