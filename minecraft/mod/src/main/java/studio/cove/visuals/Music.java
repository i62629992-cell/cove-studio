package studio.cove.visuals;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Stream;
import net.fabricmc.loader.api.FabricLoader;

/** Плеер: список песен, что играет сейчас и что будет дальше. Сам звук идёт в отдельном потоке, см. Player. */
public final class Music {
    /** own значит, что песню положил сам игрок. */
    record Track(String id, String name, String mood, Path file, boolean own) {}

    static final Path FOLDER = FabricLoader.getInstance().getGameDir().resolve("cove-music");
    static final String OFF = "off", ALL = "all", ONE = "one";
    /** Длина песен в секундах и песни, которые не удалось прочитать. */
    static final Map<String, Double> LENGTH = new ConcurrentHashMap<>();
    private static final Map<String, Boolean> BROKEN = new ConcurrentHashMap<>();

    private static volatile List<Track> tracks = List.of();
    private static volatile Track now;
    private static volatile boolean playing, scanning;
    private static final ArrayDeque<Track> PAST = new ArrayDeque<>();
    private static Player player;
    private static float volume = 0.6f;
    private static boolean shuffle;
    private static String repeat = ALL, wanted = "";
    private static int failed;

    private Music() {}

    static void start() {
        player = new Player(Music::finished);
        player.volume(volume);
        player.start();
        refresh();
    }

    static void quit() {
        playing = false;
        if (player != null) player.quit();
    }

    // ------------------------------------------------------------ список

    static List<Track> tracks() {
        return tracks;
    }

    static boolean scanning() {
        return scanning;
    }

    static boolean broken(Track t) {
        return BROKEN.containsKey(t.id);
    }

    /** Заново читает встроенные песни и папку игрока. Диск трогаем не в потоке игры. */
    static void refresh() {
        if (scanning) return;
        scanning = true;
        Thread t = new Thread(() -> {
            try {
                List<Track> all = new ArrayList<>();
                builtin(all);
                own(all);
                BROKEN.clear();
                found(List.copyOf(all));
                for (Track s : all) if (!LENGTH.containsKey(s.id)) try (Decoder d = Decoder.open(s.file)) {
                    LENGTH.put(s.id, d.length);
                } catch (IOException e) {
                    BROKEN.put(s.id, true);
                    Cove.LOG.info("Музыка: не читается {} ({})", s.file.getFileName(), e.getMessage());
                }
            } finally {
                scanning = false;
            }
        }, "Cove Music scan");
        t.setDaemon(true);
        t.start();
    }

    private static void builtin(List<Track> all) {
        try (InputStream in = Music.class.getResourceAsStream("/assets/cove/music.json")) {
            if (in == null) return;
            for (JsonElement e : JsonParser.parseReader(new InputStreamReader(in, StandardCharsets.UTF_8)).getAsJsonArray()) {
                JsonObject o = e.getAsJsonObject();
                String file = o.get("file").getAsString();
                Path p = FabricLoader.getInstance().getModContainer("cove").flatMap(m -> m.findPath("assets/cove/sounds/music/" + file + ".ogg")).orElse(null);
                if (p != null) all.add(new Track("cove:" + file, o.get("name").getAsString(), o.has("mood") ? o.get("mood").getAsString() : "", p, false));
            }
        } catch (IOException | RuntimeException e) {
            Cove.LOG.warn("Музыка: список встроенных песен не прочитан: {}", e.toString());
        }
    }

    private static void own(List<Track> all) {
        try {
            Files.createDirectories(FOLDER);
            try (Stream<Path> s = Files.walk(FOLDER, 3)) {
                s.filter(p -> List.of("mp3", "ogg", "wav").contains(Decoder.type(p)) && Files.isRegularFile(p)).sorted((a, b) -> a.toString().compareToIgnoreCase(b.toString())).limit(500).forEach(p -> {
                    String name = p.getFileName().toString();
                    all.add(new Track("file:" + FOLDER.relativize(p).toString().replace('\\', '/'), name.substring(0, name.lastIndexOf('.')).replace('_', ' ').strip(), "Свой трек", p, true));
                });
            }
        } catch (IOException | java.io.UncheckedIOException e) {
            Cove.LOG.warn("Музыка: папка {} не читается: {}", FOLDER, e.toString());
        }
    }

    private static synchronized void found(List<Track> all) {
        tracks = all;
        PAST.removeIf(t -> !all.contains(t));
        if (now != null && all.contains(now)) return;
        // Играющую песню убрали из папки: пусть доиграет. Иначе вспоминаем последнюю
        if (now != null && playing) return;
        now = all.stream().filter(t -> t.id.equals(wanted)).findFirst().orElse(all.isEmpty() ? null : all.getFirst());
        if (now != null) player.open(now.file, 0, false);
    }

    static void openFolder() {
        try {
            Files.createDirectories(FOLDER);
            net.minecraft.util.Util.getPlatform().openPath(FOLDER);
        } catch (IOException | RuntimeException e) {
            Cove.LOG.warn("Папка с музыкой не открылась: {}", e.toString());
        }
    }

