package studio.cove.visuals.mixin;

import com.llamalad7.mixinextras.injector.ModifyExpressionValue;
import com.llamalad7.mixinextras.sugar.Local;
import net.minecraft.client.renderer.item.ItemModelResolver;
import net.minecraft.world.entity.ItemOwner;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import studio.cove.visuals.Weapon;

@Mixin(ItemModelResolver.class)
abstract class ItemModelResolverMixin {
    @ModifyExpressionValue(method = "appendItemLayers", at = @At(value = "INVOKE", target = "Lnet/minecraft/world/item/ItemStack;get(Lnet/minecraft/core/component/DataComponentType;)Ljava/lang/Object;"), require = 0)
    private Object cove$model(Object id, @Local(argsOnly = true) ItemOwner owner) {
        return Weapon.model(id, owner);
    }
}
