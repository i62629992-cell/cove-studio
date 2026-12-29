package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import com.llamalad7.mixinextras.sugar.Local;
import com.mojang.blaze3d.vertex.VertexConsumer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.OutlineBufferSource;
import net.minecraft.client.renderer.rendertype.RenderType;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import studio.cove.visuals.Outline;

@Mixin(OutlineBufferSource.class)
abstract class OutlineBufferMixin {
    @Shadow private int outlineColor;

    /** Наше уходит в свою маску, свечение самой игры остаётся где было. */
    @WrapOperation(method = "getBuffer", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/renderer/MultiBufferSource$BufferSource;getBuffer(Lnet/minecraft/client/renderer/rendertype/RenderType;)Lcom/mojang/blaze3d/vertex/VertexConsumer;"))
    private VertexConsumer cove$route(MultiBufferSource.BufferSource source, RenderType outline, Operation<VertexConsumer> buffer, @Local(argsOnly = true) RenderType type) {
        return Outline.ours(outlineColor) ? Outline.buffer(type) : buffer.call(source, outline);
    }

    @Inject(method = "getBuffer", at = @At("HEAD"), cancellable = true)
    private void cove$safe(RenderType type, CallbackInfoReturnable<VertexConsumer> cir) {
        if (Outline.ours(outlineColor) && !type.isOutline() && type.outline().isEmpty()) cir.setReturnValue(Outline.buffer(type));
    }
}
