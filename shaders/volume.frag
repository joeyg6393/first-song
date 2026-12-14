in vec2 screen;
out vec4 color;
vec4 volume() {
    vec3 ray = cameraRay(screen);
    vec3 start = u.cam.xyz;
    float z = u.sky.y - start.y;
    float reach = min(22., z / max(.025, ray.y));
    vec3 s = lightspace(start) * vec3(.5, -.5, 1) + vec3(.5, .5, 0);
    vec3 d = (lightspace(start + ray * reach) - lightspace(start)) * vec3(.5, -.5, 1);
    vec2 q0 = .5 + .04 * (start.xz - start.y * u.light.xz);
    vec2 flow = start.xz - start.y * u.light.xz + vec2(.98 * T, 0.);
    vec2 delta = reach * (ray.xz - ray.y * u.light.xz);
    vec2 du = .04 * reach * (ray.xz - ray.y * u.light.xz);
    float fog = 0., occ = 0., weight = 0., shaft = 0.;
    const int n = VOLUME_STEPS;
    for (int i = 0; i < n; i++) {
        float r = (float(i) + .5) / float(n);
        vec3 p = s + r * d;
        float v = vis(p);
        vec2 q = q0 + r * du;
        float edge = 1. - S(.39, .475, max(abs(q.x - .5), abs(q.y - .5)));
        float w = exp(-r * reach * .072);
        float direct = texture(flux, q).x;
        vec2 g = flow + delta * r;
        vec4 ph = vec4(dot(g, vec2(.913, 1.632)), dot(g, vec2(1.981, -.73)), dot(g, vec2(.491, -1.114)),
                       dot(g, vec2(2.562, 2.04))) -
                  T * vec4(1.08, 1.32, .51, 1.635);
        vec4 si = sin(ph);
        vec4 cu = cos(ph.zwxy + si.wyxz * .68);
        float focus = dot(cu, vec4(.146, .242, .133, .146)) + .261 * si.x;
        float caustic = .34 * focus + .756 * pow(sat(.53 + .51 * focus), 4.);
        shaft += (caustic - .078) * v * w;
        fog += w * v * edge * (min(3.5, direct) - .93);
        occ += w * (1. - v);
        weight += w;
    }
    return vec4(fog / weight, occ / weight, shaft / weight, 0);
}
void main() { color = volume(); }
