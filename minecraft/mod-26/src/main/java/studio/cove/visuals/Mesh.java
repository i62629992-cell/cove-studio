package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.RenderPipeline;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.renderpearl.api.commands.RenderPass;
import com.mojang.renderpearl.api.pipeline.BlendFunction;
import com.mojang.renderpearl.api.pipeline.ColorTargetState;
import com.mojang.renderpearl.api.pipeline.CompareOp;
import com.mojang.renderpearl.api.pipeline.DepthStencilState;
import com.mojang.renderpearl.api.pipeline.PrimitiveTopology;
import java.util.ArrayList;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLifecycleEvents;
import net.fabricmc.fabric.api.client.rendering.v1.level.LevelRenderEvents;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.font.TextRenderable;
import net.minecraft.client.renderer.BindGroupLayouts;
import net.minecraft.client.renderer.StagedVertexBuffer;
import net.minecraft.client.renderer.oit.OitStage;
import net.minecraft.client.renderer.pipeline.RenderPipelines;
import net.minecraft.client.renderer.pipeline.variant.LineRenderPipelineVariant;
import net.minecraft.client.renderer.rendertype.PreparedRenderType;
import net.minecraft.client.renderer.rendertype.RenderSetup;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.phys.Vec3;
import org.joml.Matrix4f;

/**
 * Чем и как рисуем в мире. Всё проверяется по глубине, поэтому сквозь стены ничего не видно.
 * В 26.4 весь мир рисуется одним проходом: сначала складываем вершины, потом один раз отправляем их видеокарте, и уже внутри прохода игры рисуем.
 */
public final class Mesh extends Shapes {
    private static final Function<OitStage, RenderPipeline> TEXTURED = effect("textured", BlendFunction.TRANSLUCENT, true), TEXTURED_GLOW = effect("textured_glow", BlendFunction.LIGHTNING, true);
    static final RenderType FILL = RenderType.create("cove_fill", RenderSetup.builder(effect("fill", BlendFunction.TRANSLUCENT, false)).createRenderSetup());
    static final RenderType FILL_GLOW = RenderType.create("cove_fill_glow", RenderSetup.builder(effect("fill_glow", BlendFunction.LIGHTNING, false)).createRenderSetup());
    static final RenderType LINES = RenderType.create("cove_lines", RenderSetup.nonOitBuilder(RenderPipelines.lines(new RenderPipelines.LinesParameters(LineRenderPipelineVariant.TRANSLUCENT_NO_DEPTH_WRITE, null))).createRenderSetup());

    private record Job(PreparedRenderType type, StagedVertexBuffer.Draw draw) {}

    private static final StagedVertexBuffer STORE = new StagedVertexBuffer(() -> "Cove", 1 << 18);
    /** Эффекты рисуются до воды и стекла, рамка блока после них. */
    private static final List<Job> WORLD = new ArrayList<>(), TOP = new ArrayList<>();
    private static List<Job> jobs = WORLD;

    private Mesh() {}

    static void register() {
        LevelRenderEvents.COLLECT_SUBMITS.register(c -> {
            forget();
            Loot.submit(c);
            Scene.render();
            jobs = TOP;
            Scene.block();
            jobs = WORLD;
        });
        LevelRenderEvents.BEFORE_RENDER_PASS.register(c -> STORE.upload());
        LevelRenderEvents.END_MAIN.register(c -> {
            // С улучшенной прозрачностью вода и стекло рисуются уже после этого
            effects(c.renderPass());
            draw(TOP, c.renderPass());
        });
        LevelRenderEvents.AFTER_RENDER_PASS.register(c -> forget());
        ClientLifecycleEvents.CLIENT_STOPPING.register(mc -> STORE.close());
    }

    /** Небо в 26.4 кладётся поверх пустых мест уже после блоков и существ, поэтому эффекты идут за ним. */
    public static void effects(RenderPass pass) {
        draw(WORLD, pass);
    }

    private static void draw(List<Job> all, RenderPass pass) {
        for (Job j : all) {
            StagedVertexBuffer.ExecuteInfo info = STORE.getExecuteInfo(j.draw);
            if (info != null) j.type.drawFromBuffer(info, pass);
        }
        all.clear();
    }

    private static void forget() {
        WORLD.clear();
        TOP.clear();
        STORE.endFrame();
    }

