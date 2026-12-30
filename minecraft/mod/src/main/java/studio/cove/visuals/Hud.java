package studio.cove.visuals;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry;
import net.fabricmc.fabric.api.client.rendering.v1.hud.VanillaHudElements;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Gui;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.PlayerFaceRenderer;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.resources.Identifier;
import net.minecraft.util.Mth;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.GameType;

/** Элементы на экране. Каждый можно сдвинуть и увеличить в редакторе. */
public final class Hud {
    static final int GOOD = 0xFF5BE584, WARN = 0xFFFFC94D, BAD = 0xFFFF5B5B;
    private static final Identifier LINE = Cove.id("textures/gui/line.png"), HEART = Cove.id("textures/particle/heart.png");

    abstract static class Item {
        final Config.Module mod;
        final Config.Place place = new Config.Place();
        int w, h;

        Item(String id) {
            mod = Config.module(id);
            Config.PLACES.put(id, place);
        }

        /** Считает размер. sample значит, что нужен образец для редактора. False, если показывать нечего. */
        abstract boolean measure(Minecraft mc, boolean sample);

        abstract void draw(GuiGraphics g, Minecraft mc, boolean sample);

        /** Стандартное место: левый верхний угол элемента. */
        abstract float[] home(int sw, int sh);

        float x(int sw) {
            return place.x < 0 ? Math.clamp(home(sw, 0)[0], 0, Math.max(0, sw - w * place.scale)) : place.x * (sw - w * place.scale);
        }

        float y(int sw, int sh) {
            return place.y < 0 ? home(sw, sh)[1] : place.y * (sh - h * place.scale);
        }

        void put(GuiGraphics g, Minecraft mc, boolean sample) {
            g.pose().pushMatrix();
            g.pose().translate(x(g.guiWidth()), y(g.guiWidth(), g.guiHeight()));
            g.pose().scale(place.scale);
            draw(g, mc, sample);
            g.pose().popMatrix();
        }
    }

    static final List<Item> ITEMS = List.of(new Watermark(), new Keys(), new Armor(), new Effects(), new Target(), new Session(), new Combo(), new Reach(), new Coords(), new Supplies(), new Backpack(), new NowPlaying(), new Shields());
    private static final Config.Module CROSSHAIR = Config.module("crosshair"), NOTIFY = Config.module("notify"), EFFECTS = Config.module("effects"), MARK = Config.module("watermark");

    private Hud() {}

    static void register() {
        HudElementRegistry.replaceElement(VanillaHudElements.CROSSHAIR, vanilla -> (g, t) -> {
            if (CROSSHAIR.on) Crosshair.draw(g);
            else vanilla.render(g, t);
        });
        HudElementRegistry.replaceElement(VanillaHudElements.STATUS_EFFECTS, vanilla -> (g, t) -> {
            if (!EFFECTS.on || !EFFECTS.get("vanilla").bool) vanilla.render(g, t);
        });
        // Полоса босса сдвигается вниз, чтобы не залезать на водяной знак
        HudElementRegistry.replaceElement(VanillaHudElements.BOSS_BAR, vanilla -> (g, t) -> {
            boolean lower = MARK.on && ITEMS.getFirst().place.x < 0;
            g.pose().pushMatrix();
            if (lower) g.pose().translate(0, 20);
            vanilla.render(g, t);
            g.pose().popMatrix();
        });
        HudElementRegistry.attachElementBefore(VanillaHudElements.CHAT, Cove.id("hud"), (g, t) -> render(g));
    }

