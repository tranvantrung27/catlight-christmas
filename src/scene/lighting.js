export const lighting = `
vec3 lampColor(float n) {
  if(n < 1.) return vec3(1.,.24,.25);
  if(n < 2.) return vec3(1.,.74,.28);
  if(n < 3.) return vec3(.32,1.,.67);
  if(n < 4.) return vec3(.31,.69,1.);
  return vec3(.88,.52,1.);
}
void shine(inout vec3 rgb, inout float emit, vec2 delta, vec3 tint, float power, float size) {
  float glow = halo(delta,size*2.6)*power;
  float core = ink(oval(delta,vec2(size*.70,size)))*power;
  rgb += tint*(.19*glow+.76*core) + vec3(.22)*core;
  emit += (.61*glow + .44*core)*max(max(tint.r,tint.g),tint.b);
}
void stringLights(vec2 p, inout vec3 rgb, inout float emit) {
  for(int i=0;i<3;i++){
    float row = float(i);
    float width = .255 + row*.041;
    float middle = -.284 - row*.168;
    float x = (p.x+.19)/width;
    if(abs(x)>1.14 || abs(p.y-middle)> .16) continue;
    float wireY = middle + .073*x*x - .046*x;
    float progress = smoothstep(6.+row*.89, 8.3+row*.8, uTime+1.15*(x+1.)*.5);
    rgb += vec3(.13,.23,.165)*line(abs(p.y-wireY),.002)*step(abs(x),1.)*smoothstep(4.9,5.7,uTime);
    float count = 5.+row;
    float slot = floor((x+1.)*.5*count);
    float bx = ((slot+.5)/count)*2.-1.;
    vec2 bulb = vec2((x-bx)*width,p.y-(middle+.073*bx*bx-.046*bx)+.012);
    vec3 tint = lampColor(mod(slot+row*2.,5.));
    if(abs(bx)<1.) {
      float intensity = (.82+.18*sin(uTime*2.6+slot*1.8+row))*progress;
      rgb += tint*halo(bulb,.061)*intensity*.28;
      shine(rgb,emit,bulb,tint,intensity,.017);
    }
  }
}
`;
