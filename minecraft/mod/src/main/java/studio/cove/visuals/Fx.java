package studio.cove.visuals;

import com.mojang.blaze3d.vertex.BufferBuilder;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import org.joml.Matrix4f;

/** Свои частицы: брызги при ударе, огоньки вокруг игрока и цифры урона. */
final class Fx {
    private static final int HEART = 0, STAR = 1, SNOW = 2, GLOW = 3, LIMIT = 1500;
    private static final String[] NAMES = {"heart", "star", "snow", "glow"};
    static final RenderType[] TYPES = new RenderType[4];

    static {
        for (int i = 0; i < 4; i++) TYPES[i] = Mesh.texture(Cove.id("textures/particle/" + NAMES[i] + ".png"), i == GLOW || i == STAR);
    }

    private static final class Dot {
        double x, y, z;
        float vx, vy, vz, age, life, size, rot, spin, phase, light = 1;
        int shape, color;
        boolean falls;
    }

    record Digits(double x, double y, double z, float side, String text, long born) {}

    private static final Config.Module HIT = Config.module("hitParticles"), AMBIENT = Config.module("ambient"), NUMBERS = Config.module("damageNumbers"), KILL = Config.module("killEffect");
    private static final Config.Setting SHAPE = HIT.get("shape"), COUNT = HIT.get("count"), SIZE = HIT.get("size"), LIFE = HIT.get("life"), COLOR = HIT.get("color"), GRAVITY = HIT.get("gravity"), CRIT = HIT.get("crit");
    private static final Config.Setting A_SHAPE = AMBIENT.get("shape"), A_COUNT = AMBIENT.get("count"), A_SIZE = AMBIENT.get("size"), A_COLOR = AMBIENT.get("color");
    private static final Config.Setting N_COLOR = NUMBERS.get("color"), N_SIZE = NUMBERS.get("size"), K_STYLE = KILL.get("style"), K_COLOR = KILL.get("color");
    private static final List<Dot> DOTS = new ArrayList<>(), AIR = new ArrayList<>();
    static final List<Digits> DIGITS = new ArrayList<>();
    private static final Random R = new Random();
    private static final double RANGE = 14;

    private Fx() {}

    private static int shape(String s) {
        for (int i = 0; i < 4; i++) if (NAMES[i].equals(s)) return i;
        return R.nextInt(4);
    }

    private static float spread(float v) {
        return (R.nextFloat() - 0.5f) * 2 * v;
    }

    static void burst(LivingEntity e, boolean crit) {
        AABB box = e.getBoundingBox();
        int n = Math.round(COUNT.num * (crit && CRIT.bool ? 1.8f : 1) * View.quality());
        for (int i = 0; i < n && DOTS.size() < LIMIT; i++) {
            Dot d = new Dot();
            d.x = Mth.lerp(R.nextDouble(), box.minX, box.maxX);
            d.y = Mth.lerp(0.25 + R.nextDouble() * 0.65, box.minY, box.maxY);
            d.z = Mth.lerp(R.nextDouble(), box.minZ, box.maxZ);
            double out = R.nextDouble() * Math.PI * 2;
            float speed = 0.8f + R.nextFloat() * 1.8f;
            d.vx = (float) Math.cos(out) * speed;
            d.vz = (float) Math.sin(out) * speed;
            d.vy = GRAVITY.bool ? 1.2f + R.nextFloat() * 2.4f : spread(1.1f);
            d.falls = GRAVITY.bool;
            d.life = LIFE.num * (0.65f + R.nextFloat() * 0.5f);
            d.size = SIZE.num * (0.6f + R.nextFloat() * 0.6f) * 0.5f;
            d.shape = shape(SHAPE.str);
            d.color = Draw.mix(COLOR.color(), 0xFFFFFF, R.nextFloat() * 0.35f);
            d.rot = d.shape == HEART ? spread(0.35f) : spread(3.1f);
            d.spin = d.shape == HEART ? spread(0.6f) : spread(3.5f);
            DOTS.add(d);
        }
    }

    private record Win(double x, double y, double z, float h, long born, long seed) {}

    private static final List<Win> WINS = new ArrayList<>();

