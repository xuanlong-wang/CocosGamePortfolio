precision highp float;
varying vec3 local,world,norm,localN;
uniform int uMat;
uniform vec4 uFx;
uniform float uLight;
uniform mat3 uModel;
const float PI=3.141593;
const vec3 ice=vec3(.47,.94,1.);
const vec3 iris=vec3(.67,.46,1.);
const vec3 pearl=vec3(1.,.976,.955);
float sat(float v){return clamp(v,0.,1.);}
float sq(float a){return a*a;}
float bell(float v,float s){float u=v/s;return exp(-u*u);}
float beam(vec3 r,vec3 axis,float expn){return pow(sat(dot(r,normalize(axis))),expn);}
float strip(float d,float width,float edge){return 1.-smoothstep(width-edge,width+edge,abs(d));}
float rand(vec2 uv){
  vec3 p=fract(vec3(uv.xyx)*vec3(.1031,.1099,.1378));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
vec3 spectrum(float phase){return .5+.5*cos(6.28318*(phase+vec3(.0,-.3333,-.6667)));}
vec3 softbox(vec3 r,vec3 q,vec2 s,float tilt,float softness){
  q=normalize(q);
  vec3 side=normalize(cross(q,vec3(0.,1.,0.)));
  vec3 up=cross(side,q);
  vec2 m=vec2(dot(r,side),dot(r,up));
  m=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*m;
  vec2 k=abs(m)-s;
  float shape=1.-smoothstep(-softness,softness,max(k.x,k.y));
  return vec3(shape*smoothstep(.28,.70,dot(q,r)));
}
vec3 studio(vec3 r){
  vec3 sky=mix(vec3(.036,.037,.059),vec3(.49,.51,.63),smoothstep(-.28,.94,r.y));
  sky+=.45*vec3(.87,.92,1.)*beam(r,vec3(-.81,.8,.59),7.);
  sky+=.55*vec3(.95,.78,1.)*beam(r,vec3(.56,-.58,-.57),15.);
  sky+=1.51*softbox(r,vec3(-.33,.71,.55),vec2(.52,.077),-.22,.027);
  sky+=.92*vec3(.8,.91,1.)*softbox(r,vec3(.8,.1,-.2),vec2(.045,.59),.18,.022);
  sky+=.86*vec3(.91,.84,1.)*softbox(r,vec3(-.84,-.09,-.1),vec2(.065,.37),-.35,.026);
  sky+=1.15*softbox(r,vec3(.32,-.92,.21),vec2(.38,.076),.22,.034);
  sky+=.48*ice*softbox(r,vec3(-.36,.2,-1.),vec2(.28,.12),-.45,.075);
  return sky;
}
float crossInset(vec2 p) {
  vec2 q=abs(p);
  if(q.y>q.x) q=q.yx;
  if(q.x>.875 && q.y>.229)return .125-length(q-vec2(.875,.229));
  if(q.x<.451)return length(q-vec2(.451))-.097;
  return min(1.-q.x,.354-q.y);
}
float boxsd(vec2 p,vec2 r,float b){vec2 k=abs(p)-r+b;return length(max(k,0.))+min(max(k.x,k.y),0.)-b;}
float segment(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));}
float etch(vec2 p){
  if(uMat==5){
    p=mat2(.985,.174,-.174,.985)*p;
    return min(boxsd(p,vec2(.49,.071),.04),boxsd(p.yx,vec2(.49,.071),.04));
  }
  vec2 a=vec2(-.28,.395),b=vec2(.432,0.),c=vec2(-.28,-.395);
  return min(min(segment(p,a,b),segment(p,a,c)),segment(p,b,c))-.066;
}
vec3 metal(vec3 N,vec3 R,vec3 V){
  float theta=atan(local.y,local.x);
  float radius=length(local.xy);
  float noise=rand(floor((local.xy+local.z*.21)*950.));
  float rot=theta+uFx.x*.08+world.y*.072+uModel[0].z;
  float soft=sin(2.*rot+.3*sin(2.*rot))*cos(rot*2.);
  float cone=.43+.16*cos(rot*4.)+.18*cos(rot*6.+1.)+.14*sin(rot*2.-.7)+.17*soft;
  cone+=.34*pow(abs(sin(2.*rot-.7)),15.);
  float groove=.026*sin(radius*540.)+.017*sin(radius*198.)+.045*(noise-.45);
  float rim=smoothstep(.945,.96,radius);
  vec3 face=vec3(.299,.304,.35)+vec3(.758,.75,.787)*(cone+groove);
  face+=.06*pow(sat(1.-radius),2.);
  face+=vec3(.31,.35,.41)*strip(radius-.919,.007,.007);
  face*=1.-.22*strip(radius-.895,.01,.009);
  if(uMat==5 || uMat==6){
    float d=etch(local.xy);
    float carved=1.-smoothstep(-.016,.016,d);
    vec3 line=mix(vec3(.065,.069,.102),vec3(.24,.25,.3),sat(dot(R,normalize(vec3(.3,-1.,.45)))));
    face=mix(face,line,carved);
    face+=.32*strip(d-.016,.009,.014)*(.46+.54*sin(theta*3.));
  }
  vec3 reflection=studio(R);
  float knurl=sin(theta*116.+local.z*113.)*sin(theta*116.-local.z*113.);
  float band=strip(abs(local.z)-.42,.037,.012);
  float nl=sat(dot(N,normalize(vec3(-.86,.55,.3))));
  vec3 side=(vec3(.155,.17,.213)+.55*reflection+vec3(.46,.48,.58)*nl)*(.83+.41*knurl+.18*noise);
  side=mix(side,vec3(.15)+.64*reflection,band);
  vec3 top=mix(side,reflection*.82+.16,smoothstep(.15,.26,abs(localN.z)));
  return mix(top,face,smoothstep(.974,.998,abs(localN.z))*(1.-rim*.33));
}
vec3 dark(vec3 N,vec3 R,vec3 V,float fabric){
  float l=sat(dot(N,normalize(vec3(-.65,.79,.28))));
  float back=sat(dot(N,normalize(vec3(.15,.78,-.57))));
  float rim=1.-abs(dot(N,V));
  float grain=rand(floor((local.xy+local.z*.62)*684.));
  float weave=sin(local.x*332.+local.y*223.+local.z*143.)*sin(local.y*358.-local.x*223.-local.z*97.);
  vec3 light=vec3(.13,.14,.176)*l*l+.067*vec3(.88,.93,1.)*l+vec3(.28,.32,.45)*back;
  light+=.48*vec3(.8,.84,1.)*beam(R,vec3(-.51,.85,-.45),15.);
  light+=.17*vec3(.4,.49,.78)*beam(R,vec3(1.,-.28,.08),9.);
  light+=.13*rim*rim*vec3(.46,.54,.81);
  return (vec3(.045,.047,.064)+light)*(.949+fabric*(grain*.12+weave*.078));
}
vec3 lavender(vec3 N,vec3 R,vec3 V){
  float l=dot(N,normalize(vec3(-.43,.86,.51)));
  float rim=1.-abs(dot(N,V));
  vec3 tint=mix(vec3(.24,.26,.37),vec3(.71,.747,.968),.44+.56*l);
  tint+=.107*studio(R)+.185*beam(R,vec3(.31,1.,.55),20.);
  tint+=.1*rim*rim;
  if(uMat==7) {
    float edge=boxsd(local.xy,vec2(.604),.178);
    tint-=vec3(.19,.17,.16)*strip(edge,.044,.047)*smoothstep(.5,.99,localN.z);
    tint+=.17*bell(edge+.079,.056)*localN.z;
  }
  return tint;
}
vec3 blueKey(vec3 N,vec3 R,vec3 V){
  float l=sat(dot(normalize(vec3(-.25,.83,.45)),N));
  float gl=smoothstep(.26,.34,l);
  vec3 body=mix(vec3(.023,.042,.191),vec3(.017,.134,.745),smoothstep(-.17,.32,N.y));
  body+=vec3(.079,.188,.37)*gl+.16*vec3(.34,.55,1.)*studio(R);
  body+=.28*vec3(.56,.74,1.)*softbox(R,vec3(-.44,.74,.58),vec2(.53,.064),.12,.036);
  body+=.35*vec3(.28,.46,1.)*strip(abs(localN.y)-.44,.038,.034);
  body+=.36*pow(1.-sat(dot(V,N)),3.)*vec3(.4,.65,1.);
  body*=1.-.61*strip(local.x,.011,.01);
  body+=.18*strip(local.x-.017,.006,.005);
  return body;
}
vec3 bubble(vec3 N,vec3 R,vec3 V){
  float depth=sat(dot(V,N));
  float rim=1.-depth;
  vec3 reflection=studio(R);
  vec3 T=refract(-V,N,.7);
  vec3 back=normalize(T+N*.33);
  float lum=bell(R.y+.18+.34*R.x,.38);
  float wave=sin(5.*N.y+2.*N.x+uFx.x*.21);
  vec3 base=mix(vec3(.085,.097,.143),vec3(.283,.307,.392),.44+.46*wave);
  base+=vec3(.28,.31,.415)*pow(rim,1.45)+.26*studio(back);
  base+=vec3(.14,.14,.16)*bell(N.y+.48+.19*N.x,.044);
  if(uMat==3){
    vec3 prizm=spectrum(.44+1.21*rim+.28*N.x+N.y*.26+uFx.x*.038);
    float film=.062+.44*bell(depth-.57,.24)+.15*lum;
    base=mix(base*.79,base*prizm+.66*prizm+.04,film);
    base+=ice*.33*strip(depth-.25,.037,.068);
  }
  float gleam=1.7*beam(R,vec3(-.58,.62,.68),61.)+.72*beam(R,vec3(.42,-.32,-.8),44.);
  vec3 shine=(.54+rim*.49)*reflection+gleam;
  shine+=.5*softbox(R,vec3(.05,.62,.71),vec2(.49,.086),.28,.023);
  return base+(uMat==3?.56:.76)*shine+.24*vec3(.64,.85,1.)*pow(rim,4.);
}
vec3 opal(vec3 N,vec3 R,vec3 V) {
  float t=uFx.x;
  float hit=uFx.y;
  float hover=uFx.z;
  float sweep=uFx.w;
  vec2 p=local.xy;
  float d=crossInset(p);
  float f=sat(dot(N,V));
  float fz=abs(localN.z);
  float signZ=sign(localN.z);
  vec3 cam=vec3(uModel[0].z,uModel[1].z,uModel[2].z);
  vec2 shift=cam.xy*signZ;
  float lineX=world.x*.47+world.y*.82;
  float phi=dot(p,vec2(-.58,.94))+.62*cam.x-.39*cam.y;
  float delta=sin(1.3*t+.9*world.x-.92*world.y);
  float diagonal=p.x+.43*p.y+shift.x*.81;
  float edge=1.-smoothstep(.047,.238,d);
  float deep=max(.0,crossInset(p-shift*.22));
  vec3 reflection=studio(R);
  float sheen=bell(phi-.1+.35*delta,.48);
  float lowBand=bell(world.y+.25+.37*world.x+.32*cam.y,.24);
  float highBand=bell(world.y-.47+.09*world.x+.5*cam.y,.29);
  float shade=sat(.56+.24*lineX+.17*delta-.26*world.x);
  vec3 surface=mix(vec3(.08,.096,.133),vec3(.361,.379,.477),shade);
  surface+=.116*vec3(.83,.88,1.)*sheen;
  surface+=vec3(.1,.18,.211)*lowBand+.12*vec3(1.,.77,.95)*highBand;
  surface+=.068*vec3(.91,.82,1.)*sin(phi*4.5-.34*t);
  surface+=vec3(.055,.047,.09)*cos(diagonal*5.8-.55*t);
  vec3 spectral=spectrum(.57+4.74*d+.16*world.x-.24*world.y+.18*cam.x+.14*cam.y+.045*t);
  vec3 prismatic=spectrum(1.38+3.5*d+.21*p.x-.16*p.y+.28*cam.x-.7*cam.y+.032*t);
  float border=bell(d-.12,.05);
  float caustic=bell(deep-.074,.077);
  float flare=bell(d-.072,.009);
  float sweepLine=bell(diagonal-sweep,.19)+.44*bell(diagonal-sweep-.23,.043);
  float headlight=bell(diagonal-.24*sin(.8*t)-.54*cam.x,.33);
  float neck=bell(d-.062,.079)*(.32+.78*headlight);
  float beam1=bell(phi+.7*sin(t*.63),.48);
  surface*=.903-.31*edge;
  surface+=border*(.043+spectral*.369)*(.71+.37*beam1);
  surface+=caustic*(.048+.2*prismatic)*(.47+.76*headlight);
  surface+=.32*bell(d-.166,.017)*(.11+.38*prismatic);
  surface+=.14*bell(d-.234,.042)*vec3(.4,.54,.62);
  surface+=neck*(.11+.485*prismatic)*(.23+.43*sheen);
  surface+=flare*(.26+.31*beam1)*(.39+.68*spectral);
  surface+=reflection*(.04+.061*edge+.35*pow(1.-f,3.));
  surface+=.05*beam(R,vec3(-.36,.63,1.),13.)*vec3(.89,.87,1.);
  surface+=.058*vec3(.57,.81,1.)*bell(lineX-.078*sin(t*.62)+.009,.14);
  surface+=caustic*bell(d-.087,.008)*(.25+.42*prismatic);
  surface-=vec3(.11,.10,.082)*bell(d-.099,.011);
  surface+=vec3(.66,.815,1.)*(.13*hover+hit*.47)*(.36+.62*edge);
  surface+=sweepLine*(.14+hit*.35)*(.68+.49*edge)*vec3(.86,.95,1.);
  float sideZ=local.z*signZ;
  float k=local.z/.232;
  float stripes=(.2+.6*bell(k-.85,.095)+.6*bell(k+.78,.21));
  float wall=dot(N,normalize(vec3(-.7,.65,.39)));
  vec3 wallColor=mix(vec3(.079,.103,.16),vec3(.329,.385,.48),.6+.46*wall);
  vec3 holo=spectrum(.54+.31*k+.24*world.x+.12*world.y+.031*t+N.x*.18);
  wallColor*=.66+.35*bell(k-.17,.51);
  wallColor+=holo*(.11+stripes*.18);
  wallColor+=vec3(.092,.19,.218)*(.65+.34*world.x+.12*k);
  wallColor+=reflection*(.18+.53*pow(1.-f,2.))+.23*vec3(.33,.74,.93)*bell(k+.35,.22);
  wallColor+=.22*ice*bell(k+.57,.035);
  wallColor-=.16*bell(k-.45,.12);
  wallColor+=.43*vec3(.92,.9,1.)*bell(k+.71,.055);
  vec3 bevelColor=vec3(.063,.072,.118)+reflection*.49+holo*.17;
  bevelColor+=ice*bell(fz-.32,.085)*.42;
  bevelColor+=prismatic*bell(fz-.82,.088)*.32;
  bevelColor+=.47*pow(1.-f,4.)*pearl;
  bevelColor+=.53*bell(fz-.94,.048)*(.19+.74*beam1)*pearl;
  bevelColor+=.55*bell(fz-.47,.064)*(.24+.8*headlight)*vec3(.72,.95,1.);
  vec3 result=mix(wallColor,bevelColor,smoothstep(.04,.32,fz));
  result=mix(result,surface,smoothstep(.938,.999,fz));
  float sparkle=1.23*beam(R,vec3(-.36,.68,.67),160.)+.83*beam(R,vec3(.52,.74,.396),110.);
  result+=sparkle*mix(.76,.066,smoothstep(.84,.99,fz))+(.54*stripes+.42*edge)*sweepLine*hit*vec3(.6,.91,1.);
  float peak=max(result.r,max(result.g,result.b));
  if(peak>.72)result*=(.72+.28*(1.-exp(-3.57*(peak-.72))))/peak;
  return result;
}
void main(){
  vec3 N=normalize(norm);
  vec3 V=normalize(vec3(0.,0.,11.765)-world);
  vec3 R=reflect(-V,N);
  vec3 color;
  if(uMat==0) color=opal(N,R,V);
  else if(uMat==1 || uMat==2)color=dark(N,R,V,1.);
  else if(uMat==3 || uMat==4)color=bubble(N,R,V);
  else if(uMat==5 || uMat==6 || uMat==9)color=metal(N,R,V);
  else if(uMat==7 || uMat==10)color=lavender(N,R,V);
  else color=blueKey(N,R,V);
  color+=.013*(rand(gl_FragCoord.xy)-.5);
  color=mix(vec3(.036,.041,.063),color,uLight);
  gl_FragColor=vec4(clamp(color,0.,1.),1.);
}