    private static void render(GuiGraphics g) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.options.hideGui || mc.player == null || mc.screen instanceof Editor) return;
        // Пока открыт список игроков, верх экрана принадлежит ему
        boolean debug = mc.getDebugOverlay().showDebugScreen(), list = mc.options.keyPlayerList.isDown();
        for (Item i : ITEMS) {
            if (!i.mod.on || debug && !(i instanceof Keys || i instanceof Armor)) continue;
            if (!i.measure(mc, false) || list && i.y(g.guiWidth(), g.guiHeight()) < g.guiHeight() / 2f - 10) continue;
            i.put(g, mc, false);
        }
        if (!list) notices(g);
    }

    static void reset() {
        for (Item i : ITEMS) if (i instanceof Target t) t.who = null;
    }

    private static final boolean JADE = Cove.beside("jade", "wthit"), MAP = Cove.beside("xaerominimap", "xaerominimapfair", "journeymap", "voxelmap");

    /** Откуда начинаются элементы слева. Верхний угол обычно занят миникартой, если она стоит. */
    static float left(int sh) {
        return MAP ? sh / 2f - 20 : 5;
    }

    private static final Config.Module PINGS = Config.module("pingTab");
    private static final boolean OTHER_PING = Cove.beside("betterpingdisplay");

    public static boolean pings() {
        return PINGS.on && !OTHER_PING;
    }

    /** Пинг числом у правого края строки. Меньше нуля значит, что сервер его ещё не прислал. */
    public static void ping(GuiGraphics g, int ms, int right, int y) {
        Draw.right(g, ms < 0 ? "?" : Integer.toString(Math.min(ms, 9999)), right, y, ms < 0 ? Draw.DIM : ms < 80 ? GOOD : ms < 180 ? WARN : BAD);
    }

    static int health(float part) {
        return part > 0.5f ? Draw.mix(WARN, GOOD, (part - 0.5f) * 2) : Draw.mix(BAD, WARN, part * 2);
    }

    static String number(float v) {
        return v >= 100 || Math.abs(v - Math.round(v)) < 0.05f ? Integer.toString(Math.round(v)) : String.format(Locale.ROOT, "%.1f", v);
    }

    // ------------------------------------------------------------ водяной знак

    private static final class Watermark extends Item {
        private final List<String> parts = new ArrayList<>();
        private final List<Integer> widths = new ArrayList<>();

        Watermark() {
            super("watermark");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            parts.clear();
            widths.clear();
            if (mod.get("fps").bool) parts.add(mc.getFps() + " fps");
            if (mod.get("ping").bool) {
                PlayerInfo me = mc.getConnection() == null || mc.player == null ? null : mc.getConnection().getPlayerInfo(mc.player.getUUID());
                if (me != null && !mc.isLocalServer() || sample) parts.add((me == null ? 0 : me.getLatency()) + " мс");
            }
            if (mod.get("nick").bool) parts.add(mc.getUser().getName());
            if (mod.get("server").bool) parts.add(mc.getCurrentServer() != null ? mc.getCurrentServer().ip : "Одиночная игра");
            if (mod.get("clock").bool) parts.add(String.format(Locale.ROOT, "%02d:%02d", LocalTime.now().getHour(), LocalTime.now().getMinute()));
            w = 20 + Draw.width("Cove") + 7;
            h = 17;
            for (String s : parts) {
                // Ширину считаем по нулям, чтобы плашка не дрожала от каждой новой цифры
                int n = Draw.width(s.replaceAll("[0-9]", "0"));
                widths.add(n);
                w += n + 11;
            }
            return true;
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            Draw.round(g, 0, 0, w, h, 5, Draw.PILL);
            Draw.logo(g, 4, 2, 13, Draw.alpha(Config.accent, 1));
            Draw.text(g, "Cove", 20, 4, Draw.INK);
            int x = 20 + Draw.width("Cove") + 5;
            for (int i = 0; i < parts.size(); i++) {
                g.fill(x, 5, x + 1, h - 5, 0x40FFFFFF);
                Draw.center(g, parts.get(i), x + 6 + widths.get(i) / 2, 4, 0xFFD7E3F7);
                x += widths.get(i) + 11;
            }
        }

        @Override
        float[] home(int sw, int sh) {
            // Сверху по центру показывает свою подсказку Jade
            return new float[] {JADE ? sw - w * place.scale - 112 : (sw - w) / 2f, 5};
        }
    }

    // ------------------------------------------------------------ клавиши

    private static final class Keys extends Item {
        private final float[] glow = new float[7];
        private long last = System.nanoTime();
        private float dt;

        Keys() {
            super("keystrokes");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            w = 58;
            h = mod.get("space").bool ? 70 : 58;
            return true;
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            long now = System.nanoTime();
            dt = Math.min(0.1f, (now - last) / 1e9f);
            last = now;
            var o = mc.options;
            boolean cps = mod.get("cps").bool;
            key(g, 0, 20, 0, 18, 18, "W", null, o.keyUp.isDown());
            key(g, 1, 0, 20, 18, 18, "A", null, o.keyLeft.isDown());
            key(g, 2, 20, 20, 18, 18, "S", null, o.keyDown.isDown());
            key(g, 3, 40, 20, 18, 18, "D", null, o.keyRight.isDown());
            key(g, 4, 0, 40, 28, 18, "ЛКМ", cps ? Combat.cps(false) + " cps" : null, Combat.lit(false));
            key(g, 5, 30, 40, 28, 18, "ПКМ", cps ? Combat.cps(true) + " cps" : null, Combat.lit(true));
            if (mod.get("space").bool) key(g, 6, 0, 60, 58, 10, "", null, o.keyJump.isDown());
        }

        private void key(GuiGraphics g, int i, int x, int y, int w, int h, String name, String small, boolean down) {
            glow[i] += ((down ? 1 : 0) - glow[i]) * (1 - (float) Math.exp(-(down ? 40 : 12) * dt));
            int back = Draw.mix(Draw.PILL, Draw.alpha(Config.accent, 0.92f), glow[i]);
            int ink = Draw.mix(Draw.INK, Draw.inkOn(Config.accent), glow[i]);
            Draw.round(g, x, y, w, h, 4, back);
            if (name.isEmpty()) {
                Draw.round(g, x + w / 2 - 9, y + h / 2 - 1, 18, 2, 1, ink);
            } else if (small == null) {
                Draw.center(g, name, x + w / 2, y + h / 2 - 4, ink);
            } else {
                small(g, name, x + w / 2f, y + 2.5f, 0.8f, ink);
                small(g, small, x + w / 2f, y + 10.2f, 0.62f, Draw.alpha(ink, 0.75f));
            }
        }

        @Override
        float[] home(int sw, int sh) {
            return new float[] {sw - w * place.scale - 5, sh - h * place.scale - 5};
        }
    }

    static void small(GuiGraphics g, String s, float cx, float y, float scale, int color) {
        g.pose().pushMatrix();
        g.pose().translate(cx - Draw.width(s) * scale / 2, y);
        g.pose().scale(scale);
        Draw.text(g, s, 0, 0, color);
        g.pose().popMatrix();
    }

    // ------------------------------------------------------------ броня

    private static final class Armor extends Item {
        private static final EquipmentSlot[] SLOTS = {EquipmentSlot.HEAD, EquipmentSlot.CHEST, EquipmentSlot.LEGS, EquipmentSlot.FEET, EquipmentSlot.MAINHAND};
        private static final net.minecraft.world.item.Item[] SAMPLE = {Items.DIAMOND_HELMET, Items.DIAMOND_CHESTPLATE, Items.DIAMOND_LEGGINGS, Items.DIAMOND_BOOTS, Items.DIAMOND_SWORD};
        private final List<ItemStack> items = new ArrayList<>();

        Armor() {
            super("armor");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            items.clear();
            for (int i = 0; i < SLOTS.length; i++) {
                if (i == 4 && !mod.get("hand").bool) break;
                ItemStack s = mc.player.getItemBySlot(SLOTS[i]);
                if (!s.isEmpty() && (i < 4 || s.isDamageableItem())) items.add(s);
            }
            if (items.isEmpty() && sample) for (int i = 0; i < (mod.get("hand").bool ? 5 : 4); i++) items.add(new ItemStack(SAMPLE[i]));
            w = items.size() * 21 + 3;
            h = 28;
            return !items.isEmpty();
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            Draw.round(g, 0, 0, w, h, 5, Draw.PILL);
            for (int i = 0; i < items.size(); i++) {
                ItemStack s = items.get(i);
                int x = 2 + i * 21;
                g.renderItem(s, x + 2, 1);
                if (!s.isDamageableItem()) continue;
                int left = s.getMaxDamage() - s.getDamageValue();
                float part = left / (float) s.getMaxDamage();
                small(g, mod.get("mode").is("percent") ? Math.round(part * 100) + "%" : Integer.toString(left), x + 10, 18.5f, 0.78f, part > 0.6f ? Draw.INK : health(part));
            }
        }

        @Override
        float[] home(int sw, int sh) {
            return new float[] {sw / 2f + 91 + 26, sh - h * place.scale - 4};
        }
    }

    // ------------------------------------------------------------ эффекты

    private static final class Effects extends Item {
        private final List<MobEffectInstance> list = new ArrayList<>();

        Effects() {
            super("effects");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            list.clear();
            Collection<MobEffectInstance> all = mc.player.getActiveEffects();
            for (MobEffectInstance e : all) if (e.showIcon()) list.add(e);
            list.sort((a, b) -> Integer.compare(b.isInfiniteDuration() ? Integer.MAX_VALUE : b.getDuration(), a.isInfiniteDuration() ? Integer.MAX_VALUE : a.getDuration()));
            if (list.isEmpty() && sample) {
                list.add(new MobEffectInstance(MobEffects.SPEED, 1800, 1));
                list.add(new MobEffectInstance(MobEffects.STRENGTH, 900, 0));
            }
            w = 0;
            for (MobEffectInstance e : list) w = Math.max(w, 24 + Math.max(Draw.width(name(e)), 40) + 6);
            h = list.size() * 24 - 2;
            return !list.isEmpty();
        }

        private static String name(MobEffectInstance e) {
            String s = e.getEffect().value().getDisplayName().getString();
            return e.getAmplifier() > 0 ? s + " " + (e.getAmplifier() + 1) : s;
        }

        private static String time(MobEffectInstance e) {
            if (e.isInfiniteDuration()) return "бессрочно";
            int s = e.getDuration() / 20;
            return s >= 3600 ? String.format(Locale.ROOT, "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) : String.format(Locale.ROOT, "%d:%02d", s / 60, s % 60);
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            for (int i = 0; i < list.size(); i++) {
                MobEffectInstance e = list.get(i);
                int y = i * 24;
                boolean ending = e.endsWithin(200) && !e.isInfiniteDuration();
                Draw.round(g, 0, y, w, 22, 5, Draw.PILL);
                g.blitSprite(RenderPipelines.GUI_TEXTURED, Gui.getMobEffectSprite(e.getEffect()), 3, y + 2, 18, 18);
                Draw.text(g, name(e), 24, y + 2, Draw.INK);
                small(g, time(e), 24 + Draw.width(time(e)) * 0.4f, y + 12.5f, 0.8f, ending ? BAD : Draw.DIM);
            }
        }

        @Override
        float[] home(int sw, int sh) {
            return new float[] {sw - w * place.scale - 5, 5};
        }
    }

    // ------------------------------------------------------------ карточка цели

    private static final class Target extends Item {
        private LivingEntity who;
        private float shown = 1, trail = 1, fade;
        private long last = System.nanoTime(), seen;

        Target() {
            super("targetHud");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            w = 122;
            h = 34;
            LivingEntity e = Combat.shown(mod.get("hold").num);
            long now = System.nanoTime();
            float dt = Math.min(0.1f, (now - last) / 1e9f);
            last = now;
            if (e != null) {
                if (e != who) shown = trail = part(e);
                who = e;
                seen = now;
            }
            fade = Math.clamp(fade + (e != null || sample ? dt * 7 : -dt * 5), 0, 1);
            if (who != null && (who.isRemoved() && now - seen > 1e9 || who.level() != mc.level)) who = null;
            if (e == null && (sample || fade <= 0.02f)) who = null;
            if (sample && who == null) return true;
            if (who == null) return false;
            float p = part(who);
            shown += (p - shown) * (1 - (float) Math.exp(-16 * dt));
            trail = trail < shown ? shown : trail + (shown - trail) * (1 - (float) Math.exp(-3.5f * dt));
            return fade > 0.02f;
        }

        private static float part(LivingEntity e) {
            return Math.clamp(Combat.total(e) / Math.max(1, e.getMaxHealth()), 0, 1);
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            LivingEntity e = who != null ? who : mc.player;
            float p = who != null ? shown : 0.7f, back = who != null ? trail : 0.85f;
            float hp = who != null ? Combat.total(who) : 14;
            Draw.round(g, 0, 0, w, h, 6, fade(Draw.PILL));
            if (e instanceof AbstractClientPlayer player) {
                PlayerFaceRenderer.draw(g, player.getSkin(), 5, 5, 24, fade(-1));
            } else {
                Draw.round(g, 5, 5, 24, 24, 5, fade(Draw.alpha(Config.accent, 0.25f)));
                Draw.image(g, HEART, 8, 8, 18, fade(Draw.alpha(Config.accent, 1)));
            }
            String value = number(hp);
            Draw.text(g, Draw.fit(e.getName().getString(), 84 - Draw.width(value) - 6), 34, 6, fade(Draw.INK));
            Draw.right(g, value, w - 6, 6, fade(health(p)));
            int bar = w - 40;
            Draw.round(g, 34, 20, bar, 6, 3, fade(0x40FFFFFF));
            Draw.round(g, 34, 20, Math.max(6, Math.round(bar * back)), 6, 3, fade(0x80FFFFFF));
            if (p > 0.005f) Draw.round(g, 34, 20, Math.max(6, Math.round(bar * p)), 6, 3, fade(health(p)));
        }

        private int fade(int argb) {
            return Draw.alpha(argb, (argb >>> 24) / 255f * fade);
        }

        @Override
        float[] home(int sw, int sh) {
            return new float[] {sw / 2f + 62, sh / 2f + 16};
        }
    }

    // ------------------------------------------------------------ время игры

    private static final Identifier CLOCK = Cove.id("textures/gui/icon/clock.png");

    private static final class Session extends Item {
        private String now = "", more = "";

        Session() {
            super("session");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            now = Playtime.session();
            List<String> l = new ArrayList<>();
            if (mod.get("today").bool) l.add("сегодня " + Playtime.today());
            if (mod.get("total").bool) l.add("всего " + Playtime.total());
            more = String.join("  ·  ", l);
            w = 25 + Math.max(Draw.width(now.replaceAll("[0-9]", "0")), Math.round(Draw.width(more) * 0.8f)) + 7;
            h = more.isEmpty() ? 17 : 26;
            return true;
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            Draw.round(g, 0, 0, w, h, 5, Draw.PILL);
            Draw.image(g, CLOCK, 6, h / 2 - 7, 14, Draw.alpha(Config.accent, 1));
            Draw.text(g, now, 25, more.isEmpty() ? 4 : 3, Draw.INK);
            if (!more.isEmpty()) Draw.pose(g, 25, 14.5f, 0.8f, () -> Draw.text(g, more, 0, 0, Draw.DIM));
        }

        @Override
        float[] home(int sw, int sh) {
            return new float[] {5, left(sh)};
        }
    }

    // ------------------------------------------------------------ серия и дистанция

    private static final class Combo extends Item {
        private int shown;
        private float fade;
        private long last = System.nanoTime();

        Combo() {
            super("combo");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            w = 46;
            h = 28;
            long now = System.nanoTime();
            float dt = Math.min(0.1f, (now - last) / 1e9f);
            last = now;
            boolean on = Combat.combo() >= mod.get("from").num;
            if (on) shown = Combat.combo();
            else if (sample) shown = 5;
            fade = Math.clamp(fade + (on || sample ? dt * 10 : -dt * 5), 0, 1);
            return fade > 0.02f;
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            float pop = 1 + 0.35f * Math.max(0, 1 - Combat.comboAge() * 5);
            String s = "×" + shown;
            Draw.round(g, 0, 0, w, h, 6, Draw.alpha(Draw.PILL, (Draw.PILL >>> 24) / 255f * fade));
            float size = 1.5f * pop;
            Draw.pose(g, (w - Draw.width(s) * size) / 2, 9 - 4.5f * size, size, () -> Draw.text(g, s, 0, 0, Draw.alpha(Draw.mix(Config.accent, 0xFFFFFF, 0.3f), Math.max(0.05f, fade))));
            Draw.pose(g, (w - Draw.width("серия") * 0.8f) / 2, 17.5f, 0.8f, () -> Draw.text(g, "серия", 0, 0, Draw.alpha(Draw.DIM, Math.max(0.05f, fade))));
        }

        @Override
        float[] home(int sw, int sh) {
            return new float[] {sw / 2f - 62 - w * place.scale, sh / 2f + 14};
        }
    }

    private static final class Reach extends Item {
        private String text = "";

        Reach() {
            super("reach");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            float r = Combat.reach();
            if (r < 0 && !sample) return false;
            text = String.format(Locale.ROOT, "%.2f м", r < 0 ? 2.94f : r);
            w = Draw.width(text) + 12;
            h = 15;
            return true;
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            Draw.round(g, 0, 0, w, h, 5, Draw.PILL);
            Draw.text(g, text, 6, 3, Draw.INK);
        }

        @Override
        float[] home(int sw, int sh) {
            return new float[] {sw / 2f - 62 - w * place.scale, sh / 2f + 46};
        }
    }

    // ------------------------------------------------------------ координаты

    private static final class Coords extends Item {
        private static final String[] WAYS = {"юг", "юго-запад", "запад", "северо-запад", "север", "северо-восток", "восток", "юго-восток"};
        private String text = "", way = "";

        Coords() {
            super("coords");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            text = mc.player.getBlockX() + "  " + mc.player.getBlockY() + "  " + mc.player.getBlockZ();
            way = mod.get("way").bool ? WAYS[Math.floorMod(Math.round(mc.player.getYRot() / 45), 8)] : "";
            w = Draw.width(text) + 14 + (way.isEmpty() ? 0 : Draw.width(way) + 9);
            h = 17;
            return true;
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            Draw.round(g, 0, 0, w, h, 5, Draw.PILL);
            Draw.text(g, text, 7, 4, Draw.INK);
            if (!way.isEmpty()) Draw.right(g, way, w - 7, 4, Draw.mix(Draw.alpha(Config.accent, 1), Draw.INK, 0.35f));
        }

        @Override
        float[] home(int sw, int sh) {
            Item time = ITEMS.get(5);
            return new float[] {5, left(sh) + (time.mod.on && time.place.x < 0 ? time.h * time.place.scale + 4 : 0)};
        }
    }

    // ------------------------------------------------------------ расходники

    private static final class Supplies extends Item {
        private static final net.minecraft.world.item.Item[] WATCH = {Items.TOTEM_OF_UNDYING, Items.ENCHANTED_GOLDEN_APPLE, Items.GOLDEN_APPLE, Items.SPLASH_POTION, Items.ENDER_PEARL, Items.END_CRYSTAL, Items.EXPERIENCE_BOTTLE, Items.WIND_CHARGE, Items.ARROW};
        private final List<ItemStack> list = new ArrayList<>();
        private int tick = -1;

        Supplies() {
            super("supplies");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            if (tick != mc.player.tickCount) {
                tick = mc.player.tickCount;
                list.clear();
                for (net.minecraft.world.item.Item i : WATCH) {
                    int n = 0;
                    ItemStack look = null;
                    for (int s = 0; s < mc.player.getInventory().getContainerSize(); s++) {
                        ItemStack k = mc.player.getInventory().getItem(s);
                        if (!k.is(i)) continue;
                        n += k.getCount();
                        if (look == null) look = k;
                    }
                    if (look != null) list.add(look.copyWithCount(n));
                }
            }
            if (list.isEmpty() && sample) {
                tick = -1;
                for (int i = 0; i < 3; i++) list.add(new ItemStack(WATCH[i == 0 ? 0 : i * 2], i == 0 ? 2 : 16));
            }
            w = 40;
            h = list.size() * 18 + 4;
            return !list.isEmpty();
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            Draw.round(g, 0, 0, w, h, 5, Draw.PILL);
            for (int i = 0; i < list.size(); i++) {
                ItemStack s = list.get(i);
                g.renderItem(s, 3, 3 + i * 18);
                Draw.right(g, Integer.toString(s.getCount()), w - 6, 7 + i * 18, s.is(Items.TOTEM_OF_UNDYING) && s.getCount() < 2 ? WARN : Draw.INK);
            }
        }

        @Override
        float[] home(int sw, int sh) {
            return new float[] {sw - w * place.scale - 5, (sh - h * place.scale) / 2f};
        }
    }

    // ------------------------------------------------------------ рюкзак

    private static final class Backpack extends Item {
        Backpack() {
            super("inventory");
        }

        @Override
        boolean measure(Minecraft mc, boolean sample) {
            w = 9 * 18 + 6;
            h = 3 * 18 + 6;
            return true;
        }

        @Override
        void draw(GuiGraphics g, Minecraft mc, boolean sample) {
            Draw.round(g, 0, 0, w, h, 6, Draw.PILL);
            for (int i = 0; i < 27; i++) {
                int x = 4 + i % 9 * 18, y = 4 + i / 9 * 18;
                ItemStack s = mc.player.getInventory().getItem(9 + i);
                Draw.round(g, x - 1, y - 1, 17, 17, 3, 0x14FFFFFF);
                if (s.isEmpty()) continue;
                g.renderItem(s, x, y);
                g.renderItemDecorations(mc.font, s, x, y);
            }
        }

        @Override
        float[] home(int sw, int sh) {
            Item keys = ITEMS.get(1);
            return new float[] {sw - w * place.scale - 5, sh - h * place.scale - 9 - (keys.mod.on ? keys.h * keys.place.scale : 0)};
        }
    }

    // ------------------------------------------------------------ уведомления

    private record Notice(String text, String sub, boolean on, long born) {}

    private static final List<Notice> NOTICES = new ArrayList<>();

    static void notice(String text, boolean on) {
        notice(text, on ? "включено" : "выключено", on);
    }

    static void notice(String text, String sub, boolean on) {
        if (!NOTIFY.on) return;
        NOTICES.removeIf(n -> n.text.equals(text));
        NOTICES.add(new Notice(text, sub, on, Cove.now()));
        while (NOTICES.size() > 4) NOTICES.removeFirst();
    }

    static void notices(GuiGraphics g) {
        long now = Cove.now();
        NOTICES.removeIf(n -> now - n.born > 2200);
        int y = g.guiHeight() - 34 - (ITEMS.get(1).mod.on && ITEMS.get(1).place.x < 0 ? Math.round(ITEMS.get(1).h * ITEMS.get(1).place.scale) + 4 : 0);
        for (int i = NOTICES.size() - 1; i >= 0; i--) {
            Notice n = NOTICES.get(i);
            float t = (now - n.born) / 2200f, in = Math.min(1, t * 10), out = Math.min(1, (1 - t) * 8);
            float k = 1 - (1 - in) * (1 - in);
            String s = n.sub;
            int w = 24 + Math.max(Draw.width(n.text), Draw.width(s)) + 8;
            g.pose().pushMatrix();
            g.pose().translate(g.guiWidth() - (w + 6) * k, y);
            Draw.round(g, 0, 0, w, 26, 6, Draw.alpha(Draw.PANEL, 0.88f * out));
            Draw.round(g, 8, 10, 6, 6, 3, Draw.alpha(n.on ? Config.accent : 0x7D8AA5, out));
            Draw.text(g, n.text, 21, 4, Draw.alpha(Draw.INK, Math.max(0.05f, out)));
            Draw.text(g, s, 21, 14, Draw.alpha(Draw.DIM, Math.max(0.05f, out)));
            g.pose().popMatrix();
            y -= 30;
        }
    }

    // ------------------------------------------------------------ прицел

    static final class Crosshair {
        private static final Config.Setting SHAPE = CROSSHAIR.get("shape"), SIZE = CROSSHAIR.get("size"), GAP = CROSSHAIR.get("gap"), COLOR = CROSSHAIR.get("color"), TARGET = CROSSHAIR.get("target"), COOLDOWN = CROSSHAIR.get("cooldown"), HEALTH = CROSSHAIR.get("health");

        private static final Config.Module CARD = Config.module("targetHud");

        private Crosshair() {}

        static void draw(GuiGraphics g) {
            Minecraft mc = Minecraft.getInstance();
            LocalPlayer me = mc.player;
            if (me == null || !mc.options.getCameraType().isFirstPerson() || mc.screen instanceof Menu) return;
            if (mc.gameMode != null && mc.gameMode.getPlayerMode() == GameType.SPECTATOR) return;
            LivingEntity aim = mc.crosshairPickEntity instanceof LivingEntity e && e.isAlive() && !e.isInvisibleTo(me) ? e : null;
            int color = Draw.alpha(aim != null ? TARGET.color() : COLOR.color(), 1);
            // Рисуем в настоящих пикселях экрана, чтобы прицел был ровно по центру и резким
            float gs = (float) mc.getWindow().getGuiScale();
            int u = Math.max(1, Math.round(mc.getWindow().getHeight() / 540f));
            g.pose().pushMatrix();
            g.pose().scale(1 / gs);
            g.pose().translate(mc.getWindow().getWidth() / 2, mc.getWindow().getHeight() / 2);
            shape(g, u, color);
            int below = Math.round((SIZE.num + GAP.num) * u) + 6 * u;
            float charge = me.getAttackStrengthScale(0);
            if (COOLDOWN.bool && charge < 1) {
                int w = 11 * u;
                g.fill(-w - 1, below - 1, w + 1, below + u + 1, 0x80000000);
                g.fill(-w, below, w, below + u, 0x50FFFFFF);
                g.fill(-w, below, -w + Math.round(w * 2 * charge), below + u, color);
            }
            if (HEALTH.bool && !CARD.on && aim != null) {
                String s = number(Combat.total(aim));
                float k = gs * 0.9f;
                g.pose().translate(0, below + 4 * u);
                g.pose().scale(k);
                int c = health(Math.clamp(Combat.total(aim) / Math.max(1, aim.getMaxHealth()), 0, 1));
                Draw.center(g, s, 1, 1, 0xA0000000);
                Draw.center(g, s, 0, 0, c);
            }
            g.pose().popMatrix();
        }

        private static void shape(GuiGraphics g, int u, int color) {
            int size = Math.round(SIZE.num * u), gap = Math.round(GAP.num * u), a = u / 2, b = u - a;
            switch (SHAPE.str) {
                case "dot" -> {
                    int r = Math.max(u, size / 2 + 1);
                    Draw.round(g, -r - 1, -r - 1, r * 2 + 2, r * 2 + 2, r + 1, 0x90000000);
                    Draw.round(g, -r, -r, r * 2, r * 2, r, color);
                }
                case "circle" -> {
                    float r = size + gap;
                    polygon(g, 28, r, 0, u + 1.5f, 0x70000000);
                    polygon(g, 28, r, 0, u, color);
                    g.fill(-a, -a, b, b, color);
                }
                case "star" -> {
                    float r = (size + gap) * 1.5f;
                    star(g, r, u + 1.5f, 0x70000000);
                    star(g, r, u, color);
                }
                default -> {
                    int[][] arms = {{-a, -gap - size - a, b, -gap - a}, {-a, gap + b, b, gap + size + b}, {-gap - size - a, -a, -gap - a, b}, {gap + b, -a, gap + size + b, b}};
                    for (int[] r : arms) g.fill(r[0] - 1, r[1] - 1, r[2] + 1, r[3] + 1, 0x80000000);
                    for (int[] r : arms) g.fill(r[0], r[1], r[2], r[3], color);
                }
            }
        }

        /** Четырёхконечная звезда, как у частиц удара. */
        private static void star(GuiGraphics g, float r, float width, int color) {
            for (int i = 0; i < 8; i++) {
                float a = i * Mth.HALF_PI / 2, b = a + Mth.HALF_PI / 2, ra = i % 2 == 0 ? r : r * 0.36f, rb = i % 2 == 0 ? r * 0.36f : r;
                line(g, Mth.cos(a) * ra, Mth.sin(a) * ra, Mth.cos(b) * rb, Mth.sin(b) * rb, width, color);
            }
        }

        /** Контур правильного многоугольника из сглаженных отрезков. */
        private static void polygon(GuiGraphics g, int n, float r, float turn, float width, int color) {
            for (int i = 0; i < n; i++) {
                float a = turn - Mth.HALF_PI + i * Mth.TWO_PI / n, b = a + Mth.TWO_PI / n;
                line(g, Mth.cos(a) * r, Mth.sin(a) * r, Mth.cos(b) * r, Mth.sin(b) * r, width, color);
            }
        }
    }

    /** Сглаженная линия: края размывает сама картинка. */
    static void line(GuiGraphics g, float x1, float y1, float x2, float y2, float width, int color) {
        float len = (float) Math.hypot(x2 - x1, y2 - y1);
        g.pose().pushMatrix();
        g.pose().translate(x1, y1);
        g.pose().rotate((float) Math.atan2(y2 - y1, x2 - x1));
        g.pose().scale(len / 16, width / 8);
        g.blit(RenderPipelines.GUI_TEXTURED, LINE, 0, -8, 0, 0, 16, 16, 16, 16, 16, 16, color);
        g.pose().popMatrix();
    }
}