    static void win(LivingEntity e) {
        WINS.add(new Win(e.getX(), e.getY(), e.getZ(), e.getBbHeight(), Cove.now(), R.nextLong()));
        if (K_STYLE.is("loot")) Loot.items(e);
        if (K_STYLE.is("beam")) Loot.beam(e, K_COLOR.color());
        int n = Math.round((K_STYLE.is("burst") ? 70 : K_STYLE.is("bolt") ? 36 : 26) * View.quality());
        for (int i = 0; i < n && DOTS.size() < LIMIT; i++) {
            Dot d = new Dot();
            d.x = e.getX() + spread(0.15f);
            d.y = e.getY() + e.getBbHeight() * (K_STYLE.is("bolt") ? 0.1 : 0.55);
            d.z = e.getZ() + spread(0.15f);
            // Равномерно по сфере, чтобы салют получился круглым
            float up = R.nextFloat() * 2 - 1, turn = R.nextFloat() * Mth.TWO_PI, flat = Mth.sqrt(1 - up * up), speed = K_STYLE.is("burst") ? 4.2f + R.nextFloat() * 2.2f : 1.5f + R.nextFloat() * 2.5f;
            d.vx = Mth.cos(turn) * flat * speed;
            d.vz = Mth.sin(turn) * flat * speed;
            d.vy = up * speed + 1;
            d.life = 0.9f + R.nextFloat() * 0.8f;
            d.size = 0.05f + R.nextFloat() * 0.09f;
            d.shape = i % 3 == 0 ? STAR : GLOW;
            d.color = Draw.mix(K_COLOR.color(), i % 2 == 0 ? Config.accent2 : 0xFFFFFF, R.nextFloat() * 0.6f);
            d.rot = spread(3);
            d.spin = spread(4);
            DOTS.add(d);
        }
    }

    /** Пыль от воткнувшегося меча. */
    static void dust(double x, double y, double z, int n) {
        for (int i = 0; i < n && DOTS.size() < LIMIT; i++) {
            Dot d = new Dot();
            d.x = x;
            d.y = y;
            d.z = z;
            d.vx = spread(1.6f);
            d.vz = spread(1.6f);
            d.vy = 0.8f + R.nextFloat() * 1.8f;
            d.falls = true;
            d.life = 0.35f + R.nextFloat() * 0.35f;
            d.size = 0.05f + R.nextFloat() * 0.05f;
            d.shape = GLOW;
            d.color = 0xFFE08A;
            DOTS.add(d);
        }
    }

    private static final RenderType WAVE = Mesh.texture(Cove.id("textures/fx/ring.png"), true);

    private static void wins(Vec3 cam) {
        if (WINS.isEmpty()) return;
        long now = Cove.now();
        WINS.removeIf(w -> now - w.born > 1500);
        int color = K_COLOR.color();
        BufferBuilder b = Mesh.begin(WAVE);
        for (Win w : WINS) {
            float p = (now - w.born) / 900f;
            if (p >= 1) continue;
            float ease = 1 - (1 - p) * (1 - p) * (1 - p);
            Mesh.flat(b, (float) (w.x - cam.x), (float) (w.y - cam.y) + 0.05f, (float) (w.z - cam.z), 0.4f + 3.4f * ease, 0, Draw.alpha(color, 1 - p));
            Mesh.flat(b, (float) (w.x - cam.x), (float) (w.y - cam.y) + 0.06f, (float) (w.z - cam.z), 0.3f + 2 * ease, 1, Draw.alpha(0xFFFFFF, (1 - p) * 0.6f));
        }
        Mesh.end(WAVE, b);
        if (K_STYLE.is("soul")) {
            b = Mesh.begin(TYPES[GLOW]);
            for (Win w : WINS) {
                float p = (now - w.born) / 1500f;
                for (int k = 0; k < 3; k++) for (int i = 0; i < 52; i++) {
                    float q = p * 1.35f - i * 0.0065f;
                    if (q < 0 || q > 1) continue;
                    float a = q * 13 + k * Mth.TWO_PI / 3, r = 0.75f * (1 - q * 0.75f), fade = (1 - i / 52f) * Math.min(1, (1 - q) * 3);
                    Mesh.sprite(b, (float) (w.x - cam.x) + Mth.cos(a) * r, (float) (w.y - cam.y) + q * (w.h + 2.2f), (float) (w.z - cam.z) + Mth.sin(a) * r, 0.16f * fade + 0.03f, 0, Draw.alpha(Draw.mix(color, 0xFFFFFF, i < 6 ? 0.7f : 0), fade * 0.6f));
                }
            }
            Mesh.end(TYPES[GLOW], b);
        }
        if (K_STYLE.is("bolt")) {
            b = Mesh.begin(Mesh.FILL_GLOW);
            for (Win w : WINS) {
                float p = (now - w.born) / 750f;
                if (p >= 1) continue;
                // Сначала ровно горит, потом гаснет с мерцанием
                float a = p < 0.4f ? 1 : (1 - p) / 0.6f * (0.7f + 0.3f * Mth.sin(p * 60));
                bolt(b, w, cam, w.seed + (now - w.born) / 110, 0.42f, Draw.alpha(color, a * 0.55f));
                bolt(b, w, cam, w.seed + (now - w.born) / 110, 0.09f, Draw.alpha(Draw.mix(color, 0xFFFFFF, 0.85f), a));
            }
            Mesh.end(Mesh.FILL_GLOW, b);
        }
    }

