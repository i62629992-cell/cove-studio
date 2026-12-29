package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.GuiPipeline;
import net.minecraft.client.gui.Hud;
import net.minecraft.resources.Identifier;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import studio.cove.visuals.View;

@Mixin(Hud.class)
abstract class HudMixin {
    @WrapOperation(method = "extractItemHotbar", at = @At(value = "INVOKE", ordinal = 1, target = "Lnet/minecraft/client/gui/GuiGraphicsExtractor;blitSprite(Lnet/minecraft/client/gui/GuiPipeline;Lnet/minecraft/resources/Identifier;IIII)V"), require = 0)
    private void cove$slide(GuiGraphicsExtractor g, GuiPipeline pipeline, Identifier sprite, int x, int y, int w, int h, Operation<Void> original) {
        g.pose().pushMatrix();
        g.pose().translate(View.slot(x - g.guiWidth() / 2f), 0);
        original.call(g, pipeline, sprite, x, y, w, h);
        g.pose().popMatrix();
    }
}
