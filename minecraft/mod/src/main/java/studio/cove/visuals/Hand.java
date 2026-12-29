package studio.cove.visuals;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import net.minecraft.util.Mth;

/** Положение предмета в руке и анимации удара. Меняется только картинка. */
public final class Hand {
    private static final Config.Module VIEW = Config.module("viewModel"), SWING = Config.module("swing"), SHIELD = Config.module("lowShield");
    private static final Config.Setting SCALE = VIEW.get("scale"), X = VIEW.get("x"), Y = VIEW.get("y"), Z = VIEW.get("z"), TILT = VIEW.get("tilt");
    private static final Config.Setting STYLE = SWING.get("style"), SPEED = SWING.get("speed"), DROP = SHIELD.get("drop");

    private Hand() {}

    public static void move(PoseStack p, int side, boolean shield) {
        if (shield && SHIELD.on) p.translate(0, -DROP.num, 0);
        if (VIEW.on) p.translate(side * X.num * 0.5f, Y.num * 0.5f, -Z.num * 0.5f);
    }

    public static void shape(PoseStack p, int side) {
        if (!VIEW.on) return;
        p.mulPose(Axis.ZP.rotationDegrees(-side * TILT.num));
        p.scale(SCALE.num, SCALE.num, SCALE.num);
    }

    /** Возвращает true, если нарисовал свой взмах вместо стандартного. */
    public static boolean swing(PoseStack p, float t, int side) {
        if (!SWING.on) return false;
        float ease = t * t * (3 - 2 * t);
        float wave = Mth.sin(ease * Mth.PI);
        switch (STYLE.str) {
            case "spin" -> {
                p.translate(-side * 0.18f * wave, 0.28f * wave, -0.35f * wave);
                p.mulPose(Axis.XP.rotationDegrees(-360 * ease));
            }
            case "stab" -> {
                p.translate(-side * 0.16f * wave, 0.12f * wave, -0.55f * wave);
                p.mulPose(Axis.XP.rotationDegrees(-62 * wave));
                p.mulPose(Axis.ZP.rotationDegrees(side * 10 * wave));
            }
            case "down" -> {
                p.translate(-side * 0.22f * wave, 0.18f * wave, -0.1f * wave);
                p.mulPose(Axis.XP.rotationDegrees(-95 * wave));
            }
            default -> {
                p.translate(-side * 0.2f * wave, 0.06f * wave, -0.12f * wave);
                p.mulPose(Axis.YP.rotationDegrees(side * 22 * wave));
                p.mulPose(Axis.XP.rotationDegrees(-56 * wave));
                p.mulPose(Axis.ZP.rotationDegrees(-side * 24 * wave));
            }
        }
        return true;
    }

    public static int duration(int vanilla) {
        return SWING.on ? Math.max(2, Math.round(vanilla * SPEED.num)) : vanilla;
    }
}
