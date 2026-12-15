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
    // The fin roots share the soft lighting of the adjoining flank.
    if (id >= 1 && id <= 6) {
        vec3 flankNormal = normalize(vec3(0., p.y * 1.3, p.z));
        flankNormal = normalize(world(p + .01 * flankNormal) - w);
        if (dot(n, flankNormal) < 0.) n = -n;
        n = normalize(mix(n, flankNormal, .72 * (1. - S(.02, .37, s))));
    }
    submit(Animal(project(w), w, n, uv, p, id));
}
