package studio.cove.visuals;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.TestInput;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestSingleplayerContext;
import net.fabricmc.fabric.api.client.gametest.v1.screenshot.TestScreenshotOptions;
import net.minecraft.client.CameraType;
import net.minecraft.world.entity.LivingEntity;
import org.lwjgl.glfw.GLFW;

/** Прогоняет все визуалы и меню в настоящей игре и снимает кадры. Набор шагов: -Dcove.steps=hud,hit,menu */
public final class VisualsTest implements FabricClientGameTest {
    private ClientGameTestContext c;
    private TestSingleplayerContext world;
    private TestInput in;

    private static boolean step(String name) {
        String s = System.getProperty("cove.steps", "");
        return s.isEmpty() || java.util.List.of(s.split(",")).contains(name);
    }

    private void shot(String name) {
        c.runOnClient(mc -> mc.getToastManager().clear());
        c.takeScreenshot(TestScreenshotOptions.of(name).disableCounterPrefix());
    }

    private void run(String... commands) {
        for (String s : commands) world.getServer().runCommand(s);
    }

    private static void check(boolean ok, String what) {
        if (!ok) throw new AssertionError(what);
        Cove.LOG.info("ПРОВЕРКА OK: {}", what);
    }

    private void set(String module, String setting, Object v) {
        c.runOnClient(mc -> {
            Config.Setting s = Config.module(module).get(setting);
            if (v instanceof Boolean b) s.bool = b;
            else if (v instanceof Number n) s.setNum(n.doubleValue());
            else if (s.type.equals("color")) s.setColor((String) v);
            else s.str = (String) v;
        });
    }

    private void on(String module, boolean v) {
        c.runOnClient(mc -> Config.module(module).on = v);
    }

    private void arena() {
        run("gamemode survival @a", "difficulty hard", "gamerule advance_time false", "gamerule advance_weather false", "gamerule spawn_mobs false", "kill @e[type=!player]", "time set 6000", "clear @a", "effect clear @a",
            "tp @a 0.5 -60 0.5 0 0",
            "item replace entity @a weapon.mainhand with diamond_sword[damage=300]", "item replace entity @a armor.head with netherite_helmet[damage=120]", "item replace entity @a armor.chest with diamond_chestplate[damage=400]",
            "item replace entity @a armor.legs with diamond_leggings[damage=470]", "item replace entity @a armor.feet with iron_boots", "item replace entity @a weapon.offhand with shield",
            "effect give @a speed 90 1", "effect give @a strength 40", "effect give @a fire_resistance infinite",
            "summon husk 0.5 -60 3.3 {NoAI:1b,PersistenceRequired:1b,Silent:1b,CustomName:'Соперник',Rotation:[180f,0f],equipment:{head:{id:iron_helmet}}}",
            "summon pig -2.5 -60 6.5 {NoAI:1b,Silent:1b}");
        c.waitTicks(12);
    }

    @Override
    public void runTest(ClientGameTestContext context) {
        c = context;
        in = c.getInput();
        // Пока грузится мир, окно маленькое и без размытия: на компьютере без видеокарты это втрое быстрее
        in.resizeWindow(320, 200);
        c.runOnClient(mc -> {
            mc.options.menuBackgroundBlurriness().set(0);
            mc.options.guiScale().set(3);
            mc.options.renderDistance().set(5);
            mc.options.simulationDistance().set(5);
        });
        Path file = net.fabricmc.loader.api.FabricLoader.getInstance().getConfigDir().resolve("cove-visuals.json");
        check(Files.exists(file), "файл настроек создан при запуске");
        try (TestSingleplayerContext w = c.worldBuilder().create()) {
            world = w;
            w.getClientWorld().waitForChunksRender();
            in.resizeWindow(1600, 900);
            c.runOnClient(mc -> {
                mc.options.guiScale().set(2);
                mc.resizeDisplay();
            });
            arena();
            if (step("hud")) shot("hud");
            if (step("hit")) hit();
            if (step("new")) fresh();
            if (step("player")) player();
            if (step("sky")) sky();
            if (step("cross")) cross();
            if (step("menu")) menu();
            if (step("outline")) outline();
            if (step("blur")) blur();
            if (step("shaders")) shaders();
            if (step("perf")) perf();
            if (step("file")) file(file);
        }
        Cove.LOG.info("ПРОВЕРКА ОКОНЧЕНА");
    }

