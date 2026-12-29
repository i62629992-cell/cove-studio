package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.v2.WrapWithCondition;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.core.particles.ParticleOptions;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import studio.cove.visuals.View;

@Mixin(ClientLevel.class)
abstract class RainMixin {
    /** Брызги убираем, а шум дождя оставляем: по нему слышно погоду. */
    @WrapWithCondition(method = "tickWeatherEffects", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/multiplayer/ClientLevel;addParticle(Lnet/minecraft/core/particles/ParticleOptions;DDDDDD)V"))
    private boolean cove$noSplash(ClientLevel level, ParticleOptions particle, double x, double y, double z, double dx, double dy, double dz) {
        return !View.dry();
    }
}
