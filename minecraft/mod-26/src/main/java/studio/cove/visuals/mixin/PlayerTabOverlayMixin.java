package studio.cove.visuals.mixin;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.PlayerTabOverlay;
import net.minecraft.client.multiplayer.PlayerInfo;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Constant;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.ModifyConstant;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Hud;

@Mixin(PlayerTabOverlay.class)
abstract class PlayerTabOverlayMixin {
    /** Числу нужно чуть больше места, чем полоскам. */
    @ModifyConstant(method = "extractContents", constant = @Constant(intValue = 13), require = 0)
    private int cove$room(int room) {
        return Hud.pings() ? room + 10 : room;
    }

    @Inject(method = "extractPingIcon", at = @At("HEAD"), cancellable = true)
    private void cove$ping(GuiGraphicsExtractor g, int width, int x, int y, PlayerInfo who, CallbackInfo ci) {
        if (!Hud.pings()) return;
        Hud.ping(g, who.getLatency(), x + width - 1, y);
        ci.cancel();
    }
}