    private float health() {
        return c.computeOnClient(mc -> mc.crosshairPickEntity instanceof LivingEntity e ? e.getHealth() : -1f);
    }

    private void hit() {
        check(health() > 0, "прицел наведён на соперника");
        float before = health();
        in.pressKey(o -> o.keyAttack);
        c.waitTicks(3);
        shot("hit");
        c.waitTicks(4);
        shot("hit-later");
        check(health() < before, "удар дошёл до сервера, здоровье уменьшилось: " + before + " → " + health());
        check(c.computeOnClient(mc -> Combat.target(4) != null), "цель запомнена после удара");
        run("fill -1 -60 2 2 -58 2 minecraft:stone");
        c.waitTicks(5);
        shot("behind-wall");
        check(c.computeOnClient(mc -> Combat.shown(4) == null), "за стеной карточка цели пропадает");
        run("fill -1 -60 2 2 -58 2 minecraft:air");
        c.waitTicks(4);
        run("effect give @e[type=husk] invisibility 60");
        c.waitTicks(30);
        float unseen = health();
        in.pressKey(o -> o.keyAttack);
        c.waitTicks(4);
        shot("invisible");
        check(health() < unseen && c.computeOnClient(mc -> Combat.shown(4) == null && Fx.DIGITS.isEmpty()), "невидимку ничего не выдаёт: ни карточка, ни цифры урона");
        arena();
        run("fill -3 -60 2 3 -58 2 minecraft:glass");
        c.waitTicks(8);
        shot("behind-glass");
        run("fill -3 -60 2 3 -58 2 minecraft:air", "tp @e[type=husk] 0.5 -60 6.5");
        set("hitboxes", "style", "fill");
        c.waitTicks(8);
        shot("fog-none");
        run("effect give @a blindness 30");
        c.waitTicks(30);
        shot("fog-blind");
        run("effect clear @a blindness");
        set("hitboxes", "style", "box");
        c.waitTicks(20);
        arena();
        in.pressKey(o -> o.keyAttack);
        set("targetMark", "style", "orbit");
        c.waitTicks(5);
        shot("mark-orbit");
        set("targetMark", "style", "ring");
        for (String s : new String[] {"smooth", "spin", "stab", "down"}) {
            set("swing", "style", s);
            run("kill @e[type=husk]");
            c.waitTicks(16);
            in.pressKey(o -> o.keyAttack);
            for (int i = 1; i <= 3; i++) {
                c.waitTicks(1);
                shot("swing-" + s + i);
            }
        }
        in.pressKey(o -> o.keyAttack);
        c.waitTick();
        check(c.computeOnClient(mc -> Combat.cps(false)) >= 1, "быстрый клик попал в счётчик");
        arena();
        set("swing", "style", "smooth");
        c.waitTicks(20);
    }

    private void fresh() {
        on("coords", true);
        on("reach", true);
        run("give @a totem_of_undying", "give @a golden_apple 12", "give @a ender_pearl 16", "give @a arrow 64", "give @a splash_potion 3");
        for (String s : new String[] {"corners", "fill", "glow"}) {
            set("hitboxes", "style", s);
            c.waitTicks(3);
            shot("box-" + s);
        }
        in.pressKey(o -> o.keyAttack);
        c.waitTicks(4);
        shot("box-glow-hit");
        int first = c.computeOnClient(mc -> Combat.combo());
        c.waitTicks(9);
        in.pressKey(o -> o.keyAttack);
        c.waitTicks(3);
        int second = c.computeOnClient(mc -> Combat.combo());
        check(first >= 1 && second == first + 1, "серия ударов растёт: " + first + " → " + second);
        shot("combo");
        c.waitTicks(4);
        run("kill @e[type=husk]");
        c.waitTicks(25);
        for (String s : new String[] {"burst", "bolt", "soul"}) {
            set("killEffect", "style", s);
            run("summon husk 0.5 -60 3.3 {NoAI:1b,PersistenceRequired:1b,Silent:1b,Health:2f,Rotation:[180f,0f]}");
            c.waitTicks(14);
            in.pressKey(o -> o.keyAttack);
            c.waitTicks(6);
            shot("win-" + s);
            c.waitTicks(5);
            shot("win-" + s + "2");
            c.waitTicks(20);
        }
        check(c.computeOnClient(mc -> Playtime.session()).matches("\\d+:\\d\\d"), "время игры считается");
        run("fill -1 -60 3 2 -59 3 minecraft:polished_andesite");
        c.waitTicks(10);
        shot("block");
        run("fill -1 -60 3 2 -59 3 minecraft:air");
        run("item replace entity @a weapon.offhand with totem_of_undying", "damage @p 100 minecraft:generic");
        c.waitTicks(12);
        shot("totem");
        c.waitTicks(40);
        run("effect clear @a");
        on("wings", true);
        c.runOnClient(mc -> mc.options.setCameraType(CameraType.THIRD_PERSON_BACK));
        c.waitTicks(12);
        shot("wings");
        set("chinaHat", "style", "halo");
        in.holdKey(o -> o.keyUp);
        c.waitTicks(10);
        shot("wings-run");
        in.releaseKey(o -> o.keyUp);
        set("chinaHat", "style", "cone");
        on("wings", false);
        on("coords", false);
        on("reach", false);
        set("hitboxes", "style", "box");
        c.runOnClient(mc -> mc.options.setCameraType(CameraType.FIRST_PERSON));
        arena();
    }

