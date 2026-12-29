package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.BlendFunction;
import com.mojang.blaze3d.pipeline.RenderPipeline;
import com.mojang.blaze3d.pipeline.RenderTarget;
import com.mojang.blaze3d.pipeline.TextureTarget;
import com.mojang.blaze3d.platform.DepthTestFunction;
import com.mojang.blaze3d.shaders.UniformType;
import com.mojang.blaze3d.systems.RenderPass;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.textures.FilterMode;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.ByteBufferBuilder;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.MeshData;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.blaze3d.vertex.VertexFormat;
import com.mojang.blaze3d.vertex.VertexMultiConsumer;
import it.unimi.dsi.fastutil.objects.Reference2IntOpenHashMap;
import java.lang.reflect.Method;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.OptionalInt;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.OutlineBufferSource;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.state.EntityRenderState;
import net.minecraft.client.renderer.rendertype.OutputTarget;
import net.minecraft.client.renderer.rendertype.RenderSetup;
import net.minecraft.client.renderer.rendertype.RenderType;
import net.minecraft.resources.Identifier;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.decoration.ArmorStand;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.Vec3;
import org.joml.Matrix4f;
import org.joml.Vector3f;
import org.joml.Vector4f;
import org.jspecify.annotations.Nullable;

/**
 * Контур игроков. Пользуемся тем же путём, что и свечение в игре: модель, броня и предметы рисуются второй раз одним цветом.
 * Но рисуем в свою маску и с проверкой по глубине мира, поэтому за стеной в маску не попадает ничего.
 * Потом один проход обводит маску линией. Обычное свечение от сервера идёт прежним путём, его не трогаем.
 */
public final class Outline {
    private static final Config.Module M = Config.module("outline");
    private static final Config.Setting COLOR = M.get("color"), TARGET = M.get("target"), WIDTH = M.get("width"), MOBS = M.get("mobs");

    /** Метка в альфе цвета. У игры там всегда 255, поэтому спутать нельзя. */
    private static final int MARK = 0x5C;

    private static final RenderPipeline MASK = mask("outline_mask", true), MASK_FLAT = mask("outline_mask_flat", false);
    private static final RenderPipeline LINE = RenderPipeline.builder()
        .withLocation(Cove.id("pipeline/outline_line"))
        .withVertexShader("core/screenquad").withFragmentShader(Cove.id("core/outline_line"))
        .withSampler("Mask").withSampler("Depth")
        .withUniform("DynamicTransforms", UniformType.UNIFORM_BUFFER).withUniform("Projection", UniformType.UNIFORM_BUFFER)
        .withBlend(BlendFunction.TRANSLUCENT).withColorWrite(true, false)
        // Линия пишет свою глубину: вода и стекло за игроком её не закроют, а перед ним закроют, как и его самого
        .withDepthTestFunction(DepthTestFunction.LEQUAL_DEPTH_TEST).withDepthWrite(true)
        .withVertexFormat(DefaultVertexFormat.EMPTY, VertexFormat.Mode.TRIANGLES).build();

    private static final Reference2IntOpenHashMap<EntityRenderState> MARKED = new Reference2IntOpenHashMap<>();
    private static final Map<RenderType, RenderType> TYPES = new HashMap<>();
    private static final Map<RenderType, BufferBuilder> OPEN = new LinkedHashMap<>();
    private static final List<ByteBufferBuilder> USED = new ArrayList<>();
    private static final ArrayDeque<ByteBufferBuilder> FREE = new ArrayDeque<>();
    private static final Matrix4f PROJECTION = new Matrix4f();
    /** Где на экране есть кого обводить: x1, y1, x2, y2 от -1 до 1. */
    private static final float[] AREA = new float[4];

    @Nullable private static TextureTarget target;
    private static boolean ready;
    private static int id, current;

    private Outline() {}

    private static RenderPipeline mask(String name, boolean cull) {
        return RenderPipeline.builder(RenderPipelines.MATRICES_FOG_SNIPPET)
            .withLocation(Cove.id("pipeline/" + name))
            .withVertexShader(Cove.id("core/outline_mask")).withFragmentShader(Cove.id("core/outline_mask")).withSampler("Sampler0")
            .withDepthTestFunction(DepthTestFunction.LEQUAL_DEPTH_TEST).withDepthWrite(false).withCull(cull)
            .withVertexFormat(DefaultVertexFormat.POSITION_TEX_COLOR, VertexFormat.Mode.QUADS).build();
    }

    /** Начало кадра. */
    public static void begin(Matrix4f projection) {
        PROJECTION.set(projection);
        MARKED.clear();
        id = 0;
        ready = M.on && !Minecraft.getInstance().gameRenderer.isPanoramicMode() && !Shaders.on();
    }