    /** С улучшенной прозрачностью игра рисует полупрозрачное в три захода, и для каждого нужен свой вариант. */
    private static Function<OitStage, RenderPipeline> effect(String name, BlendFunction blend, boolean textured) {
        RenderPipeline[] all = new RenderPipeline[OitStage.values().length + 1];
        for (int i = 0; i < all.length; i++) {
            RenderPipeline.Builder b = RenderPipeline.builder(RenderPipelines.GLOBALS_SNIPPET)
                .withBindGroupLayout(BindGroupLayouts.PROJECTION).withBindGroupLayout(BindGroupLayouts.DYNAMIC_TRANSFORMS).withBindGroupLayout(BindGroupLayouts.FOG)
                .withVertexShader(Cove.id("core/effect")).withFragmentShader(Cove.id("core/effect")).withCull(false)
                .withVertexBinding(0, textured ? DefaultVertexFormat.POSITION_TEX_COLOR : DefaultVertexFormat.POSITION_COLOR).withPrimitiveTopology(PrimitiveTopology.QUADS);
            if (textured) b.withShaderDefine("TEXTURED").withBindGroupLayout(BindGroupLayouts.SAMPLER0);
            if (i == 0) {
                b.withColorTargetState(new ColorTargetState(blend)).withDepthStencilState(new DepthStencilState(CompareOp.GREATER_THAN_OR_EQUAL, false));
            } else {
                if (blend == BlendFunction.LIGHTNING) b.withShaderDefine("OIT_ADDITIVE");
                b.withSnippet(switch (OitStage.values()[i - 1]) {
                    case DEPTH_BOUNDS -> RenderPipelines.OIT_DEPTH_BOUNDS_SNIPPET;
                    case TRANSMITTANCE -> RenderPipelines.OIT_TRANSMITTANCE_SNIPPET;
                    case ACCUMULATE -> RenderPipelines.OIT_ACCUMULATE_SNIPPET;
                });
            }
            all[i] = b.withLocation(Cove.id("pipeline/" + name + (i == 0 ? "" : "_oit" + i))).build();
        }
        return stage -> all[stage == null ? 0 : stage.ordinal() + 1];
    }

    static RenderType texture(Identifier id, boolean glow) {
        return RenderType.create("cove_" + id.getPath(), RenderSetup.builder(glow ? TEXTURED_GLOW : TEXTURED).withTexture("Sampler0", id).createRenderSetup());
    }

    static VertexConsumer begin(RenderType type) {
        return STORE.getVertexBuilder(add(type));
    }

    private static StagedVertexBuffer.Draw add(RenderType type) {
        StagedVertexBuffer.Draw d = STORE.appendDraw(type.format(), type.primitiveTopology());
        jobs.add(new Job(type.prepare(), d));
        return d;
    }

    static void end(RenderType type, VertexConsumer b) {}

    static Ink ink() {
        return new Ink();
    }

    /** Надписи: буквы одного шрифта складываются вместе. */
    static final class Ink {
        private final Map<RenderType, StagedVertexBuffer.Draw> open = new IdentityHashMap<>();

        void text(Font font, Component s, float x, float y, int argb, Matrix4f at) {
            font.prepareText(s.getVisualOrderText(), x, y, argb, false, false, 0).visit(new Font.GlyphVisitor() {
                @Override
                public void acceptRenderable(TextRenderable r) {
                    r.render(at, STORE.getVertexBuilder(open.computeIfAbsent(r.renderType(Font.DisplayMode.NORMAL), Mesh::add)), 15728880, false);
                }
            });
        }

        void endBatch() {}
    }

    /** Надпись в мире: повёрнута к камере, стены её закрывают. */
    record Text(Font font, Matrix4f at, Matrix4f front) {
        void draw(Ink out, Component s, float x, float y, int rgb, float a) {
            out.text(font, s, x + 0.6f, y + 0.6f, Draw.alpha(0x050912, Math.max(0.05f, a * 0.8f)), at);
            out.text(font, s, x, y, Draw.alpha(rgb, Math.max(0.05f, a)), front);
        }

        void center(Ink out, String s, float y, int rgb, float a) {
            Component c = Draw.of(s);
            draw(out, c, -font.width(c) / 2f, y, rgb, a);
        }
    }

    static Text text(Minecraft mc, Vec3 p, float scale) {
        Matrix4f m = new Matrix4f().translate((float) p.x, (float) p.y, (float) p.z).rotate(mc.gameRenderer.mainCamera().rotation()).scale(scale, -scale, scale);
        return new Text(mc.font, m, new Matrix4f(m).translate(0, 0, 0.05f));
    }
}
