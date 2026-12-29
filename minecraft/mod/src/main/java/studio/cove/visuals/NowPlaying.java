package studio.cove.visuals;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;

/** Плашка «сейчас играет»: столбики и название песни. Видна, только пока идёт музыка. */
final class NowPlaying extends Hud.Item {
    private static final float[] SAMPLE = {0.5f, 0.5f, 0.5f, 0.5f, 0.9f, 0.9f, 0.9f, 0.9f, 0.3f, 0.3f, 0.3f, 0.3f, 0.7f, 0.7f, 0.7f, 0.7f};
    private String title = "";

    NowPlaying() {
        super("music");
    }

    @Override
    boolean measure(Minecraft mc, boolean sample) {
        Music.Track t = Music.now();
        if (!Music.playing() && !sample) return false;
        title = Draw.fit(t == null ? "Night Drift" : t.name(), 110);
        w = 27 + Draw.width(title) + 8;
        h = 17;
        return true;
    }

    @Override
    void draw(GuiGraphics g, Minecraft mc, boolean sample) {
        Draw.round(g, 0, 0, w, h, 5, Draw.PILL);
        int c = Draw.alpha(Config.accent, 1);
        if (Music.playing()) Ui.equalizer(g, 7, 4, 13, 9, 4, c);
        else Ui.equalizer(g, 7, 4, 13, 9, 4, c, SAMPLE);
        Draw.text(g, title, 27, 4, Draw.INK);
        double len = Music.length();
        if (len > 0 && Music.playing()) Draw.fine(g, 5, h - 1.5f, (float) ((w - 10) * Math.min(1, Music.position() / len)), 1, 0.5f, Draw.alpha(Config.accent, 0.8f));
    }

    /** Слева, под временем игры и координатами. */
    @Override
    float[] home(int sw, int sh) {
        float y = Hud.left(sh);
        for (Hud.Item i : Hud.ITEMS) {
            boolean above = i.mod.id.equals("session") || i.mod.id.equals("coords");
            if (above && i.mod.on && i.place.x < 0) y += i.h * i.place.scale + 4;
        }
        return new float[] {5, y};
    }
}
