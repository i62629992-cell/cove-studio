package studio.cove.visuals.mixin;

import net.minecraft.client.Camera;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.fog.FogRenderer;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.level.material.FogType;
import org.joml.Vector4f;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Sky;

@Mixin(FogRenderer.class)
abstract class FogRendererMixin {
    @Inject(method = "computeFogColor", at = @At("RETURN"))
    private void cove$fog(Camera camera, float t, ClientLevel level, int distance, float darken, Vector4f to, CallbackInfo ci) {
        if (camera.getFogType() != FogType.NONE) return;
        // Слепота и тьма должны работать как в обычной игре
        if (camera.entity() instanceof LivingEntity e && (e.hasEffect(MobEffects.BLINDNESS) || e.hasEffect(MobEffects.DARKNESS))) return;
        Vector4f mine = Sky.fog();
        if (mine != null) to.set(mine);
    }
}
