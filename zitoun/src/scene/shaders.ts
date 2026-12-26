// Petits programmes exécutés par la carte graphique (WebGL2). Ciel, montagnes et sol d'un côté; grains (produit, arbres, fleurs) de l'autre.
import { GROVE } from './land';

export const MAX_RIPPLES = 5;

// Grand écran: le texte est à côté du produit (à l'opposé de `shift.x`), cette moitié est adoucie aussi.
const SIDE = (at: string) => `(step(.05,abs(shift.x))*.80*smoothstep(.05,-.55,${at}.x*sign(shift.x))*smoothstep(.42,.0,${at}.y))`;

export const SKY_VERTEX = `#version 300 es
in vec2 corner; out vec2 ndc;
void main(){ ndc=corner; gl_Position=vec4(corner,0.,1.); }`;

export const SKY_FRAGMENT = `#version 300 es
precision highp float;
in vec2 ndc; out vec4 color;
uniform float time, aspect, focal, day; uniform vec2 shift; uniform vec3 eye; uniform mat3 view; uniform vec3 moon; uniform vec3 glow; uniform vec3 land;  // land: part d'oliveraie, d'arganeraie, de champ de fleurs
uniform vec3 ripples[${MAX_RIPPLES}];
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
// Le jour: ciel du matin, soleil, nuages légers.
vec3 daySky(vec3 d, float detail){
  float h=max(d.y,0.);
  vec3 c=mix(vec3(.985,.925,.800),vec3(.50,.745,.865),smoothstep(-.02,.46,h));
  float m=acos(clamp(dot(d,moon),-1.,1.));
  if(detail>.5){
    vec2 q=d.xz/(h+.16)*vec2(.55,.9)+vec2(time*.010,0.); float f=fbm(q*1.15+3.);
    float cloud=smoothstep(.46,.80,f)*smoothstep(.03,.20,h); c=mix(c,vec3(1.,.985,.95),cloud*.80);
  }
  c+=vec3(1.,.80,.42)*(.13*exp(-max(m-.06,0.)*7.)+.05*exp(-m*2.4));
  return mix(c,vec3(1.,.86,.52),smoothstep(.074,.068,m));
}
vec3 nightSky(vec3 d, float detail){
  float h=max(d.y,0.);
  vec3 c=mix(vec3(.030,.085,.115),vec3(.006,.014,.038),smoothstep(0.,.5,h));
  c+=vec3(.20,.115,.035)*exp(-h*13.);                         // lueur dorée à l'horizon
  // voiles d'aurore, vert olive et or
  vec2 q=vec2(d.x/(abs(d.z)+.35),h);
  float bend=fbm(vec2(q.x*1.3+time*.018,time*.012))*.26;
  float veil=smoothstep(.0,.06,h-.10-bend)*exp(-max(h-.10-bend,0.)*6.);
  float rays=.55+.45*noise(vec2(q.x*16.+bend*14.,time*.10));
  c+=mix(vec3(.10,.36,.20),vec3(.34,.30,.10),smoothstep(-.6,.9,q.x))*veil*rays*.72;
  float m=acos(clamp(dot(d,moon),-1.,1.));
  c+=vec3(1.,.86,.60)*(.42*exp(-max(m-.09,0.)*13.)+.045*exp(-m*2.6));
  if(detail>.5){
    vec2 g=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))*46.; vec2 id=floor(g); float r=hash(id);
    if(r>.93){ vec2 o=vec2(hash(id+3.1),hash(id+7.7))*.7+.15; float s=length(fract(g)-o); c+=vec3(1.,.95,.84)*exp(-s*s*260.)*(.45+.55*sin(time*(.5+r*2.)+r*90.))*(r-.92)*14.*smoothstep(.0,.12,h); }
  }
  float disc=smoothstep(.0975,.0945,m);
  vec3 e=normalize(cross(moon,vec3(0,1,0))), n=cross(e,moon); vec2 uv=vec2(dot(d,e),dot(d,n))/.0975;
  float maria=fbm(uv*2.1+4.); float limb=sqrt(max(0.,1.-dot(uv,uv)));
  c=mix(c,vec3(1.,.945,.82)*(.80+.20*limb)*(.80+.34*maria),disc);
  return c;
}
vec3 sky(vec3 d, float detail){
  if(day<=0.) return nightSky(d,detail);
  if(day>=1.) return daySky(d,detail);
  return mix(nightSky(d,detail),daySky(d,detail),day);
}
vec3 plain(){ return mix(vec3(.046,.066,.062),mix(land.x*vec3(.62,.68,.46)+land.y*vec3(.84,.67,.50)+land.z*vec3(.62,.70,.48),vec3(.96,.92,.80),.22),day); } // le lointain, à l'horizon
// Lignes de montagnes: collines vertes (olives), Anti-Atlas rose (arganiers), Haut Atlas enneigé (fleurs).
vec3 mountains(vec3 c, vec3 d){
  float az=atan(d.x,-d.z);
  float high=dot(land,vec3(.075,.105,.165)), low=dot(land,vec3(.045,.050,.055)), sharp=dot(land,vec3(2.2,3.4,4.6));
  float n=fbm(vec2(az*sharp+7.,2.)), y1=high*(.30+1.15*n), y2=low*(.35+1.1*fbm(vec2(az*3.+21.,9.)));
  float rock=fbm(vec2(az*22.,d.y*60.));
  vec3 a=land.x*vec3(.62,.72,.66)+land.y*vec3(.83,.66,.58)+land.z*vec3(.58,.66,.76);
  float snow=land.z*smoothstep(.062,.090,d.y+.035*(rock-.5)); a=mix(a,vec3(.97,.97,.96),snow*.85); a*=.93+.14*rock;
  vec3 b=land.x*vec3(.56,.64,.42)+land.y*vec3(.80,.61,.44)+land.z*vec3(.54,.65,.42);
  vec3 na=vec3(.040,.064,.084)+snow*vec3(.13,.15,.18), nb=vec3(.034,.050,.048);
  c=mix(c,mix(na,mix(a,vec3(.96,.92,.82),.22),day),smoothstep(.0025,-.0015,d.y-y1));
  b=mix(plain(),mix(nb,mix(b,vec3(.96,.92,.80),.18),day),smoothstep(0.,.030,d.y));
  return mix(c,b,smoothstep(.002,-.001,d.y-y2));
}
vec3 ground(vec2 w, float t){
  float far=1./(1.+t*t*.004), big=fbm(w*.55+3.), fine=mix(.5,fbm(w*vec2(5.,7.)),far);
  // oliveraie: terre claire, herbe entre les rangs, ombre ronde sous chaque arbre (au même endroit que les arbres de land.ts)
  vec2 g=vec2(fract(w.x/${GROVE.x.toFixed(2)})-.5,fract(w.y/${GROVE.z.toFixed(2)}+.5)-.5)*vec2(${GROVE.x.toFixed(2)},${GROVE.z.toFixed(2)});
  float shade=exp(-dot(g,g)*.75)*smoothstep(3.2,4.2,length(w));
  vec3 olive=mix(vec3(.80,.69,.47),vec3(.60,.66,.35),smoothstep(.30,.62,big*.7+fine*.35))*(.82+.36*fine)*(1.-.42*shade);
  vec3 souss=mix(vec3(.90,.68,.44),vec3(.80,.54,.34),smoothstep(.3,.7,big))*(.80+.40*fine);
  vec3 meadow=mix(vec3(.56,.68,.32),vec3(.68,.60,.70),smoothstep(.42,.66,big))*(.78+.44*fine);
  return land.x*olive+land.y*souss+land.z*meadow;
}
void main(){
  vec2 p=ndc-shift; vec3 d=normalize(view*vec3(p.x*aspect,p.y,-focal));
  vec3 c;
  if(d.y>0.) c=mountains(sky(d,1.),d);
  else {
    float t=-eye.y/min(d.y,-.0006); vec2 w=(eye+d*t).xz; float close=exp(-dot(w,w)*.42);
    vec3 e=ground(w,t);
    float ring=0.;                                             // toucher le sol: une onde de lumière court dans l'herbe
    for(int i=0;i<${MAX_RIPPLES};i++){ float age=time-ripples[i].z; if(ripples[i].z<0.||age>5.) continue; float l=length(w-ripples[i].xy); ring+=exp(-pow((l-age*1.3)*2.6,2.))*exp(-age*.75); }
    vec3 lit=e*(1.-.34*exp(-dot(w,w)*1.5)), dim=e*vec3(.115,.160,.180)+vec3(.13,.115,.08)*(.5+e.g)*exp(-pow((w.x-w.y*.12)*.22,2.))*smoothstep(3.,22.,t);
    c=mix(dim,lit,day)+glow*mix(.085,.03,day)*close+mix(glow,vec3(1.,.9,.7),.5)*ring*mix(.16,.24,day);
    c=mix(c,plain(),smoothstep(10.,75.,t));  // brume au loin
  }
  // haut et bas assombris (la nuit) ou fondus dans le crème (le jour): le texte posé dessus reste lisible
  float top=smoothstep(.45,1.,ndc.y), low=max(smoothstep(-.12,-.8,ndc.y),${SIDE('ndc')});
  vec3 dark=c*(1.-.50*top)*(1.-.62*low), light=mix(c,vec3(.980,.965,.914),max(.45*top,.90*low));
  c=mix(pow(dark,vec3(.86)),min(light,1.),day);
  c+=(hash(gl_FragCoord.xy)-.5)/255.;
  color=vec4(c,1.);
}`;

