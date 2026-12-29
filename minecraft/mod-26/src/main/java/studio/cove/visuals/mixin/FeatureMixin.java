package studio.cove.visuals.mixin;

import net.minecraft.client.renderer.feature.RenderTypeFeatureRenderer;
import net.minecraft.client.renderer.rendertype.RenderType;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;
import studio.cove.visuals.Outline;

@Mixin(RenderTypeFeatureRenderer.class)
abstract class FeatureMixin {
    @ModifyVariable(method = "getVertexBuilder", at = @At("HEAD"), argsOnly = true)
    private RenderType cove$mask(RenderType type) {
        return Outline.swap(type);
    }
}
