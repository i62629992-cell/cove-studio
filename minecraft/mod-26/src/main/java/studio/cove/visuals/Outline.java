package studio.cove.visuals;

import com.mojang.blaze3d.pipeline.RenderPipeline;
import com.mojang.blaze3d.pipeline.RenderTarget;
import com.mojang.blaze3d.pipeline.TextureTarget;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.renderpearl.api.GpuFormat;
import com.mojang.renderpearl.api.commands.RenderPass;
import com.mojang.renderpearl.api.pipeline.BindGroupLayout;
import com.mojang.renderpearl.api.pipeline.BlendFunction;
import com.mojang.renderpearl.api.pipeline.ColorTargetState;
import com.mojang.renderpearl.api.pipeline.CompareOp;
import com.mojang.renderpearl.api.pipeline.DepthStencilState;
import com.mojang.renderpearl.api.pipeline.PrimitiveTopology;
import com.mojang.renderpearl.api.pipeline.UniformType;
import com.mojang.renderpearl.api.textures.FilterMode;
import it.unimi.dsi.fastutil.objects.Reference2IntOpenHashMap;
import java.lang.reflect.Method;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalDouble;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.BindGroupLayouts;
import net.minecraft.client.renderer.RenderPassLayouts;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.SubmitNodeStorage;
import net.minecraft.client.renderer.entity.state.EntityRenderState;
import net.minecraft.client.renderer.feature.CustomFeatureRenderer;
import net.minecraft.client.renderer.feature.FeatureRenderDispatcher;
import net.minecraft.client.renderer.feature.submit.SubmitNode;
import net.minecraft.client.renderer.pipeline.RenderPipelines;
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
 * Контур игроков. В 26.4 у игры есть отдельная «фаза обводки» для свечения: модель, броня и предметы складываются туда второй раз.
 * Заводим такую же свою: рисуем её в маску с проверкой по глубине мира, поэтому за стеной в маску не попадает ничего.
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
        .withVertexShader("core/screentriangle").withFragmentShader(Cove.id("core/outline_line"))
        .withBindGroupLayout(BindGroupLayout.builder().withUniform("Mask", UniformType.COMBINED_IMAGE_SAMPLER).withUniform("Depth", UniformType.COMBINED_IMAGE_SAMPLER).build())
        .withBindGroupLayout(BindGroupLayouts.DYNAMIC_TRANSFORMS).withBindGroupLayout(BindGroupLayouts.PROJECTION)
        .withColorTargetState(new ColorTargetState(Optional.of(BlendFunction.TRANSLUCENT), ColorTargetState.WRITE_COLOR))
        .withPrimitiveTopology(PrimitiveTopology.TRIANGLES).build();

    private static final Reference2IntOpenHashMap<EntityRenderState> MARKED = new Reference2IntOpenHashMap<>();
    private static final Map<RenderType, RenderType> TYPES = new HashMap<>();
    /** Наша фаза обводки, отдельная от игровой. */
    private static final SubmitNodeStorage MINE = new SubmitNodeStorage();
    private static final Matrix4f PROJECTION = new Matrix4f();
    /** Где на экране есть кого обводить: x1, y1, x2, y2 от -1 до 1. */
    private static final float[] AREA = new float[4];

    @Nullable private static TextureTarget target;
    private static boolean ready, drawing;
    private static int id, current;

    private Outline() {}

    private static RenderPipeline mask(String name, boolean cull) {
        return RenderPipeline.builder(RenderPipelines.GLOBALS_SNIPPET)
            .withBindGroupLayout(BindGroupLayouts.PROJECTION).withBindGroupLayout(BindGroupLayouts.DYNAMIC_TRANSFORMS).withBindGroupLayout(BindGroupLayouts.FOG).withBindGroupLayout(BindGroupLayouts.SAMPLER0)
            .withLocation(Cove.id("pipeline/" + name))
            .withVertexShader(Cove.id("core/outline_mask")).withFragmentShader(Cove.id("core/outline_mask"))
            .withColorTargetState(ColorTargetState.DEFAULT).withDepthStencilState(new DepthStencilState(CompareOp.GREATER_THAN_OR_EQUAL, false)).withCull(cull)
            .withVertexBinding(0, DefaultVertexFormat.POSITION_TEX_COLOR).withPrimitiveTopology(PrimitiveTopology.QUADS).build();
    }

    /** Начало кадра: игра собирает, кого рисовать. */
    public static void begin() {
        MARKED.clear();
        id = 0;
        ready = M.on && !Minecraft.getInstance().gameRenderer.mainCamera().isPanoramicMode() && !Shaders.on();
    }

    public static void projection(Matrix4f m) {
        PROJECTION.set(m);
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

    /** Рисуется ли сейчас существо с нашей меткой. */
    public static boolean marking() {
        return current != 0;
    }

    public static void keep(SubmitNode node) {
        MINE.order(0).outline.submit(node);
    }

    /** Плащи WaveyCapes и подобное игра в обводку не отдаёт: рисуем их в маску ещё раз сами. */
    public static void custom(PoseStack pose, RenderType type, SubmitNodeCollector.CustomGeometryRenderer draw) {
        if (current == 0 || type.isOutline() || type.outline().isEmpty()) return;
        int color = current;
        keep(new CustomFeatureRenderer.Submit(pose.last().copy(), mask(type), (at, to) -> draw.render(at, new Painted(to, color))));
    }

    /** Тот же рисунок, но для маски. Сдвиг слоёв брони сохраняем, иначе она закрыла бы сама себя. */
    public static RenderType mask(RenderType type) {
        RenderType mask = TYPES.get(type);
        if (mask != null) return mask;
        if (TYPES.size() > 600) TYPES.clear();
        RenderType flat = type.isOutline() ? type : type.outline().orElseThrow();
        Identifier texture = flat.state.textures.values().iterator().next().location();
        mask = RenderType.create("cove_outline", RenderSetup.nonOitBuilder(flat.state.pipelineProvider.apply(null).isCull() ? MASK : MASK_FLAT)
            .withTexture("Sampler0", texture).setLayeringTransform(type.state.layeringTransform).createRenderSetup());
        TYPES.put(type, mask);
        return mask;
    }

    /** Предметы и блоки выбирают вид обводки сами и поздно: подменяем его прямо перед записью вершин. */
    public static RenderType swap(RenderType type) {
        return drawing && type.isOutline() ? mask(type) : type;
    }

    /** Мир уже нарисован, руки ещё нет. Если обводить некого, не делаем ничего. */
    public static void render(FeatureRenderDispatcher features, Matrix4f view) {
        if (!M.on && target != null) {
            target.destroyBuffers();
            target = null;
            TYPES.clear();
        }
        if (MINE.order(0).outline.isEmpty()) return;
        RenderTarget main = Minecraft.getInstance().gameRenderer.mainRenderTarget();
        var stack = RenderSystem.getModelViewStack();
        stack.pushMatrix().mul(view);
        drawing = true;
        try (FeatureRenderDispatcher.PreparedFrame frame = features.prepareFrame(MINE)) {
            if (!area(Minecraft.getInstance().gameRenderer.mainCamera().position())) return;
            if (target == null) target = new TextureTarget("Cove outline", main.width, main.height, GpuFormat.RGBA8_UNORM, GpuFormat.D32_FLOAT);
            else if (target.width != main.width || target.height != main.height) target.resize(main.width, main.height);
            target.copyDepthFrom(main);
            try (RenderPass pass = RenderSystem.getDevice().createCommandEncoder().createRenderPass(() -> "Cove outline mask", RenderPassLayouts.COLOR_DEPTH, target.getColorTextureView(), Optional.of(new Vector4f()), target.getDepthTextureView(), OptionalDouble.empty())) {
                frame.executeOutline(pass);
            }
            line(main);
        } finally {
            drawing = false;
            stack.popMatrix();
            MARKED.clear();
        }
    }

    private static void line(RenderTarget main) {
        int a = COLOR.color(), b = TARGET.color();
        float width = Math.max(1, WIDTH.num * main.height / 1080f);
        var data = RenderSystem.getDynamicUniforms().writeTransform(new Matrix4f(),
            new Vector4f((a >> 16 & 255) / 255f, (a >> 8 & 255) / 255f, (a & 255) / 255f, width),
            new Vector3f((b >> 16 & 255) / 255f, (b >> 8 & 255) / 255f, (b & 255) / 255f), new Matrix4f());
        int pad = (int) Math.ceil(width) + 1;
        int x1 = Math.max(0, (int) ((AREA[0] + 1) / 2 * main.width) - pad), y1 = Math.max(0, (int) ((AREA[1] + 1) / 2 * main.height) - pad);
        int x2 = Math.min(main.width, (int) ((AREA[2] + 1) / 2 * main.width) + pad), y2 = Math.min(main.height, (int) ((AREA[3] + 1) / 2 * main.height) + pad);
        var sampler = RenderSystem.getSamplerCache().getClampToEdge(FilterMode.NEAREST);
        try (RenderPass pass = RenderSystem.getDevice().createCommandEncoder().createRenderPass(() -> "Cove outline", RenderPassLayouts.COLOR_ONLY, main.getColorTextureView(), Optional.empty())) {
            pass.setPipeline(RenderSystem.getCompiledPipeline(LINE, pass.activeSubpass()));
            RenderSystem.bindDefaultUniforms(pass);
            pass.setUniform("DynamicTransforms", data);
            pass.setUniform("Mask", target.getColorTextureView(), sampler);
            pass.setUniform("Depth", target.getDepthTextureView(), sampler);
            pass.enableScissor(x1, y1, x2 - x1, y2 - y1);
            pass.draw(3, 1, 0, 0);
        }
    }

    /** Прямоугольник экрана, куда попадают все отмеченные, с запасом на меч и плащ. Линию считаем только в нём. */
    private static boolean area(Vec3 cam) {
        Matrix4f m = new Matrix4f(PROJECTION).mul(RenderSystem.getModelViewMatrixCopy());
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

    /** Те же вершины, но одного цвета: нашей метки. */
    private record Painted(VertexConsumer to, int color) implements VertexConsumer {
        @Override public VertexConsumer addVertex(float x, float y, float z) { to.addVertex(x, y, z).setColor(color); return this; }
        @Override public VertexConsumer setColor(int r, int g, int b, int a) { return this; }
        @Override public VertexConsumer setColor(int c) { return this; }
        @Override public VertexConsumer setUv(float u, float v) { to.setUv(u, v); return this; }
        @Override public VertexConsumer setUv1(int u, int v) { return this; }
        @Override public VertexConsumer setUv2(int u, int v) { return this; }
        @Override public VertexConsumer setUv3(float u, float v) { return this; }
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