    private void player() {
        on("trail", true);
        on("rangeCircle", true);
        c.runOnClient(mc -> mc.options.setCameraType(CameraType.THIRD_PERSON_BACK));
        c.waitTicks(4);
        shot("hat-back");
        in.holdKey(o -> o.keyJump);
        in.holdKey(o -> o.keyLeft);
        c.waitTicks(6);
        in.releaseKey(o -> o.keyJump);
        c.waitTicks(5);
        shot("jump-trail");
        in.releaseKey(o -> o.keyLeft);
        c.waitTicks(20);
        c.runOnClient(mc -> mc.options.setCameraType(CameraType.THIRD_PERSON_FRONT));
        for (String s : new String[] {"ripple", "grid"}) {
            set("jumpCircles", "style", s);
            in.holdKeyFor(o -> o.keyJump, 3);
            c.waitTicks(6);
            shot("jump-" + s);
            c.waitTicks(15);
        }
        set("jumpCircles", "style", "ring");
        c.runOnClient(mc -> mc.options.setCameraType(CameraType.FIRST_PERSON));
        on("trail", false);
        on("rangeCircle", false);
        run("tp @a 0.5 -60 0.5 0 0");
        c.waitTicks(5);
    }

    private void sky() {
        run("tp @a 0.5 -60 0.5 40 -22");
        for (String s : new String[] {"night", "storm", "aurora", "sunset"}) {
            set("sky", "style", s);
            c.waitTicks(5);
            shot("sky-" + s);
        }
        set("sky", "style", "night");
        on("sky", false);
        c.waitTicks(3);
        shot("sky-off");
        on("fog", true);
        on("time", true);
        c.waitTicks(3);
        shot("fog-time");
        double dark = brightness("dark");
        on("bright", true);
        c.waitTicks(3);
        double light = brightness("bright");
        check(light > dark * 1.5, String.format("полная яркость: земля %.0f → %.0f из 255", dark, light));
        on("bright", false);
        on("fog", false);
        on("time", false);
        on("sky", true);
        run("tp @a 0.5 -60 0.5 0 0");
        c.waitTicks(5);
    }

    private void cross() {
        for (String s : new String[] {"dot", "circle", "star", "cross"}) {
            set("crosshair", "shape", s);
            c.waitTicks(2);
            shot("cross-" + s);
        }
        if (Cove.ZOOM.isUnbound()) {
            check(net.fabricmc.loader.api.FabricLoader.getInstance().isModLoaded("zoomify"), "клавиша C оставлена другому моду с приближением");
            return;
        }
        run("summon husk 0.5 -60 17 {NoAI:1b,Silent:1b,CustomName:'Далеко',Rotation:[180f,0f]}", "tp @e[type=husk,distance=..8] ~ -100 ~");
        c.waitTicks(6);
        double fov = c.computeOnClient(mc -> (double) View.zoomed());
        in.holdKey(Cove.ZOOM);
        c.waitTicks(20);
        shot("zoom");
        check(fov == 1 && c.computeOnClient(mc -> View.zoomed()) > 3.5, "приближение работает, пока нажата клавиша");
        int slot = c.computeOnClient(mc -> mc.player.getInventory().getSelectedSlot());
        in.scroll(1);
        c.waitTicks(10);
        check(c.computeOnClient(mc -> View.zoomed()) > 4.2 && slot == c.computeOnClient(mc -> mc.player.getInventory().getSelectedSlot()), "колёсико меняет приближение и не трогает слот");
        in.releaseKey(Cove.ZOOM);
        c.waitTicks(20);
        check(c.computeOnClient(mc -> View.zoomed()) == 1f, "приближение отпущено");
    }

