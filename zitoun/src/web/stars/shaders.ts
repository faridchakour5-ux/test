// Petits programmes exécutés par la carte graphique (WebGL2). Ciel, lune et mer d'un côté; grains lumineux de l'autre.
export const MAX_RIPPLES = 5;

export const SKY_VERTEX = `#version 300 es
in vec2 corner; out vec2 ndc;
void main(){ ndc=corner; gl_Position=vec4(corner,0.,1.); }`;

export const SKY_FRAGMENT = `#version 300 es
precision highp float;
in vec2 ndc; out vec4 color;
uniform float time, aspect, focal; uniform vec2 shift; uniform vec3 eye; uniform mat3 view; uniform vec3 moon; uniform vec3 glow;
uniform vec3 ripples[${MAX_RIPPLES}];
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec3 sky(vec3 d, float detail){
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
void main(){
  vec2 p=ndc-shift; vec3 d=normalize(view*vec3(p.x*aspect,p.y,-focal));
  vec3 c;
  if(d.y>0.) c=sky(d,1.);
  else {
    float t=-eye.y/min(d.y,-.0006); vec3 w=eye+d*t; float far=1./(1.+t*t*.0035);
    vec2 a=w.xz*vec2(1.,1.7); vec2 s=vec2(0.);
    float e=.06; float n0=fbm(a*1.5+time*vec2(.10,.22));
    s+=vec2(fbm((a+vec2(e,0.))*1.5+time*vec2(.10,.22))-n0,fbm((a+vec2(0.,e))*1.5+time*vec2(.10,.22))-n0)/e*.115;
    s+=vec2(cos(a.x*5.+time*1.1+n0*5.),cos(a.y*7.-time*1.4+n0*6.))*.026;
    float ring=0.;
    for(int i=0;i<${MAX_RIPPLES};i++){ float age=time-ripples[i].z; if(ripples[i].z<0.||age>5.) continue; vec2 k=w.xz-ripples[i].xy; float l=length(k)+.001; float wv=exp(-pow((l-age*.95)*3.2,2.))*exp(-age*.75); s+=k/l*cos((l-age*.95)*17.)*wv*.42; ring+=wv*(.5+.5*cos((l-age*.95)*17.)); }
    s*=far; vec3 nrm=normalize(vec3(-s.x,1.,-s.y)); vec3 r=reflect(d,nrm); r.y=abs(r.y);
    float fres=.05+.95*pow(1.-max(dot(-d,nrm),0.),4.);
    c=vec3(.006,.022,.028)+sky(normalize(r),0.)*fres*.85;
    c+=glow*.055*exp(-dot(w.xz,w.xz)*.42)*(.6+.8*n0);        // reflet diffus du produit sur l'eau
    c+=mix(glow,vec3(1.,.9,.7),.5)*ring*.16;
    c=mix(c,vec3(.16,.135,.095),smoothstep(12.,170.,t)*.85);  // brume: l'horizon se fond dans le ciel
  }
  // haut et bas assombris: le texte posé dessus reste lisible
  c*=1.-.50*smoothstep(.45,1.,ndc.y); c*=1.-.62*smoothstep(-.15,-.8,ndc.y);
  c+=(hash(gl_FragCoord.xy)-.5)/255.;
  color=vec4(pow(c,vec3(.86)),1.);
}`;

const POINT_INPUTS = `in vec3 posA,nrmA,colA,posB,nrmB,colB; in vec2 looksA,looksB; in vec4 seed;`;
export const DUST_VERTEX = `#version 300 es
precision highp float;
${POINT_INPUTS}
uniform float time, aspect, focal, morph, turn, pixels, mirror, still; uniform vec2 shift; uniform vec3 eye; uniform mat3 view;
out vec3 tint;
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
  vec3 q=p; if(mirror>.5){ q.y=-q.y; q.x+=.055*sin(q.y*13.+time*1.7+q.z*4.)*min(1.,-q.y); }
  vec3 v=transpose(view)*(q-eye); float z=max(.2,-v.z);
  gl_Position=vec4(v.x*focal/aspect/z+shift.x,v.y*focal/z+shift.y,0.,1.);
  if(mirror>.5&&q.y>-.01) gl_Position=vec4(2.,2.,0.,1.);
  vec3 toEye=normalize(eye-p); float l=dot(n,n); float rim=l>.1?.20+1.35*pow(1.-abs(dot(normalize(n),toEye)),2.6):.85;
  float spark=1.+1.6*step(.985,seed.w)*(.5+.5*sin(time*2.2+seed.x*70.));
  float halo=step(.90,seed.z);                               // un grain sur dix est un large halo très doux: la lueur autour des traits
  float px=looks.x*pixels*focal/z*.0125*(1.+fly*.5);
  gl_PointSize=max(1.4,px*mix(spark,11.,halo));
  float grain=min(1.,px/1.4)*mix(1.,.045,halo);
  tint=c*rim*looks.y*spark*grain*(1.-.35*fly)*(mirror>.5?.34*exp(q.y*.55)*smoothstep(-.72,-.12,gl_Position.y):.80);
}`;
export const DUST_FRAGMENT = `#version 300 es
precision highp float;
in vec3 tint; out vec4 color;
void main(){ vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.) discard; float a=exp(-r*3.2)*(1.-r); color=vec4(tint*a+tint.ggg*a*a*.16,1.); }`;
