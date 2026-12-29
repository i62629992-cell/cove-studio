package studio.cove.visuals;

import com.mojang.blaze3d.vertex.BufferBuilder;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.client.Camera;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.core.BlockPos;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.decoration.ArmorStand;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.VoxelShape;

/** Всё, что рисуется в мире, кроме неба: хитбоксы, круги, след, метка цели. */
final class Scene {
    private static final Config.Module BOXES = Config.module("hitboxes"), MARK = Config.module("targetMark"), RANGE = Config.module("rangeCircle"), JUMP = Config.module("jumpCircles"), TRAIL = Config.module("trail"), HURT = Config.module("hitColor"), BLOCK = Config.module("blockOutline");
    private static final Config.Setting B_COLOR = BOXES.get("color"), B_TARGET = BOXES.get("target"), B_WIDTH = BOXES.get("width"), B_PLAYERS = BOXES.get("players"), B_EYES = BOXES.get("eyes"), B_STYLE = BOXES.get("style"), B_HURT = BOXES.get("hurt");
    private static final Config.Setting M_STYLE = MARK.get("style"), M_COLOR = MARK.get("color"), M_SPEED = MARK.get("speed"), M_HOLD = MARK.get("hold");
    private static final Config.Setting R_RADIUS = RANGE.get("radius"), R_COLOR = RANGE.get("color"), R_NEAR = RANGE.get("near"), R_WIDTH = RANGE.get("width");
    private static final Config.Setting J_STYLE = JUMP.get("style"), J_SIZE = JUMP.get("size"), J_LIFE = JUMP.get("life"), J_COLOR = JUMP.get("color");
    private static final Config.Setting T_LIFE = TRAIL.get("life"), T_ALPHA = TRAIL.get("alpha"), T_FIRST = TRAIL.get("first");
    private static final Config.Setting H_COLOR = HURT.get("color"), H_ALPHA = HURT.get("alpha");
    private static final Config.Setting O_COLOR = BLOCK.get("color"), O_WIDTH = BLOCK.get("width"), O_FILL = BLOCK.get("fill"), O_SMOOTH = BLOCK.get("smooth");
    private static final int VANILLA_HURT = 0xB3FF0000;

    private static final RenderType RING = Mesh.texture(Cove.id("textures/fx/ring.png"), true), RIPPLE = Mesh.texture(Cove.id("textures/fx/ripple.png"), true), GRID = Mesh.texture(Cove.id("textures/fx/grid.png"), true);

    private record Circle(double x, double y, double z, float turn, long born) {}
    private record Step(double x, double y, double z, long at) {}

    private record Boxed(float x1, float y1, float z1, float x2, float y2, float z2, int color, float hit) {}

    private static final List<Boxed> BOXED = new ArrayList<>();
    private static final List<Circle> CIRCLES = new ArrayList<>();
    private static final ArrayDeque<Step> STEPS = new ArrayDeque<>();
    private static boolean grounded;
    private static int hurt = VANILLA_HURT;
    private static long last = System.nanoTime();
    private static double clock;
    private static ClientLevel world;

    private Scene() {}

    static void reset() {
        world = null;
        shown = null;
        STEPS.clear();
        CIRCLES.clear();
        Fx.clear();
        Tags.reset();
        Shields.reset();
        Landing.reset();
    }

    private static BlockPos block;
    private static double[] shown;
    private static float seen;
    private static boolean near;

    /** Вызывается, когда игра собирается обвести блок. False отменяет её чёрную рамку. */
    static boolean outline(BlockPos pos) {
        if (!BLOCK.on) return true;
        block = pos.immutable();
        return false;
    }

    private static long blockAt = System.nanoTime();

    /** Рамка блока рисуется последней, чтобы вода её не перекрывала. */
    static void block() {
        Minecraft mc = Minecraft.getInstance();
        long now = System.nanoTime();
        float dt = Math.min(0.1f, (now - blockAt) / 1e9f);
        blockAt = now;
        if (mc.player != null && mc.level != null) block(mc, mc.gameRenderer.getMainCamera().position(), dt);
    }

