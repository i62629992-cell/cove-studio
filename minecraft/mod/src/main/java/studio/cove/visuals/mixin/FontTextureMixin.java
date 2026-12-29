package studio.cove.visuals.mixin;

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.textures.FilterMode;
import java.util.function.Supplier;
import net.minecraft.client.gui.font.FontTexture;
import net.minecraft.client.gui.font.GlyphRenderTypes;
import net.minecraft.client.renderer.texture.AbstractTexture;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.View;

@Mixin(FontTexture.class)
abstract class FontTextureMixin extends AbstractTexture {
    @Inject(method = "<init>", at = @At("TAIL"))
    private void cove$smooth(Supplier<String> name, GlyphRenderTypes types, boolean colored, CallbackInfo ci) {
        if (!name.get().startsWith("cove:")) return;
        sampler = RenderSystem.getSamplerCache().getClampToEdge(FilterMode.LINEAR);
        View.SMOOTH_FONTS.add(textureView);
    }
}
