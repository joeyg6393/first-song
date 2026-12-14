in vec2 screen;
out vec4 color;
uniform sampler2D column;
vec3 lidOfSea(vec3 rd) {
    vec3 L = normalize(u.light.xyz);
    float z = u.sky.y - u.cam.y;
    float d = z / max(.21, rd.y);
    vec2 origin = u.cam.xz + vec2(T * .977, 0.);
    vec2 world = origin + rd.xz * d;
    vec3 w0 = glassWave(world, T * .714);
    d = (z + w0.x) / max(.21, rd.y);
    vec3 wave = glassWave(origin + rd.xz * d, T * .714);
    vec2 slope = wave.yz;
    vec2 q = origin + rd.xz * d;
    vec3 crossSea = glassWave(q * 2.788 + vec2(18.521, 32.53) + wave.x * .295, T * 1.313);
    vec3 breeze = glassWave(q * 6.062 + vec2(-7.21, 4.22), T * 1.97);
    vec2 small = .55 * crossSea.yz + .31 * breeze.yz;
    slope = (slope + small) * 1.182;
    float nearSun = bell(distance(rd, L) * 3.55);
    slope *= 1. + .317 * nearSun;
    vec3 normal = normalize(vec3(-slope.x, 1, -slope.y));
    float noV = dot(normal, rd);
    float a = distance(rd, L);
    vec3 airL = refract(L, vec3(0, -1, 0), 1.333);
    vec3 dirToSun = -refract(-airL, normal, .75018);
    float bend = distance(rd, dirToSun);
    vec2 bias = vec2(dot(normalize(vec3(-L.z, 0., L.x)), rd - dirToSun),
                     dot(normalize(cross(L, vec3(-L.z, 0., L.x))), rd - dirToSun));
    float shimmer = length(bias * vec2(.86, 1.76));

    float window = S(.46, .87, rd.y);
    float fresnel = S(.557, .801, noV);
    float edge = mix(window, fresnel, .198);
    vec3 trans = exp(-vec3(.132, .073, .061) * d);
    vec3 skylight = vec3(.242, .462, .574) * (.42 + .58 * edge);
    vec3 water = mix(vec3(.003, .029, .054), skylight, edge);
    float grazing = S(.34, .71, .47 * noV + .53 * rd.y);
    water += vec3(.042, .092, .109) * grazing * (1. - edge);
    // Thin highlight at the critical angle. Long crests lean over one another.
    float ca = bell((noV - .698) * 36.);
    float rim = ca * (.4 + .6 * S(-.018, .047, dot(small, vec2(.19, .984))));
    water += vec3(.041, .074, .094) * rim * S(.462, .73, rd.y);
    water *= 1. + .041 * sin(11. * slope.y + 4. * slope.x);
    vec3 subsun = vec3(.56, .924, 1.) * (.0049 / (a * a + .014) + .186 * bell(a * 3.66));
    // Separate the soft halo from the bright moving facets nearest the sun.
    vec2 ripple = vec2(0.);
    if (a < .39) {
        ripple = glassWave(16.3 * q + vec2(3.498, -.723), T * 3.33).yz;
        ripple += .36 * glassWave(37.976 * q + vec2(11.2, -.19), T * 4.259).yz;
        ripple *= 1. - S(.245, .39, a);
    }
    float streak = length(vec2(1.12, .85) * (bias + small * .32 + ripple * .102));
    float wash = .0061 / (.003 + sq(a)) + .0045 / (.0024 + sq(bend));
    float glints = 9.3 * bell(shimmer * 71.) + 19.2 * bell(streak * 72.) + 13.4 * bell(a * 46.);
    vec3 solar = vec3(1., .974, .864) * (wash + glints);
    solar += vec3(.35, .74, .965) * .132 * bell(bend * 3.78);

    return trans * (water + subsun + solar * edge) * S(.18, .531, rd.y);
}
vec4 sky() {
    if (abs(screen.y - .5) > .45)
        return vec4(0.);
    vec3 rd = cameraRay(screen);
    float z = u.sky.y - u.cam.y;
    vec3 c = oceanColour(rd, z);
    vec3 moment = vec3(0);
    vec2 px = 1. / vec2(textureSize(column, 0));
    for (int j = 0; j < 12; j++) {
        vec2 d = prop(float(j) * 2.39996) * sqrt(float(j)) * px * .902;
        moment += texture(column, screen + d).rgb;
    }
    moment /= 12.;
    float edge = S(.21, .99, dot(normalize(u.light.xyz), rd));
    float beams = 1. - 1.18 * moment.y + (.108 + .40 * edge) * moment.x + (.86 + .24 * edge) * moment.z;
    c *= max(.061, beams);
    if (rd.y > .18)
        c += lidOfSea(rd) * clamp(.64 + .36 * beams, .623, 1.227);
    return vec4(c, abs(u.extra.x / u.bg.z));
}
void main() { color = sky(); }
