package studio.cove.visuals;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.blaze3d.platform.InputConstants;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import net.fabricmc.loader.api.FabricLoader;

/**
 * Настройки мода. Список визуалов лежит в visuals.json, тот же файл читает лаунчер,
 * поэтому меню в игре и в лаунчере всегда совпадают.
 */
public final class Config {
    public record Category(String id, String name) {}
    public record Theme(String id, String name, int accent, int accent2) {}
    public record Preset(String id, String name, String desc, String theme, List<String> on, Map<String, JsonElement> values) {}

    public static final class Setting {
        public final String id, type, name;
        public final double min, max, step;
        public final List<String[]> options = new ArrayList<>();
        private final JsonElement def;
        public boolean bool;
        public float num;
        public String str = "";
        private int rgb;

        Setting(JsonObject o) {
            id = o.get("id").getAsString();
            type = o.get("type").getAsString();
            name = o.get("name").getAsString();
            min = o.has("min") ? o.get("min").getAsDouble() : 0;
            max = o.has("max") ? o.get("max").getAsDouble() : 1;
            step = o.has("step") ? o.get("step").getAsDouble() : 0.05;
            if (o.has("options")) for (JsonElement e : o.getAsJsonArray("options")) options.add(new String[] {e.getAsJsonArray().get(0).getAsString(), e.getAsJsonArray().get(1).getAsString()});
            def = o.get("def");
            set(def);
        }

        /** Принимает значение из файла. Неподходящее молча заменяет на стандартное. */
        void set(JsonElement v) {
            try {
                switch (type) {
                    case "bool" -> bool = v.getAsBoolean();
                    case "num" -> setNum(v.getAsDouble());
                    case "enum" -> {
                        String s = v.getAsString();
                        str = options.stream().anyMatch(o -> o[0].equals(s)) ? s : def.getAsString();
                    }
                    default -> setColor(v.getAsString());
                }
            } catch (RuntimeException e) {
                if (v != def) set(def);
            }
        }

        public void reset() {
            set(def);
        }

        public void setNum(double v) {
            num = (float) Math.clamp(Math.round((v - min) / step) * step + min, min, max);
        }

        public void setColor(String s) {
            if (!s.equals("theme") && !s.equals("theme2")) rgb = parse(s);
            str = s;
        }

        /** Цвет 0xRRGGBB с учётом темы. */
        public int color() {
            return str.equals("theme") ? accent : str.equals("theme2") ? accent2 : rgb;
        }

        public boolean is(String v) {
            return str.equals(v);
        }

        public String label() {
            for (String[] o : options) if (o[0].equals(str)) return o[1];
            return str;
        }

        void write(JsonObject o) {
            switch (type) {
                case "bool" -> o.addProperty(id, bool);
                case "num" -> o.addProperty(id, Math.round(num * 1000) / 1000.0);
                default -> o.addProperty(id, str);
            }
        }
    }

    public static final class Module {
        public final String id, cat, name, desc;
        /** Клавиша не включает визуал, а делает его действие. */
        public final boolean hud, act;
        public final Map<String, Setting> settings = new LinkedHashMap<>();
        public boolean on;
        public int key = -1;

        Module(JsonObject o) {
            id = o.get("id").getAsString();
            cat = o.get("cat").getAsString();
            name = o.get("name").getAsString();
            desc = o.get("desc").getAsString();
            hud = o.has("hud") && o.get("hud").getAsBoolean();
            act = o.has("press");
            if (act) key = InputConstants.getKey("key.keyboard." + o.get("press").getAsString()).getValue();
            on = o.get("on").getAsBoolean();
            for (JsonElement e : o.getAsJsonArray("settings")) {
                Setting s = new Setting(e.getAsJsonObject());
                settings.put(s.id, s);
            }
        }

        public Setting get(String id) {
            Setting s = settings.get(id);
            if (s == null) throw new IllegalStateException("Нет настройки " + this.id + "." + id);
            return s;
        }
    }

    /** Место элемента на экране: доля свободного места от 0 до 1 и масштаб. x меньше нуля значит «стандартное место». */
    public static final class Place {
        public float x = -1, y = -1, scale = 1;

        public void reset() {
            x = y = -1;
            scale = 1;
        }
    }

