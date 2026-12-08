export const particleField = `
vec3 flakes(vec2 p, float time, vec2 density, float seed, vec3 tint) {
  vec2 stable = p * density + vec2(0.,time);
  vec2 cell = floor(stable);
  float phase = hash(cell+seed);
  vec2 center = vec2(.18,.18) + .64*vec2(hash(cell+seed+4.),hash(cell-seed));
  center.x += .12*sin(time*.8+phase*TAU);
  vec2 q = (fract(stable)-center)/density;
  float point = (1.-smoothstep(.002,.012,length(q))) * smoothstep(.51,.94,phase);
  return tint * point * (.65+.35*sin(time+phase*TAU));
}
`;
