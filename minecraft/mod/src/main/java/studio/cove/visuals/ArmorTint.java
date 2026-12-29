package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.BlendFunction;
import com.mojang.blaze3d.pipeline.RenderPipeline;
import java.util.function.Function;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.client.renderer.entity.state.AvatarRenderState;
import net.minecraft.client.renderer.entity.state.HumanoidRenderState;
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
    private static final Function<Identifier, RenderType> LIT = types("armor_lit", "PER_FACE_LIGHTING"), SHINE = types("armor_shine", "NO_CARDINAL_LIGHTING", "EMISSIVE"), FLASH = types("armor_flash", "NO_CARDINAL_LIGHTING", "FLAT");

    private ArmorTint() {}

    private static Function<Identifier, RenderType> types(String name, String... defines) {
        RenderPipeline.Builder b = RenderPipeline.builder(RenderPipelines.ENTITY_SNIPPET)
            .withLocation(Cove.id("pipeline/" + name)).withFragmentShader(Cove.id("core/armor"))
            .withShaderDefine("NO_OVERLAY").withBlend(BlendFunction.TRANSLUCENT).withDepthWrite(false).withCull(false);
        for (String d : defines) b.withShaderDefine(d);
        RenderPipeline p = b.build();
        return Util.memoize(id -> RenderType.create("cove_" + name, RenderSetup.builder(p).withTexture("Sampler0", id).useLightmap().setLayeringTransform(LayeringTransform.VIEW_OFFSET_Z_LAYERING).createRenderSetup()));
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
