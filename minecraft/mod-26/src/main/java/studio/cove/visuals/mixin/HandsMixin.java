package studio.cove.visuals.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.FirstPersonHandsAndItemsRenderer;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.state.level.FirstPersonHandsAndItemsRenderState;
import net.minecraft.client.renderer.state.level.PlayerRenderState;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.HumanoidArm;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.ShieldItem;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Hand;

@Mixin(FirstPersonHandsAndItemsRenderer.class)
abstract class HandsMixin {
    @Unique
    private static int cove$side(PlayerRenderState player, InteractionHand hand) {
        return (hand == InteractionHand.MAIN_HAND) == (player.avatarRenderState.mainArm == HumanoidArm.RIGHT) ? 1 : -1;
    }

    @Inject(method = "submitArmWithItem", at = @At(value = "INVOKE", target = "Lcom/mojang/blaze3d/vertex/PoseStack;pushPose()V", ordinal = 0, shift = At.Shift.AFTER), require = 0)
    private void cove$move(PlayerRenderState player, FirstPersonHandsAndItemsRenderState state, float t, float pitch, InteractionHand hand, float swing, ItemStack item, float equip, PoseStack pose, SubmitNodeCollector out, int light, CallbackInfo ci) {
        if (!item.isEmpty()) Hand.move(pose, cove$side(player, hand), item.getItem() instanceof ShieldItem);
    }

    @Inject(method = "submitArmWithItem", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/renderer/item/ItemStackRenderState;submit(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;III)V"), require = 0)
    private void cove$shape(PlayerRenderState player, FirstPersonHandsAndItemsRenderState state, float t, float pitch, InteractionHand hand, float swing, ItemStack item, float equip, PoseStack pose, SubmitNodeCollector out, int light, CallbackInfo ci) {
        Hand.shape(pose, cove$side(player, hand));
    }

    @Inject(method = "swingArmWithItem", at = @At("HEAD"), cancellable = true)
    private void cove$swing(float t, PoseStack pose, int side, HumanoidArm arm, CallbackInfo ci) {
        if (Hand.swing(pose, t, side)) ci.cancel();
    }
}
