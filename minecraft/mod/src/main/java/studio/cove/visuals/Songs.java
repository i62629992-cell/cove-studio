package studio.cove.visuals;

import java.util.List;
import net.minecraft.client.gui.GuiGraphics;

/** Страница «Музыка»: что играет сейчас и список песен. */
final class Songs {
    private static final int CARD = 142, ROW = 32;
    private static final String[] ART = {"night", "sunset", "aurora", "storm"};
    private final Menu ui;

    Songs(Menu ui) {
        this.ui = ui;
    }

    /** Обложка: кусочек одного из небес. У каждой песни свой. */
    static void cover(GuiGraphics g, Music.Track t, int x, int y, int size, int r, int back) {
        int h = t == null ? 0 : t.own() ? t.id().hashCode() * 31 >>> 4 : Math.max(0, Music.tracks().indexOf(t)) * 4097;
        Draw.picture(g, Cove.id("textures/sky/" + ART[h % 4] + ".png"), x, y, size, size, 330 + h / 4 % 260, 330 + h / 1024 % 260, 360, 360, 1280, r, back, -1, false);
        Draw.fall(g, x, y, size, size, 0x00060C1C, 0x90060C1C);
        Draw.corners(g, x, y, size, size, r, back);
        Draw.outline(g, x, y, size, size, r, 0x38FFFFFF);
        if (Music.playing()) {
            Ui.equalizer(g, x + size * 0.18f, y + size * 0.3f, size * 0.64f, size * 0.46f, size > 80 ? 12 : 6, 0xF0FFFFFF);
        } else {
            int i = size * 2 / 5;
            Draw.icon(g, "music", x + (size - i) / 2, y + (size - i) / 2, i, 0xE8FFFFFF);
        }
    }

    static String mood(Music.Track t) {
        return Music.broken(t) ? "Файл не читается" : Music.silent() ? "Нет устройства вывода звука" : t.mood();
    }

