in vec2 screen;
out vec4 color;

void main() {
    vec3 ray = cameraRay(screen);
    vec3 start = u.cam.xyz;
    float reach = mix(10., 18., S(-.4, .6, ray.y));
    vec3 a = lightspace(start) * vec3(.5, -.5, 1.) + vec3(.5, .5, 0.);
    vec3 b = (lightspace(start + ray * reach) - lightspace(start)) * vec3(.5, -.5, 1.);
    float column = 0., weight = 0.;
    for (int i = 0; i < VOLUME_STEPS; i++) {
        float t = (float(i) + .5) / float(VOLUME_STEPS);
        vec3 p = start + ray * (t * reach);
        vec2 q = p.xz - p.y * u.light.xz;
        float curtain = .56 + .44 * sin(dot(q, vec2(1.31, -.54)) + .12 * T + .42 * sin(q.y * .7));
        float banks = .44 + .56 * sin(dot(q, vec2(.66, .72)) - .069 * T);
        float light = .37 + .45 * sq(curtain) + .18 * sq(banks);
        float density = exp(-t * reach * .089) * mix(.62, 1., S(-4., 3., p.y));
        column += density * light * mix(.32, 1., vis(a + b * t));
        weight += density;
    }
    color = vec4(column / weight, 0., 0., 0.);
}
