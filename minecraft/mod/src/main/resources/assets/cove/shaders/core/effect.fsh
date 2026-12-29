#version 330

#moj_import <minecraft:fog.glsl>
#moj_import <minecraft:dynamictransforms.glsl>

#ifdef TEXTURED
uniform sampler2D Sampler0;
in vec2 texCoord0;
#endif
in float sphericalVertexDistance;
in float cylindricalVertexDistance;
in vec4 vertexColor;

out vec4 fragColor;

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
    fragColor = color;
}