    /** Игра собралась рисовать это существо. Решаем, нужен ли ему контур. */
    public static void look(Entity e, EntityRenderState state) {
        if (!ready || state.appearsGlowing() || !(e instanceof LivingEntity) || !(MOBS.bool || e instanceof Player) || e instanceof ArmorStand) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || e == mc.player || !e.isAlive() || e.isInvisible() || e.isInvisibleTo(mc.player) || e.isSpectator()) return;
        id = id % 255 + 1;
        boolean aimed = e == mc.crosshairPickEntity || e == Combat.target(4);
        MARKED.put(state, MARK << 24 | id << 16 | (aimed ? 0xFF00 : 0));
    }

    /** Вокруг отрисовки каждого существа: пока она идёт, всё его снаряжение получает нашу метку. */
    public static void enter(EntityRenderState state) {
        if (MARKED.isEmpty() || state.outlineColor != 0) return;
        current = MARKED.getInt(state);
        state.outlineColor = current;
    }

    public static void leave(EntityRenderState state) {
        if (current == 0) return;
        current = 0;
        state.outlineColor = 0;
    }

    /** Плащи WaveyCapes и подобное игра в обводку не отдаёт: пишем те же вершины сразу и в мир, и в маску. */
    public static SubmitNodeCollector.CustomGeometryRenderer custom(RenderType type, SubmitNodeCollector.CustomGeometryRenderer draw) {
        if (current == 0 || !fits(type)) return draw;
        int color = current;
        return (pose, to) -> {
            OutlineBufferSource out = Minecraft.getInstance().renderBuffers().outlineBufferSource();
            out.setColor(color);
            draw.render(pose, VertexMultiConsumer.create(out.getBuffer(type), to));
        };
    }

    public static boolean ours(int color) {
        return color >>> 24 == MARK;
    }

    private static boolean fits(RenderType type) {
        return (type.isOutline() || type.outline().isPresent()) && !type.state.textures.isEmpty();
    }

    /** Куда писать вершины маски. Рисуется она позже, когда готова глубина всего мира. */
    public static VertexConsumer buffer(RenderType type) {
        if (!fits(type)) return Nothing.IT;
        RenderType mask = TYPES.get(type);
        if (mask == null) {
            if (TYPES.size() > 600) TYPES.clear();
            Identifier texture = type.state.textures.values().iterator().next().location();
            mask = RenderType.create("cove_outline", RenderSetup.builder(type.pipeline().isCull() ? MASK : MASK_FLAT)
                .withTexture("Sampler0", texture).setLayeringTransform(type.state.layeringTransform)
                .setOutputTarget(new OutputTarget("cove_outline", () -> target)).createRenderSetup());
            TYPES.put(type, mask);
        }
        BufferBuilder b = OPEN.get(mask);
        if (b == null) {
            ByteBufferBuilder bytes = FREE.isEmpty() ? new ByteBufferBuilder(1 << 14) : FREE.pop();
            USED.add(bytes);
            b = new BufferBuilder(bytes, mask.mode(), mask.format());
            OPEN.put(mask, b);
        }
        return b;
    }

    /** Мир, кроме воды и стекла, уже нарисован. Если обводить некого, не делаем ничего. */
    static void render() {
        if (!M.on && target != null) {
            target.destroyBuffers();
            target = null;
            TYPES.clear();
        }
        if (OPEN.isEmpty()) return;
        Minecraft mc = Minecraft.getInstance();
        RenderTarget main = mc.getMainRenderTarget();
        boolean seen = area(mc.gameRenderer.getMainCamera().position());
        if (seen) {
            if (target == null) target = new TextureTarget("Cove outline", main.width, main.height, true);
            else if (target.width != main.width || target.height != main.height) target.resize(main.width, main.height);
            RenderSystem.getDevice().createCommandEncoder().clearColorTexture(target.getColorTexture(), 0);
            target.copyDepthFrom(main);
        }
        for (Map.Entry<RenderType, BufferBuilder> e : OPEN.entrySet()) {
            MeshData mesh = e.getValue().build();
            if (mesh == null) continue;
            if (seen) e.getKey().draw(mesh);
            else mesh.close();
        }
        OPEN.clear();
        FREE.addAll(USED);
        USED.clear();
        MARKED.clear();
        if (seen) line(main);
    }

    private static void line(RenderTarget main) {
        int a = COLOR.color(), b = TARGET.color();
        float width = Math.max(1, WIDTH.num * main.height / 1080f);
        var data = RenderSystem.getDynamicUniforms().writeTransform(RenderSystem.getModelViewMatrix(),
            new Vector4f((a >> 16 & 255) / 255f, (a >> 8 & 255) / 255f, (a & 255) / 255f, width),
            new Vector3f((b >> 16 & 255) / 255f, (b >> 8 & 255) / 255f, (b & 255) / 255f), new Matrix4f());
        int pad = (int) Math.ceil(width) + 1;
        int x1 = Math.max(0, (int) ((AREA[0] + 1) / 2 * main.width) - pad), y1 = Math.max(0, (int) ((AREA[1] + 1) / 2 * main.height) - pad);
        int x2 = Math.min(main.width, (int) ((AREA[2] + 1) / 2 * main.width) + pad), y2 = Math.min(main.height, (int) ((AREA[3] + 1) / 2 * main.height) + pad);
        var sampler = RenderSystem.getSamplerCache().getClampToEdge(FilterMode.NEAREST);
        try (RenderPass pass = RenderSystem.getDevice().createCommandEncoder().createRenderPass(() -> "Cove outline", main.getColorTextureView(), OptionalInt.empty(), main.getDepthTextureView(), OptionalDouble.empty())) {
            pass.setPipeline(LINE);
            RenderSystem.bindDefaultUniforms(pass);
            pass.setUniform("DynamicTransforms", data);
            pass.bindTexture("Mask", target.getColorTextureView(), sampler);
            pass.bindTexture("Depth", target.getDepthTextureView(), sampler);
            pass.enableScissor(x1, y1, x2 - x1, y2 - y1);
            pass.draw(0, 3);
        }
    }

    /** Прямоугольник экрана, куда попадают все отмеченные, с запасом на меч и плащ. Линию считаем только в нём. */
    private static boolean area(Vec3 cam) {
        Matrix4f m = new Matrix4f(PROJECTION).mul(RenderSystem.getModelViewMatrix());
        Vector4f v = new Vector4f();
        AREA[0] = AREA[1] = 1;
        AREA[2] = AREA[3] = -1;
        for (EntityRenderState s : MARKED.keySet()) {
            float r = Math.max(s.boundingBoxWidth, s.boundingBoxHeight) / 2 + 1.8f;
            float x = (float) (s.x - cam.x), y = (float) (s.y - cam.y) + s.boundingBoxHeight / 2, z = (float) (s.z - cam.z);
            for (int i = 0; i < 8; i++) {
                m.transform(v.set(x + ((i & 1) == 0 ? -r : r), y + ((i & 2) == 0 ? -r : r), z + ((i & 4) == 0 ? -r : r), 1));
                // Угол за спиной камеры: существо вплотную, берём весь экран
                if (v.w < 0.05f) {
                    AREA[0] = AREA[1] = -1;
                    AREA[2] = AREA[3] = 1;
                    return true;
                }
                AREA[0] = Math.min(AREA[0], v.x / v.w);
                AREA[1] = Math.min(AREA[1], v.y / v.w);
                AREA[2] = Math.max(AREA[2], v.x / v.w);
                AREA[3] = Math.max(AREA[3], v.y / v.w);
            }
        }
        for (int i = 0; i < 4; i++) AREA[i] = Math.clamp(AREA[i], -1, 1);
        return AREA[2] > AREA[0] && AREA[3] > AREA[1];
    }

    /** Для предметов других модов, у которых обводки нет: игра на них упала бы. */
    private enum Nothing implements VertexConsumer {
        IT;

        @Override public VertexConsumer addVertex(float x, float y, float z) { return this; }
        @Override public VertexConsumer setColor(int r, int g, int b, int a) { return this; }
        @Override public VertexConsumer setColor(int color) { return this; }
        @Override public VertexConsumer setUv(float u, float v) { return this; }
        @Override public VertexConsumer setUv1(int u, int v) { return this; }
        @Override public VertexConsumer setUv2(int u, int v) { return this; }
        @Override public VertexConsumer setNormal(float x, float y, float z) { return this; }
        @Override public VertexConsumer setLineWidth(float w) { return this; }
    }

    /** Включены ли шейдеры Iris: у них свои кадры и глубина, поэтому контур молча отдыхает. */
    private static final class Shaders {
        @Nullable private static final Object API;
        @Nullable private static final Method USED;

        static {
            Object api = null;
            Method used = null;
            if (Cove.beside("iris")) try {
                Class<?> c = Class.forName("net.irisshaders.iris.api.v0.IrisApi");
                api = c.getMethod("getInstance").invoke(null);
                used = c.getMethod("isShaderPackInUse");
            } catch (ReflectiveOperationException | LinkageError e) {
                Cove.LOG.warn("Не удалось спросить Iris о шейдерах: {}", e.toString());
            }
            API = api;
            USED = used;
        }

        static boolean on() {
            if (USED == null) return false;
            try {
                return (boolean) USED.invoke(API);
            } catch (ReflectiveOperationException e) {
                return false;
            }
        }
    }
}
