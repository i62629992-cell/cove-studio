package studio.cove.visuals;

import com.mojang.blaze3d.platform.NativeImage;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.renderpearl.api.GpuFormat;
import com.mojang.renderpearl.api.textures.GpuTexture;
import net.minecraft.client.Minecraft;
import net.minecraft.util.ARGB;

/** Цвет, которым вспыхивает раненое существо, лежит в маленькой текстуре игры. В 26.4 её нельзя перекрасить, поэтому ставим свою такую же. */
final class Overlay {
    private Overlay() {}

    static boolean paint(Minecraft mc, int argb) {
        var device = RenderSystem.getDevice();
        var overlay = mc.gameRenderer.overlayTexture();
        GpuTexture texture = device.createTexture(() -> "Cove hurt color", GpuTexture.USAGE_COPY_DST | GpuTexture.USAGE_TEXTURE_BINDING, GpuFormat.RGBA8_UNORM, 16, 16, 1, 1);
        try (NativeImage image = new NativeImage(16, 16, false)) {
            for (int y = 0; y < 16; y++) for (int x = 0; x < 16; x++) image.setPixel(x, y, y < 8 ? argb : ARGB.white((int) ((1 - x / 15f * 0.75f) * 255)));
            image.writeToGpuTexture(device.createCommandEncoder(), texture);
        }
        var old = overlay.textureView;
        overlay.textureView = device.createTextureView(texture);
        texture.close();
        old.close();
        return true;
    }
}
