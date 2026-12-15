in float blur;
in vec2 pointUV;
in vec3 scattering;
out vec4 color;
void main() {
    float r = dot(pointUV, pointUV);
    color = vec4(scattering * mix(exp(-2.7 * r), .55 + .12 * bell((r - .49) * 6.), blur) * (1. - S(.30, 1., r)), 0.);
}
