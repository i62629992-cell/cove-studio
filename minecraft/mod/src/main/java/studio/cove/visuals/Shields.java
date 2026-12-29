package studio.cove.visuals;

import com.mojang.blaze3d.vertex.BufferBuilder;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.core.component.DataComponents;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityAttachment;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.Weapon;
import net.minecraft.world.phys.Vec3;

/** Щиты: свой на экране, чужой над головой. Сбитый чужой щит считаем по своему удару топором, сервер об этом не сообщает. */
final class Shields extends Hud.Item {
    private static final int UP = 0x6FB7FF;
    private static final Config.Module SHIELD = Config.module("shield");
    private static final Config.Setting ENEMY = SHIELD.get("enemy"), READY = SHIELD.get("ready");
    private static final RenderType ICON = Mesh.texture(Cove.id("textures/fx/shield.png"), false);

    private static final class Guard {
        final LivingEntity e;
        boolean up, open;
        long broken, until;
        float fade;

        Guard(LivingEntity e) {
            this.e = e;
        }
    }

    private static final Map<Integer, Guard> GUARDS = new HashMap<>();
    /** Доля перезарядки своего щита в прошлом тике и длина всей перезарядки в секундах. */
    private static float last, total = 5;

    private String text = "";
    private int color;
    private float part;

    Shields() {
        super("shield");
    }

    static void reset() {
        GUARDS.clear();
        last = 0;
    }

    /** Удар топором по поднятому щиту сбивает его. Если соперник всё равно закрывается, значит, сервер решил иначе. */
    static void onAttack(LocalPlayer me, LivingEntity e) {
        Weapon w = me.getMainHandItem().get(DataComponents.WEAPON);
        if (SHIELD.on && w != null && w.disableBlockingForSeconds() > 0 && e.isBlocking()) broke(e, w.disableBlockingForSeconds());
    }

    static void broke(LivingEntity e, float seconds) {
        Guard g = GUARDS.computeIfAbsent(e.getId(), id -> new Guard(e));
        g.broken = Cove.now();
        g.until = g.broken + (long) (seconds * 1000);
        g.open = true;
    }

    static int count() {
        return GUARDS.size();
    }

    static void tick(Minecraft mc) {
        LocalPlayer me = mc.player;
        ItemStack mine = mine(me);
        float now = mine.isEmpty() ? 0 : me.getCooldowns().getCooldownPercent(mine, 0);
        if (now > 0 && last > now) total = Math.clamp(1 / (last - now) / 20, 0.5f, 60);
        last = now;
        if (!SHIELD.on || !ENEMY.bool) {
            GUARDS.clear();
            return;
        }
        for (Entity e : mc.level.entitiesForRendering()) {
            if (e == me || !(e instanceof LivingEntity l) || !(e instanceof Player) && !GUARDS.containsKey(e.getId())) continue;
            Guard g = GUARDS.get(e.getId());
            boolean up = l.isBlocking();
            if (g == null) {
                if (!up) continue;
                GUARDS.put(e.getId(), g = new Guard(l));
            }
            g.up = up;
            if (up && Cove.now() - g.broken > 700) g.until = 0;
            g.open = l.isAlive() && !e.isInvisibleTo(me) && e.distanceToSqr(me) < 40 * 40 && me.hasLineOfSight(e);
        }
    }

    static void render(Minecraft mc, Vec3 cam, float t, float dt) {
        if (GUARDS.isEmpty()) return;
        long now = Cove.now();
        for (Iterator<Guard> i = GUARDS.values().iterator(); i.hasNext(); ) {
            Guard g = i.next();
            boolean on = g.open && !g.e.isRemoved() && (g.up || g.until > now);
            g.fade = Math.clamp(g.fade + (on ? dt * 9 : -dt * 7), 0, 1);
            if (g.e.isRemoved() || !on && g.fade <= 0) i.remove();
        }
        BufferBuilder b = Mesh.begin(ICON);
        for (Guard g : GUARDS.values()) {
            Vec3 p = above(g.e, cam, t);
            boolean broken = g.until > now;
            // Сбитый щит вздрагивает
            float hit = broken ? Math.max(0, 1 - (now - g.broken) / 350f) : 0;
            Mesh.sprite(b, (float) p.x, (float) p.y, (float) p.z, 0.2f * (1 + hit * 0.5f), hit * 0.35f * (float) Math.sin(now / 25.0), Draw.alpha(broken ? Hud.BAD & 0xFFFFFF : UP, g.fade));
        }
        Mesh.end(ICON, b);
        MultiBufferSource.BufferSource out = mc.renderBuffers().bufferSource();
        for (Guard g : GUARDS.values()) if (g.until > now && g.fade > 0.1f) Mesh.text(mc, above(g.e, cam, t), 0.024f).draw(out, Draw.of(seconds((g.until - now) / 1000f)), 10, -4, 0xFF7A7A, g.fade);
        out.endBatch();
    }

    /** Над ником. */
    private static Vec3 above(LivingEntity e, Vec3 cam, float t) {
        Vec3 at = e.getAttachments().getNullable(EntityAttachment.NAME_TAG, 0, e.getYRot(t));
        return e.getPosition(t).add(0, (at == null ? e.getBbHeight() : at.y) + 0.98, 0).subtract(cam);
    }

    private static String seconds(float s) {
        return String.format(Locale.ROOT, "%.1f", Math.max(0, s));
    }

    private static ItemStack mine(LocalPlayer me) {
        ItemStack off = me.getOffhandItem(), main = me.getMainHandItem();
        return off.has(DataComponents.BLOCKS_ATTACKS) ? off : main.has(DataComponents.BLOCKS_ATTACKS) ? main : ItemStack.EMPTY;
    }

    @Override
    boolean measure(Minecraft mc, boolean sample) {
        ItemStack s = mine(mc.player);
        part = s.isEmpty() ? 0 : mc.player.getCooldowns().getCooldownPercent(s, mc.getDeltaTracker().getGameTimeDeltaPartialTick(false));
        boolean up = mc.player.isBlocking();
        if (part > 0) {
            text = seconds(part * total);
            color = Hud.BAD;
        } else {
            text = up ? "Поднят" : "Готов";
            color = up ? 0xFF000000 | UP : Hud.GOOD;
        }
        w = 24 + Draw.width(text) + 8;
        h = 20;
        return sample || !s.isEmpty() && (part > 0 || up || READY.bool);
    }

    @Override
    void draw(GuiGraphics g, Minecraft mc, boolean sample) {
        ItemStack s = mine(mc.player);
        Draw.round(g, 0, 0, w, h, 5, Draw.PILL);
        g.renderItem(s.isEmpty() ? new ItemStack(Items.SHIELD) : s, 4, 2);
        Draw.text(g, text, 24, 6, color);
        if (part > 0) Draw.fine(g, 5, h - 2, (w - 10) * part, 1, 0.5f, color);
    }

    /** Под прицелом по центру. */
    @Override
    float[] home(int sw, int sh) {
        return new float[] {(sw - w * place.scale) / 2f, sh / 2f + 18};
    }
}
