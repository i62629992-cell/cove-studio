package studio.cove.visuals.mixin;

import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.MultiPlayerGameMode;
import net.minecraft.world.item.component.PiercingWeapon;
import net.minecraft.world.phys.EntityHitResult;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Combat;

@Mixin(MultiPlayerGameMode.class)
abstract class MultiPlayerGameModeMixin {
    @Shadow @Final private Minecraft minecraft;

    /** Копьё бьёт не как меч, и обычное событие удара для него не приходит. Здесь только смотрим, в кого целились. */
    @Inject(method = "piercingAttack", at = @At("HEAD"), require = 0)
    private void cove$spear(PiercingWeapon weapon, CallbackInfo ci) {
        if (minecraft.player != null && minecraft.hitResult instanceof EntityHitResult hit) Combat.onAttack(minecraft.player, hit.getEntity());
    }
}
