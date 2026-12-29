#version 330

#moj_import <minecraft:fog.glsl>
#moj_import <minecraft:dynamictransforms.glsl>

uniform sampler2D Sampler0;

in float sphericalVertexDistance;
in float cylindricalVertexDistance;
#ifdef PER_FACE_LIGHTING
in vec4 vertexPerFaceColorBack;
in vec4 vertexPerFaceColorFront;
#else
in vec4 vertexColor;
#endif
in vec4 lightMapColor;
in vec4 overlayColor;
in vec2 texCoord0;

out vec4 fragColor;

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
