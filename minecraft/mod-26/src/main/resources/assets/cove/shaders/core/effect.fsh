#version 330
#extension GL_ARB_separate_shader_objects : require

#include <minecraft:fog.glsl>
#include <minecraft:dynamictransforms.glsl>
#include <minecraft:oit.glsl>

#ifdef TEXTURED
uniform sampler2D Sampler0;
layout(location = 3) in vec2 texCoord0;
#endif
layout(location = 0) in float sphericalVertexDistance;
layout(location = 1) in float cylindricalVertexDistance;
layout(location = 2) in vec4 vertexColor;

#ifndef OIT_ALPHA_ONLY
layout(location = 0) out vec4 fragColor;
#endif

// Эффекты тонут в тумане, как и сам противник: слепота, тьма и лава прячут и их.
void main() {
    vec4 color = vertexColor * ColorModulator;
#ifdef TEXTURED
    color *= texture(Sampler0, texCoord0);
#endif
    color.a *= 1.0 - total_fog_value(sphericalVertexDistance, cylindricalVertexDistance, FogEnvironmentalStart, FogEnvironmentalEnd, FogRenderDistanceStart, FogRenderDistanceEnd);
    if (color.a <= 0.0) {
        discard;
    }
#ifdef OIT_ADDITIVE
    color.a = min(0.99, color.a);
#endif
#ifdef OIT_ALPHA_ONLY
    executeAlphaOnlyPhase(gl_FragCoord.z, color.a);
#else
#ifdef OIT_ACCUMULATE
    color = sampleColorForAccumulation(color);
#endif
    fragColor = color;
#endif
}
