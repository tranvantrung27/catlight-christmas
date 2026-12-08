export const roomReveal = `
const vec2 BURST = vec2(.235,.464);
const vec2 WINDOW_MARK = vec2(-.481,.792);
const vec2 TREE_MARK = vec2(.474,.710);
const vec2 GIFT_MARK = vec2(.719,-.639);
const vec2 LEFT_GIFT_MARK = vec2(-.688,-.666);

vec2 flight(vec2 start, vec2 bend, vec2 end, float t){
  return mix(mix(start,bend,t),mix(bend,end,t),t);
}
void traceLight(vec2 p,vec2 start,vec2 bend,vec2 end,float phase,float power,vec3 tint,
                inout vec3 rgb,inout float emit){
  if(power<=.001) return;
  vec2 point=flight(start,bend,end,phase);
  if(length(p-point)>.41) return;
  vec2 p1=flight(start,bend,end,max(0.,phase-.08));
  vec2 p2=flight(start,bend,end,max(0.,phase-.19));
  vec2 p3=flight(start,bend,end,max(0.,phase-.31));
  float trail=line(stroke(p,point,p1),.007);
  trail=max(trail,.62*line(stroke(p,p1,p2),.005));
  trail=max(trail,.29*line(stroke(p,p2,p3),.003));
  vec2 offset=p-point;
  float glow=halo(offset,.024);
  float pin=ink(star(offset,.021));
  rgb+=power*(tint*(trail*.66+glow*.24)+vec3(.94,.96,1.)*pin*.82);
  emit+=power*(trail*.51+glow*.76);
}
float branchPower(float progress,float inkAmount){
  return smoothstep(0.,.075,progress)*(1.-smoothstep(0.,.15,inkAmount));
}
void revealLight(vec2 p,vec2 ear,inout vec3 rgb,inout float emit){
  if(uTime<3.12 || uBurstAge>3.1) return;
  if(uBurstAge<0.){
    float strength=smoothstep(3.12,3.45,uTime)*(.86+.14*sin(uTime*5.));
    traceLight(p,ear,ear+vec2(.42,-.25),BURST,uLift,strength,ICE,rgb,emit);
    return;
  }
  if(uWindow>.5) traceLight(p,BURST,vec2(-.12,1.04),WINDOW_MARK,uWindowFlight,branchPower(uWindowFlight,uWindowInk),ICE,rgb,emit);
  if(uTree>.5) traceLight(p,BURST,vec2(.59,.91),TREE_MARK,uTreeFlight,branchPower(uTreeFlight,uTreeInk),GOLD,rgb,emit);
  if(uGifts>.5){
    float energy=branchPower(uGiftFlight,uGiftInk);
    traceLight(p,BURST,vec2(.91,.07),GIFT_MARK,uGiftFlight,energy,vec3(1.,.53,.30),rgb,emit);
    traceLight(p,BURST,vec2(-1.02,.43),LEFT_GIFT_MARK,uGiftFlight,energy*.85,vec3(.91,.58,.83),rgb,emit);
  }
  if(uBurstAge<1.18 && length(p-BURST)<.78){
    float age=uBurstAge;
    float lifetime=1.-smoothstep(.30,1.18,age);
    float flash=halo(p-BURST,mix(.028,.083,smoothstep(0.,.3,age)))*exp(-age*9.5);
    rgb+=vec3(.94,.82,.57)*flash*.74;
    emit+=flash*.73;
    for(int i=0;i<24;i++){
      float id=float(i);
      float seed=hash(vec2(id,6.));
      float angle=id*2.39996;
      vec2 ray=vec2(cos(angle),sin(angle));
      float speed=.19+seed*.78;
      vec2 tip=BURST+ray*speed*age*exp(-age*.62)-vec2(0.,age*age*.12);
      float splash=line(stroke(p,tip,tip-ray*speed*(.018+.078*exp(-age*2.))),.004+seed*.004);
      vec3 tint=mix(ICE,GOLD,seed);
      rgb+=tint*splash*lifetime*(.69+seed*.25);
      emit+=splash*lifetime*.43;
    }
  }
}
`;
