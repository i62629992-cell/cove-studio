#version 330
#extension GL_ARB_separate_shader_objects : require

#include <minecraft:dynamictransforms.glsl>

uniform sampler2D Now;
uniform sampler2D Past;

layout(location = 0) out vec4 fragColor;

// Каждый кадр подтягиваем след к картинке хотя бы на одну ступень яркости: иначе из-за округления он застыл бы навсегда.
void main() {
    vec4 now = texelFetch(Now, ivec2(gl_FragCoord.xy), 0);
    vec3 past = texelFetch(Past, ivec2(gl_FragCoord.xy), 0).rgb, d = now.rgb - past;
    vec3 move = max(abs(d) * (1.0 - ColorModulator.a), vec3(1.0 / 255.0));
    fragColor = vec4(past + sign(d) * min(abs(d), move), now.a);
}