const POINT_INPUTS = `in vec3 posA,nrmA,colA,posB,nrmB,colB; in vec2 looksA,looksB; in vec4 seed;`;
export const DUST_VERTEX = `#version 300 es
precision highp float;
${POINT_INPUTS}
uniform float time, aspect, focal, morph, turn, pixels, still, day; uniform vec2 shift; uniform vec3 eye; uniform mat3 view;
out vec3 tint, ink; out float cover;
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
void main(){
  float k=smoothstep(0.,1.,clamp(morph*1.55-seed.x*.55,0.,1.)); float fly=sin(k*3.14159);
  vec3 p=mix(posA,posB,k), n=mix(nrmA,nrmB,step(.5,k)), c=mix(colA,colB,k); vec2 looks=mix(looksA,looksB,k);
  p.xz=rot(turn+fly*(1.2+seed.y*2.2))*p.xz; n.xz=rot(turn)*n.xz;
  p.y-=1.; p.yz=rot(-.2)*p.yz; p.y+=1.; n.yz=rot(-.2)*n.yz;   // penché vers nous: on voit le dessus du bol et du pot
  p+=fly*(vec3(seed.y-.5,seed.z*.8-.15,seed.w-.5)*vec3(2.4,1.7,2.4));
  float loose=1.-step(.55,looks.y);                          // la poussière libre dérive, les traits respirent à peine
  p+=still*(.006+.10*loose)*vec3(sin(time*(.3+seed.y*.5)+seed.x*40.),cos(time*(.25+seed.z*.4)+seed.w*40.),sin(time*.35+seed.z*40.));
  p.y+=.34+.045*sin(time*.7)*still;
  vec3 v=transpose(view)*(p-eye); float z=max(.2,-v.z);
  gl_Position=vec4(v.x*focal/aspect/z+shift.x,v.y*focal/z+shift.y,0.,1.);
  vec3 toEye=normalize(eye-p); float l=dot(n,n); float rim=l>.1?.20+1.35*pow(1.-abs(dot(normalize(n),toEye)),2.6):.85;
  float spark=1.+1.6*step(.985,seed.w)*(.5+.5*sin(time*2.2+seed.x*70.));
  float halo=step(.90,seed.z);                               // un grain sur dix est un large halo très doux: la lueur autour des traits
  float px=looks.x*pixels*focal/z*.0125*(1.+fly*.5);
  gl_PointSize=max(1.4,px*mix(spark,11.,halo));
  float grain=min(1.,px/1.4)*mix(1.,.045,halo);
  // le jour, la lumière ne se voit pas sur un ciel clair: les grains deviennent de l'encre, plus foncée et plus saturée
  ink=pow(c,vec3(1.9))*mix(.40,.80,smoothstep(.2,.8,c.r-c.b));
  cover=min(1.,rim*looks.y*1.15)*min(1.,px/1.4)*mix(1.,.05,halo)*(1.-.3*fly);
  tint=c*rim*looks.y*spark*grain*(1.-.35*fly)*.80;
}`;
export const DUST_FRAGMENT = `#version 300 es
precision highp float;
in vec3 tint, ink; in float cover; uniform float day; out vec4 color;
void main(){ vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.) discard; float a=exp(-r*3.2)*(1.-r); float k=cover*min(1.,a*1.5); color=vec4(mix(tint*a+tint.ggg*a*a*.16,ink*k,day),k*day); }`;

