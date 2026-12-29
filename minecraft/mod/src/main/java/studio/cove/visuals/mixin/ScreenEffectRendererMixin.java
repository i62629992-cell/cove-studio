package studio.cove.visuals.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.ScreenEffectRenderer;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.texture.TextureAtlasSprite;
import org.spongepowered.asm.mixin.Mixin;
import studio.cove.visuals.View;

@Mixin(ScreenEffectRenderer.class)
abstract class ScreenEffectRendererMixin {
    @WrapMethod(method = "renderFire")
    private static void cove$lowFire(PoseStack pose, MultiBufferSource out, TextureAtlasSprite sprite, Operation<Void> draw) {
        pose.pushPose();
        pose.translate(0, -View.fireDrop(), 0);
        draw.call(pose, out, sprite);
        pose.popPose();
    }

    @WrapMethod(method = "renderItemActivationAnimation")
    private void cove$smallTotem(PoseStack pose, float t, SubmitNodeCollector out, Operation<Void> draw) {
        float size = View.totem();
        if (size <= 0) return;
        pose.pushPose();
        if (size < 1) {
            pose.translate(0, -0.22f, 0);
            pose.scale(size, size, 1);
        }
        draw.call(pose, t, out);
        pose.popPose();
    }
}
