package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.RenderPipeline;
import com.mojang.blaze3d.pipeline.RenderTarget;
import com.mojang.blaze3d.pipeline.TextureTarget;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.renderpearl.api.GpuFormat;
import com.mojang.renderpearl.api.commands.RenderPass;
import com.mojang.renderpearl.api.pipeline.BindGroupLayout;
import com.mojang.renderpearl.api.pipeline.ColorTargetState;
import com.mojang.renderpearl.api.pipeline.PrimitiveTopology;
import com.mojang.renderpearl.api.pipeline.UniformType;
import com.mojang.renderpearl.api.textures.FilterMode;
import java.util.Optional;
import net.minecraft.client.Camera;
import net.minecraft.client.CameraType;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.BindGroupLayouts;
import net.minecraft.client.renderer.RenderPassLayouts;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.phys.Vec3;
import org.joml.Matrix4f;
import org.joml.Vector4f;
import org.jspecify.annotations.Nullable;

/** Плавное движение: в кадре остаётся быстро гаснущий след прошлых. Мир и рука размываются, интерфейс рисуется позже и остаётся чётким. */
public final class Blur {
    private static final Config.Module M = Config.module("blur");
    private static final Config.Setting POWER = M.get("power");
    private static final RenderPipeline MIX = RenderPipeline.builder()
        .withLocation(Cove.id("pipeline/blur"))
        .withVertexShader("core/screentriangle").withFragmentShader(Cove.id("core/blur"))
        .withBindGroupLayout(BindGroupLayout.builder().withUniform("Now", UniformType.COMBINED_IMAGE_SAMPLER).withUniform("Past", UniformType.COMBINED_IMAGE_SAMPLER).build())
        .withBindGroupLayout(BindGroupLayouts.DYNAMIC_TRANSFORMS)
        .withColorTargetState(ColorTargetState.DEFAULT).withPrimitiveTopology(PrimitiveTopology.TRIANGLES).build();

    @Nullable private static TextureTarget past, next;
    @Nullable private static ClientLevel level;
    @Nullable private static Entity eye;
    @Nullable private static CameraType view;
    private static Vec3 at = Vec3.ZERO;
    private static boolean ready;
    private static long last;

    private Blur() {}

    /** Мир и рука готовы, интерфейса ещё нет. */
    public static void render() {
        if (!M.on) {
            free();
            return;
        }
        Minecraft mc = Minecraft.getInstance();
        RenderTarget main = mc.gameRenderer.mainRenderTarget();
        if (past != null && (past.width != main.width || past.height != main.height)) free();
        long now = System.nanoTime();
        float dt = (now - last) / 1e9f;
        last = now;
        if (mc.gui.screen() != null || mc.gui.overlay() != null) {
            ready = false;
            return;
        }
        // Телепорт, другой мир, смена вида: старую картинку не тянем
        Camera camera = mc.gameRenderer.mainCamera();
        if (level != mc.level || eye != camera.entity() || view != mc.options.getCameraType() || at.distanceToSqr(camera.position()) > 64) ready = false;
        level = mc.level;
        eye = camera.entity();
        view = mc.options.getCameraType();
        at = camera.position();
        if (past == null) {
            past = new TextureTarget("Cove blur A", main.width, main.height, GpuFormat.RGBA8_UNORM, null);
            next = new TextureTarget("Cove blur B", main.width, main.height, GpuFormat.RGBA8_UNORM, null);
        }
        // Сила задана для 60 кадров в секунду: при любом FPS след гаснет за одно и то же время
        float keep = ready ? (float) Math.pow(POWER.num, dt * 60) : 0;
        if (keep < 0.01f) {
            past.copyColorFrom(main);
            ready = true;
            return;
        }
        var data = RenderSystem.getDynamicUniforms().writeTransform(new Matrix4f(), new Vector4f(1, 1, 1, keep));
        var sampler = RenderSystem.getSamplerCache().getClampToEdge(FilterMode.NEAREST);
        try (RenderPass pass = RenderSystem.getDevice().createCommandEncoder().createRenderPass(() -> "Cove blur", RenderPassLayouts.COLOR_ONLY, next.getColorTextureView(), Optional.empty())) {
            pass.setPipeline(RenderSystem.getCompiledPipeline(MIX, pass.activeSubpass()));
            pass.setUniform("DynamicTransforms", data);
            pass.setUniform("Now", main.getColorTextureView(), sampler);
            pass.setUniform("Past", past.getColorTextureView(), sampler);
            pass.draw(3, 1, 0, 0);
        }
        main.copyColorFrom(next);
        TextureTarget t = past;
        past = next;
        next = t;
    }

    private static void free() {
        ready = false;
        if (past == null) return;
        past.destroyBuffers();
        next.destroyBuffers();
        past = next = null;
        level = null;
        eye = null;
    }
}
