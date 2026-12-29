package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.BlendFunction;
import com.mojang.blaze3d.pipeline.RenderPipeline;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.MeshData;
import com.mojang.blaze3d.vertex.Tesselator;
import com.mojang.blaze3d.vertex.VertexFormat;
import net.minecraft.client.Camera;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.client.renderer.rendertype.RenderSetup;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.phys.Vec3;
import org.joml.Matrix4f;
import org.joml.Vector3f;

/** Общие заготовки для рисования в мире. Всё проверяется по глубине, поэтому сквозь стены ничего не видно. */
final class Mesh {
    static final RenderPipeline TEXTURED = textured("textured", BlendFunction.TRANSLUCENT), TEXTURED_GLOW = textured("textured_glow", BlendFunction.LIGHTNING);
    static final RenderType FILL = RenderType.create("cove_fill", RenderSetup.builder(colored("fill", BlendFunction.TRANSLUCENT)).createRenderSetup());
    static final RenderType FILL_GLOW = RenderType.create("cove_fill_glow", RenderSetup.builder(colored("fill_glow", BlendFunction.LIGHTNING)).createRenderSetup());
    static final RenderType LINES = RenderType.create("cove_lines", RenderSetup.builder(RenderPipelines.LINES_TRANSLUCENT).createRenderSetup());

    static final Vector3f RIGHT = new Vector3f(), UP = new Vector3f();

    private Mesh() {}

    private static RenderPipeline textured(String name, BlendFunction blend) {
        return RenderPipeline.builder(RenderPipelines.MATRICES_FOG_SNIPPET)
            .withLocation(Cove.id("pipeline/" + name))
            .withVertexShader(Cove.id("core/effect")).withFragmentShader(Cove.id("core/effect")).withShaderDefine("TEXTURED").withSampler("Sampler0")
            .withBlend(blend).withDepthWrite(false).withCull(false)
            .withVertexFormat(DefaultVertexFormat.POSITION_TEX_COLOR, VertexFormat.Mode.QUADS).build();
    }

    private static RenderPipeline colored(String name, BlendFunction blend) {
        return RenderPipeline.builder(RenderPipelines.MATRICES_FOG_SNIPPET)
            .withLocation(Cove.id("pipeline/" + name))
            .withVertexShader(Cove.id("core/effect")).withFragmentShader(Cove.id("core/effect"))
            .withBlend(blend).withDepthWrite(false).withCull(false)
            .withVertexFormat(DefaultVertexFormat.POSITION_COLOR, VertexFormat.Mode.QUADS).build();
    }

    static RenderType texture(Identifier id, boolean glow) {
        return RenderType.create("cove_" + id.getPath(), RenderSetup.builder(glow ? TEXTURED_GLOW : TEXTURED).withTexture("Sampler0", id).createRenderSetup());
    }

    static BufferBuilder begin(RenderType type) {
        return Tesselator.getInstance().begin(type.mode(), type.format());
    }

    static void end(RenderType type, BufferBuilder b) {
        MeshData mesh = b.build();
        if (mesh != null) type.draw(mesh);
    }

    static void face(Camera camera) {
        RIGHT.set(1, 0, 0).rotate(camera.rotation());
        UP.set(0, 1, 0).rotate(camera.rotation());
    }

    /** Квадрат, повёрнутый к камере. */
    static void sprite(BufferBuilder b, float x, float y, float z, float size, float rot, int argb) {
        float c = (float) Math.cos(rot) * size, s = (float) Math.sin(rot) * size;
        float ax = RIGHT.x * c + UP.x * s, ay = RIGHT.y * c + UP.y * s, az = RIGHT.z * c + UP.z * s;
        float bx = UP.x * c - RIGHT.x * s, by = UP.y * c - RIGHT.y * s, bz = UP.z * c - RIGHT.z * s;
        b.addVertex(x - ax - bx, y - ay - by, z - az - bz).setUv(0, 1).setColor(argb);
        b.addVertex(x + ax - bx, y + ay - by, z + az - bz).setUv(1, 1).setColor(argb);
        b.addVertex(x + ax + bx, y + ay + by, z + az + bz).setUv(1, 0).setColor(argb);
        b.addVertex(x - ax + bx, y - ay + by, z - az + bz).setUv(0, 0).setColor(argb);
    }

    /** Квадрат, лежащий на земле. */
    static void flat(BufferBuilder b, float x, float y, float z, float r, float rot, int argb) {
        float c = (float) Math.cos(rot) * r, s = (float) Math.sin(rot) * r;
        b.addVertex(x - c + s, y, z - s - c).setUv(0, 0).setColor(argb);
        b.addVertex(x + c + s, y, z + s - c).setUv(1, 0).setColor(argb);
        b.addVertex(x + c - s, y, z + s + c).setUv(1, 1).setColor(argb);
        b.addVertex(x - c - s, y, z - s + c).setUv(0, 1).setColor(argb);
    }

    /** Плоская табличка лицом к камере: размеры в блоках от точки p. */
    static void panel(BufferBuilder b, Vec3 p, float x1, float y1, float x2, float y2, int argb) {
        corner(b, p, x1, y1, argb);
        corner(b, p, x2, y1, argb);
        corner(b, p, x2, y2, argb);
        corner(b, p, x1, y2, argb);
    }

    private static void corner(BufferBuilder b, Vec3 p, float x, float y, int argb) {
        b.addVertex((float) p.x + RIGHT.x * x + UP.x * y, (float) p.y + RIGHT.y * x + UP.y * y, (float) p.z + RIGHT.z * x + UP.z * y).setColor(argb);
    }