// Arbres, fleurs et ruches: des grains opaques, éclairés par le soleil ou par la lune. `grow`: ils poussent du sol (0 à 1).
export const LAND_VERTEX = `#version 300 es
precision highp float;
in vec3 pos,nrm,col; in vec2 looks;
uniform float time, aspect, focal, pixels, still, day, grow; uniform vec2 shift; uniform vec3 eye; uniform mat3 view;
out vec4 paint;
void main(){
  float late=fract(sin(dot(floor(pos.xz*.45),vec2(12.99,78.23)))*4375.5);
  float k=smoothstep(0.,1.,clamp(grow*1.6-late*.6,0.,1.)); vec3 p=pos; p.y*=k;
  p.x+=still*looks.y*p.y*.018*sin(time*1.1+pos.x*.8+pos.z*.5+pos.y*1.5);
  vec3 v=transpose(view)*(p-eye); float z=max(.2,-v.z);
  gl_Position=vec4(v.x*focal/aspect/z+shift.x,v.y*focal/z+shift.y,0.,1.);
  if(-v.z<.6) gl_Position=vec4(2.,2.,0.,1.);
  float px=looks.x*pixels*focal/z*.0125; gl_PointSize=max(1.5,px*k);
  float up=dot(nrm,vec3(-.38,.78,.50)), rim=pow(1.-abs(dot(nrm,normalize(eye-p))),2.);
  vec3 sunny=col*(.74+.36*up)+vec3(.16,.12,.04)*rim, moonlit=col*vec3(.20,.29,.28)*(.75+.5*up)+vec3(.34,.36,.24)*rim*max(0.,.35+nrm.y);
  float mist=smoothstep(9.,62.,z)*.80;
  sunny=mix(sunny,vec3(.90,.88,.76),mist); moonlit=mix(moonlit,vec3(.046,.066,.062),mist*.8);
  float low=max(smoothstep(-.12,-.8,gl_Position.y),${SIDE('gl_Position.xy')});
  paint=vec4(mix(moonlit*(1.-.62*low),mix(sunny,vec3(.980,.965,.914),.90*low),day),min(1.,px/1.5)*smoothstep(0.,.25,k)*mix(1.,.40,low));
}`;
export const LAND_FRAGMENT = `#version 300 es
precision mediump float;
in vec4 paint; out vec4 color;
void main(){ vec2 d=gl_PointCoord*2.-1.; float a=paint.a*smoothstep(1.,.55,dot(d,d)); color=vec4(paint.rgb*a,a); }`;

// Le ciel et le sol sont calculés sur une image plus petite, puis agrandis: plusieurs fois moins de travail pour le téléphone.
export const COPY_FRAGMENT = `#version 300 es
precision mediump float;
in vec2 ndc; out vec4 color; uniform sampler2D picture;
void main(){ color=vec4(texture(picture,ndc*.5+.5).rgb,1.); }`;
