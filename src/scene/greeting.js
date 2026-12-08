// Points in a 5×7 bitmap font, laid out as two centered lines.
const letters = {
  M: [17,27,21,21,17,17,17], E: [31,16,16,30,16,16,31],
  R: [30,17,17,30,20,18,17], Y: [17,17,10,4,4,4,4],
  C: [14,17,16,16,16,17,14], H: [17,17,17,31,17,17,17],
  I: [31,4,4,4,4,4,31], S: [15,16,16,14,1,1,30],
  T: [31,4,4,4,4,4,4], A: [14,17,17,31,17,17,17],
};
const points = [];
for (const [line, word] of ['MERRY', 'CHRISTMAS'].entries()) {
  [...word].forEach((letter, index) => letters[letter].forEach((row, y) => {
    for (let x = 0; x < 5; x++) {
      if (!(row & (16 >> x))) continue;
      const scale = line === 0 ? .037 : .030;
      points.push([(index * 6 + x - (word.length * 6 - 2) / 2) * scale, (3 - y) * scale + (line === 0 ? .177 : -.124)]);
    }
  }));
}

export const greetingCount = points.length + Math.round(points.length * .24);
export const greetingVertex = `#version 300 es
precision highp float;
uniform vec2 uView;
uniform vec2 uGreeting;
out vec2 local;
flat out vec3 tint;
flat out float level;
const vec2 TARGETS[${points.length}]=vec2[${points.length}](
  ${points.map(([x,y]) => `vec2(${x.toFixed(4)},${y.toFixed(4)})`).join(',\n')}
);
float rand(float seed){ return fract(sin(seed*91.731)*43758.5453); }
void main(){
  float id=float(gl_InstanceID)+1.;
  bool stray=gl_InstanceID>=${points.length};
  vec2 target=TARGETS[gl_InstanceID % ${points.length}];
  vec2 cloud=vec2((rand(id)-.5)*1.89,(rand(id+251.)-.5)*1.35+.21);
  float phase=smoothstep(rand(id+502.)*.34,.99,uGreeting.x);
  vec2 p=mix(cloud,target,phase);
  p+=vec2(sin(id)*.21,cos(id)*.14)*sin(phase*3.141593);
  if(stray) p=mix(cloud,p,.42)+vec2(sin(id),cos(id))*.17*phase;
  local=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);
  vec2 size=mix(vec2(.012,.016),vec2(.027,.029),phase);
  gl_Position=vec4((p+(local-.5)*size)*2./uView,0.,1.);
  vec3 gold=vec3(1.,.72,.39);
  vec3 ice=vec3(.76,.91,1.);
  float twinkle=.83+.17*sin(id*1.71+phase*5.);
  tint=mix(gold,ice,target.y>0.? .12:.77)*uGreeting.y*twinkle;
  if(stray) tint*=.63*(1.-smoothstep(.19,.95,uGreeting.x));
  level=mix(4.+rand(id+19.)*4.,9.4,phase);
}
`;