    private static void block(Minecraft mc, Vec3 cam, float dt) {
        BlockPos at = block;
        block = null;
        VoxelShape shape = at == null ? null : mc.level.getBlockState(at).getShape(mc.level, at, CollisionContext.of(mc.player));
        boolean on = BLOCK.on && shape != null && !shape.isEmpty();
        if (on) {
            AABB b = shape.bounds().move(at).inflate(0.003);
            double[] to = {b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ};
            double k = O_SMOOTH.bool && shown != null && seen > 0.05f ? 1 - Math.exp(-26 * dt) : 1;
            if (shown == null) shown = to;
            for (int i = 0; i < 6; i++) shown[i] += (to[i] - shown[i]) * k;
        }
        seen = Math.clamp(seen + (on ? dt * 9 : -dt * 7), 0, 1);
        if (!BLOCK.on || shown == null || seen < 0.02f) return;
        float x1 = (float) (shown[0] - cam.x), y1 = (float) (shown[1] - cam.y), z1 = (float) (shown[2] - cam.z), x2 = (float) (shown[3] - cam.x), y2 = (float) (shown[4] - cam.y), z2 = (float) (shown[5] - cam.z);
        if (O_FILL.num > 0) {
            BufferBuilder b = Mesh.begin(Mesh.FILL);
            Mesh.walls(b, x1, y1, z1, x2, y2, z2, Draw.alpha(O_COLOR.color(), O_FILL.num * seen), Draw.alpha(O_COLOR.color(), O_FILL.num * seen), true);
            Mesh.end(Mesh.FILL, b);
        }
        BufferBuilder b = Mesh.begin(Mesh.LINES);
        Mesh.box(b, x1, y1, z1, x2, y2, z2, Draw.alpha(O_COLOR.color(), seen), O_WIDTH.num);
        Mesh.end(Mesh.LINES, b);
    }

    static void tick(Minecraft mc) {
        LocalPlayer me = mc.player;
        boolean now = me.onGround();
        if (JUMP.on && grounded && !now && me.getDeltaMovement().y > 0.2) {
            CIRCLES.add(new Circle(me.xo, me.yo + 0.03, me.zo, (float) (Math.random() * 6.28), Cove.now()));
        }
        grounded = now;
        hurtColor(mc);
        near = RANGE.on && near(mc);
        Tags.tick(mc);
        Shields.tick(mc);
        Landing.tick(mc);
    }

    /** Есть ли рядом противник, которого игрок и так видит. За стеной и невидимый не считаются. */
    private static boolean near(Minecraft mc) {
        for (Entity e : mc.level.getEntities(mc.player, mc.player.getBoundingBox().inflate(R_RADIUS.num + 1))) {
            if (e instanceof LivingEntity && e.isAlive() && e.getRootVehicle() != mc.player.getRootVehicle() && !(e instanceof ArmorStand) && !e.isInvisibleTo(mc.player) && e.distanceTo(mc.player) <= R_RADIUS.num + e.getBbWidth() / 2 && mc.player.hasLineOfSight(e)) return true;
        }
        return false;
    }

    /** Цвет, которым вспыхивает раненое существо, лежит в маленькой текстуре игры: меняем в ней верхнюю половину. */
    private static void hurtColor(Minecraft mc) {
        int want = HURT.on ? Draw.alpha(H_COLOR.color(), 1 - H_ALPHA.num) : VANILLA_HURT;
        if (want == hurt) return;
        DynamicTexture t = mc.gameRenderer.overlayTexture().texture;
        if (t.getPixels() == null) return;
        for (int y = 0; y < 8; y++) for (int x = 0; x < 16; x++) t.getPixels().setPixel(x, y, want);
        t.upload();
        hurt = want;
    }

    static void render() {
        Minecraft mc = Minecraft.getInstance();
        long nano = System.nanoTime();
        float dt = mc.isPaused() ? 0 : Math.min(0.1f, (nano - last) / 1e9f);
        last = nano;
        clock += dt;
        if (mc.player == null || mc.level == null) return;
        if (world != mc.level) {
            world = mc.level;
            Fx.clear();
            CIRCLES.clear();
            STEPS.clear();
            Tags.reset();
            Shields.reset();
            Landing.reset();
        }
        Cove.toggles(mc);
        Combat.clicks(mc.options.keyAttack, mc.options.keyUse);

        Camera camera = mc.gameRenderer.getMainCamera();
        Vec3 cam = camera.position();
        float t = mc.getDeltaTracker().getGameTimeDeltaPartialTick(true);
        Mesh.face(camera);
        circles(cam);
        if (RANGE.on) range(mc, cam, t);
        trail(mc, camera, cam, t);
        if (MARK.on) mark(cam, t);
        if (BOXES.on) boxes(mc, camera, cam, t);
        Fx.render(mc, cam, dt);
        Loot.glow(cam);
        Landing.render(mc, cam, t, dt);
        Tags.render(mc, cam, t, dt);
        Shields.render(mc, cam, t, dt);
        Fx.numbers(mc, cam);
    }

