package studio.cove.visuals;

import net.minecraft.client.Minecraft;

/** Цвет, которым вспыхивает раненое существо, лежит в маленькой текстуре игры: меняем в ней верхнюю половину. */
final class Overlay {
    private Overlay() {}

    static boolean paint(Minecraft mc, int argb) {
        var texture = mc.gameRenderer.overlayTexture().texture;
        var pixels = texture.getPixels();
        if (pixels == null) return false;
        for (int y = 0; y < 8; y++) for (int x = 0; x < 16; x++) pixels.setPixel(x, y, argb);
        texture.upload();
        return true;
    }
}
