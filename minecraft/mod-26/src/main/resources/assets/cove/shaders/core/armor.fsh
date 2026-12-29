#version 330
#extension GL_ARB_separate_shader_objects : require

#include <minecraft:fog.glsl>
#include <minecraft:dynamictransforms.glsl>

uniform sampler2D Sampler0;

layout(location = 0) in float sphericalVertexDistance;
layout(location = 1) in float cylindricalVertexDistance;
#ifdef PER_FACE_LIGHTING
layout(location = 2) in vec4 vertexPerFaceColorBack;
layout(location = 3) in vec4 vertexPerFaceColorFront;
#else
layout(location = 2) in vec4 vertexColor;
#endif
#ifndef EMISSIVE
layout(location = 4) in vec4 lightMapColor;
#endif
layout(location = 6) in vec2 texCoord0;

layout(location = 0) out vec4 fragColor;

// Цвет ложится по рисунку брони: светлые места остаются светлыми, тёмные тёмными.
void main() {
    vec4 tex = texture(Sampler0, texCoord0);
    if (tex.a < 0.1) {
        discard;
    }
#ifdef PER_FACE_LIGHTING
    vec4 color = gl_FrontFacing ? vertexPerFaceColorFront : vertexPerFaceColorBack;
#else
    vec4 color = vertexColor;
#endif
#ifndef FLAT
    float light = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    color.rgb = color.rgb * (0.3 + 1.1 * light) + vec3(0.14 * light * light);
#endif
#ifndef EMISSIVE
    color.rgb *= lightMapColor.rgb;
#endif
    fragColor = apply_fog(color * ColorModulator, sphericalVertexDistance, cylindricalVertexDistance, FogEnvironmentalStart, FogEnvironmentalEnd, FogRenderDistanceStart, FogRenderDistanceEnd, FogColor);
}
