package studio.cove.visuals;

import java.util.function.Predicate;
import java.util.function.ToDoubleFunction;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.core.component.DataComponents;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.inventory.ClickType;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.ItemAttributeModifiers;
import net.minecraft.world.item.equipment.Equippable;

/** Свап по клавише: одно нажатие меняет предметы один раз, теми же действиями, что и в открытом инвентаре. Сам мод ничего не меняет. */
final class Swap {
    private static final Config.Module HAND = Config.module("swap"), ELYTRA = Config.module("elytra");
    private static final Config.Setting FIRST = HAND.get("first"), SECOND = HAND.get("second"), ROCKET = ELYTRA.get("rocket");
    /** Номера в окне инвентаря: место нагрудника и вторая рука. */
    private static final int CHEST = 6, OFFHAND = 40;
    /** Слот, который был выбран до фейерверка. */
    private static int before = -1;

    private Swap() {}

    static void press(Minecraft mc, Config.Module m) {
        LocalPlayer me = mc.player;
        // С открытым сундуком или предметом на курсоре номера слотов другие
        if (mc.gameMode == null || me.isSpectator() || me.isDeadOrDying() || me.containerMenu != me.inventoryMenu || !me.inventoryMenu.getCarried().isEmpty()) return;
        if (m == ELYTRA) chest(mc, me);
        else hand(mc, me);
    }

    private static void hand(Minecraft mc, LocalPlayer me) {
        ItemStack now = me.getOffhandItem();
        Config.Setting want = is(now, FIRST.str) ? SECOND : FIRST;
        int at = find(me, s -> is(s, want.str), s -> 0);
        if (at < 0 && want == FIRST && !is(now, SECOND.str)) {
            at = find(me, s -> is(s, SECOND.str), s -> 0);
            if (at >= 0) {
                put(mc, me, at, SECOND);
                return;
            }
        }
        if (at < 0) Hud.notice("Автосвап", "нет предмета: " + want.label(), false);
        else put(mc, me, at, want);
    }

    private static void put(Minecraft mc, LocalPlayer me, int at, Config.Setting what) {
        click(mc, me, slot(at), OFFHAND);
        Hud.notice("Автосвап", what.label(), true);
    }

    private static void chest(Minecraft mc, LocalPlayer me) {
        boolean wings = !glides(me.getItemBySlot(EquipmentSlot.CHEST));
        int at = wings ? find(me, Swap::glides, s -> levels(s) + 20 * left(s)) : find(me, Swap::plate, Swap::power);
        if (at < 0) {
            Hud.notice("Свап элитр", wings ? "нет целых элитр" : "нет нагрудника", false);
            return;
        }
        Slot body = me.inventoryMenu.getSlot(CHEST);
        if (body.hasItem() && !body.mayPickup(me)) {
            Hud.notice("Свап элитр", "проклятие несъёмности", false);
            return;
        }
        Inventory bag = me.getInventory();
        if (at < 9) click(mc, me, CHEST, at);
        else {
            // Из рюкзака прямо на себя не надеть: предмет проходит через соседний слот панели, и тот остаётся как был
            int via = (bag.getSelectedSlot() + 1) % 9;
            click(mc, me, slot(at), via);
            click(mc, me, CHEST, via);
            click(mc, me, slot(at), via);
        }
        Hud.notice("Свап элитр", wings ? "элитры надеты" : "нагрудник надет", true);
        if (!ROCKET.bool) return;
        int chosen = bag.getSelectedSlot();
        if (wings) {
            int fire = find(me, s -> s.is(Items.FIREWORK_ROCKET), s -> 0);
            if (fire < 0 || fire > 8 || fire == chosen) return;
            before = chosen;
            bag.setSelectedSlot(fire);
        } else {
            if (before >= 0 && bag.getItem(chosen).is(Items.FIREWORK_ROCKET)) bag.setSelectedSlot(before);
            before = -1;
        }
    }

    private static void click(Minecraft mc, LocalPlayer me, int slot, int with) {
        mc.gameMode.handleInventoryMouseClick(me.inventoryMenu.containerId, slot, with, ClickType.SWAP, me);
    }

    /** Номер в рюкзаке игрока → номер в окне инвентаря. */
    private static int slot(int at) {
        return at < 9 ? 36 + at : at;
    }

    /** Лучший подходящий предмет. При равенстве выигрывает панель, потом верх рюкзака. */
    private static int find(LocalPlayer me, Predicate<ItemStack> ok, ToDoubleFunction<ItemStack> worth) {
        int best = -1;
        double top = 0;
        for (int i = 0; i < 36; i++) {
            ItemStack s = me.getInventory().getItem(i);
            if (s.isEmpty() || !ok.test(s)) continue;
            double v = worth.applyAsDouble(s);
            if (best >= 0 && v <= top) continue;
            best = i;
            top = v;
        }
        return best;
    }

    private static boolean is(ItemStack s, String kind) {
        return switch (kind) {
            case "totem" -> s.is(Items.TOTEM_OF_UNDYING);
            case "head" -> s.is(Items.PLAYER_HEAD);
            case "apple" -> s.is(Items.GOLDEN_APPLE);
            case "god" -> s.is(Items.ENCHANTED_GOLDEN_APPLE);
            case "rocket" -> s.is(Items.FIREWORK_ROCKET);
            case "crystal" -> s.is(Items.END_CRYSTAL);
            default -> s.is(Items.SHIELD);
        };
    }

    private static boolean chestItem(ItemStack s) {
        Equippable e = s.get(DataComponents.EQUIPPABLE);
        return e != null && e.slot() == EquipmentSlot.CHEST;
    }

    /** Почти сломанные элитры не летают, их не берём. */
    private static boolean glides(ItemStack s) {
        return chestItem(s) && s.has(DataComponents.GLIDER) && !s.nextDamageWillBreak();
    }

    private static boolean plate(ItemStack s) {
        return chestItem(s) && !s.has(DataComponents.GLIDER);
    }

    private static double left(ItemStack s) {
        return s.isDamageableItem() ? 1 - s.getDamageValue() / (double) s.getMaxDamage() : 1;
    }

    private static int levels(ItemStack s) {
        return s.getEnchantments().entrySet().stream().mapToInt(e -> e.getIntValue()).sum();
    }

    private static double power(ItemStack s) {
        ItemAttributeModifiers a = s.getOrDefault(DataComponents.ATTRIBUTE_MODIFIERS, ItemAttributeModifiers.EMPTY);
        return 4 * a.compute(Attributes.ARMOR, 0, EquipmentSlot.CHEST) + 2 * a.compute(Attributes.ARMOR_TOUGHNESS, 0, EquipmentSlot.CHEST) + levels(s) + left(s);
    }
}
