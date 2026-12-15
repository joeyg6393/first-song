void main() {
    vec2 uv = meshUV(gl_VertexID);
    vec3 p = local(uv.x, uv.y, mesh.z);
    gl_Position = clipSpace(vec4(lightspace(world(p)), 1.));
}
