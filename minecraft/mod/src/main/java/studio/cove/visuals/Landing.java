package studio.cove.visuals;

import com.mojang.blaze3d.vertex.BufferBuilder;
import java.util.List;
import java.util.Optional;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.util.Mth;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.enchantment.EnchantmentHelper;
import net.minecraft.world.item.enchantment.Enchantments;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/** Метка падения: проигрывает свой полёт вперёд по тем же правилам, что и игра, и отмечает место, где он кончится. */
final class Landing {
    private static final Config.Module LAND = Config.module("landing");
    private static final Config.Setting COLOR = LAND.get("color"), HEIGHT = LAND.get("height"), INFO = LAND.get("info");
    private static final RenderType RING = Mesh.texture(Cove.id("textures/fx/ring.png"), true);

    record Spot(Vec3 at, BlockPos block, float fall, int ticks, boolean water) {}

    @Nullable private static Spot spot;
    @Nullable private static Vec3 shown;
    private static float fade;
    private static int bonus;

    private Landing() {}

    static void reset() {
        spot = null;
        shown = null;
        fade = 0;
    }

    static void tick(Minecraft mc) {
        LocalPlayer me = mc.player;
        spot = LAND.on ? predict(me) : null;
        if (spot != null && spot.fall < HEIGHT.num) spot = null;
        bonus = spot != null && INFO.bool && me.getMainHandItem().is(Items.MACE) ? mace(mc, me.getMainHandItem(), spot.fall) : 0;
    }

    @Nullable
    static Spot spot() {
        return spot;
    }

    @Nullable
    private static Spot predict(LocalPlayer me) {
        if (me.onGround() || me.getAbilities().flying || me.isFallFlying() || me.isInWater() || me.isInLava() || me.onClimbable() || me.isPassenger() || me.noPhysics || me.isSpectator() || me.hasEffect(MobEffects.LEVITATION)) return null;
        AABB box = me.getBoundingBox();
        Vec3 v = me.getDeltaMovement(), push = push(me);
        double top = box.minY, start = box.minY;
        boolean slow = me.hasEffect(MobEffects.SLOW_FALLING), falling = v.y <= 0;
        for (int i = 0; i < 400; i++) {
            v = v.add(push);
            Vec3 go = Entity.collideBoundingBox(me, v, box, me.level(), List.of());
            box = box.move(go);
            top = Math.max(top, box.minY);
            Vec3 feet = new Vec3((box.minX + box.maxX) / 2, box.minY, (box.minZ + box.maxZ) / 2);
            BlockPos in = BlockPos.containing(feet);
            if (!me.level().hasChunkAt(in) || feet.y < me.level().getMinY()) return null;
            float fall = (float) (falling ? me.fallDistance + start - feet.y : top - feet.y);
            if (!me.level().getFluidState(in).isEmpty()) return new Spot(new Vec3(feet.x, in.getY() + me.level().getFluidState(in).getHeight(me.level(), in), feet.z), in, fall, i, true);
            if (v.y < 0 && go.y > v.y + 1e-7) {
                Optional<BlockPos> under = me.level().findSupportingBlock(me, new AABB(box.minX, box.minY - 1e-3, box.minZ, box.maxX, box.minY, box.maxZ));
                return new Spot(feet, under.orElse(in.below()), fall, i, false);
            }
            v = new Vec3(Math.abs(go.x - v.x) > 1e-7 ? 0 : v.x, Math.abs(go.y - v.y) > 1e-7 ? 0 : v.y, Math.abs(go.z - v.z) > 1e-7 ? 0 : v.z);
            double pull = slow && v.y <= 0 ? Math.min(me.getGravity(), 0.01) : me.getGravity();
            v = new Vec3(v.x * 0.91, (v.y - pull) * 0.98, v.z * 0.91);
        }
        return null;
    }

    /** Разгон в воздухе от зажатых сейчас клавиш. */
    private static Vec3 push(LocalPlayer me) {
        double x = me.xxa, z = me.zza, n = x * x + z * z;
        if (n < 1e-7) return Vec3.ZERO;
        double k = (me.isSprinting() ? 0.026 : 0.02) / (n > 1 ? Math.sqrt(n) : 1);
        float sin = Mth.sin(me.getYRot() * Mth.DEG_TO_RAD), cos = Mth.cos(me.getYRot() * Mth.DEG_TO_RAD);
        return new Vec3((x * cos - z * sin) * k, 0, (z * cos + x * sin) * k);
    }

