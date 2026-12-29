package studio.cove.visuals.mixin;

import net.minecraft.client.renderer.LightmapRenderStateExtractor;
import net.minecraft.client.renderer.state.LightmapRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.View;

@Mixin(LightmapRenderStateExtractor.class)
abstract class LightmapMixin {
    @Shadow private boolean needsUpdate;
    @Unique private boolean cove$was;

    /** Переключатель должен сработать сразу, а не когда свет изменится сам. */
    @Inject(method = "extract", at = @At("HEAD"))
    private void cove$fresh(LightmapRenderState state, float t, CallbackInfo ci) {
        if (cove$was == View.bright()) return;
        cove$was = !cove$was;
        needsUpdate = true;
    }

    /** Ровный белый свет вместо общего фона: темнота пропадает совсем. */
    @Inject(method = "extract", at = @At("TAIL"))
    private void cove$bright(LightmapRenderState state, float t, CallbackInfo ci) {
        if (state.needsUpdate && View.bright()) state.ambientColor = LightmapRenderStateExtractor.WHITE;
    }
}