    // ------------------------------------------------------------ управление

    static Track now() {
        return now;
    }

    public static boolean playing() {
        return playing;
    }

    /** Песня идёт, но колонок или наушников нет. */
    static boolean silent() {
        return player != null && playing && player.silent();
    }

    static synchronized void play(Track t) {
        if (now != null && now != t) {
            PAST.addLast(now);
            if (PAST.size() > 50) PAST.removeFirst();
        }
        begin(t);
    }

    private static void begin(Track t) {
        now = t;
        wanted = t.id;
        playing = true;
        player.open(t.file, 0, true);
        Config.saveSoon();
    }

    static synchronized void toggle() {
        if (now == null) return;
        failed = 0;
        playing = !playing;
        player.pause(!playing);
    }

    static synchronized void next() {
        Track t = following(false);
        if (t != null) play(t);
    }

    /** Первое нажатие возвращает к началу песни, второе к предыдущей. */
    static synchronized void prev() {
        if (now == null) return;
        Track t = PAST.isEmpty() ? null : PAST.removeLast();
        if (player.position() > 3 || t == null && shuffle) {
            if (t != null) PAST.addLast(t);
            player.seek(0);
            return;
        }
        if (t == null) {
            int i = tracks.indexOf(now);
            t = tracks.isEmpty() ? now : tracks.get(Math.floorMod(i - 1, tracks.size()));
        }
        begin(t);
    }

    /** Какая песня следующая. auto значит, что прошлая доиграла сама. */
    private static Track following(boolean auto) {
        List<Track> all = tracks.stream().filter(t -> !broken(t)).toList();
        if (all.isEmpty()) return null;
        int i = all.indexOf(now);
        if (shuffle && all.size() > 1) {
            int n = ThreadLocalRandom.current().nextInt(all.size() - (i < 0 ? 0 : 1));
            return all.get(i >= 0 && n >= i ? n + 1 : n);
        }
        if (auto && repeat.equals(OFF) && i == all.size() - 1) return null;
        return all.get((i + 1) % all.size());
    }

    /** Вызывается из потока плеера. */
    private static synchronized void finished(IOException bad) {
        if (!playing && bad == null) return;
        if (bad != null) {
            Cove.LOG.info("Музыка: не играет {} ({})", now.name, bad.getMessage());
            BROKEN.put(now.id, true);
            if (++failed > 20) {
                playing = false;
                return;
            }
        } else {
            failed = 0;
            if (repeat.equals(ONE)) {
                player.open(now.file, 0, true);
                return;
            }
        }
        Track t = playing ? following(true) : null;
        if (t != null) {
            play(t);
        } else {
            playing = false;
            if (bad == null) player.open(now.file, 0, false);
        }
    }

    static float volume() {
        return volume;
    }

    static void volume(double v) {
        volume = (float) Math.clamp(v, 0, 1);
        if (player != null) player.volume(volume);
        Config.saveSoon();
    }

    static boolean shuffle() {
        return shuffle;
    }

    static void flipShuffle() {
        shuffle = !shuffle;
        Config.saveSoon();
    }

    static String repeat() {
        return repeat;
    }

    static void flipRepeat() {
        repeat = repeat.equals(ALL) ? ONE : repeat.equals(ONE) ? OFF : ALL;
        Config.saveSoon();
    }

    static double position() {
        return player == null ? 0 : player.position();
    }

    static double length() {
        if (player == null || now == null) return 0;
        double l = player.length();
        return l > 0 ? l : LENGTH.getOrDefault(now.id, 0.0);
    }

    static void seek(double part) {
        if (now != null && length() > 0) player.seek(Math.clamp(part, 0, 1) * length());
    }

    static float[] bars() {
        return player == null ? new float[Bars.COUNT] : player.bars.at(player.position(), playing);
    }

    static String time(double seconds) {
        long s = Math.max(0, (long) seconds);
        return s / 60 + ":" + (s % 60 < 10 ? "0" : "") + s % 60;
    }

    // ------------------------------------------------------------ настройки

    static void read(JsonObject o) {
        if (o.has("volume")) volume = Math.clamp(o.get("volume").getAsFloat(), 0, 1);
        if (o.has("shuffle")) shuffle = o.get("shuffle").getAsBoolean();
        if (o.has("repeat") && List.of(OFF, ALL, ONE).contains(o.get("repeat").getAsString())) repeat = o.get("repeat").getAsString();
        if (o.has("track")) wanted = o.get("track").getAsString();
        if (player != null) player.volume(volume);
    }

    static JsonObject write() {
        JsonObject o = new JsonObject();
        o.addProperty("volume", Math.round(volume * 100) / 100.0);
        o.addProperty("track", wanted);
        o.addProperty("shuffle", shuffle);
        o.addProperty("repeat", repeat);
        return o;
    }
}
