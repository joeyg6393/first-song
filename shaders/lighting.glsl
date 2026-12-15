uniform sampler2DShadow shadow;

float vis(vec3 p) {
    float v = texture(shadow, vec3(p.xy, p.z - .00048));
    return mix(1., v, 1. - S(.45, .499, max(abs(p.x - .5), abs(p.y - .5))));
}
float cover(vec3 p) {
    vec3 s = lightspace(p) * vec3(.5, -.5, 1.) + vec3(.5, .5, 0.);
    vec2 d = vec2(.00135, 0.);
    return (vis(s) + vis(s + d.xyy) + vis(s - d.xyy) + vis(s + d.yxy) + vis(s - d.yxy)) * .2;
}
vec3 transmission(float d) { return exp(-vec3(.204, .123, .099) * d); }

vec3 oceanColour(vec3 ray) {
    float high = pow(sat(ray.y * .66 + .59), 2.9);
    float down = S(-.49, .21, ray.y);
    vec3 black = vec3(.00044, .0023, .0052);
    vec3 glow = vec3(.0081, .035, .054);
    return black + glow * high * down;
}
vec3 seaRadiance(vec3 ray, float d) {
    return oceanColour(ray) * (1. - exp(-.093 * d)) * .69;
}
vec3 cameraRay(vec2 uv) {
    vec2 p = (uv - .5) * vec2(1.77777778, -1.);
    return normalize(u.fw.xyz * u.cam.w + u.right.xyz * p.x + u.up.xyz * p.y);
}
