package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.RenderPipeline;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.ByteBufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.MeshData;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.blaze3d.vertex.VertexFormat;
import com.mojang.renderpearl.api.buffers.GpuBuffer;
import com.mojang.renderpearl.api.commands.RenderPass;
import com.mojang.renderpearl.api.pipeline.ColorTargetState;
import com.mojang.renderpearl.api.pipeline.PrimitiveTopology;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.BindGroupLayouts;
import net.minecraft.client.renderer.pipeline.RenderPipelines;
import net.minecraft.client.renderer.texture.TextureHandle;
import net.minecraft.world.level.dimension.DimensionType.Skybox;
import org.joml.Vector4f;
import org.jspecify.annotations.Nullable;

/** Своё небо: купол с нарисованной картинкой, который медленно вращается. */
public final class Sky {
    private static final Config.Module SKY = Config.module("sky"), FOG = Config.module("fog");
    private static final Config.Setting STYLE = SKY.get("style"), SPEED = SKY.get("speed"), BRIGHT = SKY.get("bright"), FOG_COLOR = FOG.get("color");
    private static final RenderPipeline PIPELINE = RenderPipeline.builder(RenderPipelines.GLOBALS_SNIPPET)
        .withBindGroupLayout(BindGroupLayouts.PROJECTION).withBindGroupLayout(BindGroupLayouts.DYNAMIC_TRANSFORMS).withBindGroupLayout(BindGroupLayouts.SAMPLER0)
        .withLocation(Cove.id("pipeline/sky"))
        .withVertexShader("core/position_tex_color").withFragmentShader("core/position_tex_color")
        .withColorTargetState(ColorTargetState.DEFAULT).withCull(false)
        .withVertexBinding(0, DefaultVertexFormat.POSITION_TEX_COLOR).withPrimitiveTopology(PrimitiveTopology.QUADS).build();
    private static final int RINGS = 20, PARTS = 48;

    @Nullable private static GpuBuffer dome;
    private static double turn;
    private static long last = System.nanoTime();

    private Sky() {}

    /** Небо есть только в обычном мире: в Энде и Нижнем мире остаётся своё. */
    public static boolean active() {
        ClientLevel level = Minecraft.getInstance().level;
        return SKY.on && level != null && level.dimensionType().skybox() == Skybox.OVERWORLD;
    }

    /** Цвет дымки у горизонта, чтобы земля сливалась с небом. Null, если менять не нужно. */
    @Nullable
    public static Vector4f fog() {
        if (FOG.on) return color(FOG_COLOR.color(), 1);
        if (!active()) return null;
        return color(switch (STYLE.str) {
            case "storm" -> 0x77828E;
            case "aurora" -> 0x14304A;
            case "sunset" -> 0xF59A66;
            default -> 0x1C4A9C;
        }, BRIGHT.num);
    }

    private static Vector4f color(int rgb, float k) {
        return new Vector4f(Math.min(1, (rgb >> 16 & 255) / 255f * k), Math.min(1, (rgb >> 8 & 255) / 255f * k), Math.min(1, (rgb & 255) / 255f * k), 1);
    }

    private static TextureHandle texture() {
        return Minecraft.getInstance().getTextureManager().getTexture(Cove.id("textures/sky/" + STYLE.str + ".png"));
    }

    /** До прохода игры: внутри него ни грузить картинку, ни собирать купол, ни растить общий буфер уже нельзя. */
    public static void prepare() {
        texture();
        if (dome == null) dome = build();
        RenderSystem.getSequentialBuffer(PrimitiveTopology.QUADS).getBuffer(RINGS * PARTS * 6);
        long now = System.nanoTime();
        turn = (turn + Math.min(0.1, (now - last) / 1e9) * SPEED.num * 0.012) % (Math.PI * 2);
        last = now;
    }

    private static GpuBuffer build() {
        VertexFormat format = DefaultVertexFormat.POSITION_TEX_COLOR;
        try (ByteBufferBuilder bytes = ByteBufferBuilder.exactlySized(format.getVertexSize() * RINGS * PARTS * 4)) {
            BufferBuilder b = new BufferBuilder(bytes, PrimitiveTopology.QUADS, format);
            for (int i = 0; i < RINGS; i++) {
                for (int k = 0; k < PARTS; k++) {
                    point(b, i, k);
                    point(b, i + 1, k);
                    point(b, i + 1, k + 1);
                    point(b, i, k + 1);
                }
            }
            try (MeshData mesh = b.buildOrThrow()) {
                return RenderSystem.getDevice().createBuffer(() -> "Cove sky", GpuBuffer.USAGE_VERTEX, mesh.vertexBuffer());
            }
        }
    }

    private static void point(VertexConsumer b, int ring, int part) {
        double r = ring / (double) RINGS, up = Math.PI / 2 * (1 - 1.06 * r), a = part * Math.PI * 2 / PARTS;
        float x = (float) (Math.cos(up) * Math.cos(a)), z = (float) (Math.cos(up) * Math.sin(a));
        b.addVertex(x * 100, (float) Math.sin(up) * 100, z * 100).setUv((float) (0.5 + 0.5 * r * Math.cos(a)), (float) (0.5 + 0.5 * r * Math.sin(a))).setColor(-1);
    }

    public static void draw(RenderPass pass) {
        if (dome == null) return;
        var texture = texture();
        float k = BRIGHT.num;
        var order = RenderSystem.getSequentialBuffer(PrimitiveTopology.QUADS);
        pass.setPipeline(RenderSystem.getCompiledPipeline(PIPELINE, pass.activeSubpass()));
        RenderSystem.bindDefaultUniforms(pass);
        pass.setUniform("DynamicTransforms", RenderSystem.getDynamicUniforms().writeTransform(RenderSystem.getModelViewMatrixCopy().rotateY((float) turn), new Vector4f(k, k, k, 1)));
        pass.setUniform("Sampler0", texture.textureView(), texture.sampler());
        pass.setVertexBuffer(0, dome.slice());
        pass.setIndexBuffer(order.getBuffer(), order.type());
        pass.drawIndexed(RINGS * PARTS * 6, 1, 0, 0, 0);
    }
}
