package studio.cove.visuals;

import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import net.fabricmc.fabric.api.client.rendering.v1.world.WorldRenderContext;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.item.ItemStackRenderState;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.BlockPos;
import net.minecraft.tags.ItemTags;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemDisplayContext;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;

/** Победа: большие мечи втыкаются в землю кругом, из середины вылетают золотые яблоки. Или столб света. */
final class Loot {
    private static final float TIME = 3000, FALL = 380, STEP = 70;
    private static final int BLADES = 5, SMALL = 6;
    private static final RenderType RING = Mesh.texture(Cove.id("textures/fx/ring.png"), true);

    private static final class Apple {
        float x, y, z, vx, vy, vz, turn;
    }

    private static final class Pile {
        Vec3 at;
        long born, last;
        float turn;
        final float[] lean = new float[BLADES];
        final Apple[] apples = new Apple[SMALL];
        final ItemStackRenderState blade = new ItemStackRenderState(), apple = new ItemStackRenderState(), big = new ItemStackRenderState();
        int landed;
    }

    private record Beam(Vec3 at, long born, int color) {}

    private static final List<Pile> PILES = new ArrayList<>();
    private static final List<Beam> BEAMS = new ArrayList<>();
    private static final Random R = new Random();

    private Loot() {}

    static void clear() {
        PILES.clear();
        BEAMS.clear();
    }

    /** Земля под победой: если противника подбросило, предметы всё равно лягут на блок. */
    private static Vec3 ground(LivingEntity e) {
        Vec3 from = e.position().add(0, 0.6, 0);
        BlockHitResult hit = e.level().clip(new ClipContext(from, from.add(0, -12, 0), ClipContext.Block.COLLIDER, ClipContext.Fluid.NONE, e));
        return hit.getType() == HitResult.Type.MISS ? e.position() : hit.getLocation();
    }

    static void items(LivingEntity e) {
        Minecraft mc = Minecraft.getInstance();
        Pile p = new Pile();
        p.at = ground(e);
        p.born = p.last = Cove.now();
        p.turn = R.nextFloat() * Mth.TWO_PI;
        for (int i = 0; i < BLADES; i++) p.lean[i] = 9 + R.nextFloat() * 13;
        for (int i = 0; i < SMALL; i++) {
            Apple a = p.apples[i] = new Apple();
            float w = p.turn + i * Mth.TWO_PI / SMALL + R.nextFloat() * 0.5f, s = 1.9f + R.nextFloat() * 1.2f;
            a.y = 0.8f;
            a.vx = Mth.cos(w) * s;
            a.vz = Mth.sin(w) * s;
            a.vy = 4.2f + R.nextFloat() * 1.8f;
            a.turn = R.nextFloat() * 360;
        }
        ItemStack held = mc.player.getMainHandItem();
        look(mc, p.blade, held.is(ItemTags.SWORDS) ? held.copy() : new ItemStack(Items.DIAMOND_SWORD), e);
        look(mc, p.apple, new ItemStack(Items.GOLDEN_APPLE), e);
        look(mc, p.big, new ItemStack(Items.ENCHANTED_GOLDEN_APPLE), e);
        PILES.add(p);
        if (PILES.size() > 4) PILES.removeFirst();
    }

    private static void look(Minecraft mc, ItemStackRenderState to, ItemStack s, LivingEntity e) {
        mc.getItemModelResolver().updateForTopItem(to, s, ItemDisplayContext.NONE, e.level(), null, 0);
    }

    static void beam(LivingEntity e, int color) {
        BEAMS.add(new Beam(ground(e), Cove.now(), color));
        if (BEAMS.size() > 4) BEAMS.removeFirst();
    }