    /** Сколько урона булава добавит к удару после такого падения, вместе с «Плотностью». */
    static int mace(Minecraft mc, ItemStack mace, float fall) {
        if (fall <= 1.5f) return 0;
        float base = fall <= 3 ? 4 * fall : fall <= 8 ? 12 + 2 * (fall - 3) : 14 + fall;
        int level = mc.level.registryAccess().lookupOrThrow(Registries.ENCHANTMENT).get(Enchantments.DENSITY).map(e -> EnchantmentHelper.getItemEnchantmentLevel(e, mace)).orElse(0);
        return Math.round(base + 0.5f * level * fall);
    }

    static void render(Minecraft mc, Vec3 cam, float t, float dt) {
        Spot s = spot;
        fade = Math.clamp(fade + (s != null ? dt * 8 : -dt * 6), 0, 1);
        if (s != null) {
            shown = shown == null || shown.distanceToSqr(s.at) > 64 ? s.at : shown.lerp(s.at, 1 - Math.exp(-16 * dt));
            last = s;
        }
        if (fade <= 0.02f || shown == null || last == null) {
            if (fade <= 0.02f) shown = null;
            return;
        }
        s = last;
        Vec3 p = shown.subtract(cam);
        float x = (float) p.x, y = (float) p.y + 0.03f, z = (float) p.z, far = (float) p.length(), wide = Math.max(0.55f, far * 0.045f);
        float left = (float) Math.max(0, mc.player.getPosition(t).y - shown.y), pulse = (Cove.now() % 1100) / 1100f;
        int c = COLOR.color(), light = Draw.mix(c, 0xFFFFFF, 0.6f);
        BufferBuilder b = Mesh.begin(Fx.TYPES[3]);
        Mesh.flat(b, x, y, z, wide * 1.5f, 0, Draw.alpha(c, 0.5f * fade));
        Mesh.end(Fx.TYPES[3], b);
        b = Mesh.begin(RING);
        // Второе кольцо сходится к центру: сразу видно, что это точка приземления
        Mesh.flat(b, x, y + 0.005f, z, wide, Cove.now() / 900f, Draw.alpha(light, fade));
        Mesh.flat(b, x, y + 0.01f, z, wide * (2.4f - 1.4f * pulse), 0, Draw.alpha(c, fade * pulse * 0.8f));
        Mesh.end(RING, b);
        if (!s.water) {
            float bx = (float) (s.block.getX() - cam.x), by = (float) (shown.y - cam.y), bz = (float) (s.block.getZ() - cam.z), e = 0.004f;
            b = Mesh.begin(Mesh.FILL);
            Mesh.walls(b, bx - e, by - 1, bz - e, bx + 1 + e, by + e, bz + 1 + e, Draw.alpha(c, 0.05f * fade), Draw.alpha(c, 0.35f * fade), true);
            Mesh.end(Mesh.FILL, b);
            b = Mesh.begin(Mesh.LINES);
            Mesh.box(b, bx - e, by - 1, bz - e, bx + 1 + e, by + e, bz + 1 + e, Draw.alpha(light, fade * 0.9f), 2.5f);
            Mesh.end(Mesh.LINES, b);
        }
        // Столбик света помогает найти метку на пёстрой земле
        float h = Math.min(2.2f, left * 0.4f), w = wide * 0.1f;
        b = Mesh.begin(Mesh.FILL_GLOW);
        Mesh.pillar(b, x, y, z, w, h, Draw.alpha(light, 0.7f * fade), c & 0xFFFFFF);
        Mesh.end(Mesh.FILL_GLOW, b);
        if (!INFO.bool || far < 3) return;
        MultiBufferSource.BufferSource out = mc.renderBuffers().bufferSource();
        Mesh.Text m = Mesh.text(mc, p.add(Mesh.UP.x * wide * 1.3, Mesh.UP.y * wide * 1.3, Mesh.UP.z * wide * 1.3), Math.max(0.022f, far * 0.0042f));
        m.center(out, blocks(Math.round(left)), -10, 0xFFFFFF, fade);
        if (bonus > 0) m.center(out, "булава +" + bonus, -21, 0xFFD75E, fade);
        out.endBatch();
    }

    @Nullable private static Spot last;

    static String blocks(int n) {
        int a = n % 10, b = n % 100;
        return n + (a == 1 && b != 11 ? " блок" : a >= 2 && a <= 4 && (b < 12 || b > 14) ? " блока" : " блоков");
    }
}