    public static final List<Category> CATEGORIES = new ArrayList<>();
    public static final List<Theme> THEMES = new ArrayList<>();
    public static final List<Preset> PRESETS = new ArrayList<>();
    public static final Map<String, Module> MODULES = new LinkedHashMap<>();
    public static final Map<String, Place> PLACES = new LinkedHashMap<>();
    public static int accent, accent2;

    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path FILE = FabricLoader.getInstance().getConfigDir().resolve("cove-visuals.json");
    /** Номер набора настроек. Растёт, когда меняются стандартные значения. */
    private static final int SCHEMA = 2;
    private static long stamp;
    private static long saveAt;

    static {
        try (InputStream in = Config.class.getResourceAsStream("/assets/cove/visuals.json"); Reader r = new InputStreamReader(in, StandardCharsets.UTF_8)) {
            JsonObject s = JsonParser.parseReader(r).getAsJsonObject();
            for (JsonElement e : s.getAsJsonArray("categories")) CATEGORIES.add(new Category(str(e, "id"), str(e, "name")));
            for (JsonElement e : s.getAsJsonArray("themes")) THEMES.add(new Theme(str(e, "id"), str(e, "name"), parse(str(e, "accent")), parse(str(e, "accent2"))));
            accent = THEMES.getFirst().accent;
            accent2 = THEMES.getFirst().accent2;
            for (JsonElement e : s.getAsJsonArray("modules")) {
                Module m = new Module(e.getAsJsonObject());
                MODULES.put(m.id, m);
            }
            for (JsonElement e : s.getAsJsonArray("presets")) {
                List<String> on = new ArrayList<>();
                for (JsonElement id : e.getAsJsonObject().getAsJsonArray("on")) on.add(id.getAsString());
                PRESETS.add(new Preset(str(e, "id"), str(e, "name"), str(e, "desc"), str(e, "theme"), on, e.getAsJsonObject().getAsJsonObject("values").asMap()));
            }
        } catch (IOException e) {
            throw new IllegalStateException("Не читается схема визуалов", e);
        }
    }

    private Config() {}

    private static String str(JsonElement e, String key) {
        return e.getAsJsonObject().get(key).getAsString();
    }

    static int parse(String hex) {
        if (!hex.matches("#[0-9A-Fa-f]{6}")) throw new IllegalArgumentException("Не цвет: " + hex);
        return Integer.parseInt(hex.substring(1), 16);
    }

    public static Module module(String id) {
        Module m = MODULES.get(id);
        if (m == null) throw new IllegalStateException("Нет визуала " + id);
        return m;
    }

