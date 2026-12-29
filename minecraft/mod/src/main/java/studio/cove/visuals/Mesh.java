package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.BlendFunction;
import com.mojang.blaze3d.pipeline.RenderPipeline;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.MeshData;
import com.mojang.blaze3d.vertex.Tesselator;
import com.mojang.blaze3d.vertex.VertexFormat;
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

/** Чем и как рисуем в мире. Всё проверяется по глубине, поэтому сквозь стены ничего не видно. */
final class Mesh extends Shapes {
    static final RenderPipeline TEXTURED = textured("textured", BlendFunction.TRANSLUCENT), TEXTURED_GLOW = textured("textured_glow", BlendFunction.LIGHTNING);
    static final RenderType FILL = RenderType.create("cove_fill", RenderSetup.builder(colored("fill", BlendFunction.TRANSLUCENT)).createRenderSetup());
    static final RenderType FILL_GLOW = RenderType.create("cove_fill_glow", RenderSetup.builder(colored("fill_glow", BlendFunction.LIGHTNING)).createRenderSetup());
    static final RenderType LINES = RenderType.create("cove_lines", RenderSetup.builder(RenderPipelines.LINES_TRANSLUCENT).createRenderSetup());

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
}
