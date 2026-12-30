package studio.cove.visuals.mixin;

import com.mojang.blaze3d.platform.InputConstants;
import net.minecraft.client.KeyMapping;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Combat;
import studio.cove.visuals.Cove;

@Mixin(KeyMapping.class)
abstract class KeyMappingMixin {
    /** Клики для счётчика на экране и клавиши визуалов. Саму игру не трогает. */
    @Inject(method = "click", at = @At("HEAD"))
    private static void cove$count(InputConstants.Key key, CallbackInfo ci) {
        Combat.press(key);
        Cove.pressed(key);
    }
}
