in vec2 pointUV;
in vec3 scattering;
out vec4 color;
void main() {
    float r = dot(pointUV, pointUV);
    color = vec4(scattering * exp(-2.5 * r) * (1. - S(.49, 1., r)), 0.);
}
