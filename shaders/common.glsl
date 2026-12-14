// World coordinates follow the mother. All intermediate textures use top-down UVs.
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DShadow;
layout(std140) uniform Shot { vec4 frame, cam, right, up, fw, light, sky, bg, pose, anim, extra, post; }
u;
#define PI 3.14159265
#define TAU 6.28318531
#define S smoothstep
#define T u.frame.z
#define sat(x) clamp((x), 0., 1.)
#define sq(x) ((x) * (x))
float bell(float x) { return exp(-x * x); }
vec2 rot(vec2 p, float a) {
    float c = cos(a), s = sin(a);
    return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
vec2 prop(float k) { return vec2(cos(k), sin(k)); }
uint scramble(uint k) {
    k = ((k >> 16) ^ k) * 0x7feb352du;
    k = ((k >> 15) ^ k) * 0x846ca68bu;
    return (k >> 16) ^ k;
}
float rnd(uint k) { return float(scramble(k)) * (1. / 4294967296.); }
vec4 dice(uint k) {
    uint n = scramble(k + 37u);
    return vec4(rnd(n), rnd(n + 3u), rnd(n + 5u), rnd(n + 7u));
}
float hash(vec2 p) {
    uvec2 a = uvec2(ivec2(p));
    return rnd(a.x * 198491317u + a.y * 6542989u);
}
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x),
               f.y);
}
float fb(vec2 p) {
    float q = 0., w = .53;
    for (int i = 0; i < 5; i++) {
        q += noise(p) * w;
        p = vec2(1.62 * p.x - 1.23 * p.y, 1.23 * p.x + 1.62 * p.y) + 31.;
        w *= .49;
    }
    return q;
}
vec4 project(vec3 p) {
    vec3 d = p - u.cam.xyz;
    float z = dot(d, u.fw.xyz);
    vec2 xy =
        vec2(dot(d, u.right.xyz), dot(d, u.up.xyz)) * u.cam.w + vec2(u.right.w, u.up.w) * z / u.frame.y;
    return vec4(xy.x * 1.125, xy.y * 2., z * 1.00001 - .01, z);
}
vec3 lightspace(vec3 p) {
    vec3 w = normalize(u.light.xyz);
    vec3 r = normalize(vec3(w.y, -w.x, 0));
    vec3 a = cross(w, r);
    return vec3(dot(r, p) / 10., dot(a, p) / 10., .5 - dot(w, p) / 36.);
}

// Map the original zero-to-one depth to WebGL clip space.
vec4 clipSpace(vec4 p) { return vec4(p.x, -p.y, 2. * p.z - p.w, p.w); }
