in vec2 origin;
out vec4 color;
void main() {
    vec2 dx = dFdx(origin), dy = dFdy(origin);
    float area = abs(dx.x * dy.y - dx.y * dy.x);
    color = vec4(min(9., area * 5138. * pow(FLUX_SIZE / 1792., 2.)), 0, 0, 0);
}
