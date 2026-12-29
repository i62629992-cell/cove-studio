package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.ModifyExpressionValue;
import com.llamalad7.mixinextras.sugar.Local;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.renderpearl.api.textures.FilterMode;
import com.mojang.renderpearl.api.textures.GpuSampler;
import net.minecraft.client.gui.font.FontTexture;
import net.minecraft.client.renderer.texture.TextureResources;
import net.minecraft.resources.Identifier;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.View;

@Mixin(FontTexture.class)
abstract class FontTextureMixin {
    @Shadow @Final private TextureResources texture;
    @Shadow @Final private Identifier textureId;

    @ModifyExpressionValue(method = "<init>", at = @At(value = "INVOKE", target = "Lcom/mojang/blaze3d/systems/SamplerCache;getRepeat(Lcom/mojang/renderpearl/api/textures/FilterMode;)Lcom/mojang/renderpearl/api/textures/GpuSampler;"))
    private GpuSampler cove$smooth(GpuSampler sampler, @Local(argsOnly = true) Identifier id) {
        return id.getNamespace().equals("cove") ? RenderSystem.getSamplerCache().getClampToEdge(FilterMode.LINEAR) : sampler;
    }

    @Inject(method = "<init>", at = @At("TAIL"))
    private void cove$remember(CallbackInfo ci) {
        if (textureId.getNamespace().equals("cove")) View.SMOOTH_FONTS.add(texture.textureView());
    }
}
