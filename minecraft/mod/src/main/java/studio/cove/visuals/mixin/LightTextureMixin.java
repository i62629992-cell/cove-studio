package studio.cove.visuals.mixin;

import net.minecraft.client.renderer.LightTexture;
import org.joml.Vector3f;
import org.joml.Vector3fc;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.ModifyArg;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.View;

@Mixin(LightTexture.class)
abstract class LightTextureMixin {
    @Unique
    private static final Vector3fc WHITE = new Vector3f(1, 1, 1);
    @Unique
    private boolean cove$was;
    @Shadow
    private boolean updateLightTexture;

    /** Некоторые моды (BadOptimizations) обновляют свет, только когда он меняется. О нашем переключателе они не знают. */
    @Inject(method = "updateLightTexture", at = @At("HEAD"))
    private void cove$fresh(float delta, CallbackInfo ci) {
        if (cove$was == View.bright()) return;
        cove$was = !cove$was;
        updateLightTexture = true;
    }

    /** Первое число в наборе для шейдера света: насколько свет заменён ровным. Единица убирает темноту совсем. */
    @ModifyArg(method = "updateLightTexture", at = @At(value = "INVOKE", target = "Lcom/mojang/blaze3d/buffers/Std140Builder;putFloat(F)Lcom/mojang/blaze3d/buffers/Std140Builder;", ordinal = 0), require = 0)
    private float cove$bright(float ambient) {
        return View.bright() ? 1 : ambient;
    }

    @ModifyArg(method = "updateLightTexture", at = @At(value = "INVOKE", target = "Lcom/mojang/blaze3d/buffers/Std140Builder;putVec3(Lorg/joml/Vector3fc;)Lcom/mojang/blaze3d/buffers/Std140Builder;", ordinal = 1), require = 0)
    private Vector3fc cove$white(Vector3fc color) {
        return View.bright() ? WHITE : color;
    }
}
