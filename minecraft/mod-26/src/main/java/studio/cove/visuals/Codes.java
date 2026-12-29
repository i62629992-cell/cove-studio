package studio.cove.visuals;

import java.util.HashMap;
import java.util.Map;
import net.minecraft.client.Minecraft;

/** Клавиатура, мышь и экран. В файле настроек они такие же, как в 1.21.11, а сама 26.4 считает клавиши по-новому. */
final class Codes {
    private static final Map<Integer, Integer> NEW = new HashMap<>(), OLD = new HashMap<>();

    static {
        for (int i = 0; i < 26; i++) pair(65 + i, 4 + i);
        for (int i = 0; i < 9; i++) pair(49 + i, 30 + i);
        for (int i = 0; i < 12; i++) pair(290 + i, 58 + i);
        for (int i = 0; i < 12; i++) pair(302 + i, 104 + i);
        for (int i = 0; i < 9; i++) pair(321 + i, 89 + i);
        int[] rest = {
            48, 39, 320, 98, 330, 99, 331, 84, 332, 85, 333, 86, 334, 87, 335, 88, 336, 103,
            32, 44, 39, 52, 44, 54, 45, 45, 46, 55, 47, 56, 59, 51, 61, 46, 91, 47, 92, 49, 93, 48, 96, 53, 161, 100,
            256, 41, 257, 40, 258, 43, 259, 42, 260, 73, 261, 76, 262, 79, 263, 80, 264, 81, 265, 82, 266, 75, 267, 78, 268, 74, 269, 77,
            280, 57, 281, 71, 282, 83, 283, 70, 284, 72, 340, 225, 341, 224, 342, 226, 343, 227, 344, 229, 345, 228, 346, 230, 347, 231, 348, 118
        };
        for (int i = 0; i < rest.length; i += 2) pair(rest[i], rest[i + 1]);
    }

    private Codes() {}

    private static void pair(int old, int now) {
        NEW.put(old, now);
        OLD.put(now, old);
    }

    static int read(int old) {
        return NEW.getOrDefault(old, -1);
    }

    static int write(int now) {
        return OLD.getOrDefault(now, -1);
    }

    /** Кнопка мыши как в 1.21.11: 0 левая, 1 правая, 2 средняя. */
    static int button(int now) {
        return now == 3 ? 1 : now == 2 ? 2 : now - 1;
    }

    static float hertz(Minecraft mc) {
        var mode = mc.getWindow().getActiveVideoMode();
        return mode == null ? 60 : mode.getRefreshRate();
    }
}
