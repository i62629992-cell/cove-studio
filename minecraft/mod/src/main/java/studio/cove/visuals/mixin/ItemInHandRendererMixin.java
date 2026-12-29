package studio.cove.visuals.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.ItemInHandRenderer;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.HumanoidArm;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemDisplayContext;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.ShieldItem;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Hand;

@Mixin(ItemInHandRenderer.class)
abstract class ItemInHandRendererMixin {
    @Inject(method = "renderArmWithItem", at = @At(value = "INVOKE", target = "Lcom/mojang/blaze3d/vertex/PoseStack;pushPose()V", ordinal = 0, shift = At.Shift.AFTER), require = 0)
    private void cove$move(AbstractClientPlayer player, float t, float pitch, InteractionHand hand, float swing, ItemStack item, float equip, PoseStack pose, SubmitNodeCollector out, int light, CallbackInfo ci) {
        if (item.isEmpty()) return;
        boolean right = (hand == InteractionHand.MAIN_HAND) == (player.getMainArm() == HumanoidArm.RIGHT);
        Hand.move(pose, right ? 1 : -1, item.getItem() instanceof ShieldItem);
    }

    @Inject(method = "renderItem", at = @At("HEAD"))
    private void cove$shape(LivingEntity entity, ItemStack item, ItemDisplayContext context, PoseStack pose, SubmitNodeCollector out, int light, CallbackInfo ci) {
        if (context.firstPerson()) Hand.shape(pose, context == ItemDisplayContext.FIRST_PERSON_LEFT_HAND ? -1 : 1);
    }

    @Inject(method = "swingArm", at = @At("HEAD"), cancellable = true)
    private void cove$swing(float t, PoseStack pose, int side, HumanoidArm arm, CallbackInfo ci) {
        if (Hand.swing(pose, t, side)) ci.cancel();
    }
}
