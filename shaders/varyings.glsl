struct Animal {
    vec4 clip;
    vec3 p;
    vec3 n;
    vec2 uv;
    vec3 local;
    int id;
};
#ifdef VERTEX
#define FLOW out
#else
#define FLOW in
#endif
FLOW vec3 posWorld;
FLOW vec3 normalWorldV;
FLOW vec2 skinUV;
FLOW vec3 original;
flat FLOW int part;
#ifdef VERTEX
void submit(Animal v) {
    gl_Position = clipSpace(v.clip);
    posWorld = v.p;
    normalWorldV = v.n;
    skinUV = v.uv;
    original = v.local;
    part = v.id;
}
#endif
