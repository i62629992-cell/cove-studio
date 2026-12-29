package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.sugar.Local;
import net.minecraft.client.renderer.SubmitNodeCollection;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.rendertype.RenderType;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;
import studio.cove.visuals.Outline;

@Mixin(SubmitNodeCollection.class)
abstract class OutlineCustomMixin {
    @ModifyVariable(method = "submitCustomGeometry", at = @At("HEAD"), argsOnly = true)
    private SubmitNodeCollector.CustomGeometryRenderer cove$cape(SubmitNodeCollector.CustomGeometryRenderer draw, @Local(argsOnly = true) RenderType type) {
        return Outline.custom(type, draw);
    }
}