    /** Кнопки «назад», «пауза», «вперёд» вокруг точки. */
    void buttons(GuiGraphics g, int cx, int cy, int big, int side) {
        boolean on = Music.now() != null;
        round(g, "prev", "Назад", cx - side - 12, cy - 12, 24, 15, on, false, Music::prev);
        round(g, "next", "Вперёд", cx + side - 12, cy - 12, 24, 15, on, false, Music::next);
        int x = cx - big / 2, y = cy - big / 2;
        float hot = ui.hot("music.play", x, y, big, big), beat = Music.playing() ? Music.bars()[1] : 0, grow = big * (1 + 0.06f * hot);
        Draw.glow(g, cx, cy, Math.round(big * 0.95f), Draw.alpha(Config.accent, 0.25f + 0.35f * beat));
        Draw.fine(g, cx - grow / 2, cy - grow / 2, grow, grow, grow / 2, on ? Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.15f * hot), 1) : 0x30FFFFFF);
        int i = big / 2;
        Draw.icon(g, Music.playing() ? "pause" : "play", cx - i / 2, cy - i / 2, i, on ? Draw.inkOn(Config.accent) : Draw.DIM);
        ui.zone(x, y, big, big, () -> {
            ui.click();
            Music.toggle();
        });
    }

    /** Круглая кнопка со значком. lit значит, что режим включён. */
    private void round(GuiGraphics g, String icon, String name, int x, int y, int size, int in, boolean on, boolean lit, Runnable act) {
        float hot = ui.hot("music." + name, x, y, size, size);
        Draw.round(g, x, y, size, size, size / 2, Draw.alpha(0xFFFFFF, 0.1f * hot));
        int c = lit ? Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.25f), 1) : Draw.mix(on ? 0xFFC3CEE4 : 0x60A6B4CF, Draw.INK, hot);
        Draw.icon(g, icon, x + (size - in) / 2, y + (size - in) / 2, in, c);
        if (lit) Draw.round(g, x + size / 2 - 1, y + size - 3, 3, 3, 1, c);
        ui.zone(x, y, size, size, () -> {
            ui.click();
            act.run();
        });
    }

    void draw(GuiGraphics g, int x, int y, int w, int h) {
        int ix = x + 16, iw = w - 32, at = y + 16;
        now(g, ix, at, iw);
        at += CARD + 16;
        List<Music.Track> all = Music.tracks();
        Draw.big(g, "Песни", ix, at + 6, 13, Draw.INK);
        String n = Integer.toString(all.size());
        int nx = ix + Draw.bigWidth("Песни", 13) + 8;
        Draw.round(g, nx, at + 3, Draw.width(n) + 12, 15, 6, Ui.SOFT);
        Draw.text(g, n, nx + 6, at + 7, Draw.DIM);
        ui.button(g, "folder", "Открыть папку", ix + iw - 118, at, 118, 22, Music::openFolder);
        ui.button(g, "refresh", Music.scanning() ? "Читаю папку…" : "Обновить список", ix + iw - 118 - 8 - 126, at, 126, 22, Music::refresh);
        at += 30;
        int view = y + h - 34 - at, content = all.size() * (ROW + 2) - 2;
        float scrolled = ui.scroll("music", content, view);
        int whole = (int) Math.floor(scrolled);
        if (all.isEmpty()) {
            ui.card(g, ix, at, iw, view, 10, 0);
            Draw.icon(g, "music", ix + iw / 2 - 11, at + view / 2 - 24, 22, 0x70FFFFFF);
            Draw.center(g, Music.scanning() ? "Ищу песни…" : "Песен пока нет", ix + iw / 2, at + view / 2 + 8, Draw.DIM);
        }
        ui.clip(g, x, at, w, view);
        g.pose().pushMatrix();
        g.pose().translate(0, whole - scrolled);
        for (int i = 0; i < all.size(); i++) {
            int ry = at - whole + i * (ROW + 2);
            if (ry + ROW > at && ry < at + view) row(g, all.get(i), i, ix, ry, iw);
        }
        g.pose().popMatrix();
        ui.unclip(g);
        ui.edges(g, "music", ix - 2, at, iw + 4, view);
        ui.bar(g, x + w - 8, at, view, content, "music");
        Draw.icon(g, "folder", ix + 1, y + h - 25, 11, Draw.DIM);
        Draw.text(g, "Свои песни кладите в эту папку: подойдут mp3, ogg и wav", ix + 18, y + h - 23, Draw.DIM);
    }

    private void now(GuiGraphics g, int x, int y, int w) {
        Music.Track t = Music.now();
        ui.card(g, x, y, w, CARD, 12, 0);
        Draw.grad(g, x, y, w, CARD, 12, Draw.alpha(Config.accent, 0.2f), Draw.alpha(Config.accent2, 0.03f));
        cover(g, t, x + 14, y + 14, 114, 10, Draw.mix(Draw.mix(Ui.BACK, 0xFFFFFFFF, 0.05f), 0xFF000000 | Config.accent, 0.18f));
        int tx = x + 146, tw = w - 146 - 18;
        Draw.text(g, t == null ? "Музыка Cove" : mood(t), tx, y + 18, t != null && (Music.silent() || Music.broken(t)) ? Hud.WARN : Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.4f), 1));
        Draw.bigFit(g, t == null ? "Песен пока нет" : t.name(), tx, y + 34, 19, tw, Draw.INK);
        double len = Music.length(), pos = Music.position();
        ui.slider(g, "music.song", tx, y + 68, tw, len > 0 ? (float) Math.min(1, pos / len) : 0, true, null, Music::seek);
        Draw.tiny(g, Music.time(pos), tx, y + 76, Draw.DIM);
        String all = len > 0 ? Music.time(len) : "–:––";
        Draw.tiny(g, all, tx + tw - Draw.tinyWidth(all), y + 76, Draw.DIM);
        int cy = y + 110, cx = tx + 96;
        boolean on = t != null;
        round(g, "shuffle", "Вперемешку", tx - 4, cy - 12, 24, 14, on, Music.shuffle(), Music::flipShuffle);
        if (ui.over(tx - 4, cy - 12, 24, 24)) ui.tip(Music.shuffle() ? "Вперемешку: да" : "Вперемешку: нет", 0.35f);
        buttons(g, cx, cy, 38, 40);
        int rx = cx + 96 - 24 + 4;
        round(g, Music.repeat().equals(Music.ONE) ? "one" : "repeat", "Повтор", rx, cy - 12, 24, 14, on, !Music.repeat().equals(Music.OFF), Music::flipRepeat);
        if (ui.over(rx, cy - 12, 24, 24)) ui.tip(Music.repeat().equals(Music.ONE) ? "Повторять песню" : Music.repeat().equals(Music.ALL) ? "Повторять список" : "Без повтора", 0.35f);
        int vx = tx + tw - 92;
        float v = Music.volume();
        round(g, v > 0.001f ? "volume" : "mute", "Звук", vx - 30, cy - 12, 24, 14, true, false, () -> {
            if (Music.volume() > 0) back = Music.volume();
            Music.volume(Music.volume() > 0 ? 0 : back);
        });
        ui.slider(g, "music.volume", vx, cy, 92, v, false, Math.round(v * 100) + "%", Music::volume);
    }

    private static float back = 0.6f;

    private void row(GuiGraphics g, Music.Track t, int i, int x, int y, int w) {
        boolean now = t.equals(Music.now()), bad = Music.broken(t);
        float hot = ui.hot("song." + t.id(), x, y, w, ROW), on = ui.ease("song.on." + t.id(), now ? 1 : 0, 14);
        Draw.round(g, x, y, w, ROW, 8, Draw.alpha(0xFFFFFF, 0.03f + 0.06f * hot));
        if (on > 0.01f) {
            Draw.grad(g, x, y, w, ROW, 8, Draw.alpha(Config.accent, 0.26f * on), Draw.alpha(Config.accent, 0.06f * on));
            Draw.outline(g, x, y, w, ROW, 8, Draw.alpha(Config.accent, 0.4f * on));
        }
        if (now && Music.playing() && hot < 0.5f) Ui.equalizer(g, x + 11, y + 10, 14, 12, 4, Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.3f), 1));
        else if (hot > 0.5f || now) Draw.icon(g, now && Music.playing() ? "pause" : "play", x + 11, y + 9, 14, Draw.INK);
        else Draw.center(g, Integer.toString(i + 1), x + 18, y + 12, Draw.DIM);
        int nw = w * 11 / 20 - 36;
        Draw.text(g, Draw.fit(t.name(), nw), x + 36, y + 12, bad ? Draw.DIM : Draw.mix(0xFFD3DDF0, Draw.INK, Math.max(on, hot)));
        Draw.text(g, Draw.fit(bad ? "Файл не читается" : t.mood(), w / 4), x + w * 11 / 20 + 8, y + 12, bad ? Hud.WARN : Draw.DIM);
        Double len = Music.LENGTH.get(t.id());
        if (len != null && len > 0) Draw.right(g, Music.time(len), x + w - 14, y + 12, Draw.DIM);
        ui.zone(x, y, w, ROW, () -> {
            ui.click();
            if (now) Music.toggle();
            else Music.play(t);
        });
    }
}
