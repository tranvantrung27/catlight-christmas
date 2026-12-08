export const expression = `
void noseSnow(vec2 p,inout vec3 rgb,inout float emit){
  if(uSnow<.5 || uFall<=0. || uSneezeAge>.70) return;
  vec2 nose=catHeadCenter()+rotate(vec2(.022+uYaw*.011,-.093),-uTilt);
  vec2 flake=mix(vec2(-.52,.84),nose,uFall);
  flake.x+=sin(10.*uFall)*.20*(1.-uFall);
  vec2 delta=p-flake;
  float crystal=0.;
  if(uSneezeAge<0.){
    for(int i=0;i<3;i++){
      vec2 arm=rotate(delta,3.*uFall+float(i)*1.047198);
      crystal=max(crystal,line(stroke(arm,vec2(-.036,0),vec2(.036,0)),.004));
    }
    crystal*=smoothstep(0.,.045,uFall);
  }else{
    for(int i=0;i<12;i++){
      float angle=float(i)*2.4;
      float speed=.21+.39*hash(vec2(float(i),47.));
      vec2 flight=vec2(cos(angle),sin(angle))*speed*uSneezeAge;
      flight.y-=.36*uSneezeAge*uSneezeAge;
      crystal+=ink(length(delta-flight)-.009)*(1.-smoothstep(.23,.70,uSneezeAge));
    }
  }
  rgb+=vec3(.70,.89,1.)*crystal;
  emit+=crystal*.62;
}

const int CAPTION[56] = int[56](
  0,0,26,21,21,21,21,
  0,0,14,17,31,16,15,
  0,0,17,17,21,21,10,
  4,4,4,4,4,0,4,
  0,0,26,21,21,21,21,
  0,0,22,25,16,16,16,
  0,0,17,17,17,19,13,
  4,10,17,0,0,0,0
);

// "Hắt xì!" includes room above the letters for Vietnamese diacritics.
const int SNEEZE[63]=int[63](
  0,0,17,17,17,31,17,17,17,
  2,4,17,14,0,14,1,15,15,
  0,0,0,8,8,30,8,9,6,
  0,0,0,0,0,0,0,0,0,
  0,0,0,0,17,10,4,10,17,
  8,4,0,0,4,4,4,4,4,
  0,0,4,4,4,4,4,0,4
);

float sneezeInk(vec2 p,float age){
  ivec2 pixel=ivec2(floor(p/vec2(.017,.022)));
  if(pixel.x<0 || pixel.x>=41 || pixel.y<0 || pixel.y>=9 || pixel.x%6==5) return 0.;
  int bits=SNEEZE[pixel.x/6*9+8-pixel.y];
  return float((bits >> (4-pixel.x%6)) & 1)*smoothstep(0.,.13,age);
}

void sneezeCaption(vec2 p,inout vec3 rgb,inout float emit){
  float age=uSneezeAge;
  if(uSnow<.5 || age<=0. || age>1.42) return;
  float fade=1.-smoothstep(.94,1.42,age);
  vec2 q=p-vec2(.126+.03*smoothstep(0.,1.,age),.151+.08*smoothstep(0.,1.42,age));
  float bounce=1.+.14*sin(age*15.)*exp(-age*5.);
  q/=bounce;
  float letters=sneezeInk(q,age)*fade;
  float shadow=sneezeInk(q+vec2(.010,.009),age)*fade;
  vec2 panel=(q-vec2(.348,.099))/vec2(.386,.132);
  rgb*=1.-.56*fade*smoothstep(0.,.12,age)*(1.-smoothstep(.45,1.,length(panel)));
  paint(rgb,vec3(.026,.038,.069),shadow);
  paint(rgb,vec3(.84,.96,1.),letters);
  emit+=letters*.42;
}

float captionInk(vec2 p,float age,int firstLetter){
  ivec2 pixel=ivec2(floor(p/vec2(.018,.019)));
  if(pixel.x<0 || pixel.x>=23 || pixel.y<0 || pixel.y>=7) return 0.;
  int letter=pixel.x/6;
  int column=pixel.x-letter*6;
  if(column==5) return 0.;
  int row=6-pixel.y;
  int onBit=(CAPTION[(firstLetter+letter)*7+row] >> (4-column)) & 1;
  return float(onBit)*smoothstep(.050,.13,age-float(letter)*.050);
}

void trillAccents(vec2 p,inout vec3 rgb,inout float emit){
  if(uTrillAge<0. || uTrillAge>1.43) return;
  for(int i=0;i<2;i++){
    float age=uTrillAge-float(i)*.32;
    if(age<0. || age>1.10) continue;
    float drift=smoothstep(0.,1.10,age);
    float fade=1.-smoothstep(.63,1.10,age);
    vec2 anchor=i==0 ? vec2(-.437,.552) : vec2(.222,.596);
    vec2 q=p-anchor-vec2((i==0?-.053:.050)*drift,.090*drift);
    vec3 tint=i==0 ? vec3(.68,.89,1.) : vec3(1.,.82,.61);
    float letters=captionInk(q+vec2(.207,.066),age,4)*fade;
    float glint=ink(star(q-vec2(-.244,.024),.027))*fade*smoothstep(.09,.24,age);
    paint(rgb,tint,letters);
    rgb+=tint*glint*.66;
    emit+=letters*.34+glint*.55;
  }
}

float heartShape(vec2 p){
  float lobes=length(vec2(abs(p.x)-.286,p.y-.195))-.374;
  float point=triangle(p,vec2(-.626,.185),vec2(0.,-.678),vec2(.626,.185));
  return min(lobes,point);
}

void meowAccents(vec2 p,inout vec3 rgb,inout float emit){
  if(uMeowAge<-.32 || uMeowAge>1.62) return;
  float age=uMeowAge;
  float beat=max(0.,age+.28);
  float heartOpacity=smoothstep(0.,.15,beat)*(1.-smoothstep(.69,1.42,beat));
  float pop=.66+.42*smoothstep(0.,.19,beat)+.15*exp(-pow((beat-.22)*10.,2.));
  vec2 heartCenter=vec2(-.335-.045*beat,.445+.183*smoothstep(0.,1.32,beat));
  vec2 shape=rotate((p-heartCenter)/(.106*pop),.15+.18*sin(beat*4.));
  float heart=1.-smoothstep(-.014,.055,heartShape(shape));
  float shine=halo(shape-vec2(-.25,.32),.24)*heart;
  vec3 pink=mix(vec3(.85,.14,.30),vec3(1.,.75,.78),shine*.93+smoothstep(-.55,.48,shape.y)*.23);
  paint(rgb,pink,heart*heartOpacity);
  emit+=heart*heartOpacity*.58;

  float captionOpacity=1.-smoothstep(.95,1.62,age);
  vec2 caption=p-vec2(.174+.028*smoothstep(.12,1.1,age),.305+.051*smoothstep(.02,.95,age));
  float letters=captionInk(caption,age,0)*captionOpacity;
  float shadow=captionInk(caption+vec2(.009,.009),age,0)*captionOpacity;
  paint(rgb,vec3(.079,.031,.051),shadow*.81);
  paint(rgb,vec3(1.,.90,.80),letters*.95);
  emit+=letters*.21;
}
`;