    private static void circles(Vec3 cam) {
        if (CIRCLES.isEmpty()) return;
        long now = Cove.now();
        float life = J_LIFE.num * 1000;
        CIRCLES.removeIf(c -> now - c.born > life);
        RenderType type = J_STYLE.is("ripple") ? RIPPLE : J_STYLE.is("grid") ? GRID : RING;
        BufferBuilder b = Mesh.begin(type);
        for (Circle c : CIRCLES) {
            float p = (now - c.born) / life, ease = 1 - (1 - p) * (1 - p) * (1 - p);
            float r = J_SIZE.num * (0.25f + 0.75f * ease), a = Math.min(1, (1 - p) * 1.6f);
            Mesh.flat(b, (float) (c.x - cam.x), (float) (c.y - cam.y), (float) (c.z - cam.z), r, J_STYLE.is("grid") ? 0 : c.turn, Draw.alpha(J_COLOR.color(), a));
        }
        Mesh.end(type, b);
    }

    private static void range(Minecraft mc, Vec3 cam, float t) {
        Vec3 p = mc.player.getPosition(t).subtract(cam);
        float r = R_RADIUS.num;
        int c = Draw.alpha(near ? R_NEAR.color() : R_COLOR.color(), 0.95f), fade = c & 0xFFFFFF;
        float x = (float) p.x, y = (float) p.y + 0.04f, z = (float) p.z, wall = 0.16f;
        BufferBuilder b = Mesh.begin(Mesh.FILL_GLOW);
        for (int i = 0; i < 72; i++) {
            float a1 = i * Mth.TWO_PI / 72, a2 = (i + 1) * Mth.TWO_PI / 72;
            float x1 = x + Mth.cos(a1) * r, z1 = z + Mth.sin(a1) * r, x2 = x + Mth.cos(a2) * r, z2 = z + Mth.sin(a2) * r;
            b.addVertex(x1, y, z1).setColor(Draw.alpha(c, 0.45f));
            b.addVertex(x2, y, z2).setColor(Draw.alpha(c, 0.45f));
            b.addVertex(x2, y + wall, z2).setColor(fade);
            b.addVertex(x1, y + wall, z1).setColor(fade);
        }
        Mesh.end(Mesh.FILL_GLOW, b);
        b = Mesh.begin(Mesh.LINES);
        ring(b, x, y, z, r, c, R_WIDTH.num);
        Mesh.end(Mesh.LINES, b);
    }

    private static void ring(BufferBuilder b, float x, float y, float z, float r, int c, float w) {
        for (int i = 0; i < 72; i++) {
            float a1 = i * Mth.TWO_PI / 72, a2 = (i + 1) * Mth.TWO_PI / 72;
            Mesh.line(b, x + Mth.cos(a1) * r, y, z + Mth.sin(a1) * r, x + Mth.cos(a2) * r, y, z + Mth.sin(a2) * r, c, c, w);
        }
    }

