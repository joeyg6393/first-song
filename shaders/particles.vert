out vec2 pointUV;
out vec3 scattering;

void main() {
    int i = gl_VertexID, id = gl_InstanceID;
    vec2 uv = vec2(i & 1, i >> 1) * 2. - 1.;
    vec4 a = dice(uint(id + 1)), b = dice(uint(id + 33333));
    vec3 p = (a.xyz - .5) * vec3(24., 15., 23.) + vec3(0., 0., 2.4);
    p += vec3(-.19 * T, -.035 * T + .045 * sin(b.y * TAU + T * .38), .031 * T);
    p.x = mod(p.x + 12., 24.) - 12.;
    vec4 clip = project(p);
    float d = length(p - u.cam.xyz);
    float flake = pow(a.w, 6.);
    float size = (.0019 + .013 * flake) * u.cam.w / max(d, .05);
    float defocus = min(.023, .006 * abs(1. / max(.10, d) - 1. / u.bg.z));
    float width = max(.96 / u.frame.y, size + defocus);
    clip.xy += uv * width * vec2(1.125, 2.) * clip.w;
    vec3 c = mix(vec3(.21, .47, .52), vec3(.48, .63, .62), flake) *
             (.22 + .31 * pow(b.y, 4.)) * exp(-.127 * d) * sq(size / width) *
             S(.13, .85, d) * (.76 + .24 * sin(b.x * 32. + T * .29));
    gl_Position = clipSpace(clip);
    pointUV = rot(uv, b.z * TAU + .10 * T) * vec2(1., 1. + .8 * b.w);
    scattering = c;
}
