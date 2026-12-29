#version 330

#moj_import <minecraft:fog.glsl>

uniform sampler2D Sampler0;

in vec2 texCoord0;
in vec4 vertexColor;
in float sphericalVertexDistance;
in float cylindricalVertexDistance;

out vec4 fragColor;

// Маска: r - номер существа, g - цель ли это, b - насколько его видно сквозь туман.
void main() {
    if (texture(Sampler0, texCoord0).a < 0.1) {
        discard;
    }
    float fog = total_fog_value(sphericalVertexDistance, cylindricalVertexDistance, FogEnvironmentalStart, FogEnvironmentalEnd, FogRenderDistanceStart, FogRenderDistanceEnd);
    fragColor = vec4(vertexColor.rg, 1.0 - fog, 1.0);
}