    /** Ломаная молния сверху вниз: полосы всегда повёрнуты к камере. */
    private static void bolt(BufferBuilder b, Win w, Vec3 cam, long seed, float width, int c) {
        Random r = new Random(seed);
        float x = (float) (w.x - cam.x), y = (float) (w.y - cam.y), z = (float) (w.z - cam.z), rx = Mesh.RIGHT.x * width, rz = Mesh.RIGHT.z * width;
        float ox = 0, oz = 0;
        int n = 34, edge = c & 0xFFFFFF;
        float step = 0.45f;
        for (int i = 0; i < n; i++) {
            // Внизу бьёт точно в цель, выше гуляет сильнее
            float wild = Math.min(1, (i + 1) / 6f), nx = ox * 0.72f + (r.nextFloat() - 0.5f) * 0.8f * wild, nz = oz * 0.72f + (r.nextFloat() - 0.5f) * 0.8f * wild, y1 = y + i * step, y2 = y1 + step;
            for (int side = -1; side <= 1; side += 2) {
                b.addVertex(x + ox, y1, z + oz).setColor(c);
                b.addVertex(x + ox + rx * side, y1, z + oz + rz * side).setColor(edge);
                b.addVertex(x + nx + rx * side, y2, z + nz + rz * side).setColor(edge);
                b.addVertex(x + nx, y2, z + nz).setColor(c);
            }
            ox = nx;
            oz = nz;
        }
    }

    static void number(LivingEntity e, float damage) {
        String s = damage >= 10 || damage == Math.round(damage) ? Integer.toString(Math.round(damage)) : String.format(java.util.Locale.ROOT, "%.1f", damage);
        DIGITS.add(new Digits(e.getX(), e.getY() + e.getBbHeight() * 0.8, e.getZ(), (R.nextBoolean() ? 1 : -1) * (1.5f + R.nextFloat() * 0.3f), s, Cove.now()));
    }

    static void clear() {
        DOTS.clear();
        AIR.clear();
        DIGITS.clear();
        WINS.clear();
        Loot.clear();
    }

    private static void move(Minecraft mc, float dt) {
        BlockPos.MutableBlockPos at = new BlockPos.MutableBlockPos();
        for (int i = DOTS.size() - 1; i >= 0; i--) {
            Dot d = DOTS.get(i);
            d.age += dt;
            if (d.age >= d.life) {
                DOTS.set(i, DOTS.getLast());
                DOTS.removeLast();
                continue;
            }
            float drag = (float) Math.exp(-(d.falls ? 1.1f : 2.4f) * dt);
            if (d.falls) d.vy -= 7.5f * dt;
            d.vx *= drag;
            d.vz *= drag;
            if (!d.falls) d.vy *= drag;
            double ny = d.y + d.vy * dt;
            if (d.vy < 0 && !mc.level.getBlockState(at.set(Mth.floor(d.x), Mth.floor(ny - d.size), Mth.floor(d.z))).getCollisionShape(mc.level, at).isEmpty()) {
                d.vy *= -0.35f;
                d.vx *= 0.6f;
                d.vz *= 0.6f;
                d.spin *= 0.5f;
                ny = d.y;
            }
            d.y = ny;
            d.x += d.vx * dt;
            d.z += d.vz * dt;
            d.rot += d.spin * dt;
        }
    }

    private static void drift(Minecraft mc, Vec3 cam, float dt) {
        int want = AMBIENT.on ? Math.round(A_COUNT.num * View.quality()) : 0;
        while (AIR.size() > want) AIR.removeLast();
        for (int i = 0; i < want; i++) {
            Dot d = i < AIR.size() ? AIR.get(i) : null;
            boolean fresh = d == null;
            if (fresh) AIR.add(d = new Dot());
            double dx = d.x - cam.x, dy = d.y - cam.y, dz = d.z - cam.z;
            if (fresh || d.age >= d.life || dx * dx + dy * dy + dz * dz > RANGE * RANGE * 1.6) {
                d.x = cam.x + spread((float) RANGE);
                d.y = cam.y + spread(6) + 1.5;
                d.z = cam.z + spread((float) RANGE);
                d.life = 3 + R.nextFloat() * 5;
                d.age = fresh ? R.nextFloat() * d.life : 0;
                d.phase = R.nextFloat() * 6.28f;
                d.vx = spread(0.25f);
                d.vz = spread(0.25f);
                d.vy = A_SHAPE.is("snow") ? -0.5f - R.nextFloat() * 0.4f : 0.05f + R.nextFloat() * 0.18f;
                d.size = 0.6f + R.nextFloat() * 0.7f;
                d.rot = A_SHAPE.is("heart") ? spread(0.4f) : spread(3);
                d.spin = spread(0.7f);
                d.light = mc.level.getBlockState(BlockPos.containing(d.x, d.y, d.z)).isAir() ? 1 : 0;
            }
            d.age += dt;
            d.x += (d.vx + Math.sin(d.phase + d.age * 1.3) * 0.22) * dt;
            d.z += (d.vz + Math.cos(d.phase + d.age * 1.1) * 0.22) * dt;
            d.y += d.vy * dt;
            d.rot += d.spin * dt;
        }
    }