    /** Вертикальный луч: яркий в середине, по бокам и кверху тает. */
    static void pillar(BufferBuilder b, float x, float y, float z, float w, float h, int low, int high) {
        float n = Math.max(0.01f, (float) Math.sqrt(RIGHT.x * RIGHT.x + RIGHT.z * RIGHT.z)), rx = RIGHT.x / n * w, rz = RIGHT.z / n * w;
        for (int side = -1; side <= 1; side += 2) {
            b.addVertex(x, y, z).setColor(low);
            b.addVertex(x + rx * side, y, z + rz * side).setColor(low & 0xFFFFFF);
            b.addVertex(x + rx * side, y + h, z + rz * side).setColor(high & 0xFFFFFF);
            b.addVertex(x, y + h, z).setColor(high);
        }
    }

    /** Надпись в мире: повёрнута к камере, стены её закрывают. */
    record Text(Font font, Matrix4f at, Matrix4f front) {
        void draw(MultiBufferSource out, Component s, float x, float y, int rgb, float a) {
            font.drawInBatch(s, x + 0.6f, y + 0.6f, Draw.alpha(0x050912, Math.max(0.05f, a * 0.8f)), false, at, out, Font.DisplayMode.NORMAL, 0, LightTexture.FULL_BRIGHT);
            font.drawInBatch(s, x, y, Draw.alpha(rgb, Math.max(0.05f, a)), false, front, out, Font.DisplayMode.NORMAL, 0, LightTexture.FULL_BRIGHT);
        }

        void center(MultiBufferSource out, String s, float y, int rgb, float a) {
            Component c = Draw.of(s);
            draw(out, c, -font.width(c) / 2f, y, rgb, a);
        }
    }

    static Text text(Minecraft mc, Vec3 p, float scale) {
        Matrix4f m = new Matrix4f().translate((float) p.x, (float) p.y, (float) p.z).rotate(mc.gameRenderer.getMainCamera().rotation()).scale(scale, -scale, scale);
        return new Text(mc.font, m, new Matrix4f(m).translate(0, 0, 0.05f));
    }

    static void line(BufferBuilder b, float x1, float y1, float z1, float x2, float y2, float z2, int c1, int c2, float width) {
        float dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, n = (float) Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (n < 1e-5f) return;
        b.addVertex(x1, y1, z1).setColor(c1).setNormal(dx / n, dy / n, dz / n).setLineWidth(width);
        b.addVertex(x2, y2, z2).setColor(c2).setNormal(dx / n, dy / n, dz / n).setLineWidth(width);
    }

    /** Стенки коробки: снизу один цвет, сверху другой. */
    static void walls(BufferBuilder b, float x1, float y1, float z1, float x2, float y2, float z2, int low, int high, boolean caps) {
        wall(b, x1, z1, x2, z1, y1, y2, low, high);
        wall(b, x2, z1, x2, z2, y1, y2, low, high);
        wall(b, x2, z2, x1, z2, y1, y2, low, high);
        wall(b, x1, z2, x1, z1, y1, y2, low, high);
        if (!caps) return;
        for (float y : new float[] {y1, y2}) {
            int c = y == y1 ? low : high;
            b.addVertex(x1, y, z1).setColor(c);
            b.addVertex(x2, y, z1).setColor(c);
            b.addVertex(x2, y, z2).setColor(c);
            b.addVertex(x1, y, z2).setColor(c);
        }
    }

    private static void wall(BufferBuilder b, float x1, float z1, float x2, float z2, float y1, float y2, int low, int high) {
        b.addVertex(x1, y1, z1).setColor(low);
        b.addVertex(x2, y1, z2).setColor(low);
        b.addVertex(x2, y2, z2).setColor(high);
        b.addVertex(x1, y2, z1).setColor(high);
    }

    /** Только уголки: по три коротких отрезка из каждой вершины. */
    static void corners(BufferBuilder b, float x1, float y1, float z1, float x2, float y2, float z2, int c, float w) {
        float dx = (x2 - x1) * 0.3f, dy = Math.min(0.45f, (y2 - y1) * 0.22f), dz = (z2 - z1) * 0.3f;
        for (int i = 0; i < 8; i++) {
            float x = (i & 1) == 0 ? x1 : x2, y = (i & 2) == 0 ? y1 : y2, z = (i & 4) == 0 ? z1 : z2;
            line(b, x, y, z, x + ((i & 1) == 0 ? dx : -dx), y, z, c, c, w);
            line(b, x, y, z, x, y + ((i & 2) == 0 ? dy : -dy), z, c, c, w);
            line(b, x, y, z, x, y, z + ((i & 4) == 0 ? dz : -dz), c, c, w);
        }
    }

    static void box(BufferBuilder b, float x1, float y1, float z1, float x2, float y2, float z2, int c, float w) {
        line(b, x1, y1, z1, x2, y1, z1, c, c, w);
        line(b, x2, y1, z1, x2, y1, z2, c, c, w);
        line(b, x2, y1, z2, x1, y1, z2, c, c, w);
        line(b, x1, y1, z2, x1, y1, z1, c, c, w);
        line(b, x1, y2, z1, x2, y2, z1, c, c, w);
        line(b, x2, y2, z1, x2, y2, z2, c, c, w);
        line(b, x2, y2, z2, x1, y2, z2, c, c, w);
        line(b, x1, y2, z2, x1, y2, z1, c, c, w);
        line(b, x1, y1, z1, x1, y2, z1, c, c, w);
        line(b, x2, y1, z1, x2, y2, z1, c, c, w);
        line(b, x2, y1, z2, x2, y2, z2, c, c, w);
        line(b, x1, y1, z2, x1, y2, z2, c, c, w);
    }
}
