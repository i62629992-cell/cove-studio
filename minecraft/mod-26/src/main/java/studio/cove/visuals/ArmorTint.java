package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.RenderPipeline;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.renderpearl.api.pipeline.BlendFunction;
import com.mojang.renderpearl.api.pipeline.ColorTargetState;
import com.mojang.renderpearl.api.pipeline.CompareOp;
import com.mojang.renderpearl.api.pipeline.DepthStencilState;
import com.mojang.renderpearl.api.pipeline.PrimitiveTopology;
import java.util.function.Function;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.BindGroupLayouts;
import net.minecraft.client.renderer.entity.state.AvatarRenderState;
import net.minecraft.client.renderer.entity.state.HumanoidRenderState;
import net.minecraft.client.renderer.pipeline.RenderPipelines;
import net.minecraft.client.renderer.rendertype.LayeringTransform;
import net.minecraft.client.renderer.rendertype.RenderSetup;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.resources.Identifier;
import net.minecraft.util.Util;

/** Цвет брони: поверх обычной брони кладётся тот же рисунок, но в выбранном цвете. */
public final class ArmorTint {
    private static final Config.Module TINT = Config.module("armorColor"), HURT = Config.module("hitColor");
    private static final Config.Setting WHO = TINT.get("who"), COLOR = TINT.get("color"), ALPHA = TINT.get("alpha"), GLOW = TINT.get("glow");
    private static final Config.Setting H_ARMOR = HURT.get("armor"), H_COLOR = HURT.get("color"), H_ALPHA = HURT.get("alpha");
    private static final Function<Identifier, RenderType> LIT = types("armor_lit", true, "PER_FACE_LIGHTING"), SHINE = types("armor_shine", false, "NO_CARDINAL_LIGHTING"), FLASH = types("armor_flash", true, "NO_CARDINAL_LIGHTING", "FLAT");

    private ArmorTint() {}

    private static Function<Identifier, RenderType> types(String name, boolean dark, String... defines) {
        RenderPipeline.Builder b = RenderPipeline.builder(RenderPipelines.GLOBALS_SNIPPET)
            .withBindGroupLayout(BindGroupLayouts.PROJECTION).withBindGroupLayout(BindGroupLayouts.DYNAMIC_TRANSFORMS).withBindGroupLayout(BindGroupLayouts.FOG).withBindGroupLayout(BindGroupLayouts.SAMPLER0)
            .withLocation(Cove.id("pipeline/" + name)).withVertexShader("core/entity").withFragmentShader(Cove.id("core/armor"))
            .withVertexBinding(0, DefaultVertexFormat.ENTITY).withPrimitiveTopology(PrimitiveTopology.QUADS).withShaderDefine("NO_OVERLAY").withCull(false)
            .withColorTargetState(new ColorTargetState(BlendFunction.TRANSLUCENT)).withDepthStencilState(new DepthStencilState(CompareOp.GREATER_THAN_OR_EQUAL, false));
        for (String d : defines) {
            b.withShaderDefine(d);
            if (d.equals("PER_FACE_LIGHTING")) b.withBindGroupLayout(BindGroupLayouts.LIGHTING);
        }
        if (dark) b.withBindGroupLayout(BindGroupLayouts.SAMPLER2);
        else b.withShaderDefine("EMISSIVE");
        RenderPipeline p = b.build();
        return Util.memoize(id -> {
            RenderSetup.RenderSetupBuilder s = RenderSetup.nonOitBuilder(p).withTexture("Sampler0", id).setLayeringTransform(LayeringTransform.VIEW_OFFSET_Z_LAYERING).withForcedSolidModelPhase();
            return RenderType.create("cove_" + name, (dark ? s.useLightmap() : s).createRenderSetup());
        });
    }

    /** Нужно ли вообще вмешиваться в отрисовку брони. */
    public static boolean on() {
        return TINT.on || HURT.on && H_ARMOR.bool;
    }

    /** Чем покрасить броню этого существа, или null. */
    public static RenderType type(Object state, Identifier texture) {
        return TINT.on && state instanceof HumanoidRenderState h && ours(h) ? (GLOW.bool ? SHINE : LIT).apply(texture) : null;
    }

    public static int color() {
        return Draw.alpha(COLOR.color(), ALPHA.num);
    }

    /** Вспышка после удара: обычная игра красит только тело, а броню оставляет как есть. */
    public static RenderType flash(Object state, Identifier texture) {
        return HURT.on && H_ARMOR.bool && state instanceof HumanoidRenderState h && h.hasRedOverlay ? FLASH.apply(texture) : null;
    }

    public static int flashColor() {
        return Draw.alpha(H_COLOR.color(), H_ALPHA.num);
    }

    private static boolean ours(HumanoidRenderState h) {
        if (WHO.is("all")) return true;
        Minecraft mc = Minecraft.getInstance();
        return (h instanceof AvatarRenderState a && mc.player != null && a.id == mc.player.getId()) == WHO.is("me");
    }
}
