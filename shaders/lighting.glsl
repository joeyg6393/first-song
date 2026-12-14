uniform sampler2DShadow shadow;
uniform sampler2D flux;
float shade(vec3 p) {
    vec3 s = lightspace(p);
    return texture(shadow, vec3(s.xy * vec2(.5, -.5) + .5, s.z - .00039));
}
float cover(vec3 p) {
    vec3 s = lightspace(p);
    float h = 0.;
    for (int i = 0; i < 12; i++) {
        vec2 d = prop(float(i) * 2.39996) * sqrt(float(i)) * .00048;
        h += texture(shadow, vec3(s.xy * vec2(.5, -.5) + .5 + d, s.z - .00092));
    }
    return h / 12.;
}
float lightFlux(vec3 p) {
    vec2 uv = .5 + (p.xz - u.light.xz * p.y) * .04;
    float a = texture(flux, uv).x;
    a += texture(flux, uv + vec2(.0012, .0006)).x + texture(flux, uv - vec2(.0012, .0006)).x;
    a += texture(flux, uv + vec2(-.0006, .0012)).x + texture(flux, uv - vec2(-.0006, .0012)).x;
    return mix(1., a * .2, 1. - S(.38, .47, max(abs(uv.x - .5), abs(uv.y - .5))));
}
vec3 transmission(float distance) { return exp(-vec3(.158, .062, .048) * distance); }
// Water-column light. Shadows are evaluated in light space along each view ray.
// Smooth irradiance fields keep the open sea free of grain and projected noise.
vec3 oceanColour(vec3 ray, float depth) {
    vec3 sun = normalize(u.light.xyz);
    float cs = sat(dot(ray, sun));
    float horizon = sat(.51 + .49 * ray.y);
    vec3 lo = vec3(.00056, .0059, .0141);
    vec3 hi = vec3(.0088, .128, .231);
    vec3 water = mix(lo, hi, pow(horizon, 3.27)) * exp(-.068 * (depth - 5.));
    float forward = .0064 / (1.028 - cs) + .0011 / (1.003 - cs);
    return water * (1. + .86 * cs) + vec3(.129, .71, .83) * forward * exp(-.066 * depth);
}
float vis(vec3 x) {
    float v = texture(shadow, vec3(x.xy, x.z - .00053));
    return mix(1., v, 1. - S(.457, .499, max(abs(x.x - .5), abs(x.y - .5))));
}
vec3 seaRadiance(vec3 ray, float tMax, vec3 start) {
    float z = u.sky.y - start.y;
    vec3 sky = oceanColour(ray, z);
    vec3 s = lightspace(start) * vec3(.5, -.5, 1) + vec3(.5, .5, 0);
    vec3 d = (lightspace(start + ray * tMax) - lightspace(start)) * vec3(.5, -.5, 1);
    float v = 0.;
    for (int j = 0; j < 32; j++)
        v += vis(s + d * ((float(j) + .5 + 2. * u.right.w * .9) / 32.));
    return sky * (1. - exp(-vec3(.065, .061, .055) * tMax)) * (.27 + .73 * pow(sat(v / 32.), 1.18)) *
           u.sky.w;
}
vec3 cameraRay(vec2 uv) {
    vec2 p = (uv - .5) * vec2(1.77777778, -1.) - vec2(u.right.w, u.up.w) / u.frame.y;
    return normalize(u.fw.xyz * u.cam.w + u.right.xyz * p.x + u.up.xyz * p.y);
}
