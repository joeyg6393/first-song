in vec2 screen;
out vec4 color;
uniform sampler2D s;
void main() {
    vec2 p = screen;
    vec2 d = .78 / vec2(textureSize(s, 0));
    color = .25 * (texture(s, p + d) + texture(s, p - d) + texture(s, p + vec2(d.x, -d.y)) +
                   texture(s, p + vec2(-d.x, d.y)));
}
