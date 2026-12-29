package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.textures.FilterMode;
import net.minecraft.client.gui.render.TextureSetup;
import net.minecraft.client.gui.render.state.GlyphRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import studio.cove.visuals.View;

@Mixin(GlyphRenderState.class)
abstract class GlyphRenderStateMixin {
    @ModifyReturnValue(method = "textureSetup", at = @At("RETURN"))
    private TextureSetup cove$smooth(TextureSetup setup) {
        return View.SMOOTH_FONTS.contains(setup.texure0())
            ? TextureSetup.singleTextureWithLightmap(setup.texure0(), RenderSystem.getSamplerCache().getClampToEdge(FilterMode.LINEAR))
            : setup;
    }
}