    public static void load() {
        if (!Files.exists(FILE)) {
            // То, что уже показывает другой мод, при первом запуске не дублируем. Включить можно в меню
            if (Cove.beside("armor_hud")) module("armor").on = false;
            if (Cove.otherZoom()) module("zoom").on = false;
            save();
            return;
        }
        JsonObject o;
        try {
            // Время правки запоминаем до чтения, чтобы испорченный файл не перечитывался каждую секунду
            stamp = Files.getLastModifiedTime(FILE).toMillis();
            try (Reader r = Files.newBufferedReader(FILE)) {
                o = JsonParser.parseReader(r).getAsJsonObject();
            }
        } catch (IOException | RuntimeException e) {
            Cove.LOG.warn("Настройки Cove не прочитаны, копия лежит в cove-visuals.json.bad: {}", e.toString());
            try {
                Files.copy(FILE, FILE.resolveSibling("cove-visuals.json.bad"), StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException ignored) { /* копия не обязательна */ }
            return;
        }
        Extra.read(o);
        if (o.get("theme") instanceof JsonObject t) part("theme", () -> {
            accent = parse(str(t, "accent"));
            accent2 = parse(str(t, "accent2"));
        });
        // До версии 1.1 салют стоял сам собой: заменяем его новым эффектом, если его не меняли
        if (!(o.has("schema") && o.get("schema").getAsInt() >= 2) && o.get("modules") instanceof JsonObject old && old.get("killEffect") instanceof JsonObject k && k.has("style") && k.get("style").getAsString().equals("burst")) k.remove("style");
        if (o.get("modules") instanceof JsonObject all) for (Module m : MODULES.values()) {
            if (all.get(m.id) instanceof JsonObject v) part(m.id, () -> {
                m.key = v.has("key") ? v.get("key").getAsInt() : -1;
                if (v.has("on")) m.on = v.get("on").getAsBoolean();
                for (Setting s : m.settings.values()) if (v.has(s.id)) part(m.id + "." + s.id, () -> s.set(v.get(s.id)));
            });
        }
        if (o.get("hud") instanceof JsonObject hud) for (Map.Entry<String, Place> e : PLACES.entrySet()) {
            if (hud.get(e.getKey()) instanceof JsonObject v) part("hud." + e.getKey(), () -> {
                boolean moved = v.has("x") && v.has("y");
                e.getValue().x = moved ? Math.clamp(v.get("x").getAsFloat(), 0, 1) : -1;
                e.getValue().y = moved ? Math.clamp(v.get("y").getAsFloat(), 0, 1) : -1;
                e.getValue().scale = v.has("s") ? Math.clamp(v.get("s").getAsFloat(), 0.5f, 2.5f) : 1;
            });
        }
    }

    /** Одно неверное значение не должно мешать прочитать остальные. */
    private static void part(String name, Runnable read) {
        try {
            read.run();
        } catch (RuntimeException e) {
            Cove.LOG.warn("Настройка {} не подошла, оставляю прежнюю: {}", name, e.toString());
        }
    }

    /** При выходе пишем файл, только если есть несохранённые правки. */
    static void flush() {
        if (saveAt != 0) save();
    }

    public static void save() {
        saveAt = 0;
        JsonObject o = new JsonObject();
        o.addProperty("schema", SCHEMA);
        JsonObject t = new JsonObject();
        t.addProperty("accent", String.format("#%06X", accent));
        t.addProperty("accent2", String.format("#%06X", accent2));
        o.add("theme", t);
        JsonObject all = new JsonObject();
        for (Module m : MODULES.values()) {
            JsonObject v = new JsonObject();
            v.addProperty("on", m.on);
            if (m.key >= 0) v.addProperty("key", m.key);
            for (Setting s : m.settings.values()) s.write(v);
            all.add(m.id, v);
        }
        o.add("modules", all);
        JsonObject hud = new JsonObject();
        for (Map.Entry<String, Place> e : PLACES.entrySet()) {
            JsonObject v = new JsonObject();
            if (e.getValue().x >= 0) {
                v.addProperty("x", e.getValue().x);
                v.addProperty("y", e.getValue().y);
            }
            v.addProperty("s", e.getValue().scale);
            hud.add(e.getKey(), v);
        }
        o.add("hud", hud);
        Extra.write(o);
        try {
            Files.createDirectories(FILE.getParent());
            Path tmp = FILE.resolveSibling("cove-visuals.json.tmp");
            Files.writeString(tmp, GSON.toJson(o));
            Files.move(tmp, FILE, StandardCopyOption.REPLACE_EXISTING);
            stamp = Files.getLastModifiedTime(FILE).toMillis();
        } catch (IOException e) {
            Cove.LOG.warn("Настройки Cove не сохранены", e);
        }
    }

    /** Сохраняет чуть позже, чтобы ползунок не писал файл на каждый кадр. */
    public static void saveSoon() {
        saveAt = Cove.now() + 600;
    }

    /** Раз в тик: отложенное сохранение и подхват правок, сделанных в лаунчере во время игры. */
    public static void tick(int age) {
        if (saveAt != 0) {
            if (Cove.now() >= saveAt) save();
        } else if (age % 20 == 0) {
            try {
                if (Files.exists(FILE) && Files.getLastModifiedTime(FILE).toMillis() != stamp) load();
            } catch (IOException ignored) { /* проверим через секунду */ }
        }
    }

    public static void setTheme(Theme t) {
        accent = t.accent;
        accent2 = t.accent2;
        saveSoon();
    }

    /** Включён ли сейчас именно этот набор. */
    public static boolean active(Preset p) {
        for (Module m : MODULES.values()) if (m.on != p.on.contains(m.id)) return false;
        return true;
    }

    public static void apply(Preset p) {
        for (Theme t : THEMES) if (t.id.equals(p.theme)) setTheme(t);
        for (Module m : MODULES.values()) m.on = p.on.contains(m.id);
        p.values.forEach((k, v) -> {
            String[] at = k.split("\\.");
            module(at[0]).get(at[1]).set(v);
        });
        saveSoon();
    }
}
