export const character = `
vec3 fur(vec2 p, float distance, float shade) {
  float fiber = noise(vec2((p.x+.1*p.y)*183.,p.y*80.));
  float curl = noise(p*vec2(51.,35.)+fiber*.6);
  float value = shade*(.79+.21*fiber+.13*curl);
  float edge = exp(-abs(distance)*94.);
  vec3 cold = vec3(.57,.67,.76);
  vec3 warm = vec3(.99,.92,.80);
  return mix(cold,warm,clamp(.50+p.x*.61+p.y*.27,0.,1.))*value+edge*vec3(.13,.16,.16);
}
float tailShape(vec2 p){
  float d = 2.;
  vec2 last = vec2(.009,-.719);
  for(int i=1;i<=12;i++){
    float s = float(i)/12.;
    float v = 1.-s;
    vec2 tip = mix(vec2(.394+uTail*.071,-.479+uTail*.043),vec2(-.305,-.657),uSleep);
    vec2 bend = mix(vec2(.57+uTail*.068,-.678),vec2(.16,-.37),uSleep);
    vec2 next = v*v*v*vec2(.009,-.719) + 3.*v*v*s*mix(vec2(.42,-.904),vec2(.38,-.78),uSleep)
              + 3.*v*s*s*bend + s*s*s*tip;
    d = min(d,stroke(p,last,next)-mix(.074,.044,s));
    last = next;
  }
  return d;
}
void paintEye(vec2 eye, float side, inout vec3 furColor) {
  float openness=clamp(1.-uBlink+side*uWakeLidBias,0.,1.);
  float proportion=eye.x/.107;
  float curve=sqrt(max(0.,1.-proportion*proportion));
  float seam=-.035+.015*proportion*proportion;
  float top=seam+(.123+.023*uEyeAlert)*openness*curve;
  float bottom=seam-.031*openness*curve;
  float aperture=max(abs(eye.x)-.107,max(eye.y-top,bottom-eye.y));
  float openingMask=ink(aperture)*smoothstep(.035,.19,openness);
  float socket=halo((eye-vec2(0.,.031))*vec2(1.,1.17),.105);
  furColor*=1.-socket*.30;
  paint(furColor,vec3(.059,.063,.074),openingMask);

  vec2 iris=eye-vec2(.012*uYaw+.035*uGazeX,.011+.032*uGazeY);
  float radius=length(iris/vec2(.080,.087));
  float angle=atan(iris.y,iris.x);
  float fibers=.69+.31*noise(vec2(angle*18.,radius*2.2));
  float lowerLight=1.-smoothstep(-.070,.027,iris.y);
  vec3 moss=mix(vec3(.081,.204,.143),vec3(.46,.94,.56),lowerLight*fibers);
  moss+=vec3(.24,.14,.025)*line(abs(radius-.86),.065)*lowerLight;
  paint(furColor,moss,openingMask*(1.-smoothstep(.89,1.04,radius)));
  float pupil=ink(oval(iris-vec2(0.,.009),vec2(.052*uPupilScale,.059)));
  paint(furColor,vec3(.031,.032,.043),pupil*openingMask);

  vec2 window=rotate(eye-vec2(-.029+side*.002,.046),.20);
  float pane=ink(oval(window,vec2(.031,.023)));
  float divider=line(abs(window.x+.004),.0015)*.30;
  float catchLight=ink(oval(eye-vec2(.042,-.007),vec2(.013,.011)));
  furColor+=vec3(.87,.94,.99)*(pane*(1.-divider)+.57*catchLight)*openingMask;
  vec2 spark=eye-vec2(.032+.018*uGazeX,.047+.014*uGazeY);
  furColor+=ICE*ink(oval(spark,vec2(.011,.009)))*uEyeAlert*openingMask*.79;
  vec3 tearTint=vec3(.49,.64,.54);
  furColor+=tearTint*line(abs(eye.y-bottom+.002),.003)*openingMask*.37;

  float lid=abs(eye.y-mix(seam,top,openness));
  float taper=1.-smoothstep(.083,.112,abs(eye.x));
  paint(furColor,vec3(.125,.103,.124),line(lid,mix(.010,.004,openness))*taper);
}

vec2 catHeadCenter(){
  return vec2(-.206+uYaw*.027,-.025+uBreath*.012+uHeadLift);
}

float earFlick(float side){
  return uEar*(side>0.?1.:-.64)+uEarFocus*(side>0.?1.:-.31);
}

vec2 catEarTip(){
  float flick=earFlick(1.);
  return catHeadCenter()+rotate(vec2(.277+flick,.434+flick*.22),-uTilt);
}

void catScene(vec2 p,inout vec3 rgb,inout float emit) {
  if(p.x<-.89 || p.x>.61 || p.y<-.849 || p.y>.626) return;
  vec2 b = p;
  b.y = (b.y+.755)/(1.+uBreath*.018+uTrill*.019)-.755;
  b.x = -.19+(b.x+.19)/(1.+uBreath*.020+uTrill*.009);
  float coat = oval(b-vec2(-.193,-.47),vec2(.285,.30));
  float hip = oval(b-vec2(-.31,-.625),vec2(.236,.145));
  float chest = oval(b-vec2(-.139,-.346),vec2(.187,.226));
  float body = min(min(coat,hip),chest);
  float grain = (noise(b*93.)-.46)*.012;
  body += grain;
  float tail = p.x>-.42 && p.y<-.36 ? tailShape(b)+grain : 1.;
  float paws = min(oval(b-vec2(-.308,-.724),vec2(.133,.064)),oval(b-vec2(-.022,-.716),vec2(.114,.065))+.09*uReach);
  vec3 bodyFur = fur(b,body,.54+.25*halo(b-vec2(-.08,-.288),.25));
  float belly = ink(oval(b-vec2(-.116,-.442),vec2(.174,.223)));
  bodyFur += vec3(.28,.257,.21)*belly;
  float leg = line(oval(b-vec2(-.298,-.615),vec2(.125,.128)),.004);
  bodyFur *= 1.-.4*leg;
  vec3 color = fur(b,tail,.45+.32*noise(b*12.));
  color = mix(color,bodyFur,ink(body));
  color = mix(color,fur(b,paws,.79)*(.82+.18*cos(b.x*72.)),ink(paws));
  float silhouette = min(min(tail,body),paws);

  vec2 h = rotate(p-catHeadCenter(),uTilt);
  float x = h.x;
  float y = h.y;
  float head = oval(h-vec2(.0,.004),vec2(.354,.269));
  head = min(head,oval(h-vec2(-.035,-.084),vec2(.356,.167)));
  head = min(head,oval(h-vec2(.068,-.126),vec2(.238,.125)));
  float earDistance = 1.;
  float earInner = 1.;
  for(int i=0;i<2;i++){
    float side = float(i*2-1);
    vec2 e = vec2(side*x,y);
    float flick = earFlick(side);
    earDistance = min(earDistance,triangle(e,vec2(.129,.151),vec2(.331,.116),vec2(.277+flick,.434+flick*.22)));
    earInner = min(earInner,triangle(e,vec2(.198,.179),vec2(.307,.151),vec2(.270+flick,.371+flick*.22)));
  }
  float face = min(head,earDistance)+(noise(h*122.)-.48)*.012;
  if(face<.020){
    float tone = .59+.24*halo(h-vec2(.087,.101),.27)+.10*noise(h*7.);
    vec3 faceFur = fur(h,face,tone);
    faceFur += vec3(.21,.20,.17)*ink(oval(h-vec2(.028,-.101),vec2(.208,.114)));
    vec3 earPink = vec3(.60,.274,.305) * (.74+.26*noise(h*128.));
    paint(faceFur,earPink,ink(earInner)*.88);
    float blush = exp(-length((vec2(abs(x),y)-vec2(.242,-.110))*vec2(9.,21.))*1.5);
    faceFur += vec3(.39,.11,.13)*blush;
    float blaze = ink(oval(h-vec2(.019,.096),vec2(.042,.123)));
    faceFur += vec3(.07,.066,.05)*blaze;
    for(int i=0;i<2;i++){
      float side = float(i*2-1);
      vec2 e=rotate(h-vec2(side*.145+uYaw*.022,.031+side*uYaw*.009),side*.11);
      paintEye(e,side,faceFur);
    }
    vec2 muzzle = h-vec2(.022+uYaw*.011,-.093+.008*uTrill);
    float nose=triangle(muzzle,vec2(-.029,.008),vec2(.006,-.019),vec2(.031,.010));
    paint(faceFur,vec3(.61,.251,.313),ink(nose));
    faceFur += vec3(.28,.125,.139)*halo(muzzle-vec2(-.009,.006),.015)*ink(nose);
    float mouth=stroke(muzzle,vec2(.003,-.015),vec2(.003,-.044));
    mouth=min(mouth,abs(oval(vec2(abs(muzzle.x-.003)-.031,muzzle.y+.039),vec2(.030,.028))));
    paint(faceFur,vec3(.28,.205,.219),line(mouth,.004+.005*uTrill)*step(muzzle.y,-.028)*step(-.074,muzzle.y)*(1.-uMouth));
    float trillGap=ink(oval(muzzle+vec2(0.,.053),vec2(.025+.012*uTrill,.010)));
    paint(faceFur,vec3(.225,.087,.115),trillGap*.82*uTrill);
    vec2 vowel=muzzle-vec2(.002,-.046-.020*uMouth);
    float opening=ink(oval(vowel,vec2(.018+.029*uMouth,.006+.035*uMouth)))*smoothstep(.09,.49,uMouth);
    float tongue=ink(oval(vowel+vec2(0.,.020),vec2(.029,.014)));
    paint(faceFur,mix(vec3(.137,.038,.060),vec3(.70,.24,.34),tongue),opening);
    color = mix(color,faceFur,ink(face));
  }
  silhouette = min(silhouette,face);
  vec2 bow = p-vec2(-.161,-.292+uBreath*.008+uTrill*.009);
  vec2 bowWing=vec2(abs(bow.x),bow.y);
  float ribbon = triangle(bowWing,vec2(.012,-.019),vec2(.143,-.048),vec2(.145,.056));
  ribbon=min(ribbon,oval(bow,vec2(.035,.033)));
  vec2 streamer = rotate(vec2(abs(bow.x)-.045,bow.y+.070),-.31);
  ribbon=min(ribbon,box(streamer,vec2(.021,.069)));
  vec3 velvet=vec3(.93,.093,.133)*(.63+.52*noise(bow*39.)+.40*exp(-abs(bow.y-.012)*48.));
  paint(color,velvet,ink(ribbon));
  silhouette=min(silhouette,ribbon);
  float commit=openingFill(p,silhouette,rgb,emit);
  paint(rgb,color,ink(silhouette)*commit*uCat);
  if(uTime>2.3){
    for(int j=0;j<3;j++){
      float index=float(j);
      vec2 wp=vec2(abs(h.x-.007),h.y);
      vec2 origin=vec2(.236,-.106-index*.017);
      vec2 end=vec2(.490-index*.029,-.056-index*.063+uWhisker*.013);
      float whisker=stroke(wp,origin,end);
      rgb+=vec3(.64,.64,.57)*line(whisker,.0015)*(.57-index*.102)*commit*uCat;
    }
  }
  if(uLights>.5 && uTime>4.9) stringLights(b,rgb,emit);
  if(uReach>.001){
    vec2 paw=mix(vec2(-.027,-.709),vec2(.147,-.366),uReach);
    paw.y+=.059*sin(3.14159*uReach);
    vec2 elbow=mix(vec2(-.083,-.52),vec2(.036,-.44),uReach);
    float arm=min(stroke(p,vec2(-.084,-.396),elbow)-.062,stroke(p,elbow,paw)-.050);
    float toes=oval(p-paw,vec2(.061,.056));
    float limb=min(arm,toes);
    vec3 coatColor=fur(p,limb,.71+.21*ink(toes));
    coatColor*=1.-.41*ink(toes)*smoothstep(.008,.042,p.x-paw.x)*pow(abs(cos((p.y-paw.y)*86.)),8.);
    paint(rgb,coatColor,ink(limb)*smoothstep(0.,.25,uReach));
  }
  if(uSleep>.15){
    float curl=smoothstep(.15,.79,uSleep);
    rgb*=1.-.52*line(abs(tail-.009),.006)*curl;
    paint(rgb,fur(b,tail,.73+.16*noise(b*20.)),ink(tail)*curl);
  }
}
`;
