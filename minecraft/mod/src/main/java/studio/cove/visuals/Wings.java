package studio.cove.visuals;

import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.player.PlayerModel;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.entity.layers.RenderLayer;
import net.minecraft.client.renderer.entity.state.AvatarRenderState;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.util.Mth;

/** Светящиеся крылья за спиной. Машут медленно, а на бегу и в прыжке быстрее. */
final class Wings extends RenderLayer<AvatarRenderState, PlayerModel> {
    private static final Config.Module MOD = Config.module("wings");
    private static final Config.Setting SIZE = MOD.get("size"), ALPHA = MOD.get("alpha"), SPEED = MOD.get("speed"), COLOR = MOD.get("color"), TIP = MOD.get("tip"), ALL = MOD.get("all");
    private static final RenderType TYPE = Mesh.texture(Cove.id("textures/fx/wing.png"), true);
    private static final int PARTS = 10;

    Wings(RenderLayerParent<AvatarRenderState, PlayerModel> parent) {
        super(parent);
    }

    @Override
    public void submit(PoseStack pose, SubmitNodeCollector out, int light, AvatarRenderState state, float yaw, float pitch) {
        if (!MOD.on || state.isInvisible) return;
        Minecraft mc = Minecraft.getInstance();
        if (!ALL.bool && (mc.player == null || state.id != mc.player.getId())) return;
        float busy = Math.min(1, state.walkAnimationSpeed);
        double time = System.nanoTime() / 1e9 * SPEED.num;
        float wave = (float) Math.sin(time * 2.1 + Math.sin(time * 0.7) * 0.4), fold = 0.42f + busy * 0.12f + wave * (0.16f + busy * 0.1f);
        float size = 1.55f * SIZE.num;
        pose.pushPose();
        getParentModel().body.translateAndRotate(pose);
        pose.translate(0, 0.16f, 0.17f);
        out.order(100).submitCustomGeometry(pose, TYPE, (at, v) -> {
            for (int side = -1; side <= 1; side += 2) {
                float x = 0.03f * side, z = 0;
                for (int i = 0; i < PARTS; i++) {
                    float u1 = i / (float) PARTS, u2 = (i + 1) / (float) PARTS, bend = fold - u1 * (0.35f - wave * 0.22f);
                    float nx = x + side * Mth.cos(bend) * size / PARTS, nz = z + Mth.sin(bend) * size / PARTS;
                    int c1 = Draw.alpha(Draw.mix(COLOR.color(), TIP.color(), u1), ALPHA.num), c2 = Draw.alpha(Draw.mix(COLOR.color(), TIP.color(), u2), ALPHA.num);
                    float top = -0.52f * size, low = 0.48f * size;
                    v.addVertex(at, x, top, z).setUv(u1, 0).setColor(c1);
                    v.addVertex(at, nx, top, nz).setUv(u2, 0).setColor(c2);
                    v.addVertex(at, nx, low, nz).setUv(u2, 1).setColor(c2);
                    v.addVertex(at, x, low, z).setUv(u1, 1).setColor(c1);
                    x = nx;
                    z = nz;
                }
            }
        });
        pose.popPose();
    }
}
