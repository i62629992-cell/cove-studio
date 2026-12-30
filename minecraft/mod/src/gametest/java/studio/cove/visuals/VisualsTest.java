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
            if (step("tags")) tags();
            if (step("loot")) loot();
            if (step("weapon")) weapon();
            if (step("land")) land();
            if (step("base")) base();
            if (step("swap")) swap();
            if (step("sky")) sky();
            if (step("cross")) cross();
            if (step("menu")) menu();
            Map<String, Boolean> were = new java.util.HashMap<>();
            Config.MODULES.forEach((id, m) -> were.put(id, m.on));
            if (step("outline")) outline();
            if (step("blur")) blur();
            if (step("shaders")) shaders();
            were.forEach(this::on);
            c.runOnClient(mc -> mc.options.hideGui = false);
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
        for (String m : new String[] {"hitSound", "critSound"}) for (String[] o : Config.module(m).get("sound").options) {
            check(c.computeOnClient(mc -> mc.getSoundManager().getSoundEvent(Cove.id(o[0])) != null), "звук «" + o[1] + "» есть в моде");
        }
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

    /** Здоровье под ником, точка «куда бить», вспышка брони. */
    private void tags() {
        set("hpTag", "mobs", true);
        set("hitPoint", "mobs", true);
        on("hitboxes", false);
        run("kill @e[type=!player]", "summon husk 0.5 -60 4.8 {NoAI:1b,PersistenceRequired:1b,Silent:1b,CustomName:'Соперник',CustomNameVisible:1b,Health:13f,Rotation:[180f,0f],equipment:{head:{id:diamond_helmet},chest:{id:diamond_chestplate},legs:{id:iron_leggings},feet:{id:iron_boots},mainhand:{id:netherite_sword}}}");
        c.waitTicks(16);
        check(c.computeOnClient(mc -> Tags.count()) >= 1 && c.computeOnClient(mc -> Tags.reach()) < 0.1f, "здоровье видно, до соперника не достать");
        shot("tag-far");
        run("tp @e[type=husk] 0.5 -60 3.2");
        c.waitTicks(16);
        check(c.computeOnClient(mc -> Tags.reach()) > 0.9f, "точка показывает, что соперник в зоне удара");
        shot("tag-near");
        in.pressKey(o -> o.keyAttack);
        c.waitTicks(3);
        shot("tag-hit");
        run("fill -1 -60 2 2 -58 2 minecraft:stone");
        c.waitTicks(16);
        shot("tag-wall");
        check(c.computeOnClient(mc -> Tags.count()) == 0, "за стеной здоровье и точка пропадают");
        run("fill -1 -60 2 2 -58 2 minecraft:air", "effect give @e[type=husk] invisibility 60");
        c.waitTicks(16);
        shot("tag-invisible");
        check(c.computeOnClient(mc -> Tags.count()) == 0, "у невидимки здоровье не показывается");
        set("hpTag", "mobs", false);
        set("hitPoint", "mobs", false);
        on("hitboxes", true);
        arena();
    }

    private void loot() {
        run("kill @e[type=!player]", "tp @a 0.5 -60 0.5 0 8");
        c.waitTicks(24);
        for (String s : new String[] {"loot", "beam"}) {
            set("killEffect", "style", s);
            run("summon husk 0.5 -60 3.3 {NoAI:1b,PersistenceRequired:1b,Silent:1b,Health:2f,Rotation:[180f,0f]}");
            c.waitTicks(16);
            in.pressKey(o -> o.keyAttack);
            c.waitTicks(3);
            run("tp @a 0.5 -60 -2.5 0 2");
            for (int i = 1; i <= 5; i++) {
                shot("loot-" + s + i);
                c.waitTicks(i < 3 ? 3 : 10);
            }
            c.waitTicks(25);
            shot("loot-" + s + "-end");
            run("tp @a 0.5 -60 0.5 0 8");
        }
        set("killEffect", "style", "loot");
        arena();
    }

    private void weapon() {
        on("hitboxes", false);
        run("tp @e[type=!player] 0.5 -100 9");
        String[] styles = {"katana", "energy", "royal"}, items = {"netherite_sword", "diamond_sword", "diamond_axe", "mace"};
        for (int i = 0; i < 9; i++) run("item replace entity @a hotbar." + i + " with " + new String[] {"netherite_sword", "diamond_sword", "iron_sword", "golden_sword", "copper_sword", "stone_sword", "diamond_axe", "netherite_axe", "mace"}[i]);
        check(c.computeOnClient(mc -> String.valueOf(Weapon.model(net.minecraft.resources.Identifier.withDefaultNamespace("mace"), null))).equals("cove:weapon/katana/mace"), "булава получает свою модель");
        for (String s : styles) {
            set("weapon", "style", s);
            for (int i = 0; i < 4; i++) {
                run("item replace entity @a weapon.mainhand with " + items[i]);
                c.waitTicks(items[i].equals("mace") ? 40 : 18);
                shot("weapon-" + s + "-" + items[i]);
            }
        }
        run("item replace entity @a weapon.offhand with air", "tp @e[type=husk] 0.5 -100 9");
        c.runOnClient(mc -> mc.options.setCameraType(CameraType.THIRD_PERSON_FRONT));
        for (String s : styles) {
            set("weapon", "style", s);
            run("item replace entity @a weapon.mainhand with netherite_sword[enchantments={sharpness:5}]");
            on("armorColor", !s.equals("katana"));
            set("armorColor", "glow", s.equals("royal"));
            set("armorColor", "color", s.equals("royal") ? "#FF2D55" : "#8A5CFF");
            c.waitTicks(6);
            shot("body-" + s);
        }
        on("armorColor", false);
        set("weapon", "style", "katana");
        run("damage @a 3 minecraft:generic");
        c.waitTicks(1);
        shot("body-hurt");
        c.runOnClient(mc -> mc.options.setCameraType(CameraType.FIRST_PERSON));
        on("hitboxes", true);
        arena();
    }

    /** Автобег, щиты и пинг в списке игроков. */
    private void base() {
        for (boolean on : new boolean[] {false, true}) {
            on("sprint", on);
            run("tp @a 0.5 -60 20.5 0 0");
            c.waitTicks(5);
            in.holdKey(o -> o.keyUp);
            c.waitTicks(8);
            check(c.computeOnClient(mc -> mc.player.isSprinting()) == on, on ? "по W игрок сразу бежит" : "без визуала по W игрок идёт шагом");
            in.releaseKey(o -> o.keyUp);
            c.waitTicks(4);
        }
        run("clear @a", "tp @a 0.5 -60 0.5 0 0", "item replace entity @a weapon.offhand with shield", "item replace entity @a weapon.mainhand with diamond_axe",
            "item replace entity @e[type=husk] weapon.offhand with shield");
        // Сначала щит должен дойти до клиента, иначе он не поймёт, чем закрываются
        c.waitTicks(6);
        world.getServer().runOnServer(s -> s.overworld().getAllEntities().forEach(e -> {
            if (e instanceof net.minecraft.world.entity.monster.zombie.Husk h) h.startUsingItem(net.minecraft.world.InteractionHand.OFF_HAND);
        }));
        c.waitTicks(20);
        // Соперник в проверке не игрок, поэтому на учёт его ставим вручную
        c.runOnClient(mc -> Shields.broke((LivingEntity) mc.crosshairPickEntity, 1));
        c.waitTicks(34);
        check(c.computeOnClient(mc -> Shields.count()) == 1, "поднятый щит соперника виден");
        shot("shield-up");
        in.pressKey(o -> o.keyAttack);
        c.waitTicks(6);
        shot("shield-broken");
        run("fill -1 -60 2 2 -58 2 minecraft:stone");
        c.waitTicks(20);
        check(c.computeOnClient(mc -> Shields.count()) == 0, "за стеной щита не видно");
        run("fill -1 -60 2 2 -58 2 minecraft:air", "tp @e[type=husk] 0.5 -60 9");
        in.holdKey(o -> o.keyUse);
        c.waitTicks(12);
        shot("shield-mine");
        in.releaseKey(o -> o.keyUse);
        c.runOnClient(mc -> mc.player.getCooldowns().addCooldown(mc.player.getOffhandItem(), 100));
        c.waitTicks(30);
        shot("shield-wait");
        run("scoreboard objectives add t dummy", "scoreboard objectives setdisplay list t");
        in.holdKey(o -> o.keyPlayerList);
        c.waitTicks(6);
        shot("ping");
        in.releaseKey(o -> o.keyPlayerList);
        run("scoreboard objectives remove t");
        arena();
    }

    /** Что лежит на сервере: на груди, во второй руке, в слоте рюкзака. Клиент мог бы показать и то, чего нет. */
    private String worn(int bag) {
        c.waitTicks(6);
        String server = world.getServer().computeOnServer(s -> kit(s.getPlayerList().getPlayers().getFirst(), bag)), client = c.computeOnClient(mc -> kit(mc.player, bag));
        check(server.equals(client), "сервер и игра видят одно и то же: " + server);
        return server;
    }

    private static String kit(net.minecraft.world.entity.player.Player p, int bag) {
        return p.getItemBySlot(net.minecraft.world.entity.EquipmentSlot.CHEST).getItem() + " " + p.getOffhandItem().getItem() + " " + p.getInventory().getItem(bag).getItem() + " " + p.getInventory().getSelectedSlot();
    }

    private void swap() {
        run("clear @a", "item replace entity @a armor.chest with netherite_chestplate", "item replace entity @a weapon.offhand with totem_of_undying", "item replace entity @a hotbar.0 with diamond_sword",
            "item replace entity @a hotbar.1 with golden_apple 12", "item replace entity @a hotbar.4 with firework_rocket 64", "item replace entity @a inventory.3 with shield", "item replace entity @a inventory.5 with elytra",
            "item replace entity @a inventory.6 with elytra[damage=431]", "item replace entity @a inventory.7 with iron_chestplate");
        c.runOnClient(mc -> mc.player.getInventory().setSelectedSlot(0));
        String m = "minecraft:";
        check(worn(14).equals(m + "netherite_chestplate " + m + "totem_of_undying " + m + "elytra 0"), "до свапа всё на местах");
        in.pressKey(GLFW.GLFW_KEY_X);
        check(worn(14).equals(m + "elytra " + m + "totem_of_undying " + m + "netherite_chestplate 0"), "X надевает целые элитры из рюкзака");
        shot("swap-elytra");
        check(c.computeOnClient(mc -> mc.player.getInventory().getItem(1).getCount()) == 12, "соседний слот панели остался как был");
        in.pressKey(GLFW.GLFW_KEY_X);
        check(worn(14).equals(m + "netherite_chestplate " + m + "totem_of_undying " + m + "elytra 0"), "X возвращает лучший нагрудник");
        in.pressKey(GLFW.GLFW_KEY_G);
        check(worn(12).equals(m + "netherite_chestplate " + m + "shield " + m + "totem_of_undying 0"), "G меняет тотем на щит");
        shot("swap-hand");
        in.pressKey(GLFW.GLFW_KEY_G);
        check(worn(12).equals(m + "netherite_chestplate " + m + "totem_of_undying " + m + "shield 0"), "G возвращает тотем");
        // На бегу и сразу с фейерверком, элитры на панели
        set("elytra", "rocket", true);
        run("item replace entity @a inventory.5 with air", "item replace entity @a hotbar.7 with elytra");
        c.waitTicks(4);
        in.holdKey(o -> o.keyUp);
        in.pressKey(GLFW.GLFW_KEY_X);
        check(worn(7).equals(m + "elytra " + m + "totem_of_undying " + m + "netherite_chestplate 4"), "на бегу: элитры надеты, фейерверк в руке");
        in.pressKey(GLFW.GLFW_KEY_X);
        check(worn(7).equals(m + "netherite_chestplate " + m + "totem_of_undying " + m + "elytra 0"), "нагрудник надет, в руке снова меч");
        in.releaseKey(o -> o.keyUp);
        set("elytra", "rocket", false);
        // Нечего менять, выключено, снять нельзя, открыто окно
        run("item replace entity @a inventory.3 with air", "item replace entity @a hotbar.7 with air");
        c.waitTicks(4);
        in.pressKey(GLFW.GLFW_KEY_G);
        in.pressKey(GLFW.GLFW_KEY_X);
        check(worn(7).equals(m + "netherite_chestplate " + m + "totem_of_undying " + m + "air 0"), "без щита и целых элитр ничего не меняется");
        shot("swap-none");
        run("item replace entity @a hotbar.7 with elytra", "item replace entity @a armor.chest with diamond_chestplate[enchantments={binding_curse:1}]");
        c.waitTicks(4);
        in.pressKey(GLFW.GLFW_KEY_X);
        check(worn(7).equals(m + "diamond_chestplate " + m + "totem_of_undying " + m + "elytra 0"), "проклятый нагрудник остаётся");
        run("item replace entity @a armor.chest with diamond_chestplate");
        on("elytra", false);
        c.waitTicks(4);
        in.pressKey(GLFW.GLFW_KEY_X);
        check(worn(7).equals(m + "diamond_chestplate " + m + "totem_of_undying " + m + "elytra 0"), "выключенный свап не работает");
        on("elytra", true);
        c.runOnClient(mc -> mc.setScreen(new net.minecraft.client.gui.screens.ChatScreen("", false)));
        in.pressKey(GLFW.GLFW_KEY_X);
        check(worn(7).equals(m + "diamond_chestplate " + m + "totem_of_undying " + m + "elytra 0"), "в чате клавиша не срабатывает");
        c.runOnClient(mc -> mc.setScreen(null));
        arena();
    }

    /** Метка падения должна совпасть с местом, где игрок и правда приземлился. */
    private void land() {
        run("kill @e[type=!player]", "effect give @a resistance infinite 4", "fill 3 -60 3 5 -58 5 minecraft:stone_bricks");
        c.waitTicks(4);
        for (String s : new String[] {"stand", "run"}) {
            run("item replace entity @a weapon.mainhand with " + (s.equals("run") ? "mace[enchantments={density:3}]" : "wind_charge"), "tp @a 0.5 -30 0.5 -40 62");
            if (s.equals("run")) in.holdKey(o -> o.keyUp);
            c.waitTicks(12);
            shot("land-" + s);
            Landing.Spot at = c.computeOnClient(mc -> Landing.spot());
            check(at != null, "метка падения появилась в полёте");
            c.waitTicks(at.ticks() - 5);
            shot("land-" + s + "-low");
            c.waitTicks(8);
            net.minecraft.world.phys.Vec3 real = c.computeOnClient(mc -> mc.player.position());
            in.releaseKey(o -> o.keyUp);
            double off = Math.sqrt(real.distanceToSqr(at.at()));
            check(off < (s.equals("run") ? 1.6 : 0.1), String.format("метка %s: ошибка %.2f блока", s, off));
            // С разбега можно сойти с края площадки: тогда игрок снова в воздухе, и метка там по делу
            c.waitFor(mc -> mc.player.onGround());
            String now = c.computeOnClient(mc -> mc.player.onGround() + " " + mc.player.position() + " " + Landing.spot());
            check(now.startsWith("true") && now.endsWith("null"), "на земле метки нет: " + now);
        }
        run("fill 3 -60 3 5 -58 5 minecraft:air");
        arena();
        shot("wide-off");
        on("stretch", true);
        set("stretch", "width", 1.4);
        c.waitTicks(12);
        shot("wide-on");
        check(c.computeOnClient(mc -> View.stretch()) > 1.39f, "экран растянут");
        on("stretch", false);
        on("inventory", true);
        c.waitTicks(12);
        shot("backpack");
        on("inventory", false);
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
            float real = (float) Math.floor(Math.min(mc.getWindow().getWidth() / (Menu.W + 60f), mc.getWindow().getHeight() / (Menu.H + 50f)) * 4) / 4;
            return new double[] {(mc.getWindow().getWidth() - Menu.W * real) / 2 + x * real, (mc.getWindow().getHeight() - Menu.H * real) / 2 + y * real};
        });
        in.setCursorPos(at[0], at[1]);
        c.waitTick();
        in.pressMouse(button);
        c.waitTicks(3);
    }

    /** Середина строки раздела с этим номером: 0 главная, дальше разделы, наборы и музыка. */
    private void tab(int i) {
        click(60, 54 + 13 + i * 28 + (i > 0 ? 9 : 0) + (i > Config.CATEGORIES.size() ? 9 : 0), 0);
        c.waitTicks(6);
    }

    private static final int LIST = Menu.RAIL + 1, TOGGLE = LIST + 246 - 8 - 24, ROW = 12 + 32 + 18;

    private void menu() {
        songs();
        in.pressKey(Cove.MENU);
        c.waitTicks(14);
        check(c.computeOnClient(mc -> mc.screen instanceof Menu), "меню открывается правым Shift");
        shot("menu-home");
        // Плитка избранного: первая по умолчанию это хитбоксы
        boolean box = c.computeOnClient(mc -> Config.module("hitboxes").on);
        click(LIST + 16 + 60, 16 + 150 + 18 + 22 + 23, 0);
        check(box != c.computeOnClient(mc -> Config.module("hitboxes").on), "плитка на главной переключает визуал");
        click(LIST + 16 + 60, 16 + 150 + 18 + 22 + 23, 0);
        click(LIST + 16 + 12 + 60, 16 + 150 - 12 - 17, 0);
        c.waitTicks(4);
        check(c.computeOnClient(mc -> Config.active(Config.PRESETS.get(0))), "набор на главной включается");
        shot("menu-home-preset");
        for (int i = 0; i < Config.CATEGORIES.size(); i++) {
            tab(i + 1);
            shot("menu-" + Config.CATEGORIES.get(i).id());
        }
        tab(6);
        shot("menu-looks");
        tab(1);
        boolean was = c.computeOnClient(mc -> Config.module("hitboxes").on);
        click(TOGGLE, ROW, 0);
        check(was != c.computeOnClient(mc -> Config.module("hitboxes").on), "переключатель в списке работает");
        click(LIST + 60, ROW, 1);
        check(was == c.computeOnClient(mc -> Config.module("hitboxes").on), "правая кнопка по строке переключает");
        // Вторая звезда: контур уже в избранном, третья строка нет
        String third = c.computeOnClient(mc -> Config.MODULES.values().stream().filter(m -> m.cat.equals("combat")).skip(2).findFirst().orElseThrow().id);
        click(TOGGLE - 25, ROW + 2 * 38, 0);
        check(c.computeOnClient(mc -> Extra.PINS.contains(third)), "звезда добавляет визуал на главную");
        shot("menu-star");
        click(TOGGLE - 25, ROW + 2 * 38, 0);
        check(!c.computeOnClient(mc -> Extra.PINS.contains(third)), "вторая звезда убирает его");
        // Палитра первого цвета у хитбоксов
        click(LIST + 60, ROW, 0);
        c.waitTicks(4);
        double[] at = {Menu.W - 56, 191};
        click(at[0], at[1], 0);
        c.waitTicks(6);
        shot("menu-color");
        slide();
        music();
        tab(1);
        click(LIST + 100, 24, 0);
        in.typeChars("небо");
        c.waitTicks(4);
        shot("menu-search");
        in.pressKey(GLFW.GLFW_KEY_ESCAPE);
        c.waitTicks(2);
        for (int[] size : new int[][] {{1920, 1080, 3}, {1366, 768, 2}}) {
            in.resizeWindow(size[0], size[1]);
            c.runOnClient(mc -> {
                mc.options.guiScale().set(size[2]);
                mc.resizeDisplay();
            });
            c.waitTicks(4);
            tab(0);
            shot("size-" + size[1] + "-home");
            tab(1);
            shot("size-" + size[1] + "-combat");
            tab(7);
            shot("size-" + size[1] + "-music");
        }
        in.resizeWindow(1600, 900);
        c.runOnClient(mc -> {
            mc.options.guiScale().set(2);
            mc.resizeDisplay();
        });
        c.waitTicks(4);
        click(60, Menu.H - 25, 0);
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
        check(hat != c.computeOnClient(mc -> Config.module("chinaHat").on), "зажатая клавиша переключает один раз");
        in.pressKey(GLFW.GLFW_KEY_KP_7);
        c.waitTicks(3);
        check(hat == c.computeOnClient(mc -> Config.module("chinaHat").on), "короткое нажатие не теряется");
        in.pressKey(GLFW.GLFW_KEY_KP_7);
        c.waitTicks(3);
        check(hat != c.computeOnClient(mc -> Config.module("chinaHat").on), "клавиша визуала переключает его");
        shot("notice");
        c.runOnClient(mc -> {
            Config.module("chinaHat").on = true;
            Config.module("chinaHat").key = -1;
        });
    }

    /** Ползунок тянется мышью, над ним видно значение. */
    private void slide() {
        click(60, 54 + 13 + 28 * 2 + 9, 0);
        c.waitTicks(6);
        double[] at = c.computeOnClient(mc -> {
            float real = (float) Math.floor(Math.min(mc.getWindow().getWidth() / (Menu.W + 60f), mc.getWindow().getHeight() / (Menu.H + 50f)) * 4) / 4;
            return new double[] {(mc.getWindow().getWidth() - Menu.W * real) / 2, (mc.getWindow().getHeight() - Menu.H * real) / 2, real};
        });
        // Второй визуал раздела: у него первая настройка это ползунок
        click(LIST + 60, ROW + 38, 0);
        c.waitTicks(4);
        Config.Setting first = c.computeOnClient(mc -> Config.module(Catalog.picked()).settings.values().iterator().next());
        check(first.type.equals("num"), "справа открыт визуал с ползунком: " + Catalog.picked());
        float was = first.num;
        in.setCursorPos(at[0] + (Menu.W - 200) * at[2], at[1] + SLIDER * at[2]);
        c.waitTick();
        in.holdMouse(0);
        c.waitTicks(2);
        in.setCursorPos(at[0] + (Menu.W - 100) * at[2], at[1] + SLIDER * at[2]);
        c.waitTicks(4);
        shot("menu-slider");
        in.releaseMouse(0);
        c.waitTick();
        check(first.num != was, "ползунок меняет значение: " + was + " → " + first.num);
        c.runOnClient(mc -> first.reset());
    }

    private static final int SLIDER = 12 + 38 + 12 + 8 + 38 + 2 + 27;

    /** Кладёт в папку игрока mp3, ogg, wav и испорченный файл, проверяет чтение. */
    private void songs() {
        try {
            Files.createDirectories(Music.FOLDER);
            for (String s : new String[] {"tone.mp3", "tone.ogg"}) try (java.io.InputStream i = VisualsTest.class.getResourceAsStream("/music/" + s)) {
                Files.write(Music.FOLDER.resolve(s), i.readAllBytes());
            }
            byte[] pcm = new byte[32000 * 3 * 2 * 3];
            for (int i = 0; i < pcm.length / 6; i++) for (int k = 0; k < 2; k++) {
                int v = (int) (Math.sin(i * 0.05) * 6_000_000);
                for (int b = 0; b < 3; b++) pcm[i * 6 + k * 3 + b] = (byte) (v >> 8 * b);
            }
            var f = new javax.sound.sampled.AudioFormat(32000, 24, 2, true, false);
            javax.sound.sampled.AudioSystem.write(new javax.sound.sampled.AudioInputStream(new java.io.ByteArrayInputStream(pcm), f, pcm.length / 6), javax.sound.sampled.AudioFileFormat.Type.WAVE, Music.FOLDER.resolve("tone.wav").toFile());
            Files.writeString(Music.FOLDER.resolve("broken_file.mp3"), "это не музыка");
            for (Object[] t : new Object[][] {{"tone.mp3", 44100, 6.0}, {"tone.ogg", 48000, 6.0}, {"tone.wav", 32000, 3.0}}) {
                try (Decoder d = Decoder.open(Music.FOLDER.resolve((String) t[0]))) {
                    long n = 0;
                    int top = 0;
                    while (d.next()) {
                        n += d.frames;
                        for (int i = 0; i < d.frames; i++) top = Math.max(top, Math.abs(d.data[i * 2]));
                    }
                    double sec = n / (double) d.rate;
                    check(d.rate == (int) t[1] && Math.abs(sec - (double) t[2]) < 0.12 && Math.abs(d.length - (double) t[2]) < 0.12 && top > 2000, String.format("%s: %d Гц, прочитано %.2f с, длина %.2f с, громкость %d", t[0], d.rate, sec, d.length, top));
                    double to = d.seek((double) t[2] / 2);
                    n = 0;
                    while (d.next()) n += d.frames;
                    double rest = n / (double) d.rate;
                    check(Math.abs(to + rest - (double) t[2]) < 0.25 && Math.abs(to - (double) t[2] / 2) < 1.1, String.format("%s: перемотка на %.2f с, осталось %.2f с", t[0], to, rest));
                }
            }
        } catch (java.io.IOException | RuntimeException e) {
            throw new AssertionError(e);
        }
        c.runOnClient(mc -> Music.refresh());
        c.waitTicks(30);
        check(c.computeOnClient(mc -> Music.tracks().stream().filter(Music.Track::own).count()) == 4, "свои песни найдены");
    }

    private void music() {
        tab(7);
        shot("menu-music");
        check(c.computeOnClient(mc -> Music.now() != null && !Music.playing()), "сама музыка не включается");
        click(LIST + 16 + 146 + 96, 16 + 110, 0);
        check(c.computeOnClient(mc -> Music.playing()), "кнопка включает музыку");
        c.waitTicks(40);
        double at = c.computeOnClient(mc -> Music.position());
        check(at > 1 && at < 12, "время песни идёт и без колонок: " + at);
        shot("menu-music-play");
        String was = c.computeOnClient(mc -> Music.now().id());
        click(LIST + 16 + 146 + 96 + 40, 16 + 110, 0);
        c.waitTicks(4);
        check(!was.equals(c.computeOnClient(mc -> Music.now().id())), "следующая песня");
        click(LIST + 16 + 146 + 200, 16 + 68, 0);
        c.waitTicks(4);
        double half = c.computeOnClient(mc -> Music.position() / Music.length());
        check(half > 0.4 && half < 0.8, "перемотка по полосе: " + half);
        tab(0);
        shot("menu-home-music");
        in.pressKey(GLFW.GLFW_KEY_ESCAPE);
        c.waitTicks(4);
        shot("hud-music");
        check(c.computeOnClient(mc -> Music.playing()), "после закрытия меню музыка играет");
        // Короткая песня доигрывает сама, битый файл пропускается
        c.runOnClient(mc -> {
            Music.play(Music.tracks().stream().filter(t -> t.id().equals("file:tone.wav")).findFirst().orElseThrow());
            Music.seek(0.6);
        });
        c.waitTicks(70);
        check(c.computeOnClient(mc -> Music.playing() && !Music.now().id().equals("file:tone.wav") && !Music.broken(Music.now())), "после конца песни включилась следующая: " + c.computeOnClient(mc -> Music.now().name()));
        c.runOnClient(mc -> Music.play(Music.tracks().stream().filter(t -> t.name().equals("broken file")).findFirst().orElseThrow()));
        c.waitTicks(10);
        check(c.computeOnClient(mc -> Music.playing() && !Music.broken(Music.now())), "битый файл пропущен");
        c.runOnClient(mc -> Music.toggle());
        in.pressKey(Cove.MENU);
        c.waitTicks(8);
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
