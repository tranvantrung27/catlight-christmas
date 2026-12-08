export const shapeFunctions = `
const float TAU = 6.2831853;
const vec3 GOLD = vec3(1., .65, .25);
const vec3 ICE = vec3(.48, .72, 1.);
float hash(vec2 p) {
  vec3 q = fract(p.xyx * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + 1.), f.x), f.y);
}
float oval(vec2 p, vec2 r) {
  return (length(p / r) - 1.) * min(r.x, r.y);
}
float box(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.);
}
float stroke(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / max(dot(d,d),.000001), 0., 1.));
}
float triangle(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 ab = b-a, bc = c-b, ca = a-c;
  float side = min(min(ab.x*(p-a).y-ab.y*(p-a).x, bc.x*(p-b).y-bc.y*(p-b).x), ca.x*(p-c).y-ca.y*(p-c).x);
  return min(min(stroke(p,a,b), stroke(p,b,c)), stroke(p,c,a)) * (side >= 0. ? -1. : 1.);
}
float ink(float d) { return 1. - smoothstep(-.003,.009,d); }
float line(float d, float w) { return 1. - smoothstep(w,w+.009,d); }
float halo(vec2 p, float r) { return exp(-length(p) / r); }
vec2 rotate(vec2 p, float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c,s,-s,c)*p;
}
float star(vec2 p, float r) {
  float a = atan(p.y,p.x);
  return length(p) - r * mix(.35,1.,pow(.5+.5*cos(5.*(a-1.570796)),1.6));
}
void paint(inout vec3 rgb, vec3 tint, float opacity) {
  rgb = mix(rgb, tint, clamp(opacity,0.,1.));
}
`;
