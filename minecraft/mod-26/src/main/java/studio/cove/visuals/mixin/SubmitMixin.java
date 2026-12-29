package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.SubmitNodeCollection;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.feature.phase.SimpleFeatureRenderPhase;
import net.minecraft.client.renderer.feature.submit.SubmitNode;
import net.minecraft.client.renderer.rendertype.RenderType;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Outline;

@Mixin(SubmitNodeCollection.class)
abstract class SubmitMixin {
    @Shadow @Final public SimpleFeatureRenderPhase outline;

    @ModifyReturnValue(method = "getOutlineRenderType", at = @At("RETURN"))
    private static RenderType cove$mask(RenderType flat, RenderType type) {
        return flat != null && Outline.marking() ? Outline.mask(type) : flat;
    }

    /** Наше уходит в свою фазу, свечение самой игры остаётся где было. */
    @WrapOperation(method = {"submitModel", "submitBlockModel", "submitItem", "submitMovingBlock"}, at = @At(value = "INVOKE", target = "Lnet/minecraft/client/renderer/feature/phase/SimpleFeatureRenderPhase;submit(Lnet/minecraft/client/renderer/feature/submit/SubmitNode;)V"))
    private void cove$route(SimpleFeatureRenderPhase phase, SubmitNode node, Operation<Void> submit) {
        if (phase == outline && Outline.marking()) Outline.keep(node);
        else submit.call(phase, node);
    }

    @Inject(method = "submitCustomGeometry", at = @At("TAIL"))
    private void cove$cape(PoseStack pose, RenderType type, SubmitNodeCollector.CustomGeometryRenderer draw, CallbackInfo ci) {
        Outline.custom(pose, type, draw);
    }
}
