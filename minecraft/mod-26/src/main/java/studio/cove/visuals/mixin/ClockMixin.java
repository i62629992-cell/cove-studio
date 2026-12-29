package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import net.minecraft.client.ClientClockManager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import studio.cove.visuals.View;

@Mixin(ClientClockManager.ClientClockInstance.class)
abstract class ClockMixin {
    /** Меняем только то, что видит картинка. Само время мира остаётся прежним. */
    @ModifyReturnValue(method = "totalTicks", at = @At("RETURN"))
    private long cove$time(long time) {
        return View.time(time);
    }
}
