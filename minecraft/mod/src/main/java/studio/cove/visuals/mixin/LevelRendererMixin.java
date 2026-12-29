package studio.cove.visuals.mixin;

import com.mojang.blaze3d.framegraph.FrameGraphBuilder;
import net.minecraft.client.CloudStatus;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.world.phys.Vec3;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Sky;

@Mixin(LevelRenderer.class)
abstract class LevelRendererMixin {
    @Inject(method = "addCloudsPass", at = @At("HEAD"), cancellable = true)
    private void cove$noClouds(FrameGraphBuilder graph, CloudStatus status, Vec3 camera, long time, float t, int color, float height, CallbackInfo ci) {
        if (Sky.active()) ci.cancel();
    }
}
