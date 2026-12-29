package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.ModifyExpressionValue;
import net.minecraft.client.player.KeyboardInput;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import studio.cove.visuals.View;

@Mixin(KeyboardInput.class)
abstract class KeyboardInputMixin {
    /** Седьмая клавиша в списке это бег. Для игры это то же самое, что зажатый Ctrl. */
    @ModifyExpressionValue(method = "tick", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/KeyMapping;isDown()Z", ordinal = 6))
    private boolean cove$sprint(boolean down) {
        return down || View.sprint();
    }
}
