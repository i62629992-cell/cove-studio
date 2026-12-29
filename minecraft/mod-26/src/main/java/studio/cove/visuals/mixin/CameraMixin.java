package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import net.minecraft.client.Camera;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.renderer.state.level.CameraRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.View;

@Mixin(Camera.class)
abstract class CameraMixin {
    @ModifyReturnValue(method = "calculateFov", at = @At("RETURN"))
    private float cove$zoom(float fov) {
        return fov / View.zoom();
    }

    /** Растянутый экран: мир шире, рука и надписи как были. */
    @Inject(method = "extractRenderState", at = @At("TAIL"))
    private void cove$stretch(CameraRenderState state, DeltaTracker time, CallbackInfo ci) {
        float k = View.stretch();
        if (k != 1) state.projectionMatrix.scaleLocal(k, 1, 1);
    }
}
