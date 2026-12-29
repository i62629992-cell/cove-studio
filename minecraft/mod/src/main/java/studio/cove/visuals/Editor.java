package studio.cove.visuals;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;
import org.lwjgl.glfw.GLFW;

/** Редактор экрана: элементы перетаскиваются мышью, колёсико меняет размер. */
final class Editor extends Screen {
    private Hud.Item held, over;
    private double grabX, grabY;
    private boolean snapX, snapY;

    Editor() {
        super(Component.literal("Расположение на экране"));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics g, int mx, int my, float t) {
        g.fill(0, 0, width, height, 0x66050A16);
    }

    @Override
    public void render(GuiGraphics g, int mx, int my, float t) {
        g.fill(width / 2, 0, width / 2 + 1, height, snapX ? Draw.alpha(Config.accent, 0.9f) : 0x22FFFFFF);
        g.fill(0, height / 2, width, height / 2 + 1, snapY ? Draw.alpha(Config.accent, 0.9f) : 0x22FFFFFF);
        if (held == null) over = null;
        for (Hud.Item i : Hud.ITEMS) {
            if (!i.mod.on || !i.measure(minecraft, true)) continue;
            i.put(g, minecraft, true);
            float x = i.x(width), y = i.y(width, height), w = i.w * i.place.scale, h = i.h * i.place.scale;
            if (held == null && mx >= x && mx <= x + w && my >= y && my <= y + h) over = i;
            int c = i == over ? Draw.alpha(Config.accent, 1) : 0x50FFFFFF;
            frame(g, Math.round(x) - 2, Math.round(y) - 2, Math.round(w) + 4, Math.round(h) + 4, c);
            if (i == over) {
                String s = i.mod.name + " · " + Math.round(i.place.scale * 100) + "%";
                int ty = y > 16 ? Math.round(y) - 14 : Math.round(y + h) + 5;
                Draw.text(g, s, Math.clamp(Math.round(x), 2, Math.max(2, width - Draw.width(s) - 2)), ty, Draw.INK);
            }
        }
        String[] help = {"Перетащите элемент мышью. Колёсико меняет размер.", "Правая кнопка возвращает на место. Esc: готово."};
        int w = Math.max(Draw.width(help[0]), Draw.width(help[1])) + 20, y = height / 2 - 60;
        Draw.round(g, (width - w) / 2, y, w, 30, 7, Draw.PANEL);
        Draw.center(g, help[0], width / 2, y + 5, Draw.INK);
        Draw.center(g, help[1], width / 2, y + 16, Draw.DIM);
    }

    private static void frame(GuiGraphics g, int x, int y, int w, int h, int c) {
        g.fill(x, y, x + w, y + 1, c);
        g.fill(x, y + h - 1, x + w, y + h, c);
        g.fill(x, y + 1, x + 1, y + h - 1, c);
        g.fill(x + w - 1, y + 1, x + w, y + h - 1, c);
    }

    @Override
    public boolean mouseClicked(MouseButtonEvent e, boolean twice) {
        if (over == null) return false;
        if (e.button() == 1) {
            over.place.reset();
            Config.saveSoon();
        } else if (e.button() == 0) {
            held = over;
            grabX = e.x() - held.x(width);
            grabY = e.y() - held.y(width, height);
        }
        return true;
    }

    @Override
    public boolean mouseDragged(MouseButtonEvent e, double dx, double dy) {
        if (held == null) return false;
        move(held, e.x() - grabX, e.y() - grabY, true);
        return true;
    }

    private void move(Hud.Item i, double x, double y, boolean snap) {
        double w = i.w * i.place.scale, h = i.h * i.place.scale, freeX = Math.max(1, width - w), freeY = Math.max(1, height - h);
        snapX = snap && Math.abs(x + w / 2 - width / 2.0) < 4;
        snapY = snap && Math.abs(y + h / 2 - height / 2.0) < 4;
        if (snapX) x = freeX / 2;
        if (snapY) y = freeY / 2;
        if (snap) {
            // Прилипание к полям у краёв экрана
            for (double edge : new double[] {4, freeX - 4}) if (Math.abs(x - edge) < 3) x = edge;
            for (double edge : new double[] {4, freeY - 4}) if (Math.abs(y - edge) < 3) y = edge;
        }
        i.place.x = (float) Math.clamp(x / freeX, 0, 1);
        i.place.y = (float) Math.clamp(y / freeY, 0, 1);
    }

    @Override
    public boolean mouseReleased(MouseButtonEvent e) {
        if (held == null) return false;
        held = null;
        snapX = snapY = false;
        Config.save();
        return true;
    }

    @Override
    public boolean mouseScrolled(double mx, double my, double dx, double dy) {
        if (over == null || dy == 0) return false;
        double cx = over.x(width) + over.w * over.place.scale / 2, cy = over.y(width, height) + over.h * over.place.scale / 2;
        over.place.scale = Math.clamp(Math.round((over.place.scale + (dy > 0 ? 0.05f : -0.05f)) * 20) / 20f, 0.5f, 2.5f);
        move(over, cx - over.w * over.place.scale / 2, cy - over.h * over.place.scale / 2, false);
        Config.saveSoon();
        return true;
    }

    @Override
    public boolean keyPressed(KeyEvent e) {
        if (e.key() == GLFW.GLFW_KEY_ESCAPE || Cove.MENU.matches(e)) {
            onClose();
            return true;
        }
        return super.keyPressed(e);
    }

    @Override
    public void onClose() {
        Config.save();
        minecraft.setScreen(new Menu());
    }
}
