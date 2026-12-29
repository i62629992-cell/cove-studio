package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.world.level.Level;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import studio.cove.visuals.View;

@Mixin(Level.class)
abstract class LevelMixin {
    /** Меняем только то, что видит картинка. Само время мира остаётся прежним. */
    @ModifyReturnValue(method = "getDayTime", at = @At("RETURN"))
    private long cove$time(long time) {
        return (Object) this instanceof ClientLevel ? View.time(time) : time;
    }
}