    /** Точка меню в координатах курсора. */
    private void click(double x, double y, int button) {
        double[] at = c.computeOnClient(mc -> {
            float real = (float) Math.floor(Math.min(mc.getWindow().getWidth() / 730f, mc.getWindow().getHeight() / 460f) * 4) / 4;
            return new double[] {(mc.getWindow().getWidth() - 640 * real) / 2 + x * real, (mc.getWindow().getHeight() - 400 * real) / 2 + y * real};
        });
        in.setCursorPos(at[0], at[1]);
        c.waitTick();
        in.pressMouse(button);
        c.waitTicks(3);
    }

    private void menu() {
        in.pressKey(Cove.MENU);
        c.waitTicks(14);
        check(c.computeOnClient(mc -> mc.screen instanceof Menu), "меню открывается правым Shift");
        shot("menu-combat");
        for (int i = 1; i < 5; i++) {
            click(60, 62 + i * 27, 0);
            c.waitTicks(4);
            shot("menu-" + Config.CATEGORIES.get(i).id());
        }
        click(60, 62 + 5 * 27 + 5, 0);
        shot("menu-looks");
        click(60, 62, 0);
        boolean was = c.computeOnClient(mc -> Config.module("hitboxes").on);
        click(132 + 236 - 12 - 18, 12 + 30 + 17, 0);
        check(was != c.computeOnClient(mc -> Config.module("hitboxes").on), "переключатель в списке работает");
        click(132 + 60, 12 + 30 + 17, 1);
        check(was == c.computeOnClient(mc -> Config.module("hitboxes").on), "правая кнопка по строке работает");
        click(132 + 60, 12 + 30 + 17 + 37, 0);
        shot("menu-particles");
        click(132 + 60, 22, 0);
        in.typeChars("небо");
        c.waitTicks(4);
        shot("menu-search");
        in.pressKey(GLFW.GLFW_KEY_ESCAPE);
        c.waitTicks(2);
        click(60, 400 - 24, 0);
        c.waitTicks(4);
        check(c.computeOnClient(mc -> mc.screen instanceof Editor), "редактор расположения открывается");
        shot("editor");
        double[] from = c.computeOnClient(mc -> {
            Hud.Item i = Hud.ITEMS.get(1);
            double gs = mc.getWindow().getGuiScale();
            return new double[] {(i.x(mc.getWindow().getGuiScaledWidth()) + 20) * gs, (i.y(mc.getWindow().getGuiScaledWidth(), mc.getWindow().getGuiScaledHeight()) + 20) * gs};
        });
        in.setCursorPos(from[0], from[1]);
        c.waitTick();
        in.holdMouse(0);
        c.waitTick();
        in.setCursorPos(200, 300);
        c.waitTick();
        in.setCursorPos(210, 310);
        c.waitTick();
        in.releaseMouse(0);
        in.scroll(1);
        in.scroll(1);
        c.waitTicks(3);
        shot("editor-moved");
        check(c.computeOnClient(mc -> Hud.ITEMS.get(1).place.x >= 0 && Hud.ITEMS.get(1).place.x < 0.2 && Hud.ITEMS.get(1).place.scale > 1.05), "элемент перетащен и увеличен");
        c.runOnClient(mc -> Hud.ITEMS.get(1).place.reset());
        in.pressKey(GLFW.GLFW_KEY_ESCAPE);
        c.waitTicks(3);
        in.pressKey(GLFW.GLFW_KEY_ESCAPE);
        c.waitTicks(3);
        check(c.computeOnClient(mc -> mc.screen == null), "меню закрывается");
        c.runOnClient(mc -> Config.module("chinaHat").key = GLFW.GLFW_KEY_KP_7);
        boolean hat = c.computeOnClient(mc -> Config.module("chinaHat").on);
        in.holdKeyFor(GLFW.GLFW_KEY_KP_7, 3);
        c.waitTicks(3);
        check(hat != c.computeOnClient(mc -> Config.module("chinaHat").on), "клавиша визуала переключает его");
        shot("notice");
        c.runOnClient(mc -> {
            Config.module("chinaHat").on = true;
            Config.module("chinaHat").key = -1;
        });
    }

