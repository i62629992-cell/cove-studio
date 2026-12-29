package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.RenderPipeline;
import com.mojang.blaze3d.pipeline.RenderTarget;
import com.mojang.blaze3d.pipeline.TextureTarget;
import com.mojang.blaze3d.platform.DepthTestFunction;
import com.mojang.blaze3d.shaders.UniformType;
import com.mojang.blaze3d.systems.RenderPass;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.textures.FilterMode;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.VertexFormat;
import java.util.OptionalInt;
import net.minecraft.client.Camera;
import net.minecraft.client.CameraType;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.phys.Vec3;
import org.joml.Matrix4f;
import org.joml.Vector3f;
import org.joml.Vector4f;
import org.jspecify.annotations.Nullable;

/** Плавное движение: в кадре остаётся быстро гаснущий след прошлых. Мир и рука размываются, интерфейс рисуется позже и остаётся чётким. */
public final class Blur {
    private static final Config.Module M = Config.module("blur");
    private static final Config.Setting POWER = M.get("power");
    private static final RenderPipeline MIX = RenderPipeline.builder()
        .withLocation(Cove.id("pipeline/blur"))
        .withVertexShader("core/screenquad").withFragmentShader(Cove.id("core/blur"))
        .withSampler("Now").withSampler("Past").withUniform("DynamicTransforms", UniformType.UNIFORM_BUFFER)
        .withDepthTestFunction(DepthTestFunction.NO_DEPTH_TEST).withDepthWrite(false)
        .withVertexFormat(DefaultVertexFormat.EMPTY, VertexFormat.Mode.TRIANGLES).build();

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
        RenderTarget main = mc.getMainRenderTarget();
        if (past != null && (past.width != main.width || past.height != main.height)) free();
        long now = System.nanoTime();
        float dt = (now - last) / 1e9f;
        last = now;
        if (mc.screen != null || mc.getOverlay() != null) {
            ready = false;
            return;
        }
        // Телепорт, другой мир, смена вида: старую картинку не тянем
        Camera camera = mc.gameRenderer.getMainCamera();
        if (level != mc.level || eye != camera.entity() || view != mc.options.getCameraType() || at.distanceToSqr(camera.position()) > 64) ready = false;
        level = mc.level;
        eye = camera.entity();
        view = mc.options.getCameraType();
        at = camera.position();
        if (past == null) {
            past = new TextureTarget("Cove blur A", main.width, main.height, false);
            next = new TextureTarget("Cove blur B", main.width, main.height, false);
        }
        // Сила задана для 60 кадров в секунду: при любом FPS след гаснет за одно и то же время
        float keep = ready ? (float) Math.pow(POWER.num, dt * 60) : 0;
        if (keep < 0.01f) {
            copy(main, past);
            ready = true;
            return;
        }
        var data = RenderSystem.getDynamicUniforms().writeTransform(RenderSystem.getModelViewMatrix(), new Vector4f(1, 1, 1, keep), new Vector3f(), new Matrix4f());
        var sampler = RenderSystem.getSamplerCache().getClampToEdge(FilterMode.NEAREST);
        try (RenderPass pass = RenderSystem.getDevice().createCommandEncoder().createRenderPass(() -> "Cove blur", next.getColorTextureView(), OptionalInt.empty())) {
            pass.setPipeline(MIX);
            pass.setUniform("DynamicTransforms", data);
            pass.bindTexture("Now", main.getColorTextureView(), sampler);
            pass.bindTexture("Past", past.getColorTextureView(), sampler);
            pass.draw(0, 3);
        }
        copy(next, main);
        TextureTarget t = past;
        past = next;
        next = t;
    }

    private static void copy(RenderTarget from, RenderTarget to) {
        RenderSystem.getDevice().createCommandEncoder().copyTextureToTexture(from.getColorTexture(), to.getColorTexture(), 0, 0, 0, 0, 0, from.width, from.height);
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
