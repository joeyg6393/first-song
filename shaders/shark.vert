void main() {
    int id = mesh.z;
    vec2 uv = meshUV(gl_VertexID);
    float s = uv.x, a = uv.y;
    const float du = .00028, dv = .003;
    vec3 p = local(s, a, id);
    vec3 w = world(p);
    vec3 dx = world(local(min(1., s + du), a, id)) - world(local(max(0., s - du), a, id));
    vec3 dy = world(local(s, a + dv, id)) - world(local(s, a - dv, id));
    vec3 n = normalize(cross(dx, dy) + 1.e-12);
    if (id == 0 && s == 0.) n = vec3(1., 0., 0.);
    if (id == 1 || id == 3) n = -n;
    // The fin roots share the soft lighting of the adjoining flank.
    if (id >= 1 && id <= 6) {
        vec3 flankNormal = normalize(vec3(0., p.y, p.z));
        flankNormal = normalize(world(p + .01 * flankNormal) - w);
        float root = .84 * (1. - S(.16, .69, s)) * S(-.20, .70, dot(n, flankNormal));
        n = normalize(mix(n, flankNormal, root));
    }
    // The lobes merge into the rounded peduncle over the shared cross section.
    if (id == 7 || (id == 0 && p.x < -2.)) {
        vec3 radial = normalize(vec3(0., p.y - .03, p.z) + 1.e-9);
        vec3 root = normalize(world(p + .01 * radial) - w);
        float share = bell((p.x + 2.29) * 6.) * bell((p.y - .03) * 8.);
        n = normalize(mix(n, root, .88 * share * S(-.1, .55, dot(n, root))));
    }
    submit(Animal(project(w), w, n, uv, p, id));
}
