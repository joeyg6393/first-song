in vec2 screen;
out vec4 color;
uniform sampler2D column;

void main() {
    vec3 ray = cameraRay(screen);
    float haze = texture(column, screen).r;
    float overhead = 1. - S(.07, .80, screen.y);
    vec3 water = oceanColour(ray);
    water += vec3(.0031, .012, .018) * sq(overhead);
    water += vec3(.0041, .020, .037) * S(.04, .53, haze) * overhead;
    color = vec4(water, abs(u.extra.x / u.bg.z));
}
