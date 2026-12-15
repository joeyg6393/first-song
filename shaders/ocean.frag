in vec2 screen;
out vec4 color;
uniform sampler2D column;

void main() {
    vec3 ray = cameraRay(screen);
    float haze = texture(column, screen).r;
    vec3 water = oceanColour(ray);
    water *= .50 + 1.02 * haze;
    float shaft = S(-.39, .47, ray.y) * (.14 + .86 * haze);
    water += vec3(.0018, .0094, .012) * shaft * shaft;
    color = vec4(water, abs(u.extra.x / u.bg.z));
}
