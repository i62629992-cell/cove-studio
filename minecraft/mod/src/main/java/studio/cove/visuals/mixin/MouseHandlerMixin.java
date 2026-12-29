package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import net.minecraft.client.Minecraft;
import net.minecraft.client.MouseHandler;
import net.minecraft.client.player.LocalPlayer;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.View;

@Mixin(MouseHandler.class)
abstract class MouseHandlerMixin {
    @Shadow @Final private Minecraft minecraft;

    @WrapOperation(method = "turnPlayer", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/player/LocalPlayer;turn(DD)V"))
    private void cove$slowTurn(LocalPlayer player, double x, double y, Operation<Void> turn) {
        float z = View.zoomed();
        turn.call(player, x / z, y / z);
    }

    @Inject(method = "onScroll", at = @At("HEAD"), cancellable = true)
    private void cove$wheel(long window, double x, double y, CallbackInfo ci) {
        if (window == minecraft.getWindow().handle() && minecraft.player != null && View.scroll(y)) ci.cancel();
    }
}
