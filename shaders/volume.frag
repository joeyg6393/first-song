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
        // Surface illumination projected down through a moving wave field.
        vec2 drift = vec2(-.12, .067) * T;
        float broad = noise(q * .59 + drift);
        float shafts = broad * noise(q * 2.34 + drift + broad);
        float depth = t * reach;
        float density = (.43 * exp(-depth * .23) + .57 * bell((depth - 5.0) * .58)) *
                        mix(.32, 1., S(-3., 2., p.y));
        column += density * shafts * mix(.28, 1., vis(a + b * t));
        weight += density;
    }
    // A distant sheet of fine rays diverges below the surface.
    vec2 view = (screen - .5) * vec2(1.778, -1.) / u.cam.w;
    float lane = (view.x + .46 + .046 * start.x) / (1.78 - view.y);
    vec2 wave = vec2(lane * 19. + 4.37 * u.frame.w, T * .082);
    float bands = noise(wave) * (.24 + .76 * noise(wave * 2.71 + 5.));
    float rays = bands * (.53 + .47 * noise(wave * vec2(7.1, 1.6)));
    color = vec4(column / max(weight, .001), rays, 0., 0.);
}
