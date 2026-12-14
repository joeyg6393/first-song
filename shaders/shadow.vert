void main() {
    int vi = gl_VertexID;
    int id = mesh.z;
    int row = mesh.y + 1;
    float x = float(vi / row) / float(mesh.x);
    float a = (float(vi % row) / float(mesh.y) - .5) * TAU;
    if (id == 0)
        x = x * x * (2. - x);
    vec3 p = local(x, a, id);
    gl_Position = clipSpace(vec4(lightspace(world(p)), 1.));
}