    private static void trail(Minecraft mc, Camera camera, Vec3 cam, float t) {
        if (!TRAIL.on) {
            STEPS.clear();
            return;
        }
        long now = Cove.now();
        Vec3 p = mc.player.getPosition(t);
        Step end = STEPS.peekLast();
        if (end == null || p.distanceToSqr(end.x, end.y, end.z) > 0.0025) {
            if (end != null && p.distanceToSqr(end.x, end.y, end.z) > 64) STEPS.clear();
            STEPS.add(new Step(p.x, p.y, p.z, now));
        }
        float life = T_LIFE.num * 1000;
        while (!STEPS.isEmpty() && now - STEPS.peek().at > life) STEPS.poll();
        if (STEPS.size() < 2 || !camera.isDetached() && !T_FIRST.bool) return;
        float h = mc.player.getBbHeight();
        BufferBuilder b = Mesh.begin(Mesh.FILL_GLOW);
        Step from = null;
        for (Step s : STEPS) {
            if (from != null) {
                float k1 = 1 - (now - from.at) / life, k2 = 1 - (now - s.at) / life;
                int c1 = Draw.mix(Config.accent2, Config.accent, k1), c2 = Draw.mix(Config.accent2, Config.accent, k2);
                float a1 = k1 * T_ALPHA.num, a2 = k2 * T_ALPHA.num, top = h * 0.95f;
                float x1 = (float) (from.x - cam.x), y1 = (float) (from.y - cam.y) + 0.05f, z1 = (float) (from.z - cam.z);
                float x2 = (float) (s.x - cam.x), y2 = (float) (s.y - cam.y) + 0.05f, z2 = (float) (s.z - cam.z);
                ribbon(b, x1, y1, z1, x2, y2, z2, 0, top, c1, c2, a1, a2, 0.55f);
                // Светлые края держат форму ленты на любом фоне
                ribbon(b, x1, y1, z1, x2, y2, z2, 0, 0.05f, Draw.mix(c1, 0xFFFFFFFF, 0.5f), Draw.mix(c2, 0xFFFFFFFF, 0.5f), k1, k2, 1);
                ribbon(b, x1, y1, z1, x2, y2, z2, top - 0.05f, top, Draw.mix(c1, 0xFFFFFFFF, 0.5f), Draw.mix(c2, 0xFFFFFFFF, 0.5f), k1, k2, 1);
            }
            from = s;
        }
        Mesh.end(Mesh.FILL_GLOW, b);
    }

    private static void ribbon(BufferBuilder b, float x1, float y1, float z1, float x2, float y2, float z2, float low, float high, int c1, int c2, float a1, float a2, float top) {
        b.addVertex(x1, y1 + low, z1).setColor(Draw.alpha(c1, a1));
        b.addVertex(x2, y2 + low, z2).setColor(Draw.alpha(c2, a2));
        b.addVertex(x2, y2 + high, z2).setColor(Draw.alpha(c2, a2 * top));
        b.addVertex(x1, y1 + high, z1).setColor(Draw.alpha(c1, a1 * top));
    }

    private static void mark(Vec3 cam, float t) {
        LivingEntity e = Combat.target(M_HOLD.num);
        if (e == null || !e.isAlive() || e.isInvisibleTo(Minecraft.getInstance().player)) return;
        Vec3 p = e.getPosition(t).subtract(cam);
        float x = (float) p.x, y = (float) p.y, z = (float) p.z, r = e.getBbWidth() * 0.5f + 0.35f, h = e.getBbHeight();
        float time = (float) (clock * M_SPEED.num);
        int color = M_COLOR.color();
        if (M_STYLE.is("orbit")) {
            RenderType glow = Fx.TYPES[3];
            BufferBuilder b = Mesh.begin(glow);
            for (int k = 0; k < 3; k++) {
                for (int i = 0; i < 40; i++) {
                    float a = time * 3.2f - i * 0.032f + k * Mth.TWO_PI / 3, left = 1 - i / 40f;
                    float up = h * (0.5f + 0.34f * Mth.sin(a * 0.5f + k * 2.1f));
                    float px = x + Mth.cos(a) * r, py = y + up, pz = z + Mth.sin(a) * r;
                    Mesh.sprite(b, px, py, pz, 0.17f * (0.35f + 0.65f * left), 0, Draw.alpha(Draw.mix(Config.accent2, color, left), left * 0.42f));
                    if (i < 5) Mesh.sprite(b, px, py, pz, 0.07f, 0, Draw.alpha(0xFFFFFF, left));
                }
            }
            Mesh.end(glow, b);
            return;
        }
        float at = y + h * (0.32f - 0.3f * Mth.cos(time * 2.4f)), tail = -Mth.sin(time * 2.4f) * 0.4f;
        BufferBuilder b = Mesh.begin(Mesh.FILL_GLOW);
        for (int i = 0; i < 56; i++) {
            float a1 = i * Mth.TWO_PI / 56, a2 = (i + 1) * Mth.TWO_PI / 56;
            float x1 = x + Mth.cos(a1) * r, z1 = z + Mth.sin(a1) * r, x2 = x + Mth.cos(a2) * r, z2 = z + Mth.sin(a2) * r;
            b.addVertex(x1, at, z1).setColor(Draw.alpha(color, 0.7f * facing(a1, x1, z1)));
            b.addVertex(x2, at, z2).setColor(Draw.alpha(color, 0.7f * facing(a2, x2, z2)));
            b.addVertex(x2, at + tail, z2).setColor(color & 0xFFFFFF);
            b.addVertex(x1, at + tail, z1).setColor(color & 0xFFFFFF);
        }
        Mesh.end(Mesh.FILL_GLOW, b);
        b = Mesh.begin(Mesh.LINES);
        ring(b, x, at, z, r, Draw.alpha(Draw.mix(color, 0xFFFFFF, 0.4f), 1), 3);
        Mesh.end(Mesh.LINES, b);
    }

