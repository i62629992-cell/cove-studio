package studio.cove.visuals;

import com.google.gson.Gson;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.Map;
import java.util.TreeMap;
import net.fabricmc.loader.api.FabricLoader;

/** Сколько вы играете. Считается только время в мире, пауза и главное меню не идут в счёт. Файл читает и лаунчер. */
public final class Playtime {
    private static final Path FILE = FabricLoader.getInstance().getConfigDir().resolve("cove-playtime.json"), BACKUP = FILE.resolveSibling("cove-playtime.json.old");
    /** Что уже лежит в файле. Там же копится время другой копии игры, поэтому свои секунды только прибавляем. */
    private static final TreeMap<String, Long> DAYS = new TreeMap<>();
    /** Свои секунды, которых в файле ещё нет. */
    private static final TreeMap<String, Double> FRESH = new TreeMap<>();
    private static long total;
    private static double session;
    private static String day = LocalDate.now().toString();
    private static long last, savedAt;

    private Playtime() {}

    static void load() {
        read();
        last = System.nanoTime();
        savedAt = Cove.now();
    }

    private static void read() {
        if (!Files.exists(FILE)) return;
        if (!parse(FILE)) {
            Cove.LOG.warn("Файл времени игры испорчен, беру прошлую копию");
            try {
                Files.move(FILE, FILE.resolveSibling("cove-playtime.json.bad"), StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException ignored) { /* при записи он всё равно заменится */ }
            // Если копии нет, остаётся то, что уже прочитано в этой игре
            if (Files.exists(BACKUP)) parse(BACKUP);
        }
    }

    private static boolean parse(Path file) {
        try {
            JsonObject o = JsonParser.parseString(Files.readString(file)).getAsJsonObject();
            long all = o.get("total").getAsLong();
            TreeMap<String, Long> days = new TreeMap<>();
            for (Map.Entry<String, JsonElement> e : o.getAsJsonObject("days").entrySet()) days.put(e.getKey(), e.getValue().getAsLong());
            total = all;
            DAYS.clear();
            DAYS.putAll(days);
            return true;
        } catch (IOException | RuntimeException e) {
            return false;
        }
    }

    static void tick(boolean playing) {
        long now = System.nanoTime();
        double passed = Math.min(5, (now - last) / 1e9);
        last = now;
        if (!playing) return;
        if (Cove.now() - savedAt > 30000) save();
        day = LocalDate.now().toString();
        session += passed;
        FRESH.merge(day, passed, Double::sum);
    }

    private static double fresh() {
        double s = 0;
        for (double v : FRESH.values()) s += v;
        return s;
    }

    static void save() {
        savedAt = Cove.now();
        if (fresh() < 1) return;
        read();
        // Пишем целые секунды, дробный остаток переходит в следующий раз
        JsonObject o = new JsonObject(), d = new JsonObject();
        TreeMap<String, Long> days = new TreeMap<>(DAYS);
        long added = 0;
        for (Map.Entry<String, Double> e : FRESH.entrySet()) {
            long whole = e.getValue().longValue();
            days.merge(e.getKey(), whole, Long::sum);
            added += whole;
        }
        while (days.size() > 90) days.pollFirstEntry();
        days.forEach(d::addProperty);
        o.addProperty("total", total + added);
        o.add("days", d);
        try {
            Files.createDirectories(FILE.getParent());
            Path tmp = FILE.resolveSibling("cove-playtime." + ProcessHandle.current().pid() + ".tmp");
            Files.writeString(tmp, new Gson().toJson(o));
            Files.copy(tmp, BACKUP, StandardCopyOption.REPLACE_EXISTING);
            Files.move(tmp, FILE, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            Cove.LOG.warn("Время игры не сохранено, попробую позже: {}", e.toString());
            return;
        }
        total += added;
        DAYS.clear();
        DAYS.putAll(days);
        FRESH.replaceAll((k, v) -> v - v.longValue());
        FRESH.keySet().removeIf(k -> !k.equals(day));
    }

    public static String session() {
        long s = (long) session;
        return s >= 3600 ? String.format("%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) : String.format("%d:%02d", s / 60, s % 60);
    }

    public static String today() {
        return words(DAYS.getOrDefault(day, 0L) + FRESH.getOrDefault(day, 0.0));
    }

    public static String total() {
        return words(total + fresh());
    }

    static String words(double seconds) {
        long m = (long) seconds / 60;
        return m >= 6000 ? m / 60 + " ч" : m >= 60 ? m / 60 + " ч " + m % 60 + " мин" : m + " мин";
    }
}
