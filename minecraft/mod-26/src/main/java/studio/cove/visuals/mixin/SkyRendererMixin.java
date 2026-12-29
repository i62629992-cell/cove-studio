package studio.cove.visuals.mixin;

import com.mojang.renderpearl.api.commands.RenderPass;
import net.minecraft.client.renderer.SkyRenderer;
import net.minecraft.client.renderer.state.level.SkyRenderState;
import org.joml.Vector4f;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Sky;

@Mixin(SkyRenderer.class)
abstract class SkyRendererMixin {
    @Inject(method = "prepare", at = @At("HEAD"))
    private void cove$prepare(SkyRenderState state, CallbackInfo ci) {
        if (Sky.active()) Sky.prepare();
    }

    /** Своё небо целиком заменяет игровое: диск, солнце, звёзды и закат. */
    @Inject(method = "render", at = @At("HEAD"), cancellable = true)
    private void cove$sky(SkyRenderState state, RenderPass pass, Vector4f fog, CallbackInfo ci) {
        if (!Sky.active()) return;
        Sky.draw(pass);
        ci.cancel();
    }
}
