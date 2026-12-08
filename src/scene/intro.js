export const opening = `
vec2 meteorPath(float t) {
  float v = 1.-t;
  return v*v*v*vec2(.76,1.35) + 3.*v*v*t*vec2(.62,.98)
       + 3.*v*t*t*vec2(.37,.53) + t*t*t*vec2(.071,.409);
}

void fallingStar(vec2 p, inout vec3 rgb, inout float emit) {
  if(uTime < .10 || uTime > 1.43) return;
  float progress = smoothstep(.10,1.10,uTime);
  float activeGlow = 1.-smoothstep(1.08,1.43,uTime);
  vec2 tip = meteorPath(progress);
  if(length(p-tip)>.57) return;
  float beam = 0.;
  vec2 previous = tip;
  for(int i=1;i<=7;i++){
    float age=float(i)/7.;
    vec2 next=meteorPath(progress-age*.27);
    beam=max(beam,line(stroke(p,previous,next),mix(.009,.002,age))*(1.-age*.91));
    previous=next;
  }
  vec2 offset=p-tip;
  float spark=ink(star(offset,.028));
  float aura=halo(offset,.030);
  rgb += activeGlow*(ICE*(beam*.82+aura*.32)+vec3(.93,.97,1.)*spark*.94);
  emit += activeGlow*(beam*.52+aura*.82);
}

float openingFill(vec2 p, float silhouette, inout vec3 rgb, inout float emit) {
  if(uTime>=6.25) return 1.;
  vec2 direction=p-vec2(-.22,-.26);
  float phase=fract((1.159-atan(direction.y,direction.x))/TAU+.008);
  float drawn=smoothstep(phase-.010,phase+.012,uTrace);
  float start=2.55+(.40-p.y)*1.25+clamp(-silhouette,0.,.3)*2.18;
  float fill=smoothstep(0.,.64,uTime-start+(noise(p*29.)-.5)*.21)*drawn;

  float edge=1.-smoothstep(.005,.020,abs(silhouette));
  float tip=exp(-abs(uTrace-phase)*57.)*step(.0,uTrace)*(1.-smoothstep(1.,1.048,uTrace));
  float frost=edge*drawn*(.41+.23*noise(p*96.));
  frost*=1.-smoothstep(3.15,5.78,uTime);
  float lead=edge*tip*(.38+.62*noise(p*118.));
  rgb+=ICE*frost+vec3(.83,.93,1.)*lead;
  emit+=frost*.44+lead*.91;
  return fill;
}
`;
