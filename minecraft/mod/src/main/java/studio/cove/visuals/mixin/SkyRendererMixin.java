package studio.cove.visuals.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.SkyRenderer;
import net.minecraft.world.level.MoonPhase;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Sky;

@Mixin(SkyRenderer.class)
abstract class SkyRendererMixin {
    @Inject(method = "renderSkyDisc", at = @At("HEAD"), cancellable = true)
    private void cove$sky(int color, CallbackInfo ci) {
        if (Sky.active()) {
            Sky.draw();
            ci.cancel();
        }
    }

    @Inject(method = "renderSunriseAndSunset", at = @At("HEAD"), cancellable = true)
    private void cove$noSunrise(PoseStack pose, float angle, int color, CallbackInfo ci) {
        if (Sky.active()) ci.cancel();
    }

    @Inject(method = "renderSunMoonAndStars", at = @At("HEAD"), cancellable = true)
    private void cove$noSun(PoseStack pose, float sun, float moon, float star, MoonPhase phase, float rain, float stars, CallbackInfo ci) {
        if (Sky.active()) ci.cancel();
    }

    @Inject(method = "renderDarkDisc", at = @At("HEAD"), cancellable = true)
    private void cove$noDarkDisc(CallbackInfo ci) {
        if (Sky.active()) ci.cancel();
    }
}
