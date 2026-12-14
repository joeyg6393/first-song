Wh whaleV(int vi) {
    int id = mesh.z;
    int row = mesh.y + 1;
    float x = float(vi / row) / float(mesh.x);
    float a = (float(vi % row) / float(mesh.y) - .5) * TAU;
    float du = .0006, dv = .005;
    if (id == 0) {
        if (T >= 4.91666 && T < 12.5) {
            float q = a / TAU + .5;
            x = x < .252 ? .24 * pow(x / .252, 1.68)
                         : (x < .565 ? .24 + .032 * (x - .252) / .313 : .272 + .728 * (x - .565) / .435);
            a = q < .26 ? mix(-PI, -.397, q / .26)
                        : (q < .646 ? mix(-.397, -.054, (q - .26) / .386)
                                    : mix(-.054, PI, (q - .646) / .354));
            if (x > .231 && x < .281 && a > -.432 && a < -.028) {
                du = .000061;
                dv = .00069;
            }
        } else
            x = x * x * (2. - x);
    }
    vec3 p = local(x, a, id);
    vec3 W = world(p);
    vec3 X = flex(local(min(1., x + du), a, id)) - flex(local(max(0., x - du), a, id));
    vec3 Y = flex(local(x, a + dv, id)) - flex(local(x, a - dv, id));
    vec3 N = orient(normalize(cross(X, Y) + 1.e-10));
    return Wh(project(W), W, N, vec2(x, a), p, id);
}
void main() { submit(whaleV(gl_VertexID)); }
