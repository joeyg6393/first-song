out vec2 pointUV;
out vec3 scattering;
void main() {
    int i = gl_VertexID, id = gl_InstanceID;
    vec2 uv = vec2(i & 1, i >> 1) * 2. - 1.;
    vec4 a = dice(uint(id + 1)), b = dice(uint(id + 33333));
    vec3 p = (a.xyz - .5) * vec3(29., 21., 22.) + vec3(1., 0., 5.4);
    p += vec3(.046 * T, .09 * sin(b.y * TAU + T * .65), .22 * cos(a.y + T * .41));
    p.x -= T * .92;
    p.x = fract(p.x / 29. + .5) * 29. - 14.5;
    vec4 clip = project(p);
    float d = length(p - u.cam.xyz);
    float size = (.00129 + .00437 * a.w * a.w) * u.cam.w / max(d, .01);
    float defocus = min(.018, .007 * abs(1. / max(.1, d) - 1. / u.bg.z));
    float width = max(.91 / u.frame.y, size + defocus);
    clip.xy += uv * width * vec2(1.125, 2.) * clip.w;
    vec3 c = vec3(.41, .85, .946) * (.056 + .258 * pow(b.y, 5.)) * exp(-.099 * d) * sq(size / width) *
             S(.14, 1., d) * (.68 + .29 * sin(b.x * 33. + T * 1.31));
    gl_Position = clipSpace(clip);
    pointUV = uv;
    scattering = c;
}