    private static final String HUSK = "summon husk %s {NoAI:1b,PersistenceRequired:1b,Silent:1b,Rotation:[%sf,0f]%s}";

    private void husk(String at, int turn, String more) {
        run(String.format(HUSK, at, turn, more));
    }

    /** Сколько на кадре точек цвета контура: в проверке он розовый, такого в мире нет. */
    private int pink(String name) {
        c.waitTicks(4);
        Path file = c.takeScreenshot(TestScreenshotOptions.of(name).disableCounterPrefix());
        try {
            java.awt.image.BufferedImage img = javax.imageio.ImageIO.read(file.toFile());
            int n = 0;
            for (int y = 0; y < img.getHeight(); y++) for (int x = 0; x < img.getWidth(); x++) {
                int p = img.getRGB(x, y);
                if ((p >> 16 & 255) > 170 && (p >> 8 & 255) < 70 && (p & 255) > 170) n++;
            }
            return n;
        } catch (java.io.IOException e) {
            throw new AssertionError(e);
        }
    }

    /** Остаётся только один визуал, интерфейс спрятан. */
    private void only(String module) {
        for (String id : Config.MODULES.keySet()) on(id, id.equals(module));
        c.runOnClient(mc -> mc.options.hideGui = true);
    }

    /** Убирает всех существ вместе с телами, дымом и добычей. */
    private void gone() {
        run("tp @e[type=!player] 0 -150 0", "kill @e[type=!player]");
        c.waitTicks(3);
        run("kill @e[type=!player]");
        c.waitTicks(3);
    }

    private void outline() {
        only("outline");
        set("outline", "mobs", true);
        set("outline", "color", "#FF00FF");
        set("outline", "target", "#FF00FF");
        String armed = ",equipment:{head:{id:iron_helmet},chest:{id:diamond_chestplate},legs:{id:iron_leggings},feet:{id:diamond_boots},mainhand:{id:diamond_sword},offhand:{id:shield}}";
        run("effect clear @a");
        gone();
        check(pink("outline-none") == 0, "без противников контура нет");
        husk("-1.6 -60 4.5", 160, armed);
        husk("1.4 -60 4.8", 180, ",equipment:{mainhand:{id:bow}}");
        run("fill 1 -60 3 2 -60 3 stone", "fill 4 -60 6 6 -57 6 stone");
        husk("5.5 -60 7.6", 180, "");
        check(pink("outline") > 1500, "контур виден вокруг брони, меча и над низкой стеной");
        gone();
        husk("5.5 -60 7.6", 180, armed);
        check(pink("outline-wall") == 0, "за сплошной стеной контура нет совсем");
        run("fill 1 -60 3 6 -57 6 air");
        check(pink("outline-open") > 200, "стену убрали, контур появился");
        run("effect give @e[type=husk] invisibility 60");
        c.waitTicks(20);
        check(pink("outline-invisible") == 0, "невидимку контур не выдаёт, даже в броне");
        gone();
        husk("-0.3 -60 4.5", 180, armed);
        husk("0.6 -60 6.5", 180, "");
        run("setblock 1 -60 5 short_grass", "setblock 2 -60 5 tall_grass[half=lower]", "setblock 2 -59 5 tall_grass[half=upper]", "setblock 3 -60 5 oak_fence");
        husk("2.5 -60 6.5", 180, "");
        pink("outline-over");
        gone();
        run("fill -3 -60 4 5 -59 6 air", "fill -4 -60 3 -1 -58 3 glass", "fill 1 -60 7 5 -58 7 water[level=0]");
        husk("-1.6 -60 4.5", 180, armed);
        husk("1.8 -60 5", 180, armed);
        pink("outline-water-glass");
        gone();
        run("fill -6 -60 3 9 -57 9 air");
        husk("-0.6 -60 3.2", 180, armed);
        husk("-5 -60 14", 180, armed);
        husk("-9 -60 30", 180, armed);
        set("outline", "color", "#FFFFFF");
        set("outline", "target", "#FF4B4B");
        run("tp @a 0.5 -60 0.5 22 5");
        c.waitTicks(4);
        shot("outline-aim");
        set("outline", "width", 5);
        run("tp @a 0.5 -60 0.5 12 0", "effect give @e[type=husk,limit=1,sort=nearest] glowing 60", "team add red", "team modify red color red", "team join red @e[type=husk]");
        c.waitTicks(4);
        shot("outline-wide-glow");
        set("outline", "width", 2);
        gone();
        run("tp @a 0.5 -60 0.5 0 0", "summon mannequin -1 -60 3.6 {Rotation:[150f,0f],profile:{name:'Notch'},equipment:{mainhand:{id:netherite_sword}}}", "summon mannequin 1.6 -60 3.6 {Rotation:[-20f,0f],profile:{texture:'entity/player/wide/steve',cape:'entity/player/wide/alex',model:'wide'},equipment:{mainhand:{id:trident}}}");
        c.waitTicks(10);
        shot("outline-people");
        in.resizeWindow(1000, 700);
        c.waitTicks(5);
        shot("outline-resize");
        in.resizeWindow(1600, 900);
        c.runOnClient(mc -> {
            mc.resizeDisplay();
            mc.reloadResourcePacks();
        });
        c.waitFor(mc -> mc.getOverlay() == null, 1200);
        c.waitTicks(5);
        shot("outline-reload");
        c.runOnClient(mc -> mc.options.improvedTransparency().set(true));
        run("fill -2 -60 6 3 -58 6 water[level=0]", "setblock 2 -60 2 blue_stained_glass", "setblock 2 -59 2 blue_stained_glass");
        c.waitTicks(10);
        shot("outline-fabulous");
        c.runOnClient(mc -> mc.options.improvedTransparency().set(false));
        c.waitTicks(5);
        shot("outline-fancy");
        run("fill -2 -60 2 3 -58 6 air");
        c.runOnClient(mc -> mc.options.hideGui = false);
        gone();
    }

