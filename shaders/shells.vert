vec3 normalWorldShell(vec3 n) {
    n.xy = rot(n.xy, .053 * sin(u.anim.w - .64));
    return orient(n);
}
// Each shell grows from a point on the deforming jaw. Plates have an irregular
// six-lobed wall and an inset aperture. Clusters stay attached during flexion.
Wh shellVertex(int vi, int instance) {
    int cluster = instance / 13, member = instance % 13;
    int g = cluster / 2;
    float side = (cluster % 2 == 0) ? 1. : -1.;
    vec4 seed = dice(uint(g * 4471 + 752)), r = dice(uint(instance * 313 + 413)),
         q = dice(uint(instance * 31 + 923));
    float x, l;
    float w;
    if (g < 13) {
        float cell = float(g);
        x = (cell + .32 + .31 * hash(vec2(cell, 31.))) / 85.;
        l = arc(x) - .195 - .075 * (hash(vec2(cell, 32.)) - .5);
        w = .78 - .38 * x;
    } else if (g < 20) {
        x = .008 + .069 * seed.x;
        l = arc(x) - .315 - .169 * seed.y;
        w = .56;
    } else if (g < 25) {
        float cell = float(g - 20);
        x = (cell + .32 + .31 * hash(vec2(cell, 2.4))) / 56.;
        l = arc(x) + .18 - .084 * (hash(vec2(cell, 3.4)) - .5);
        w = .52;
    } else {
        x = .005 + .044 * seed.x;
        l = -.702 - .314 * seed.y;
        w = .61;
    }
    float angle = float(member) * 2.39996 + seed.z * TAU;
    vec2 offset = prop(angle) * sqrt(float(member)) * .026 * (.82 + .3 * q.w);
    x = max(.0018, x + offset.x / 11.55);
    l += offset.y;
    float size = (.018 + .022 * pow(r.x, 2.)) * w * (.67 + .55 * seed.z);
    if (member == 0)
        size *= 1.21;
    if (g == 4 || g == 3 || g == 7 || g == 10 || g == 9 || g == 12 || g == 16 || g == 18 || g == 22 ||
        g == 23 || g == 26 || g == 27)
        size *= .052;
    if (g >= 20 && g < 25)
        size *= .48;
    if (g > 11 && g < 20)
        size *= .66;
    size *= .792;

    if (member > 4 && r.y < .71)
        size *= .13;
    if (size < .00315)
        return Wh(vec4(-3., -3., 1., 1.), vec3(0), vec3(0, 0, 1), vec2(0), vec3(0), 8);
    vec3 centre = local(x, l, 0);
    vec3 X = normalize(local(x - .00023, l, 0) - local(x + .00023, l, 0));
    vec3 tmp = local(x, l + .0025, 0) - local(x, l - .0025, 0);
    vec3 N = normalize(cross(X, tmp));
    vec3 Y = normalize(cross(N, X));
    float a = (float(vi % (mesh.y + 1)) / float(mesh.y)) * TAU + seed.w * TAU;
    int h = vi / (mesh.y + 1);
    const vec2 outline[8] = vec2[](vec2(1.12, -.59), vec2(1., .085), vec2(.879, .404), vec2(.686, .70),
                                   vec2(.53, .774), vec2(.38, .693), vec2(.281, .357), vec2(.0, .296));
    vec2 v = outline[h];
    float height = .79 + .66 * r.z;
    float ridges = .084 * cos(a * 6. + q.w) + .029 * sin(a * 12. + r.z) + .033 * cos(a * 3. - r.y);
    vec2 t = prop(a);
    vec3 B = X * t.x + Y * t.y;
    vec3 axial = N + X * (r.z - .5) * .29 + Y * (q.z - .5) * .4;
    vec3 p = centre + size * (B * v.x * (1. + ridges) +
                              axial * (v.y * height + .072 * cos(a * 6. + q.w) * v.x - .249));
    vec3 norm = normalize(B * (h > 4 ? -.7 : 1.) + N * (h < 3 ? .37 : 2.39) +
                          .38 * (X * t.y - Y * t.x) * sin(a * 6. + q.w));
    norm.z *= side;
    p.z *= side;
    vec3 pos = world(p);
    return Wh(project(pos), pos, normalWorldShell(norm), vec2(float(h), a), vec3(r.w, q.w, size), 8);
}
void main() { submit(shellVertex(gl_VertexID, gl_InstanceID)); }
