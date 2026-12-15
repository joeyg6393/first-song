in vec2 screen;
out vec4 color;
uniform sampler2D column;

void main() {
    vec3 ray = cameraRay(screen);
    vec2 haze = texture(column, screen).rg;
    float overhead = pow(1. - screen.y, 1.55);
    vec3 water = oceanColour(ray);
    float shallow = u.frame.w == 6. ? .29 : 1.;
    float dust = fb(ray.xy * 4. + .033 * u.cam.xy + .012 * T);
    water *= .71 + .52 * dust;
    water += vec3(.011, .064, .091) * overhead * haze.x;
    water += vec3(.008, .047, .074) * haze.y * shallow * overhead;
    water *= .76 + .24 * shallow;
    color = vec4(water, abs(u.extra.x / u.bg.z));
}