    /** С пакетом шейдеров Iris (лежит в папке запуска) контур должен молча отключиться, размытие остаётся. */
    private void shaders() {
        if (!java.nio.file.Files.isDirectory(net.fabricmc.loader.api.FabricLoader.getInstance().getGameDir().resolve("shaderpacks/test"))) return;
        only("outline");
        on("blur", true);
        set("outline", "mobs", true);
        set("outline", "color", "#FF00FF");
        set("outline", "target", "#FF00FF");
        gone();
        husk("0.5 -60 4.5", 180, "");
        check(pink("shaders") == 0, "с шейдерами контура нет, игра цела");
        gone();
    }

    private void blur() {
        only("blur");
        gone();
        run("effect clear @a", "fill 3 -60 8 4 -57 8 stone", "fill -5 -60 9 -4 -57 9 gold_block");
        c.runOnClient(mc -> mc.options.hideGui = false);
        set("blur", "power", 0.8);
        c.waitTicks(30);
        shot("blur-still");
        c.runOnClient(mc -> mc.player.setYRot(mc.player.getYRot() + 9));
        shot("blur-turn");
        c.waitTicks(40);
        double[] rest = difference("blur-rest", () -> on("blur", false), "blur-off");
        check(rest[0] < 0.4, String.format("стоим на месте: след исчезает полностью, средняя разница %.3f, точек с заметной разницей %.4f%%", rest[0], rest[1]));
        run("fill 3 -60 8 4 -57 8 air", "fill -5 -60 9 -4 -57 9 air");
    }

    /** Средняя разница яркости двух кадров и доля заметно отличающихся точек. Нижняя часть с рукой не считается. */
    private double[] difference(String one, Runnable between, String two) {
        Path a = c.takeScreenshot(TestScreenshotOptions.of(one).disableCounterPrefix());
        between.run();
        Path b = c.takeScreenshot(TestScreenshotOptions.of(two).disableCounterPrefix());
        try {
            java.awt.image.BufferedImage p = javax.imageio.ImageIO.read(a.toFile()), q = javax.imageio.ImageIO.read(b.toFile());
            double sum = 0;
            int n = 0, far = 0;
            for (int y = p.getHeight() / 3; y < p.getHeight() * 0.6; y++) for (int x = 0; x < p.getWidth(); x++) {
                int d = Math.abs((p.getRGB(x, y) >> 8 & 255) - (q.getRGB(x, y) >> 8 & 255));
                sum += d;
                n++;
                if (d > 6) far++;
            }
            return new double[] {sum / n, far * 100.0 / n};
        } catch (java.io.IOException e) {
            throw new AssertionError(e);
        }
    }

