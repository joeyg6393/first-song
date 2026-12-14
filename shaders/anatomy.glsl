// Landmarks shared by the displaced mesh and its material.
float arc(float x) { return .091 - .481 * S(-.016, .205, x) + .061 * S(.19, .24, x); }
vec2 socket(float x, float a) { return vec2((.256 - x) * 11.55, (a + .226) * 1.11); }
float groove(float x, float a) {
    float den = 1. - .68 * exp(-x * 57.);
    return (a + .23 - .118 * sin(9. * x) + .055 * x + .009 * sin(13. * x + 6. * a) +
            .004 * sin(a * 18. + x * 39.)) *
           11.73 * den;
}
float beadrow(float x, float y, float seed, float count, float radius, float gate) {
    float c = x * count;
    float i = floor(c);
    vec2 d = vec2((fract(c) - .32 - .31 * hash(vec2(i, seed))) * (11.55 / count),
                  y + radius * (hash(vec2(i, seed + 1.)) - .5));
    float h = radius * (.52 + .62 * hash(vec2(i, seed + 2.)));
    return gate * h * (.37 * exp(-dot(d, d) / sq(h * 1.07)) + .41 * exp(-dot(d, d) / sq(h * .55)));
}
float nodules(float x, float a) {
    float l = a - arc(x);
    float outer = 1. - S(.18, .237, x);
    float n = beadrow(x, l - .18, 2.4, 56., .084, outer);
    n += beadrow(x, l + .195, 31., 85., .075, 1. - S(.079, .174, x));
    n += beadrow(x, a - 1.54, 53., 51., .085, 1. - S(.145, .23, x));
    n += beadrow(x, a - .896, 13., 42., .072, 1. - S(.083, .18, x));
    n += beadrow(x, a + .81, 61., 72., .052, 1. - S(.029, .062, x));
    return n * S(.0001, .007, x);
}
float ventDetail(float x, float th) {
    vec2 q = vec2((x - .216) * 11.55, (1.5708 - th) * 1.148);
    q.x -= .028;
    q.y -= .112 + .247 * q.x + .031 * bell((q.x + .023) * 9.);
    return length(q * vec2(5.21, 39.));
}
// Both lids slide across the anterior globe. Positive edge distances are skin.
#define ORBIT vec2(2.8432, -.182)
#define ER .084
float blink() { return S(9.982, 10.177, T) * (1. - S(10.215, 10.603, T)); }
vec2 eyelids(vec2 r) {
    float closed = blink();
    float x = r.x / .059;
    float curve = pow(sat(1. - x * x), .503);
    float corner = abs(r.x) - .059;
    float mid = -.13 * r.x - .0015 * x * x + .0009 * sin(3.51 * x + .67);
    mid += .00031 * sin(r.x * 172. + 1.4) + .00023 * sin(r.x * 336.) + .00012 * cos(r.x * 754.);
    float tuck = -.0086 * curve + .0027 * curve * x;
    float aperture = .987 - .061 * bell((T - 9.56) * 3.) + .055 * bell((T - 10.61) * 6.) -
                     .12 * S(11.55, 12.54, T) + .018 * sin(3.1 * T);
    float above =
        curve * (.0306 + .0013 * x - .0013 * sin(3.12 * x - .4) + .00026 * sin(12. * x + .7)) * aperture;
    float below =
        curve * (.0276 + .0021 * x + .0021 * sin(x * 5.1 + .53) - .00052 * sin(11. * x + .1)) * aperture;
    float hi = mid + mix(above, tuck - .0012, closed);
    float lo = mid + mix(-below, tuck + .0012, closed);
    vec2 folds = vec2(r.y - hi, lo - r.y);
    return max(folds, corner);
}
vec3 orient(vec3 p) {
    p.yz = rot(p.yz, u.anim.z);
    p.xy = rot(p.xy, u.anim.x);
    p.xz = rot(p.xz, u.anim.y);
    return p;
}
