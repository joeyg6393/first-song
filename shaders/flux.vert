uniform ivec3 mesh;
out vec2 origin;
// Height, slope and fine wind ripples
vec3 sea(vec2 p, float t, int count, float rate) {
    vec3 result = vec3(0);
    vec2 a = normalize(vec2(.61, .86));
    float freq = 1.41;
    float slope = .086;
    for (int i = 0; i < count; i++) {
        float f = float(i);
        float dir = i % 4 == 0 ? -1. : 1.;
        vec2 b = a * dir;
        float phase = freq * dot(b, p) - sqrt(9.81 * freq) * t + 7.1 * f;
        float s = sin(phase), c = cos(phase);
        float h = slope / (1. + rate * freq);
        result += vec3((s + .12 * (s * s - .5)) / freq, c * b * (1. + .24 * s)) * h;
        p += .42 * slope * c * b / freq;
        a = vec2(-.73737 * a.x - .67549 * a.y, .67549 * a.x - .73737 * a.y);
        freq *= 1.314;
        slope *= .944;
    }
    return result;
}
void main() {
    int i = gl_VertexID;
    int n = mesh.x;
    vec2 p = (vec2(i / (n + 1), i % (n + 1)) / float(n) - .5) * 26.;
    vec3 w = sea(p + vec2(T * .63, 0), T * .63, 11, 0.);
    vec2 xy = p - w.yz * .795;
    gl_Position = vec4(xy * .08, .1, 1.);
    origin = p;
}