    static void submit(WorldRenderContext c) {
        if (PILES.isEmpty()) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null) return;
        long now = Cove.now();
        PILES.removeIf(p -> now - p.born > TIME);
        Vec3 cam = mc.gameRenderer.getMainCamera().position();
        PoseStack m = c.matrices();
        for (Pile p : PILES) {
            float age = now - p.born, dt = Math.min(0.05f, (now - p.last) / 1000f), out = Math.clamp((TIME - age) / 350, 0, 1);
            p.last = now;
            out = out * out * (3 - 2 * out);
            m.pushPose();
            m.translate(p.at.x - cam.x, p.at.y - cam.y, p.at.z - cam.z);
            for (int i = 0; i < BLADES; i++) {
                float q = Math.clamp((age - i * STEP) / FALL, 0, 1), a = p.turn + i * Mth.TWO_PI / BLADES;
                if (q <= 0) continue;
                if (q >= 1 && (p.landed & 1 << i) == 0) {
                    p.landed |= 1 << i;
                    Fx.dust(p.at.x + Mth.cos(a) * 1.35, p.at.y + 0.05, p.at.z + Mth.sin(a) * 1.35, 7);
                }
                // После удара о землю клинок коротко дрожит
                float since = age - i * STEP - FALL, shake = since > 0 ? Mth.sin(since * 0.055f) * 9 * (float) Math.exp(-since / 140) : 0, size = 1.7f;
                m.pushPose();
                m.translate(Mth.cos(a) * 1.35, (1 - q * q) * 5.5 + 0.86 * size * 0.7 - 0.35 - (1 - out) * 1.8, Mth.sin(a) * 1.35);
                m.mulPose(Axis.YP.rotationDegrees(-a * Mth.RAD_TO_DEG));
                m.mulPose(Axis.ZP.rotationDegrees(-p.lean[i] + shake));
                m.mulPose(Axis.YP.rotationDegrees(90));
                // Меч нарисован по диагонали: поворачиваем остриём вниз
                m.mulPose(Axis.ZP.rotationDegrees(-135));
                m.scale(size, size, size);
                p.blade.submit(m, c.commandQueue(), LightTexture.FULL_BRIGHT, OverlayTexture.NO_OVERLAY, 0);
                m.popPose();
            }
            float up = Math.clamp((age - 200) / 700, 0, 1), rise = 1 - (1 - up) * (1 - up) * (1 - up);
            if (up > 0) {
                float pop = rise + Mth.sin(up * Mth.PI) * 0.25f, size = 2.1f * pop * out;
                m.pushPose();
                m.translate(0, 0.6 + rise * 1.7 + Math.sin(age / 420) * 0.08 + (1 - out) * 1.2, 0);
                m.mulPose(Axis.YP.rotationDegrees(age * 0.16f + (1 - rise) * 500));
                m.scale(size, size, size);
                if (size > 0.01f) p.big.submit(m, c.commandQueue(), LightTexture.FULL_BRIGHT, OverlayTexture.NO_OVERLAY, 0);
                m.popPose();
            }
            if (age > 200) for (Apple a : p.apples) {
                fly(mc, p, a, mc.isPaused() ? 0 : dt);
                float size = 0.8f * Math.min(1, (age - 200) / 180) * out;
                if (size < 0.01f) continue;
                m.pushPose();
                m.translate(a.x, a.y, a.z);
                m.mulPose(Axis.YP.rotationDegrees(a.turn));
                m.scale(size, size, size);
                p.apple.submit(m, c.commandQueue(), LightTexture.FULL_BRIGHT, OverlayTexture.NO_OVERLAY, 0);
                m.popPose();
            }
            m.popPose();
        }
    }

    private static void fly(Minecraft mc, Pile p, Apple a, float dt) {
        a.vy -= 13 * dt;
        a.turn += 210 * dt;
        float ny = a.y + a.vy * dt;
        BlockPos at = BlockPos.containing(p.at.x + a.x, p.at.y + ny - 0.28, p.at.z + a.z);
        if (a.vy < 0 && !mc.level.getBlockState(at).getCollisionShape(mc.level, at).isEmpty()) {
            a.vy *= -0.45f;
            a.vx *= 0.55f;
            a.vz *= 0.55f;
            ny = a.y;
        }
        a.y = ny;
        a.x += a.vx * dt;
        a.z += a.vz * dt;
    }

    /** Свечение под предметами и столбы света. */
    static void glow(Vec3 cam) {
        if (PILES.isEmpty() && BEAMS.isEmpty()) return;
        long now = Cove.now();
        BufferBuilder b = Mesh.begin(Fx.TYPES[3]);
        for (Pile p : PILES) {
            float age = now - p.born, a = Math.min(1, age / 300) * Math.clamp((TIME - age) / 400, 0, 1);
            float x = (float) (p.at.x - cam.x), y = (float) (p.at.y - cam.y), z = (float) (p.at.z - cam.z);
            Mesh.flat(b, x, y + 0.04f, z, 2.6f, 0, Draw.alpha(0xFFC83D, a * 0.55f));
            Mesh.sprite(b, x, y + 2.3f, z, 2f + 0.12f * Mth.sin(age / 160), 0, Draw.alpha(0xFFD75E, a * 0.5f));
        }
        for (Beam q : BEAMS) {
            float p = (now - q.born) / 1900f, a = p < 0.08f ? p / 0.08f : (float) Math.pow(1 - Math.min(1, p), 1.4);
            float x = (float) (q.at.x - cam.x), y = (float) (q.at.y - cam.y), z = (float) (q.at.z - cam.z);
            Mesh.flat(b, x, y + 0.05f, z, 3.4f, 0, Draw.alpha(q.color, a * 0.9f));
            Mesh.flat(b, x, y + 0.06f, z, 1.4f, 0, Draw.alpha(0xFFFFFF, a * 0.9f));
            Mesh.sprite(b, x, y + 0.5f, z, 1.6f, 0, Draw.alpha(q.color, a * 0.8f));
        }
        Mesh.end(Fx.TYPES[3], b);
        BEAMS.removeIf(q -> now - q.born > 1900);
        if (BEAMS.isEmpty()) return;
        b = Mesh.begin(Mesh.FILL_GLOW);
        for (Beam q : BEAMS) {
            float p = (now - q.born) / 1900f, in = Math.min(1, p / 0.1f), a = p < 0.08f ? p / 0.08f : (float) Math.pow(1 - p, 1.4), h = 26 * in, thin = 0.35f + 0.65f * (1 - p);
            float x = (float) (q.at.x - cam.x), y = (float) (q.at.y - cam.y), z = (float) (q.at.z - cam.z);
            Mesh.pillar(b, x, y, z, 0.95f * thin, h, Draw.alpha(q.color, a * 0.55f), q.color & 0xFFFFFF);
            Mesh.pillar(b, x, y, z, 0.42f * thin, h, Draw.alpha(Draw.mix(q.color, 0xFFFFFF, 0.5f), a * 0.8f), q.color & 0xFFFFFF);
            Mesh.pillar(b, x, y, z, 0.16f * thin, h, Draw.alpha(0xFFFFFF, a), 0xFFFFFF);
        }
        Mesh.end(Mesh.FILL_GLOW, b);
    }
}
