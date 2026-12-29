package studio.cove.visuals;

import java.util.HashMap;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.resources.Identifier;
import net.minecraft.world.entity.ItemOwner;
import org.jspecify.annotations.Nullable;

/** Подменяет модель мечей, топоров и булавы на свою. Сам предмет и его свойства не меняются. */
public final class Weapon {
    private static final Config.Module WEAPON = Config.module("weapon");
    private static final Config.Setting STYLE = WEAPON.get("style"), AXE = WEAPON.get("axe"), MACE = WEAPON.get("mace"), OTHERS = WEAPON.get("others");
    private static final Map<String, Identifier> MODELS = new HashMap<>();

    private Weapon() {}

    /** Модель, которую сервер или набор ресурсов назначил предмету отдельно, не трогаем. */
    public static Object model(Object id, @Nullable ItemOwner owner) {
        if (!WEAPON.on || !(id instanceof Identifier i) || !i.getNamespace().equals("minecraft")) return id;
        String p = i.getPath();
        boolean ours = p.endsWith("_sword") || AXE.bool && p.endsWith("_axe") || MACE.bool && p.equals("mace");
        if (!ours || !OTHERS.bool && owner != null && owner != Minecraft.getInstance().player) return id;
        return MODELS.computeIfAbsent(STYLE.str + "/" + p, k -> Cove.id("weapon/" + k));
    }
}
