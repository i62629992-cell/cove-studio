package studio.cove.visuals;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Часть файла настроек, которой нет в списке визуалов: избранное и музыка.
 * Лаунчер переписывает файл без этих ключей. Тогда остаётся то, что помнит игра, и пишется обратно.
 */
final class Extra {
    private static final Set<String> KNOWN = Set.of("schema", "theme", "modules", "hud", "pins", "music");
    /** Визуалы на главной странице меню. */
    static final Set<String> PINS = new LinkedHashSet<>(List.of("hitboxes", "outline", "targetHud", "sky", "bright", "keystrokes"));
    private static final JsonObject OTHER = new JsonObject();
    private static boolean loaded;

    private Extra() {}

    static void read(JsonObject o) {
        for (Map.Entry<String, JsonElement> e : o.entrySet()) if (!KNOWN.contains(e.getKey())) OTHER.add(e.getKey(), e.getValue());
        try {
            if (o.get("pins") instanceof JsonArray a) {
                Set<String> ids = new LinkedHashSet<>();
                for (JsonElement e : a) if (Config.MODULES.containsKey(e.getAsString())) ids.add(e.getAsString());
                PINS.clear();
                PINS.addAll(ids);
            }
            if (o.get("music") instanceof JsonObject m) Music.read(m);
        } catch (RuntimeException e) {
            Cove.LOG.warn("Избранное или музыка в настройках не подошли: {}", e.toString());
        }
        if (loaded && !(o.has("pins") && o.has("music"))) Config.saveSoon();
        loaded = true;
    }

    static void write(JsonObject o) {
        loaded = true;
        JsonArray pins = new JsonArray();
        PINS.forEach(pins::add);
        o.add("pins", pins);
        o.add("music", Music.write());
        for (Map.Entry<String, JsonElement> e : OTHER.entrySet()) if (!o.has(e.getKey())) o.add(e.getKey(), e.getValue());
    }

    static void pin(String id) {
        if (!PINS.remove(id)) PINS.add(id);
        Config.saveSoon();
    }
}
