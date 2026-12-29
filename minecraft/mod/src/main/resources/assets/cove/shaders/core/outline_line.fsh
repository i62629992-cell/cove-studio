#version 330

#moj_import <minecraft:dynamictransforms.glsl>
#moj_import <minecraft:projection.glsl>

uniform sampler2D Mask;
uniform sampler2D Depth;

out vec4 fragColor;

// Линия снаружи маски. ColorModulator: цвет и толщина в пикселях, ModelOffset: цвет цели.
void main() {
    ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(Mask, 0) - 1;
    float own = texelFetch(Mask, at, 0).r, depth = texelFetch(Depth, at, 0).r;
    // 1 - глубина обратно пропорциональна расстоянию: 0.05 / блоки
    float here = 1.0 - depth, blocks = ProjMat[1][1] * float(last.y + 1) * 0.5;
    int r = int(ceil(ColorModulator.a));
    vec4 hit = vec4(0.0);
    float cover = 0.0, front = depth;
    for (int y = -r; y <= r; y++) {
        for (int x = -r; x <= r; x++) {
            ivec2 p = at + ivec2(x, y);
            if (p != clamp(p, ivec2(0), last)) {
                continue;
            }
            vec4 m = texelFetch(Mask, p, 0);
            if (m.r == 0.0 || m.r == own) {
                continue;
            }
            float z = texelFetch(Depth, p, 0).r, near = 1.0 - z;
            // Стена, трава и другой игрок ближе этого: на них линию не рисуем. Но земля под ногами всегда чуть ближе самих ног, ей можно
            if (here > near * 1.01 + 0.08 * float(max(y, 0)) / blocks) {
                continue;
            }
            // Вдали линия тоньше, чтобы не превращать маленькую фигуру в пятно
            float width = min(ColorModulator.a, max(1.0, 1.2 * near * blocks));
            float c = clamp(width + 1.0 - length(vec2(x, y)), 0.0, 1.0);
            if (c > cover) {
                cover = c;
                hit = m;
                front = z;
            }
        }
    }
    float alpha = cover * hit.b;
    if (alpha <= 0.0) {
        discard;
    }
    fragColor = vec4(mix(ColorModulator.rgb, ModelOffset, hit.g), alpha);
    // Самая малость ближе: после округления глубина не должна проиграть самой себе
    gl_FragDepth = (cover >= 0.5 ? min(depth, front) : depth) - 2e-7;
}
