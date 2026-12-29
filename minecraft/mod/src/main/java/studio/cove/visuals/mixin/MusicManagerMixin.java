package studio.cove.visuals.mixin;

import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.client.sounds.MusicManager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import studio.cove.visuals.Music;

@Mixin(MusicManager.class)
abstract class MusicManagerMixin {
    @Shadow
    private SoundInstance currentMusic;

    @Shadow
    public abstract void stopPlaying();

    /** Пока играет музыка Cove, фоновая музыка игры молчит. */
    @Inject(method = "tick", at = @At("HEAD"), cancellable = true)
    private void cove$quiet(CallbackInfo ci) {
        if (!Music.playing()) return;
        if (currentMusic != null) stopPlaying();
        ci.cancel();
    }
}
