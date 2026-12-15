out float blur;
out vec2 pointUV;
out vec3 scattering;

void main() {
    int i = gl_VertexID, id = gl_InstanceID;
    vec2 uv = vec2(i & 1, i >> 1) * 2. - 1.;
    vec4 a = dice(uint(id + 1)), b = dice(uint(id + 61531));
    vec3 field = vec3(25., 14., 24.);
    vec3 drift = vec3(-.293 * T + .074 * sin(b.x * TAU + T * .31),
                      -(.038 + .024 * b.w) * T,
                      .038 * T + .10 * sin(b.y * TAU + T * .23));
    vec3 p = mod(a.xyz * field + drift, field) - field * .5 + vec3(0., 0., 2.4);
    vec4 clip = project(p);
    float d = length(p - u.cam.xyz);
    float flake = pow(a.w, 8.);
    float size = (.0032 + .017 * flake) * u.cam.w / max(d, .05);
    float defocus = min(.045, .015 * abs(1. / max(.10, d) - 1. / u.bg.z));
    float width = max(1.05 / u.frame.y, size + defocus);
    clip.xy += uv * width * vec2(1.125, 2.) * clip.w;
    vec3 c = mix(vec3(.23, .44, .51), vec3(.38, .54, .59), flake) *
             (.47 + .81 * pow(b.y, 4.)) * exp(-.135 * d) * pow(size / width, 1.65) *
             S(.11, .48, d) * (.78 + .22 * sin(b.x * 32. + T * .29));
    blur = 1. - S(.46, 2.4, d);
    c *= (.19 + 1.29 * noise((p.xy + p.z * .39) * .64)) * (1. - .42 * blur);
    gl_Position = clipSpace(clip);
    pointUV = rot(uv, b.z * TAU + .10 * T) * vec2(1., 1. + .84 * b.w * (1. - blur));
    scattering = c;
}
