package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import com.llamalad7.mixinextras.sugar.Local;
import com.llamalad7.mixinextras.sugar.Share;
import com.llamalad7.mixinextras.sugar.ref.LocalIntRef;
import com.llamalad7.mixinextras.sugar.ref.LocalRef;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.model.Model;
import net.minecraft.client.renderer.OrderedSubmitNodeCollector;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.layers.EquipmentLayerRenderer;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.client.renderer.texture.UvMapping;
import net.minecraft.resources.Identifier;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import studio.cove.visuals.ArmorTint;

@Mixin(EquipmentLayerRenderer.class)
abstract class EquipmentLayerRendererMixin {
    private static final String RENDER = "renderLayers(Lnet/minecraft/client/resources/model/EquipmentClientInfo$LayerType;Lnet/minecraft/resources/ResourceKey;Lnet/minecraft/client/model/Model;Ljava/lang/Object;Lnet/minecraft/world/item/ItemStack;Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;ILnet/minecraft/resources/Identifier;II)I";

    @WrapOperation(method = RENDER, at = {
        @At(value = "INVOKE", target = "Lnet/minecraft/client/renderer/rendertype/RenderTypes;armorCutoutNoCull(Lnet/minecraft/resources/Identifier;)Lnet/minecraft/client/renderer/rendertype/RenderType;"),
        @At(value = "INVOKE", target = "Lnet/minecraft/client/renderer/rendertype/RenderTypes;armorCutoutNoCullGlint(Lnet/minecraft/resources/Identifier;)Lnet/minecraft/client/renderer/rendertype/RenderType;")
    }, require = 0)
    private RenderType cove$texture(Identifier texture, Operation<RenderType> original, @Share("texture") LocalRef<Identifier> kept) {
        kept.set(texture);
        return original.call(texture);
    }

    /** Освобождаем место для своего слоя между слоями брони: обычные получают чётные номера. */
    @WrapOperation(method = RENDER, at = @At(value = "INVOKE", target = "Lnet/minecraft/client/renderer/SubmitNodeCollector;order(I)Lnet/minecraft/client/renderer/OrderedSubmitNodeCollector;"), require = 0)
    private OrderedSubmitNodeCollector cove$order(SubmitNodeCollector out, int order, Operation<OrderedSubmitNodeCollector> original, @Share("order") LocalIntRef kept) {
        int n = ArmorTint.on() ? order * 2 : order;
        kept.set(n);
        return original.call(out, n);
    }

    @WrapOperation(method = RENDER, at = @At(value = "INVOKE", ordinal = 0, target = "Lnet/minecraft/client/renderer/OrderedSubmitNodeCollector;submitModel(Lnet/minecraft/client/model/Model;Ljava/lang/Object;Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/rendertype/RenderType;IIILnet/minecraft/client/renderer/texture/UvMapping;I)V"), require = 0)
    private void cove$tint(OrderedSubmitNodeCollector out, Model<Object> model, Object state, PoseStack pose, RenderType type, int light, int overlay, int color, UvMapping uv, int outline, Operation<Void> original, @Share("texture") LocalRef<Identifier> kept, @Share("order") LocalIntRef order, @Local(argsOnly = true) SubmitNodeCollector all) {
        original.call(out, model, state, pose, type, light, overlay, color, uv, outline);
        Identifier texture = kept.get();
        if (texture == null || !ArmorTint.on()) return;
        RenderType tint = ArmorTint.type(state, texture), flash = ArmorTint.flash(state, texture);
        // Свой цвет ложится сразу на броню, под узоры. Вспышка от удара поверх всего
        if (tint != null) all.order(order.get() + 1).submitModel(model, state, pose, tint, light, OverlayTexture.NO_OVERLAY, ArmorTint.color(), null, 0);
        if (flash != null) all.order(20).submitModel(model, state, pose, flash, light, OverlayTexture.NO_OVERLAY, ArmorTint.flashColor(), null, 0);
    }
}
