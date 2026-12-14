in vec2 pointUV;
in vec3 scattering;
out vec4 color;
void main() { color = vec4(scattering * (1. - S(.17, 1., dot(pointUV, pointUV))), 0.); }