    /** Стенка кольца, на которую смотрим сбоку, складывается в яркую полосу. Гасим её у краёв. */
    static float facing(float a, float x, float z) {
        return Math.min(1, 1.3f * Math.abs(Mth.cos(a) * x + Mth.sin(a) * z) / Math.max(0.01f, Mth.sqrt(x * x + z * z)));
    }

    private static void boxes(Minecraft mc, Camera camera, Vec3 cam, float t) {
        int normal = Draw.alpha(B_COLOR.color(), 0.95f), aimed = Draw.alpha(B_TARGET.color(), 1);
        boolean fill = B_STYLE.is("fill"), glow = B_STYLE.is("glow"), corners = B_STYLE.is("corners");
        BOXED.clear();
        BufferBuilder b = Mesh.begin(Mesh.LINES);
        for (Entity e : mc.level.entitiesForRendering()) {
            if (!(e instanceof LivingEntity) || !e.isAlive() || e instanceof ArmorStand) continue;
            if (e == mc.player || e == camera.entity() && !camera.isDetached()) continue;
            if (B_PLAYERS.bool && !(e instanceof Player)) continue;
            Vec3 p = e.getPosition(t).subtract(cam);
            if (p.lengthSqr() > 64 * 64 || e.isInvisibleTo(mc.player) || e.hasPassenger(mc.player)) continue;
            // Кого не рисует сама игра, того не обводим: иначе рамка выдала бы игрока за ещё не загруженной землёй
            if (View.tooFar(e, cam.x, cam.y, cam.z) || !e.shouldRender(cam.x, cam.y, cam.z)) continue;
            if (!mc.level.isOutsideBuildHeight(e.blockPosition().getY()) && !mc.levelRenderer.isSectionCompiledAndVisible(e.blockPosition())) continue;
            float x = (float) p.x, y = (float) p.y, z = (float) p.z, w = e.getBbWidth() / 2, h = e.getBbHeight();
            int c = e == mc.crosshairPickEntity ? aimed : normal;
            if (corners) Mesh.corners(b, x - w, y, z - w, x + w, y + h, z + w, c, B_WIDTH.num);
            else Mesh.box(b, x - w, y, z - w, x + w, y + h, z + w, glow ? Draw.alpha(c, 0.55f) : c, B_WIDTH.num);
            float hit = B_HURT.bool ? ((LivingEntity) e).hurtTime / 10f : 0;
            if (fill || glow || hit > 0) BOXED.add(new Boxed(x - w, y, z - w, x + w, y + h, z + w, c, Math.min(1, hit)));
            if (B_EYES.bool) {
                float eye = y + e.getEyeHeight();
                Vec3 look = e.getViewVector(t);
                Mesh.box(b, x - w, eye - 0.01f, z - w, x + w, eye + 0.01f, z + w, aimed, Math.max(1, B_WIDTH.num - 1));
                Mesh.line(b, x, eye, z, x + (float) look.x * 1.5f, eye + (float) look.y * 1.5f, z + (float) look.z * 1.5f, aimed, aimed & 0xFFFFFF, B_WIDTH.num);
            }
        }
        Mesh.end(Mesh.LINES, b);
        if (BOXED.isEmpty()) return;
        b = Mesh.begin(Mesh.FILL);
        for (Boxed q : BOXED) {
            float low = fill ? 0.18f : glow ? 0.42f : 0, high = fill ? 0.18f : 0;
            low = Math.min(0.8f, low + q.hit * 0.22f);
            high = Math.min(0.8f, high + q.hit * 0.22f);
            Mesh.walls(b, q.x1, q.y1, q.z1, q.x2, q.y2, q.z2, Draw.alpha(q.color, low), Draw.alpha(q.color, high), !glow);
        }
        Mesh.end(Mesh.FILL, b);
    }
}