    private void perf() {
        run("weather rain 1000");
        c.waitTicks(10);
        shot("rain-off");
        on("noWeather", false);
        on("sky", false);
        c.waitTicks(40);
        shot("rain-on");
        on("noWeather", true);
        on("sky", true);
        run("weather clear", "effect clear @a", "gamerule natural_health_regeneration true", "effect give @a resistance 100 4");
        c.waitTicks(100);
        run("setblock 0 -60 0 fire");
        c.waitTicks(10);
        check(c.computeOnClient(mc -> mc.player.isOnFire()), "игрок горит, огонь на экране низкий");
        shot("fire-low");
        run("setblock 0 -60 0 air");
        c.waitTicks(5);
        for (Map.Entry<String, Config.Module> e : Config.MODULES.entrySet()) on(e.getKey(), false);
        c.waitTicks(5);
        shot("all-off");
        c.runOnClient(mc -> Config.apply(Config.PRESETS.get(2)));
        c.waitTicks(5);
        shot("preset-fps");
        c.runOnClient(mc -> Config.apply(Config.PRESETS.get(1)));
        c.waitTicks(5);
        shot("preset-pvp");
        c.runOnClient(mc -> Config.apply(Config.PRESETS.get(0)));
        c.waitTicks(5);
        shot("preset-glow");
    }

    private void file(Path file) {
        c.waitTicks(20);
        try {
            String s = Files.readString(file);
            check(s.contains("\"hitboxes\""), "настройки сохранены в файл");
            Files.writeString(file, s.replaceAll("(\"watermark\": \\{\\s*\"on\": )(true|false)", "$1false"));
            c.waitTicks(30);
            check(!c.computeOnClient(mc -> Config.module("watermark").on), "правка из лаунчера подхватывается во время игры");
            c.runOnClient(mc -> Config.module("watermark").on = true);
            Files.writeString(file, "{\"modules\": {\"hitboxes\": {\"on\": null, \"style\": \"glow\"}, \"watermark\": {\"on\": false}}}");
            c.waitTicks(30);
            check(!c.computeOnClient(mc -> Config.module("watermark").on), "одно неверное значение не мешает прочитать остальные");
            Files.writeString(file, "{ испорчено");
            c.waitTicks(30);
            check(Files.readString(file.resolveSibling("cove-visuals.json.bad")).equals("{ испорчено"), "испорченный файл сохранён в копию");
            Path time = file.resolveSibling("cove-playtime.json");
            c.runOnClient(mc -> Playtime.save());
            Files.writeString(time, "{\"total\":10000,\"days\":{\"2020-01-01\":9000}}");
            c.waitTicks(60);
            c.runOnClient(mc -> Playtime.save());
            String saved = Files.readString(time);
            check(saved.matches("\\{\"total\":100[0-9][0-9],.*\"2020-01-01\":9000.*") && !saved.contains("\"total\":10000"), "время второй копии игры не теряется: " + saved);
            Files.writeString(time, "");
            c.waitTicks(60);
            c.runOnClient(mc -> Playtime.save());
            saved = Files.readString(time);
            check(saved.contains("\"2020-01-01\":9000"), "после сбоя время берётся из копии: " + saved);
        } catch (java.io.IOException e) {
            throw new AssertionError(e);
        }
    }

    /** Средняя яркость земли справа от щита, без интерфейса и руки. */
    private double brightness(String name) {
        java.nio.file.Path file = c.takeScreenshot(net.fabricmc.fabric.api.client.gametest.v1.screenshot.TestScreenshotOptions.of(name).disableCounterPrefix());
        try {
            java.awt.image.BufferedImage img = javax.imageio.ImageIO.read(file.toFile());
            int w = img.getWidth(), h = img.getHeight(), n = 0;
            double sum = 0;
            for (int y = h * 80 / 100; y < h * 86 / 100; y += 2) for (int x = w * 46 / 100; x < w * 72 / 100; x += 4) {
                int p = img.getRGB(x, y);
                sum += (p >> 16 & 255) * 0.3 + (p >> 8 & 255) * 0.59 + (p & 255) * 0.11;
                n++;
            }
            return sum / n;
        } catch (java.io.IOException e) {
            throw new AssertionError(e);
        }
    }
}
