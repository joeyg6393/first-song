in vec2 screen;
out vec4 color;

void main() {
    vec3 ray = cameraRay(screen);
    vec3 start = u.cam.xyz;
    vec3 lightDir = normalize(u.light.xyz);
    float reach = mix(8., 19., S(-.30, .40, ray.y));
    vec3 a = lightspace(start) * vec3(.5, -.5, 1.) + vec3(.5, .5, 0.);
    vec3 b = (lightspace(start + ray * reach) - lightspace(start)) * vec3(.5, -.5, 1.);
    float column = 0., weight = 0.;
    for (int i = 0; i < VOLUME_STEPS; i++) {
        float t = (float(i) + .5) / float(VOLUME_STEPS);
        vec3 p = start + ray * (t * reach);
        vec2 q = p.xz - p.y * lightDir.xz / lightDir.y;
        float lanes = .5 + .5 * cos(dot(q, vec2(2.16, -.67)) + .28 * sin(q.y * .34 + .096 * T));
        float veil = .5 + .5 * cos(dot(q, vec2(1.41, .58)) - .063 * T);
        float shafts = .80 * sq(sq(lanes)) + .20 * sq(veil);
        float depth = t * reach;
        float density = (.43 * exp(-depth * .23) + .57 * bell((depth - 5.0) * .58)) *
                        mix(.32, 1., S(-3., 2., p.y));
        column += density * shafts * mix(.28, 1., vis(a + b * t));
        weight += density;
    }
    color = vec4(column / weight, 0., 0., 0.);
}
