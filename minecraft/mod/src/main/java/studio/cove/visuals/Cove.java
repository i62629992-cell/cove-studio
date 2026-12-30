package studio.cove.visuals;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLifecycleEvents;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.fabricmc.fabric.api.client.rendering.v1.LivingEntityFeatureRendererRegistrationCallback;
import net.fabricmc.fabric.api.client.rendering.v1.world.WorldRenderEvents;
import net.fabricmc.fabric.api.event.player.AttackEntityCallback;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.entity.player.AvatarRenderer;
import net.minecraft.resources.Identifier;
import net.minecraft.world.InteractionResult;
import org.lwjgl.glfw.GLFW;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class Cove implements ClientModInitializer {
    public static final Logger LOG = LoggerFactory.getLogger("Cove");
    private static final KeyMapping.Category KEYS = KeyMapping.Category.register(id("main"));
    public static final KeyMapping MENU = new KeyMapping("key.cove.menu", GLFW.GLFW_KEY_RIGHT_SHIFT, KEYS);
    public static final KeyMapping ZOOM = new KeyMapping("key.cove.zoom", otherZoom() ? GLFW.GLFW_KEY_UNKNOWN : GLFW.GLFW_KEY_C, KEYS);
    public static final KeyMapping MUSIC = new KeyMapping("key.cove.music", GLFW.GLFW_KEY_UNKNOWN, KEYS), MUSIC_NEXT = new KeyMapping("key.cove.music_next", GLFW.GLFW_KEY_UNKNOWN, KEYS);
    private static final Set<String> HELD = new HashSet<>();
    private static final List<Config.Module> PRESSED = new ArrayList<>();
    private static int age;

    /** Стоит ли рядом хотя бы один из этих модов. */
    static boolean beside(String... ids) {
        for (String id : ids) if (FabricLoader.getInstance().isModLoaded(id)) return true;
        return false;
    }

    /** Если приближение уже есть в другом моде, свою клавишу не занимаем: иначе сработали бы оба сразу. */
    static boolean otherZoom() {
        return beside("zoomify", "ok_zoomer", "wi_zoom", "justzoom", "logical_zoom");
    }

    private static final long START = System.nanoTime();

    /** Миллисекунды, которые идут только вперёд: перевод часов компьютера не ломает таймеры. */
    static long now() {
        return 100_000 + (System.nanoTime() - START) / 1_000_000;
    }

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath("cove", path);
    }

    @Override
    public void onInitializeClient() {
        Hud.register();
        Config.load();
        Playtime.load();
        KeyBindingHelper.registerKeyBinding(MENU);
        KeyBindingHelper.registerKeyBinding(ZOOM);
        KeyBindingHelper.registerKeyBinding(MUSIC);
        KeyBindingHelper.registerKeyBinding(MUSIC_NEXT);
        Music.start();
        AttackEntityCallback.EVENT.register((player, level, hand, entity, hit) -> {
            Minecraft mc = Minecraft.getInstance();
            if (level.isClientSide() && player == mc.player) Combat.onAttack(mc.player, entity);
            return InteractionResult.PASS;
        });
        ClientTickEvents.END_CLIENT_TICK.register(mc -> {
            Config.tick(++age);
            while (MENU.consumeClick()) if (mc.screen == null) mc.setScreen(new Menu());
            while (MUSIC.consumeClick()) Music.toggle();
            while (MUSIC_NEXT.consumeClick()) Music.next();
            boolean playing = mc.player != null && mc.level != null && !mc.isPaused();
            Playtime.tick(playing);
            if (mc.level == null) {
                Combat.reset();
                Scene.reset();
                Hud.reset();
            }
            if (!playing) return;
            Combat.tick(mc);
            if (age % 20 == 0) View.watch(mc);
            Scene.tick(mc);
        });
        WorldRenderEvents.BEFORE_BLOCK_OUTLINE.register((c, block) -> Scene.outline(block.pos()));
        ClientLifecycleEvents.CLIENT_STOPPING.register(mc -> {
            Playtime.save();
            Config.flush();
            Music.quit();
        });
        WorldRenderEvents.BEFORE_TRANSLUCENT.register(c -> Outline.render());
        // До воды и стекла: иначе они закрывают глубиной и хитбокс, и круги
        WorldRenderEvents.BEFORE_ENTITIES.register(Loot::submit);
        WorldRenderEvents.BEFORE_TRANSLUCENT.register(c -> Scene.render());
        WorldRenderEvents.END_MAIN.register(c -> Scene.block());
        LivingEntityFeatureRendererRegistrationCallback.EVENT.register((type, renderer, helper, context) -> {
            if (renderer instanceof AvatarRenderer<?> avatar) {
                helper.register(new ChinaHat(avatar));
                helper.register(new Wings(avatar));
            }
        });
    }

    /** Клавиши, назначенные визуалам в меню. */
    static void toggles(Minecraft mc) {
        for (Config.Module m : PRESSED) {
            if (!m.act) toggle(m);
            else if (m.on) Swap.press(mc, m);
        }
        PRESSED.clear();
        // Клавиша, зажатая ещё в чате, тоже на учёте: её повторы нажатием не считаем
        for (Config.Module m : Config.MODULES.values()) {
            if (m.key < 0) continue;
            if (InputConstants.isKeyDown(mc.getWindow(), m.key)) HELD.add(m.id);
            else HELD.remove(m.id);
        }
    }

    /** Нажатие приходит сразу от игры, поэтому не теряется, даже если клавишу отпустили раньше следующего тика. */
    public static void pressed(InputConstants.Key key) {
        Minecraft mc = Minecraft.getInstance();
        if (key.getType() != InputConstants.Type.KEYSYM || mc.player == null || mc.screen != null || InputConstants.isKeyDown(mc.getWindow(), GLFW.GLFW_KEY_F3)) return;
        for (Config.Module m : Config.MODULES.values()) if (m.key >= 0 && m.key == key.getValue() && HELD.add(m.id)) PRESSED.add(m);
    }

    public static void toggle(Config.Module m) {
        m.on = !m.on;
        Config.saveSoon();
        Hud.notice(m.name, m.on);
    }
}