    static void render(Minecraft mc, Vec3 cam, float dt) {
        move(mc, dt);
        drift(mc, cam, dt);
        wins(cam);
        if (!DOTS.isEmpty()) {
            for (int s = 0; s < 4; s++) {
                BufferBuilder b = Mesh.begin(TYPES[s]);
                for (Dot d : DOTS) {
                    if (d.shape != s) continue;
                    float left = 1 - d.age / d.life, grow = Math.min(1, d.age * 9);
                    Mesh.sprite(b, (float) (d.x - cam.x), (float) (d.y - cam.y), (float) (d.z - cam.z), d.size * grow * (0.55f + 0.45f * left), d.rot, Draw.alpha(d.color, Math.min(1, left * 2.2f)));
                }
                Mesh.end(TYPES[s], b);
            }
        }
        if (!AIR.isEmpty()) {
            int s = shape(A_SHAPE.str), color = A_COLOR.color();
            BufferBuilder b = Mesh.begin(TYPES[s]);
            for (Dot d : AIR) {
                float a = Mth.sin(Math.min(1, d.age / d.life) * Mth.PI) * d.light;
                if (s == GLOW) a *= 0.7f + 0.3f * Mth.sin(d.age * 3 + d.phase);
                float x = (float) (d.x - cam.x), y = (float) (d.y - cam.y), z = (float) (d.z - cam.z);
                a *= Math.clamp((x * x + y * y + z * z - 0.6f) / 3, 0, 1);
                if (a < 0.02f) continue;
                Mesh.sprite(b, x, y, z, d.size * A_SIZE.num * 0.5f * (s == GLOW ? 1.5f : 1), d.rot, Draw.alpha(color, a));
                if (s == GLOW) Mesh.sprite(b, x, y, z, d.size * A_SIZE.num * 0.22f, d.rot, Draw.alpha(0xFFFFFF, a));
            }
            Mesh.end(TYPES[s], b);
        }
    }

    static void numbers(Minecraft mc, Vec3 cam) {
        if (DIGITS.isEmpty()) return;
        long now = Cove.now();
        DIGITS.removeIf(d -> now - d.born > 1100);
        MultiBufferSource.BufferSource out = mc.renderBuffers().bufferSource();
        for (Digits d : DIGITS) {
            float t = (now - d.born) / 1100f, up = 1 - (1 - t) * (1 - t);
            Vec3 to = cam.subtract(d.x, d.y, d.z);
            Vec3 near = to.lengthSqr() < 1 ? Vec3.ZERO : to.normalize().scale(0.55);
            float pop = t < 0.12f ? 0.6f + t / 0.12f * 0.75f : Math.max(1, 1.35f - (t - 0.12f) * 3);
            float scale = 0.028f * N_SIZE.num * pop;
            Matrix4f m = new Matrix4f()
                .translate((float) (d.x + near.x - cam.x) + Mesh.RIGHT.x * d.side * 0.5f, (float) (d.y + near.y - cam.y) + up * 0.8f, (float) (d.z + near.z - cam.z) + Mesh.RIGHT.z * d.side * 0.5f)
                .rotate(mc.gameRenderer.getMainCamera().rotation())
                .scale(scale, -scale, scale);
            Component text = Draw.of(d.text);
            float a = Math.min(1, (1 - t) * 3);
            float left = -mc.font.width(text) / 2f;
            mc.font.drawInBatch(text, left + 0.45f, -3.55f, Draw.alpha(0x050912, Math.max(0.05f, a * 0.75f)), false, m, out, Font.DisplayMode.NORMAL, 0, LightTexture.FULL_BRIGHT);
            mc.font.drawInBatch(text, left, -4, Draw.alpha(N_COLOR.color(), Math.max(0.05f, a)), false, new Matrix4f(m).translate(0, 0, 0.02f), out, Font.DisplayMode.NORMAL, 0, LightTexture.FULL_BRIGHT);
        }
        out.endBatch();
    }
}
