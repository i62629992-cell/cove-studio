package studio.cove.visuals;

import com.mojang.blaze3d.vertex.BufferBuilder;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityAttachment;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.decoration.ArmorStand;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/** Здоровье под ником и точка «куда бить». Только на тех, кого игрок и так видит: за стеной и у невидимок ничего нет. */
final class Tags {
    private static final class Tag {
        final LivingEntity e;
        boolean open;
        float fade, hp;

        Tag(LivingEntity e) {
            this.e = e;
            hp = Combat.total(e);
        }
    }

    private static final Config.Module HP = Config.module("hpTag"), POINT = Config.module("hitPoint");
    private static final Config.Setting H_STYLE = HP.get("style"), H_SIZE = HP.get("size"), H_FAR = HP.get("far"), H_MOBS = HP.get("mobs");
    private static final Config.Setting P_COLOR = POINT.get("color"), P_NEAR = POINT.get("near"), P_SIZE = POINT.get("size"), P_FAR = POINT.get("far"), P_MOBS = POINT.get("mobs");
    private static final RenderType RING = Mesh.texture(Cove.id("textures/fx/ring.png"), true);
    private static final Map<Integer, Tag> TAGS = new HashMap<>();

    @Nullable private static LivingEntity aim;
    /** Точка в долях хитбокса: так она плавно скользит по телу и не отстаёт от бегущего. */
    private static double[] spot;
    private static float shown, reach;

    private Tags() {}

    static void reset() {
        TAGS.clear();
        aim = null;
        spot = null;
        shown = 0;
    }

    private static boolean plain(Minecraft mc, Entity e, boolean mobs, float far) {
        return e instanceof LivingEntity l && l.isAlive() && (mobs || e instanceof Player) && !(e instanceof ArmorStand) && e != mc.player && !e.isSpectator()
            && !e.isInvisibleTo(mc.player) && e.distanceToSqr(mc.player) < far * far && e.getRootVehicle() != mc.player.getRootVehicle();
    }

    static void tick(Minecraft mc) {
        LocalPlayer me = mc.player;
        if (!HP.on) TAGS.clear();
        LivingEntity best = null;
        double most = 0.55;
        Vec3 eye = me.getEyePosition(), look = me.getViewVector(1);
        if (HP.on || POINT.on) for (Entity e : mc.level.entitiesForRendering()) {
            // Луч до каждого пускаем раз в три тика: на полном сервере это заметно дешевле
            if (HP.on && (e.getId() + me.tickCount) % 3 == 0 && e instanceof LivingEntity l && e != me) {
                Tag t = TAGS.get(e.getId());
                boolean open = plain(mc, e, H_MOBS.bool, H_FAR.num) && (!e.isDiscrete() || e == Combat.target(4)) && me.hasLineOfSight(e);
                if (open && (t == null || t.e != e)) TAGS.put(e.getId(), t = new Tag(l));
                if (t != null) t.open = open;
            }
            if (POINT.on && plain(mc, e, P_MOBS.bool, P_FAR.num)) {
                Vec3 to = e.getBoundingBox().getCenter().subtract(eye);
                double score = to.normalize().dot(look) - to.length() * 0.01 + (e == aim ? 0.05 : 0) + (e == mc.crosshairPickEntity ? 1 : 0) + (e == Combat.target(3) ? 0.4 : 0);
                if (score > most && me.hasLineOfSight(e)) {
                    most = score;
                    best = (LivingEntity) e;
                }
            }
        }
        if (best != null && best != aim) {
            aim = best;
            spot = null;
        }
        seen = best != null;
    }

    private static boolean seen;

    static int count() {
        return TAGS.size();
    }

    /** От 0 до 1: насколько соперник под точкой в зоне удара. */
    static float reach() {
        return shown > 0.1f ? reach : 0;
    }

    static void render(Minecraft mc, Vec3 cam, float t, float dt) {
        if (!TAGS.isEmpty()) health(mc, cam, t, dt);
        point(mc, cam, t, dt);
    }

