package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.Camera;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.GameRenderer;
import net.minecraft.world.entity.LivingEntity;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.View;

@Mixin(GameRenderer.class)
abstract class GameRendererMixin {
    @Shadow @Final private Minecraft minecraft;

    @ModifyReturnValue(method = "getFov", at = @At("RETURN"))
    private float cove$zoom(float fov, Camera camera, float t, boolean world) {
        return world ? fov / View.zoom() : fov;
    }

    @Inject(method = "bobHurt", at = @At("HEAD"), cancellable = true)
    private void cove$steady(PoseStack pose, float t, CallbackInfo ci) {
        if (minecraft.getCameraEntity() instanceof LivingEntity e && View.steady(e)) ci.cancel();
    }
}
