export const environment = `
void windowScene(vec2 p, inout vec3 rgb, inout float emit) {
  vec2 w = p - vec2(-.49,.294);
  float frame = box(w,vec2(.318,.505));
  float inside = ink(frame);
  if(frame > .022) return;
  vec3 sky = mix(vec3(.055,.095,.167),vec3(.11,.173,.283),1.-smoothstep(-.49,.42,w.y));
  sky *= .65+.53*noise(w*6.);
  vec2 moon = p - vec2(-.564,.602);
  float lunar = ink(length(moon)-.084);
  sky += ICE*halo(moon,.10)*.25;
  sky += vec3(.83,.88,.78)*lunar*(.81+.16*noise(moon*98.));
  vec2 starGrid = p*18.;
  float pin = hash(floor(starGrid));
  sky += ICE*.49*step(.81,pin)*line(length(fract(starGrid)-vec2(pin*.8,.5)),.061);
  float house = floor(w.x*24.);
  float roof = -.32 + .12*hash(vec2(house,12.));
  float building = step(w.y,roof);
  float pane = ink(box(fract(vec2(w.x*44.,w.y*46.))-.5,vec2(.17,.22)));
  sky = mix(sky,vec3(.037,.053,.079)+GOLD*pane*.55*step(.68,hash(floor(w*vec2(44.,46.)))),building);
  if(uSnow > .5) {
    sky += flakes(p,uTime*.72,vec2(10,15),51.,ICE*.65);
    sky += flakes(p,uTime*1.55,vec2(19,24),93.,vec3(.43,.54,.73));
  }
  float rail = max(line(abs(frame),.011),line(abs(w.x),.007));
  rail = max(rail,line(abs(w.y+.099),.009));
  sky = mix(sky,vec3(.49,.33,.215)*(.64+.64*noise(w*51.)),rail*.91);
  float fillet = max(line(abs(frame+.022),.002),line(abs(w.x-.013),.001));
  sky += GOLD*.17*fillet;
  float height=clamp((.505-w.y)/1.01,0.,1.);
  float arrival=.70*height+.16*abs(w.x)/.318;
  float glass=smoothstep(.13,.34,uWindowInk-arrival);
  float frameArrival=.77*height+.11*abs(w.x)/.318;
  float frameFlash=smoothstep(-.035,.025,uWindowInk-frameArrival)
                 *(1.-smoothstep(.053,.27,uWindowInk-frameArrival))*step(.001,uWindowInk);
  paint(rgb,sky,inside*glass);
  rgb+=ICE*rail*inside*frameFlash*.48;
  emit+=.23*lunar*inside*glass+.28*rail*inside*frameFlash;
}
void treeScene(vec2 p,inout vec3 rgb,inout float emit){
  vec2 q = p - vec2(.474,-.642);
  vec2 topper = q - vec2(0,1.352);
  if(q.y > -.055 && q.y < 1.29 && abs(q.x) < .52){
    float level = clamp(q.y/1.23,0.,1.);
    float tier = fract(q.y*6.1);
    float spread = (.462*(1.-level)+.020)*(1.-.34*tier);
    float twig = noise(vec2(q.x*103.,q.y*66.))*.040;
    float branch = abs(q.x)-spread+twig;
    float mask = ink(max(branch,-q.y));
    float arrival=.76*(1.-level)+.13*abs(q.x);
    float needlesVisible=smoothstep(.11,.35,uTreeInk-arrival);
    float tinselFlash=smoothstep(-.016,.035,uTreeInk-arrival)
                    *(1.-smoothstep(.068,.22,uTreeInk-arrival))*step(.001,uTreeInk);
    float needles = noise(vec2(q.x*57.,(q.y-abs(q.x)*.33)*103.));
    float fringe = pow(1.-tier,3.) * (.43+.57*needles);
    vec3 spruce = mix(vec3(.025,.102,.091),vec3(.112,.353,.214),needles*.78+fringe*.22);
    spruce += GOLD*fringe*.17*(.6+.4*sin(q.x*72.));
    float sweep = abs(q.x)*.22 + .037*sin(q.x*9.+q.y*8.);
    float tinsel = pow(.5+.5*cos((q.y-sweep)*43.),15.)*.36;
    spruce += GOLD*tinsel*needles;
    float glimmer = hash(floor(vec2(q.x*137.,q.y*106.)));
    float twinkle = .59+.41*sin(glimmer*173.+uTime*(.7+glimmer));
    spruce += GOLD*pow(glimmer,21.)*(.62+.91*twinkle);
    emit += .43*pow(glimmer,17.)*mask*needlesVisible;
    vec2 lightGrid = q*vec2(27.,28.);
    vec2 lightId=floor(lightGrid);
    float lightSeed=hash(lightId+51.);
    vec2 lightPoint=(fract(lightGrid)-vec2(.23+.53*lightSeed,.22+.56*hash(lightId-9.)))/vec2(27.,28.);
    if(lightSeed>.56){
      vec3 warm=mix(GOLD,vec3(1.,.93,.71),smoothstep(.61,.94,lightSeed));
      float intensity=.50+.50*pow(.5+.5*sin(lightSeed*83.+uTime*1.9),2.);
      float emission=0.;
      shine(spruce,emission,lightPoint,warm,intensity,.006);
      emit+=emission*mask*needlesVisible;
    }
    vec2 baubleGrid = q*vec2(7.4,6.6)+vec2(1.6,0);
    vec2 id = floor(baubleGrid), tile = fract(baubleGrid);
    float seed = hash(id+6.);
    vec2 bauble = (tile-vec2(.28+.41*seed,.43+.17*sin(seed*62.)))/vec2(7.4,6.6);
    float ornament = ink(length(bauble)-(.025+.016*seed));
    if(seed>.19){
      vec3 hue = mix(vec3(.88,.117,.10),vec3(.98,.63,.20),step(.66,seed));
      float spec = halo(bauble-vec2(-.013,.016),.009);
      float band = pow(.5+.5*cos(bauble.y*220.),5.);
      spruce = mix(spruce,hue*(.36+.55*band)+GOLD*spec*.88,ornament);
      spruce += GOLD*.57*line(length(bauble-vec2(0.,.035)),.005);
    }
    paint(rgb,spruce,mask*needlesVisible);
    rgb+=GOLD*mask*tinselFlash*(.33*fringe+.78*tinsel);
    emit+=mask*tinselFlash*tinsel*.34;
  }
  float topPulse = .89+.11*sin(uTime*2.);
  float core = ink(star(topper,.119));
  float rim = line(abs(star(topper,.119)),.005);
  float aura = halo(topper,.071);
  float lit=smoothstep(0.,.075,uTreeInk);
  rgb += GOLD*(.23*aura+.64*core+.34*rim)*lit*topPulse;
  rgb += vec3(1.,.94,.68)*halo(topper,.021)*.66*lit;
  emit += (.75*aura+.45*core)*lit*topPulse;

}
void hangingOrnament(vec2 p,inout vec3 rgb,inout float emit){
  vec2 pivot=vec2(.249,-.16);
  vec2 center=pivot+rotate(vec2(0.,-.206),uSwing);
  vec2 pendant=p-center;
  float cord=stroke(p,pivot,center);
  float hang=smoothstep(.64,1.,uTreeInk);
  rgb += GOLD*.29*line(cord,.002)*hang;
  float sphere=ink(length(pendant)-.057);
  float grooves=pow(.5+.5*cos(pendant.y*225.),4.);
  vec3 glass=vec3(.66,.063,.045)*(.71+.31*grooves);
  glass+=GOLD*(grooves*.25+halo(pendant-vec2(-.016,.028),.017)*.85);
  paint(rgb,glass,sphere*hang);
  emit+=.20*halo(pendant,.046)*hang;
  if(uTapAge>=0. && uTapAge<.94){
    float charge=1.-smoothstep(.12,.94,uTapAge);
    vec2 strike=pendant+vec2(.044,0.);
    float flash=(1.-smoothstep(0.,.23,uTapAge))*ink(star(strike,.046+.06*charge));
    float ripple=line(abs(length(pendant)-(.057+.205*uTapAge)),.004);
    rgb+=GOLD*(flash*.86+(ripple*.42+sphere*.22)*charge)*hang;
    emit+=(flash*.90+ripple*.42*charge)*hang;
    for(int i=0;i<6;i++){
      float angle=float(i)*2.39996;
      vec2 ray=vec2(cos(angle),sin(angle))*(.079+uTapAge*(.12+.013*float(i)));
      float spark=ink(star(pendant-ray,.014+.006*charge));
      rgb+=GOLD*spark*charge*hang;
      emit+=spark*charge*.54*hang;
    }
  }
}
void gift(vec2 p, vec2 center, vec2 size, vec3 wrap, inout vec3 rgb) {
  vec2 q=p-center;
  float d=box(q,size);
  float ribbon=max(line(abs(q.x+.020),.013),line(abs(q.y-size.y+.018),.008));
  float edge=line(abs(d),.005);
  float paper=.44+.25*sin(q.x*107.+q.y*82.)+.22*hash(floor(q*210.));
  float arrival=(center.x<0.?.14:.05) + .55*abs(q.x) + .64*max(0.,size.y-q.y);
  float wrapped=smoothstep(.10,.44,uGiftInk-arrival);
  float trim=smoothstep(.012,.09,uGiftInk-arrival);
  paint(rgb,wrap*paper+GOLD*.42*ribbon,ink(d)*wrapped);
  rgb+=GOLD*edge*trim*(.14+.34*(1.-wrapped));
  vec2 knot=q-vec2(-.02,size.y+.014);
  vec2 loop=rotate(vec2(abs(knot.x)-.023,knot.y),-.57);
  rgb+=GOLD*.43*line(abs(oval(loop,vec2(.027,.011))),.002)*trim;
}
void room(vec2 p,inout vec3 rgb,inout float emit){
  if(uWindow>.5) windowScene(p,rgb,emit);
  if(uTree>.5) treeScene(p,rgb,emit);
  if(uGifts>.5){
    float floorLight = exp(-abs(p.y+.768)*13.)*exp(-abs(p.x)*1.33);
    rgb += vec3(.13,.077,.042)*floorLight*smoothstep(.1,.6,uGiftInk)*(.56+.44*noise(p*vec2(32.,181.)));
    gift(p,vec2(.72,-.659),vec2(.141,.103),vec3(.39,.115,.090),rgb);
    gift(p,vec2(.51,-.731),vec2(.11,.064),vec3(.095,.33,.29),rgb);
    gift(p,vec2(.831,-.757),vec2(.079,.069),vec3(.45,.24,.12),rgb);
    gift(p,vec2(-.682,-.687),vec2(.113,.12),vec3(.36,.082,.084),rgb);
    gift(p,vec2(-.80,-.754),vec2(.082,.068),vec3(.12,.25,.25),rgb);
  }
}
`;
