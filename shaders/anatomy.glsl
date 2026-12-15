// Coordinates along the body run from the snout to the caudal peduncle.
#define EYE_AXIAL .114
#define EYE_ANGLE -.265
#define COPEPOD 8
const vec2 eyeRadius = vec2(.036, .025);

float flank(float angle) { return asin(clamp(sin(angle), -1., 1.)); }
vec2 eyeUV(float s, float angle) {
    return vec2(5. * (EYE_AXIAL - s), .31 * (flank(angle) - EYE_ANGLE));
}
// The lip turns under the jaw as it approaches the midline.
float mouth(float s, float th) {
    float along = sat((th + PI * .5) / .99);
    float line = .090 + .062 * pow(along, 4.4);
    return bell((s - line) * 222.) * (1. - S(-.89, -.56, th));
}
float naris(float s, float th) {
    float x = (s - .038) * 112.;
    return bell(x) * bell((th + .72 + .055 * x + .024 * x * x) * 27.);
}
float gillDetail() {
    return 1. - S(2., 4.6, distance(u.cam.xyz, vec3(1.32, -.15, .46)));
}
float gills(float s, float th) {
    const vec3 cuts[5] = vec3[](
        vec3(.222, .337, .148), vec3(.239, .322, .177), vec3(.254, .318, .212),
        vec3(.270, .345, .198), vec3(.283, .381, .169));
    float cut = 0.;
    for (int i = 0; i < 5; i++) {
        vec3 g = cuts[i];
        float v = (th + g.y) / g.z;
        float line = g.x + .003 * v + .005 * v * v + .0009 * sin(3. * v + float(i));
        cut = max(cut, (1. - S(.28, 1., abs(v))) * bell((s - line) * 357.));
    }
    return cut;
}
