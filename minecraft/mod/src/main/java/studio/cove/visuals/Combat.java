package studio.cove.visuals;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.ArrayDeque;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.decoration.ArmorStand;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.MaceItem;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/** Следит за боем: с кем дерёмся, сколько урона прошло, как часто кликаем. Только читает, ничего не отправляет. */
public final class Combat {
    private static final Config.Module PARTICLES = Config.module("hitParticles"), NUMBERS = Config.module("damageNumbers"), SOUND = Config.module("hitSound"), KILL = Config.module("killEffect"), CRIT = Config.module("critSound");
    private static final Config.Setting VOLUME = SOUND.get("volume"), WHICH = SOUND.get("sound"), C_VOLUME = CRIT.get("volume"), C_WHICH = CRIT.get("sound");
    private static final ArrayDeque<Long> LEFT = new ArrayDeque<>(), RIGHT = new ArrayDeque<>();

    @Nullable private static LivingEntity target;
    private static long lastHit;
    private static float lastHealth;
    private static boolean leftDown, rightDown, waiting, won, open;
    private static int combo, lastHurt, myHurt;
    private static long comboAt;
    private static float reach = -1;

    private Combat() {}

    static void reset() {
        target = null;
        combo = 0;
    }

    /** Видит ли игрок цель прямо сейчас: не за стеной и не невидимка. */
    private static boolean seen(LivingEntity e) {
        LocalPlayer me = Minecraft.getInstance().player;
        return open && me != null && !e.isInvisibleTo(me);
    }

    public static void onAttack(LocalPlayer me, Entity victim) {
        if (!(victim instanceof LivingEntity e) || victim instanceof ArmorStand || me.isSpectator() || e.isDeadOrDying()) return;
        if (e != target) lastHealth = total(e);
        if (e != target) {
            lastHurt = e.hurtTime;
            won = false;
        }
        Shields.onAttack(me, e);
        waiting = true;
        reach = (float) Math.sqrt(e.getBoundingBox().distanceToSqr(me.getEyePosition()));
        target = e;
        open = true;
        lastHit = Cove.now();
        float charge = me.getAttackStrengthScale(0.5f);
        boolean crit = charge > 0.9f && me.fallDistance > 0 && !me.onGround() && !me.onClimbable() && !me.isInWater() && !me.isPassenger() && !me.isSprinting();
        if (PARTICLES.on && seen(e)) Fx.burst(e, crit);
        // Удар булавой с разгона по силе не слабее крита, поэтому звук у них общий
        boolean smash = me.getMainHandItem().is(Items.MACE) && MaceItem.canSmashAttack(me);
        if (CRIT.on && (crit || smash)) play(C_WHICH.str, smash ? 0.88f : 0.97f + (float) Math.random() * 0.06f, C_VOLUME.num);
        else if (SOUND.on) play(WHICH.str, crit ? 1.25f : 1, VOLUME.num);
    }

    static void play(String id, float pitch, float volume) {
        Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(SoundEvent.createVariableRangeEvent(Cove.id(id)), pitch, volume));
    }

    public static void tick(Minecraft mc) {
        // Получили удар: серия прервана
        if (mc.player.hurtTime > myHurt) combo = 0;
        myHurt = mc.player.hurtTime;
        if (combo > 0 && Cove.now() - comboAt > 5000) combo = 0;
        if (target == null) return;
        if (target.isRemoved() || target.level() != mc.level) {
            target = null;
            return;
        }
        // За стеной карточка пропадает: чужое здоровье из-за укрытия не подсказываем
        open = mc.player.hasLineOfSight(target);
        float now = total(target);
        if (now < lastHealth - 0.01f && Cove.now() - lastHit < 900 && NUMBERS.on && seen(target)) {
            Fx.number(target, lastHealth - now);
        }
        lastHealth = now;
        if (target.hurtTime > lastHurt && waiting && Cove.now() - lastHit < 900) {
            waiting = false;
            combo++;
            comboAt = Cove.now();
        }
        lastHurt = target.hurtTime;
        if (!won && target.isDeadOrDying() && Cove.now() - lastHit < 3000) {
            won = true;
            if (KILL.on && seen(target)) Fx.win(target);
        }
    }

    public static int combo() {
        return combo;
    }

    public static float comboAge() {
        return (Cove.now() - comboAt) / 1000f;
    }

    /** Дистанция последнего удара от глаз до хитбокса, или -1, если ещё не били. */
    public static float reach() {
        return Cove.now() - lastHit < 2500 ? reach : -1;
    }

    public static float total(LivingEntity e) {
        return e.getHealth() + e.getAbsorptionAmount();
    }

    /** Противник, которого ударили не раньше, чем hold секунд назад. */
    @Nullable
    public static LivingEntity target(float hold) {
        return target != null && Cove.now() - lastHit < hold * 1000 && seen(target) ? target : null;
    }

    /** Кого показывать в карточке: того, на кого смотрим, иначе последнего, кого били. */
    @Nullable
    public static LivingEntity shown(float hold) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.crosshairPickEntity instanceof LivingEntity e && !(e instanceof ArmorStand) && e.isAlive() && mc.player != null && !e.isInvisibleTo(mc.player)) return e;
        return target(hold);
    }

    /** Клик мыши. Приходит от самой игры, поэтому не теряется, даже если кнопку нажали и отпустили за один кадр. */
    public static void press(InputConstants.Key key) {
        if (key.getType() != InputConstants.Type.MOUSE) return;
        Minecraft mc = Minecraft.getInstance();
        if (key.equals(KeyBindingHelper.getBoundKeyOf(mc.options.keyAttack))) LEFT.add(Cove.now());
        if (key.equals(KeyBindingHelper.getBoundKeyOf(mc.options.keyUse))) RIGHT.add(Cove.now());
    }

    private static boolean polled(KeyMapping k) {
        return KeyBindingHelper.getBoundKeyOf(k).getType() != InputConstants.Type.MOUSE;
    }

    /** Нажата ли кнопка сейчас или была нажата только что. */
    public static boolean lit(boolean right) {
        ArrayDeque<Long> q = right ? RIGHT : LEFT;
        return (right ? rightDown : leftDown) || !q.isEmpty() && Cove.now() - q.peekLast() < 90;
    }

    /** Если удар назначен на клавишу, клики считаем по фронту нажатия: удержание не накручивает цифру. */
    public static void clicks(KeyMapping attack, KeyMapping use) {
        long now = Cove.now();
        boolean left = attack.isDown(), right = use.isDown();
        if (left && !leftDown && polled(attack)) LEFT.add(now);
        if (right && !rightDown && polled(use)) RIGHT.add(now);
        leftDown = left;
        rightDown = right;
        while (!LEFT.isEmpty() && now - LEFT.peek() > 1000) LEFT.poll();
        while (!RIGHT.isEmpty() && now - RIGHT.peek() > 1000) RIGHT.poll();
    }

    public static int cps(boolean right) {
        return (right ? RIGHT : LEFT).size();
    }

    public static Vec3 lerp(Entity e, float t) {
        return e.getPosition(t);
    }
}
