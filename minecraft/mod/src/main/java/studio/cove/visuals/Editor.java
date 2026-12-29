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
    private float open;
    private long last = System.nanoTime();

    Editor() {
        super(Component.literal("Расположение на экране"));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics g, int mx, int my, float t) {
        g.fill(0, 0, width, height, Draw.alpha(0x050A16, 0.4f * open));
    }

    @Override
    public void render(GuiGraphics g, int mx, int my, float t) {
        long now = System.nanoTime();
        open += (1 - open) * (1 - (float) Math.exp(-14 * Math.min(0.1, (now - last) / 1e9)));
        last = now;
        Draw.fill(g, width / 2, 0, 1, height, snapX ? Draw.alpha(Config.accent, 0.9f) : 0x22FFFFFF);
        Draw.fill(g, 0, height / 2, width, 1, snapY ? Draw.alpha(Config.accent, 0.9f) : 0x22FFFFFF);
        if (held == null) over = null;
        for (Hud.Item i : Hud.ITEMS) {
            if (!i.mod.on || !i.measure(minecraft, true)) continue;
            i.put(g, minecraft, true);
            float x = i.x(width), y = i.y(width, height), w = i.w * i.place.scale, h = i.h * i.place.scale;
            if (held == null && !buttons(mx, my) && mx >= x && mx <= x + w && my >= y && my <= y + h) over = i;
            int fx = Math.round(x) - 3, fy = Math.round(y) - 3, fw = Math.round(w) + 6, fh = Math.round(h) + 6;
            if (i == over) Draw.round(g, fx, fy, fw, fh, 8, Draw.alpha(Config.accent, i == held ? 0.22f : 0.12f));
            Draw.outline(g, fx, fy, fw, fh, 8, i == over ? Draw.alpha(Config.accent, 1) : 0x58FFFFFF);
            if (i == over) {
                String s = i.mod.name + " · " + Math.round(i.place.scale * 100) + "%";
                int tw = Draw.width(s) + 12, ty = y > 24 ? fy - 18 : fy + fh + 3, tx = Math.clamp(fx, 2, Math.max(2, width - tw - 2));
                Draw.round(g, tx, ty, tw, 15, 5, Draw.alpha(Config.accent, 1));
                Draw.text(g, s, tx + 6, ty + 4, Draw.inkOn(Config.accent));
            }
        }
        Draw.fade = open;
        int x = (width - W) / 2, y = top();
        Draw.shadow(g, x, y + 4, W, H, 0.6f);
        Draw.round(g, x, y, W, H, 10, Draw.PANEL);
        Draw.outline(g, x, y, W, H, 10, 0x2CFFFFFF);
        Draw.center(g, "Перетащите элемент мышью. Колёсико меняет размер.", width / 2, y + 11, Draw.INK);
        Draw.center(g, "Правая кнопка возвращает элемент на место.", width / 2, y + 24, Draw.DIM);
        for (int i = 0; i < 2; i++) {
            int bx = x + 12 + i * (BW + 8), by = y + 42;
            boolean hot = mx >= bx && mx < bx + BW && my >= by && my < by + 22;
            if (i == 1) Draw.round(g, bx, by, BW, 22, 7, Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, hot ? 0.15f : 0), 1));
            else Draw.round(g, bx, by, BW, 22, 7, hot ? 0x28FFFFFF : 0x16FFFFFF);
            Draw.center(g, i == 0 ? "Вернуть всё на место" : "Готово", bx + BW / 2, by + 7, i == 1 ? Draw.inkOn(Config.accent) : Draw.INK);
        }
        Draw.fade = 1;
    }

    private static final int W = 288, H = 76, BW = (W - 32) / 2;

    private int top() {
        return Math.round(height * 0.3f) - H / 2;
    }

    private boolean buttons(double mx, double my) {
        int x = (width - W) / 2, y = top();
        return mx >= x && mx < x + W && my >= y && my < y + H;
    }

    @Override
    public boolean mouseClicked(MouseButtonEvent e, boolean twice) {
        if (buttons(e.x(), e.y())) {
            double x = e.x() - (width - W) / 2.0 - 12, y = e.y() - top() - 42;
            if (e.button() != 0 || x < 0 || x >= W - 24 || y < 0 || y >= 22) return true;
            if (x >= BW + 8) onClose();
            else if (x < BW) {
                for (Hud.Item i : Hud.ITEMS) i.place.reset();
                Config.saveSoon();
            }
            return true;
        }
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
