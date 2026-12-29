package studio.cove.visuals;

import java.util.Collections;
import java.util.Random;
import java.util.Set;
import java.util.WeakHashMap;
import net.minecraft.client.Minecraft;
import net.minecraft.client.particle.AttackSweepParticle;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.boss.enderdragon.EndCrystal;
import net.minecraft.world.entity.projectile.Projectile;

/** Настройки, за которыми следят миксины: приближение, огонь, дождь, яркость, лишние частицы. */
public final class View {
    private static final Config.Module ZOOM = Config.module("zoom"), NO_HURT = Config.module("noHurtCam"), FIRE = Config.module("lowFire"), RAIN = Config.module("noWeather"), FEW = Config.module("fewParticles"), FAR = Config.module("entityDistance"), TIME = Config.module("time"), TOTEM = Config.module("smallTotem"), BRIGHT = Config.module("bright");
    private static final Config.Setting FACTOR = ZOOM.get("factor"), SMOOTH = ZOOM.get("smooth"), DROP = FIRE.get("drop"), KEEP = FEW.get("keep"), SWEEP = FEW.get("sweep"), TOTEM_SIZE = TOTEM.get("size"), BLOCKS = FAR.get("blocks"), CLOCK = TIME.get("time");
    private static final Random R = new Random();

    /** Текстуры нашего шрифта: их сглаживаем, чтобы буквы были ровными при любом масштабе. */
    public static final Set<Object> SMOOTH_FONTS = Collections.newSetFromMap(new WeakHashMap<>());

    private static float zoom = 1, wheel = 1;
    private static long last = System.nanoTime();

    private View() {}

    private static boolean zooming() {
        Minecraft mc = Minecraft.getInstance();
        return ZOOM.on && mc.screen == null && Cove.ZOOM.isDown();
    }

    /** Во сколько раз приближаем сейчас. Вызывается раз в кадр при расчёте угла обзора. */
    public static float zoom() {
        long now = System.nanoTime();
        float dt = Math.min(0.1f, (now - last) / 1e9f);
        last = now;
        boolean on = zooming();
        if (!on) wheel = 1;
        float to = on ? Math.clamp(FACTOR.num * wheel, 1.2f, 30) : 1;
        zoom = SMOOTH.bool ? zoom + (to - zoom) * (1 - (float) Math.exp(-14 * dt)) : to;
        if (Math.abs(zoom - to) < 0.003f) zoom = to;
        return zoom;
    }

    public static float zoomed() {
        return zoom;
    }

    public static boolean scroll(double d) {
        if (!zooming() || d == 0) return false;
        wheel = Math.clamp(wheel * (d > 0 ? 1.15f : 1 / 1.15f), 0.25f, 6);
        return true;
    }

    public static boolean steady(LivingEntity e) {
        return NO_HURT.on && !e.isDeadOrDying();
    }

    public static float fireDrop() {
        return FIRE.on ? DROP.num : 0;
    }

    public static boolean dry() {
        return RAIN.on;
    }

    public static boolean skipParticle(Object particle) {
        return FEW.on && (SWEEP.bool && particle instanceof AttackSweepParticle || R.nextFloat() * 100 >= KEEP.num);
    }

    public static float totem() {
        return TOTEM.on ? TOTEM_SIZE.num : 1;
    }

    public static boolean tooFar(Entity e, double x, double y, double z) {
        return FAR.on && !(e instanceof Player) && !(e instanceof Projectile) && !(e instanceof EndCrystal) && e.distanceToSqr(x, y, z) > BLOCKS.num * BLOCKS.num;
    }

    public static long time(long vanilla) {
        return TIME.on ? (long) CLOCK.num : vanilla;
    }

    /** Эффект тьмы от Хранителя не отменяем: он часть игры. */
    public static boolean bright() {
        Minecraft mc = Minecraft.getInstance();
        return BRIGHT.on && (mc.player == null || !mc.player.hasEffect(MobEffects.DARKNESS));
    }
}
