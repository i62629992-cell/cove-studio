package studio.cove.visuals.mixin;

import net.minecraft.client.renderer.WeatherEffectRenderer;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.View;

@Mixin(WeatherEffectRenderer.class)
abstract class WeatherEffectRendererMixin {
    @Inject(method = {"extractRenderState", "render"}, at = @At("HEAD"), cancellable = true)
    private void cove$dry(CallbackInfo ci) {
        if (View.dry()) ci.cancel();
    }
}
