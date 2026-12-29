package studio.cove.visuals;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.player.PlayerModel;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.entity.layers.RenderLayer;
import net.minecraft.client.renderer.entity.state.AvatarRenderState;
import net.minecraft.util.Mth;

/** Светящийся конус над головой. Повторяет повороты головы. */
final class ChinaHat extends RenderLayer<AvatarRenderState, PlayerModel> {
    private static final int PARTS = 56;
    private static final Config.Module HAT = Config.module("chinaHat");
    private static final Config.Setting STYLE = HAT.get("style"), RADIUS = HAT.get("radius"), HEIGHT = HAT.get("height"), ALPHA = HAT.get("alpha"), ALL = HAT.get("all");

    ChinaHat(RenderLayerParent<AvatarRenderState, PlayerModel> parent) {
        super(parent);
    }

    @Override
    public void submit(PoseStack pose, SubmitNodeCollector out, int light, AvatarRenderState state, float yaw, float pitch) {
        if (!HAT.on || state.isInvisible) return;
        Minecraft mc = Minecraft.getInstance();
        if (!ALL.bool && (mc.player == null || state.id != mc.player.getId())) return;
        pose.pushPose();
        getParentModel().head.translateAndRotate(pose);
        float r = RADIUS.num, base = -0.47f, top = base - HEIGHT.num - 0.06f;
        float spin = (Cove.now() % 7000) / 7000f;
        if (STYLE.is("halo")) {
            float up = -0.62f - HEIGHT.num * 0.5f + Mth.sin(spin * Mth.TWO_PI) * 0.02f, in = r * 0.42f, wide = r * 0.62f;
            out.order(100).submitCustomGeometry(pose, Mesh.FILL_GLOW, (at, v) -> {
                for (int i = 0; i < PARTS; i++) {
                    float a = i * Mth.TWO_PI / PARTS, b = (i + 1) * Mth.TWO_PI / PARTS;
                    int ca = shade(i / (float) PARTS + spin), cb = shade((i + 1) / (float) PARTS + spin);
                    float ax = Mth.cos(a), az = Mth.sin(a), bx = Mth.cos(b), bz = Mth.sin(b), mid = (in + wide) / 2;
                    band(v, at, ax, az, bx, bz, in, mid, up, up, 0, ALPHA.num, ca, cb);
                    band(v, at, ax, az, bx, bz, mid, wide, up, up, ALPHA.num, 0, ca, cb);
                    // Плотное ядро из двух полос, чтобы нимб был виден и строго сбоку
                    band(v, at, ax, az, bx, bz, mid - 0.02f, mid + 0.02f, up - 0.012f, up + 0.012f, ALPHA.num, ALPHA.num, ca, cb);
                    band(v, at, ax, az, bx, bz, mid - 0.02f, mid + 0.02f, up + 0.012f, up - 0.012f, ALPHA.num, ALPHA.num, ca, cb);
                }
            });
            pose.popPose();
            return;
        }
        out.order(100).submitCustomGeometry(pose, Mesh.FILL, (at, v) -> {
            for (int i = 0; i < PARTS; i++) {
                float a = i * Mth.TWO_PI / PARTS, b = (i + 1) * Mth.TWO_PI / PARTS;
                int ca = shade(i / (float) PARTS + spin), cb = shade((i + 1) / (float) PARTS + spin);
                float ax = Mth.cos(a), az = Mth.sin(a), bx = Mth.cos(b), bz = Mth.sin(b);
                put(v, at, 0, top, 0, Draw.alpha(Draw.mix(ca, 0xFFFFFF, 0.35f), ALPHA.num));
                put(v, at, 0, top, 0, Draw.alpha(Draw.mix(cb, 0xFFFFFF, 0.35f), ALPHA.num));
                put(v, at, bx * r, base, bz * r, Draw.alpha(cb, ALPHA.num * 0.55f));
                put(v, at, ax * r, base, az * r, Draw.alpha(ca, ALPHA.num * 0.55f));
                // тонкая яркая кромка
                float k = r + 0.018f;
                put(v, at, ax * r, base, az * r, Draw.alpha(Draw.mix(ca, 0xFFFFFF, 0.45f), Math.min(1, ALPHA.num + 0.25f)));
                put(v, at, bx * r, base, bz * r, Draw.alpha(Draw.mix(cb, 0xFFFFFF, 0.45f), Math.min(1, ALPHA.num + 0.25f)));
                put(v, at, bx * k, base + 0.012f, bz * k, Draw.alpha(cb, ALPHA.num));
                put(v, at, ax * k, base + 0.012f, az * k, Draw.alpha(ca, ALPHA.num));
            }
        });
        pose.popPose();
    }

    private static void band(VertexConsumer v, PoseStack.Pose at, float ax, float az, float bx, float bz, float r1, float r2, float y1, float y2, float a1, float a2, int ca, int cb) {
        put(v, at, ax * r1, y1, az * r1, Draw.alpha(ca, a1));
        put(v, at, bx * r1, y1, bz * r1, Draw.alpha(cb, a1));
        put(v, at, bx * r2, y2, bz * r2, Draw.alpha(cb, a2));
        put(v, at, ax * r2, y2, az * r2, Draw.alpha(ca, a2));
    }

    private static int shade(float t) {
        return Draw.mix(Config.accent, Config.accent2, 0.5f - 0.5f * Mth.cos(t * Mth.TWO_PI));
    }

    private static void put(VertexConsumer v, PoseStack.Pose at, float x, float y, float z, int argb) {
        v.addVertex(at, x, y, z).setColor(argb);
    }
}
