import { shapeFunctions } from '../scene/math.js';
import { lighting } from '../scene/lighting.js';
import { environment } from '../scene/environment.js';
import { particleField } from '../scene/particles.js';
import { character } from '../scene/character.js';
import { opening } from '../scene/intro.js';
import { roomReveal } from '../scene/room-reveal.js';
import { expression } from '../scene/expression.js';

export const quad = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
  uv = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}
`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
`;

export const material = fragment + `
uniform vec2 uView;
uniform float uTime,uCat,uRoom,uBreath,uYaw,uTilt,uBlink,uEar,uTail,uWhisker,uGazeX,uGazeY,uTrace;
uniform float uSnow,uWindow,uTree,uGifts,uLights,uDust;
uniform float uLift,uBurstAge,uWindowInk,uTreeInk,uGiftInk,uWindowFlight,uTreeFlight,uGiftFlight;
uniform float uMeowAge,uMouth,uHeadLift;
uniform float uWakeLidBias,uEyeAlert,uPupilScale,uTrill,uTrillAge,uEarFocus;
uniform float uReach,uSwing,uTapAge,uFall,uSneezeAge,uSleep,uDissolve;
` + shapeFunctions + particleField + lighting + roomReveal + environment + opening + character + expression + `
void main(){
  vec2 p=(uv-.5)*uView;
  float portrait=smoothstep(2.,3.3,uView.y);
  vec2 roomPoint=vec2(p.x,p.y/(1.+portrait*.26));
  vec2 catPoint=vec2(p.x,(p.y+.16*portrait)/(1.+portrait*.065));
  float vignette = exp(-dot(p,p)*1.27);
  vec3 rgb = vec3(.014,.022,.038)*vignette;
  rgb += vec3(.010,.006,.003)*uRoom*vignette;
  float emit=0.;
  room(roomPoint,rgb,emit);
  if(uTree>.5) hangingOrnament(catPoint,rgb,emit);
  float ambient=1.-smoothstep(.08,.93,uSleep);
  rgb*=ambient;
  emit*=ambient;
  catScene(catPoint,rgb,emit);
  noseSnow(catPoint,rgb,emit);
  sneezeCaption(catPoint,rgb,emit);
  fallingStar(catPoint,rgb,emit);
  vec2 tip=catEarTip();
  vec2 ear=vec2(tip.x,(tip.y*(1.+portrait*.065)-.16*portrait)/(1.+portrait*.26));
  revealLight(roomPoint,ear,rgb,emit);
  meowAccents(catPoint,rgb,emit);
  trillAccents(catPoint,rgb,emit);
  if(uDust>.5){
    float curtain=smoothstep(4.2,7.1,uTime);
    vec3 dust=flakes(p,uTime*.32,vec2(9,10.5),29.,GOLD*.48);
    dust+=flakes(p+vec2(.014*sin(uTime*.52),0.),uTime*.72,vec2(16,20),64.,ICE*.24);
    rgb+=dust*curtain*vignette;
    emit+=dot(dust,vec3(.2))*curtain;
  }
  float fade=1.-smoothstep(.68,1.,uDissolve);
  outColor=vec4(clamp(rgb*fade,0.,1.),clamp(emit*fade,0.,1.));
}
`;

export const glyphVertex = `#version 300 es
precision highp float;
uniform sampler2D uMaterial;
uniform vec2 uGrid;
uniform float uDissolve;
out vec2 local;
flat out vec3 tint;
flat out float level;
void main(){
  int columns=int(uGrid.x);
  ivec2 cell=ivec2(gl_InstanceID%columns,gl_InstanceID/columns);
  local=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);
  vec4 m=texelFetch(uMaterial,cell,0);
  tint=m.rgb;
  float luma=dot(tint,vec3(.30,.55,.15));
  float variance=fract(sin(dot(vec2(cell),vec2(53.121,11.937)))*24571.13);
  level=clamp(pow(luma,.72)*10.3+variance*.76-.21,0.,11.);
  if(max(max(tint.r,tint.g),tint.b)<.061){
    gl_Position=vec4(3.,3.,0.,1.);
  }else{
    float lift=smoothstep(variance*.52,variance*.52+.46,uDissolve);
    float wind=fract(variance*471.82);
    vec2 drift=vec2((wind-.5)*.76+.16*sin(wind*8.+lift*3.),.24+.68*variance)*lift;
    vec2 corner=vec2(.5)+(local-.5)*(1.-.44*lift);
    tint=mix(tint,mix(vec3(.54,.8,1.),vec3(1.,.78,.42),wind),lift*.76);
    tint*=1.-smoothstep(.62,1.,uDissolve);
    level=mix(level,3.+wind*4.,lift);
    gl_Position=vec4((vec2(cell)+corner)/uGrid*2.-1.+drift,0.,1.);
  }
}
`;

export const glyphFragment = `#version 300 es
precision highp float;
in vec2 local;
flat in vec3 tint;
flat in float level;
uniform sampler2D uAtlas;
out vec4 outColor;
float glyph(float index) {
  return texture(uAtlas,vec2((index+mix(.035,.965,local.x))/12.,1.-local.y)).r;
}
void main(){
  float index=floor(level);
  float ink=mix(glyph(index),glyph(min(index+1.,11.)),smoothstep(.24,.83,fract(level)));
  outColor=vec4(ink*min(tint*1.47+vec3(.02),vec3(1.)),1.);
}
`;

export const bloom = fragment + `
uniform sampler2D uMaterial;
uniform vec2 uGrid;
uniform float uBloom;
void main(){
  vec2 pixel=1./uGrid;
  vec4 m=texture(uMaterial,uv);
  vec3 glow = m.rgb*m.a*.28;
  for(int i=0;i<6;i++){
    float a=float(i)*1.0471976;
    vec2 d=vec2(cos(a),sin(a))*pixel*2.8;
    vec4 n=texture(uMaterial,uv+d);
    glow+=n.rgb*n.a*.105;
  }
  outColor=vec4(m.rgb*.042 + uBloom*glow,1.);
}
`;

export const composite = fragment + `
uniform sampler2D uBloomTexture;
void main(){
  outColor=vec4(texture(uBloomTexture,uv).rgb,1.);
}
`;
