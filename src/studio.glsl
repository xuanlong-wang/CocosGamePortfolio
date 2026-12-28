// Analytic strips and diffuse panels model a photo studio around the sculpture.
// Colour values below are display-referred. The refractive pass samples the
// same studio plus the geometry rendered into a separate colour attachment.
varying vec3 norm;
varying vec3 localPos;
varying vec3 localNorm;
varying vec3 viewPos;
uniform float finish;
uniform float time;
uniform vec2 hit;
uniform vec2 size;
uniform sampler2D behind;
float sat(float x){ return clamp(x,0.,1.); }
float band(float x,float w,float b){return 1.-smoothstep(w,w+b,abs(x));}
float noise(vec2 p){
  return fract(52.982 * fract(.06711056*p.x+.00583715*p.y));
}
vec3 studio(vec3 r, float rough) {
  vec2 uv=vec2(atan(r.x,r.z),asin(clamp(r.y,-.9999,.9999)));
  float k = rough + .012;
  float x = uv.x-.14*uv.y;
  float y = uv.y+.15*sin(uv.x*2.3);
  float intensity = .035+.12*sat(.5+.65*r.y);
  intensity += .31*band(y-.36,.03,k+.58);
  intensity += .91*band(y-.75,.10,k)*band(x+.4,.81,k);
  intensity += .83*band(y+.84,.083,k)*band(x-1.3,.94,k);
  intensity += .83*band(x+1.58,.076,k)*band(y-.24,.56,k);
  intensity += .58*band(x-2.42,.18,k)*band(y+.07,.32,k);
  intensity += .74*band(x-1.42,.04,k)*band(y+.3,.66,k);
  intensity += .42*band(y+.41,.014,k)*band(x+.3,.84,k);
  intensity += .35*band(y+.68,.1,k+.25)*band(x+2.,.9,k);
  vec3 tint=mix(vec3(.74,.82,1.),vec3(1.,.97,.95),sat(abs(y)*.6+intensity-.36));
  return intensity*tint;
}
float sdRect(vec2 p,vec2 b) {
  vec2 q=abs(p)-b;
  return length(max(q,vec2(0.)))+min(max(q.x,q.y),0.);
}
vec3 spectrum(float x) {
  return .58+.42*cos(x+vec3(0.,2.35,4.65));
}
vec3 glass(vec3 n, vec3 v, vec3 r, float rim, bool bubble) {
  vec2 p = localPos.xy;
  float d = -min(sdRect(p,vec2(3.30,1.10)),sdRect(p,vec2(1.10,3.30)));
  d = max(d,.001);
  float curved = length(localNorm.xy);
  vec2 uv = gl_FragCoord.xy / size;
  vec2 bias = n.xy*.085;
  bias += (n.xy + p*.12)*.06 + v.xy*.12;
  float internal = bubble ? rim : .54*curved + .23*band(d-.40,.0,.24);
  vec2 shift = normalize(n.xy+.0001)*(.002+.017*internal);
  vec2 samplePos=uv-bias;
  vec3 back = vec3(texture2D(behind,samplePos+shift).r,texture2D(behind,samplePos).g,texture2D(behind,samplePos-shift).b);
  vec3 base = back*.49 + vec3(.058,.078,.115) + studio(r,.16)*.10;
  float dist = distance(viewPos.xy,hit);
  float glint = exp(-pow(dist/.92,2.));
  base += mix(vec3(0.,.67,.94),vec3(.39,.13,.84),sat(.18+1.2*(hit.y-viewPos.y)+.78*(viewPos.x-hit.x)))*glint;
  if (!bubble) {
    // A second refracted edge at the rear surface and a film of spectral highlights.
    vec2 b = p + vec2(.32,.34) + vec2(v.x,v.y)*.6;
    float edge = -min(sdRect(b, vec2(3.23,1.03)), sdRect(b,vec2(1.03,3.23)));
    float stripe = p.x*.36 - p.y*.68 + .08*cos(p.y*2.+time*.32);
    base += vec3(.1,.13,.17)*band(stripe+.68,0.,.64);
    base += vec3(.15,.17,.21)*band(stripe-.26,0.,.54)*smoothstep(-2.,2.,p.x);
    base += vec3(.35,.38,.52)*band(stripe+1.05,.023,.24)*band(p.x+1.1,.03,1.3);
    base += spectrum(edge*21. + p.x-p.y)*(.4*band(edge,.015,.13)+.16*band(edge-.17,0.,.22));
    base += (.12+.55*rim)*spectrum(17.*d+stripe*3.)*band(d-.44,0.,.2);
    base += vec3(.22,.3,.4)*band(d-.31,.0,.038);
  }
  vec3 reflected=studio(r,.032);
  vec3 film=spectrum(15.*curved+2.2*r.z+2.*r.x+3.*p.y)*(.24+.16*cos(21.*curved));
  float sheen = sat(.02+rim*.37+curved*.63);
  vec3 c = mix(base,reflected*.85+film, sheen);
  if(!bubble && curved>.92) {
    float side = .5+.5*cos(7.*localPos.z+2.*p.y);
    c = mix(c,studio(normalize(r+vec3(0.,localPos.z,0.)),.08)*.52+.42*film,.32+.55*side);
  }
  c += vec3(.22,.31,.43)*rim + .24*rim*glint;
  c += glint * mix(vec3(.015,.68,.84),vec3(.42,.06,.78),smoothstep(-.1,.65,viewPos.x-hit.x));
  c += vec3(.78,.86,1.)*(.76*pow(rim,8.)+.14*band(curved-.88,.0,.067));
  return c;
}
void main() {
  vec3 n=normalize(norm);
  vec3 v=normalize(-viewPos);
  vec3 r=reflect(-v,n);
  float rim=1.-sat(dot(n,v));
  float key=sat(dot(n,normalize(vec3(-.6,.9,.14))));
  float grain=noise(gl_FragCoord.xy)-.5;
  vec3 col;
  if (finish == 0. || finish == 1.) {
    col=glass(n,v,r,rim,finish==1.);
  } else if (finish == 2.) {
    // Moulded graphite, lit with a broad kicker and fine stippling.
    col = vec3(.073,.082,.112)+vec3(.31,.34,.42)*pow(key,1.35)+.11*rim;
    col *= .35+.65*smoothstep(-1.5,1.2,localPos.y);
    col+=grain*(.042+key*.1);
  } else if(finish==3.) {
    col=studio(r,.05)*.9+vec3(.078,.086,.125)+.2*rim;
    col+=vec3(.095,.10,.13)*exp(-pow((r.y+.5)/.23,2.));
  } else if (finish==4.) {
    col=vec3(.015,.051,.22) + vec3(.056,.19,.65)*key + studio(r,.03)*vec3(.28,.42,.8);
    col+=.57*pow(sat(r.y),19.)+.11*rim;
    col *= 1.-.32*band(localPos.y,.008,.019);
  } else if(finish==5.) {
    col=vec3(.27,.30,.41)+.24*key+.23*rim+studio(r,.34)*.19;
    col+=vec3(.02,.0,.12)*sat(-r.x);
  } else {
    float theta=atan(localPos.z,localPos.x);
    float line=cos(theta*12.+.3);
    float brushed=length(localPos.xz);
    if (abs(localNorm.y)>.91) {
      float s = pow(.5+.5*cos(theta*3.+.68),3.);
      col = vec3(.38,.38,.42)+s*vec3(.47,.47,.5)+.07*line+.055*grain;
      col+=.029*cos(255.*brushed);
      col+=.12*n.x;
    } else {
      col = vec3(.13,.14,.18)+.55*studio(r,.17)+key*.13;
      if (finish==6.) {
        float cut=sin(theta*68.+localPos.y*37.)*cos(theta*68.-localPos.y*37.);
        col+=vec3(.33,.35,.4)*cut+.12*grain;
      }
    }
    col+=.07*rim;
  }
  gl_FragColor=vec4(col+grain*.009,1.);
}