    private static void health(Minecraft mc, Vec3 cam, float t, float dt) {
        for (Iterator<Tag> i = TAGS.values().iterator(); i.hasNext(); ) {
            Tag g = i.next();
            boolean on = g.open && g.e.isAlive() && !g.e.isRemoved();
            g.fade = Math.clamp(g.fade + (on ? dt * 7 : -dt * 6), 0, 1);
            float now = Combat.total(g.e);
            g.hp += (now - g.hp) * (1 - (float) Math.exp(-12 * dt));
            if (g.e.isRemoved() || !on && g.fade <= 0) i.remove();
        }
        boolean text = !H_STYLE.is("bar"), bar = !H_STYLE.is("text");
        float size = 0.022f * H_SIZE.num;
        if (bar) {
            BufferBuilder b = Mesh.begin(Mesh.FILL);
            for (Tag g : TAGS.values()) {
                Vec3 p = above(g.e, cam, t);
                float near = near(p), k = size * near;
                p = p.scale(near);
                float part = Math.clamp(g.hp / Math.max(1, g.e.getMaxHealth()), 0, 1), w = 17 * k, y = 0.8f * k, h = 2 * k, line = 0.8f * k;
                Mesh.panel(b, p, -w - line, y - line, w + line, y + h + line, Draw.alpha(0x05080F, 0.7f * g.fade));
                Mesh.panel(b, p, -w, y, -w + 2 * w * part, y + h, Draw.alpha(Hud.health(part), g.fade));
            }
            Mesh.end(Mesh.FILL, b);
        }
        if (!text) return;
        MultiBufferSource.BufferSource out = mc.renderBuffers().bufferSource();
        Component word = Draw.of(" Здоровья");
        for (Tag g : TAGS.values()) {
            if (g.fade < 0.06f) continue;
            Vec3 p = above(g.e, cam, t);
            float near = near(p), k = size * near;
            p = p.scale(near);
            float now = Combat.total(g.e);
            Component n = Draw.of(Hud.number(now > 0 && now < 1 ? 1 : Math.round(now)));
            float w = mc.font.width(n), left = -(w + mc.font.width(word)) / 2f, top = bar ? -11.8f : -10f;
            Mesh.Text m = Mesh.text(mc, p, k);
            boolean gold = g.e.getAbsorptionAmount() > 0;
            m.draw(out, n, left, top, gold ? 0xFFD75E : 0xFFFFFF, g.fade);
            m.draw(out, word, left + w, top, 0xFF5555, g.fade);
        }
        out.endBatch();
    }

    /** Место прямо под ником. */
    private static Vec3 above(LivingEntity e, Vec3 cam, float t) {
        Vec3 at = e.getAttachments().getNullable(EntityAttachment.NAME_TAG, 0, e.getYRot(t));
        return e.getPosition(t).add(0, at == null ? e.getBbHeight() : at.y, 0).subtract(cam);
    }

    /** Придвигает надпись к камере по лучу взгляда: на экране она на том же месте, но шлем её уже не закрывает. */
    private static float near(Vec3 p) {
        return 1 - (float) Math.min(0.5, 0.5 / Math.max(0.01, p.length()));
    }

    private static void point(Minecraft mc, Vec3 cam, float t, float dt) {
        boolean on = POINT.on && seen && aim != null && aim.isAlive() && !aim.isRemoved() && !mc.player.isSpectator();
        shown = Math.clamp(shown + (on ? dt * 7 : -dt * 8), 0, 1);
        if (aim == null || shown <= 0.02f) {
            if (!on) aim = null;
            return;
        }
        Vec3 eye = mc.player.getEyePosition(t), at = aim.getPosition(t);
        AABB box = aim.getDimensions(aim.getPose()).makeBoundingBox(at);
        // Ближайшая к глазам точка хитбокса: именно от неё игра считает дистанцию удара
        double[] to = {part(eye.x, box.minX, box.maxX), part(eye.y, box.minY, box.maxY), part(eye.z, box.minZ, box.maxZ)};
        if (spot == null) spot = to;
        double k = 1 - Math.exp(-14 * dt);
        for (int i = 0; i < 3; i++) spot[i] += (to[i] - spot[i]) * k;
        Vec3 p = new Vec3(box.minX + (box.maxX - box.minX) * spot[0], box.minY + (box.maxY - box.minY) * spot[1], box.minZ + (box.maxZ - box.minZ) * spot[2]).subtract(cam);
        double far = Math.max(0.01, p.length());
        boolean near = Math.sqrt(box.distanceToSqr(eye)) <= mc.player.entityInteractionRange();
        reach += ((near ? 1 : 0) - reach) * (1 - (float) Math.exp(-16 * dt));
        float charge = mc.player.getAttackStrengthScale(t), size = 0.075f * P_SIZE.num * (float) Math.max(1, far * 0.32), ready = reach * (charge > 0.95f ? 1 : 0);
        int c = Draw.mix(P_COLOR.color(), P_NEAR.color(), reach);
        p = p.scale(1 - Math.min(0.5, 0.1 / far));
        float x = (float) p.x, y = (float) p.y, z = (float) p.z, beat = 1 + 0.12f * ready * (float) Math.sin(Cove.now() / 90.0);
        BufferBuilder b = Mesh.begin(RING);
        // Кольцо сжимается, пока удар перезаряжается, и встаёт на место, когда бить пора
        Mesh.sprite(b, x, y, z, size * (2.1f + (1 - charge) * 2.2f) * beat, 0, Draw.alpha(c, shown * (0.45f + 0.5f * reach)));
        Mesh.end(RING, b);
        b = Mesh.begin(Fx.TYPES[3]);
        Mesh.sprite(b, x, y, z, size * 1.9f, 0, Draw.alpha(c, shown * (0.35f + 0.55f * reach)));
        Mesh.sprite(b, x, y, z, size * 0.75f * beat, 0, Draw.alpha(Draw.mix(c, 0xFFFFFF, 0.75f), shown));
        Mesh.end(Fx.TYPES[3], b);
    }

    private static double part(double v, double min, double max) {
        return max <= min ? 0.5 : Math.clamp((v - min) / (max - min), 0.0, 1.0);
    }
}
