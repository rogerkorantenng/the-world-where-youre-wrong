// Shaders for the stadium. Everything is one perspective view with a shifted lens, so the pillars stay upright.
export function program(gl, vs, fs) {
  const id = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(id, s); }
  gl.linkProgram(id); if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(id));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(id, i).name; u[x] = gl.getUniformLocation(id, x); }
  return { id, u };
}
const HEAD = 'precision highp float;\nuniform vec4 uView, uCam; uniform vec2 uRes;\n';
// uView: scale x, scale y, lens shift, zoom.  uCam: position, and the height the zoom is centred on.
const PROJ = HEAD + `vec4 proj(vec3 p){ vec3 v=p-uCam.xyz; float z=max(-v.z,.5); float s=uView.z*-1.; s=-s; float y=(uView.y*v.y); return vec4(uView.x*v.x, y + z*((s-uCam.w)*uView.w+uCam.w), 0., z); }\n`;
const NOISE = `float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }\n`;

export const SKY = [`layout(location=0) in vec2 a; out vec2 q; ${''}void main(){ q=a; gl_Position=vec4(a*2.-1.,0.,1.); }`,
  HEAD + NOISE + `in vec2 q; out vec4 o; uniform vec2 uSky; void main(){ float h=q.y; vec3 c=mix(vec3(.075,.17,.24),vec3(.008,.022,.045),smoothstep(.45,1.,h));
  c+=vec3(.05,.1,.14)*uSky.x*smoothstep(.55,.0,abs(h-.86))*.8; float n=noise(q*vec2(5.,9.)+uSky.y*.02)*.6+noise(q*vec2(11.,21.)-uSky.y*.03)*.4; c*=.8+.45*n;
  c+=(hash(gl_FragCoord.xy)-.5)*.012; o=vec4(c,1.); }`];

export const MESH = [PROJ + `layout(location=0) in vec3 a; layout(location=1) in vec2 b; layout(location=2) in float k; layout(location=3) in float l; out vec3 w; out vec2 uv; flat out float kind; out float li; void main(){ w=a; uv=b; kind=k; li=l; gl_Position=proj(a); }`,
  HEAD + NOISE + `in vec3 w; in vec2 uv; flat in float kind; in float li; out vec4 o; uniform vec4 uLight, uCoin; uniform float uTall, uIn; uniform vec2 uDust;
  float line(float d,float t){ float a=fwidth(d); return smoothstep(t+a,t-a,abs(d)); }
  void main(){ vec3 c; float P=uLight.x;
    if(kind<.5){ // grass: mown bands, blades, painted lines, pools of light
      vec2 g=w.xz; vec2 q=g-uCoin.xz; float band=smoothstep(-.04,.04,sin(atan(g.x,8.-g.y)*34.)); vec3 grass=mix(vec3(.036,.135,.062),vec3(.058,.185,.078),band);
      float fw=max(fwidth(g.x),fwidth(g.y)*.35); float bl=noise(g*vec2(9.,5.))*.5+noise(g*vec2(23.,11.))*.5; grass*=mix(1.,.62+.76*bl,smoothstep(.22,.02,fw)); grass*=.86+.28*noise(g*.35);
      float pool=.34+.95*exp(-dot(q,q)/170.)+.5*exp(-pow(length(vec2(g.x*.5,g.y+31.))/9.,2.)); c=grass*pool*mix(P,1.,.25*uLight.w)*1.35;
      c+=vec3(.05,.08,.1)*P*smoothstep(-16.,-36.,g.y)*.5;
      float r=length(q), wear=.6+.5*noise(g*6.); float ln=max(line(r-uCoin.w*2.35,.075),line(g.y+33.4,.1)); c=mix(c,vec3(.72,.8,.8)*pool*P,ln*.62*wear);
      float sh=mix(1.08,1.9,uLight.z), d=length(q*vec2(1.,1.)-vec2(.25,.15)*uCoin.w*(1.+uLight.z*3.))/(uCoin.w*sh); { float rr=(r-uDust.x)/(uCoin.w*.5); c+=vec3(.30,.36,.30)*uDust.y*exp(-rr*rr*4.)*(.5+.8*noise(g*3.)); }
      c*=1.-uIn*(.82-.26*uLight.z)*smoothstep(1.1,mix(.82,.1,uLight.z),d);
    } else if(kind<1.5){ // concrete steps, with stairways
      float s=fract(uv.y); vec3 b=vec3(.16,.225,.275); c=b*li*P*(s>.85?1.5:mix(.38,.7,s)); c*=.8+.4*noise(w.xy*2.);
    } else if(kind<2.5){ c=vec3(.07,.11,.145)*li*P*3.*(1.-uv.y*.5); float m=abs(fract(uv.x*36.)-.5); c*=.75+.5*smoothstep(.44,.4,m);
    } else if(kind<3.5){ // roof underside: ribs running to the edge
      float a=atan(w.x,8.-w.z)*57.3; float rib=abs(fract(a*.42)-.5)*2.; float aw=fwidth(a*.42)*2.; float ri=smoothstep(.12+aw,.12,1.-rib); float pu=smoothstep(.1,.04,abs(fract(uv.y*7.)-.5));
      c=vec3(.022,.042,.06)*(.5+li*.9); c+=vec3(.05,.075,.095)*ri*(.25+li)+vec3(.03,.05,.065)*pu*li; c*=mix(.3,1.,P); c+=vec3(.07,.1,.13)*P*pow(uv.y,5.);
    } else if(kind<4.5){ c=mix(vec3(.09,.13,.16),vec3(.2,.26,.3),uv.y)*mix(.3,1.,P);
    } else if(kind<5.5){ float m=abs(fract(uv.x*18.)-.5); c=mix(vec3(.03,.055,.075),vec3(.085,.13,.165),uv.y)*li*P*1.7; c*=mix(1.,.45,smoothstep(.485,.495,m)); c+=vec3(.02,.06,.03)*(1.-uv.y)*P;
    } else if(kind<6.5) c=vec3(.62,.7,.75)*mix(.25,1.,P)*.8;
    else if(kind<7.5) c=mix(vec3(.10,.15,.19),vec3(.21,.29,.35),uv.y)*li*P*(uv.y>.93?1.7:1.);
    else { float d=max(abs(uv.x)-.62,uv.y-.70); float in1=smoothstep(.0,-.03,d), fr=smoothstep(.10,.07,d)*(1.-in1); vec3 hall=mix(vec3(.55,.68,.76),vec3(.16,.24,.30),smoothstep(.0,.75,uv.y))*(1.-.5*abs(uv.x)); c=mix(vec3(.09,.135,.17)*(uv.y>.95?2.2:1.),vec3(.33,.42,.48),fr)*P; c=mix(c,hall*mix(.5,1.,P),in1); }
    if(kind>.5&&kind<3.5) c+=vec3(.016,.03,.042)*P; c+=(hash(gl_FragCoord.xy+3.)-.5)*.01; o=vec4(c,1.); }`];

// One quad per person and one per card. a4: body shape, coat, skin, hair.  st: from, to, when, is this you.
export const CROWD = [PROJ + `layout(location=0) in vec2 a; layout(location=1) in vec3 pos; layout(location=2) in vec3 sz; layout(location=3) in vec4 sd; layout(location=4) in vec2 lt; layout(location=5) in vec4 st; layout(location=6) in vec2 id;
  uniform vec4 uTime; uniform vec2 uDur; uniform vec3 uMark; uniform int uPass; uniform float uAfter; out vec2 uv; out vec4 seed; out vec3 L; flat out vec4 S; out float al;
  void main(){ bool card=sz.z>.5&&sz.z<1.5, seat=sz.z>1.5, me=st.w>.5, mark=id.x==uMark.x&&id.y==uMark.y; float k=uTime.w<.5?1.:clamp((uTime.x-st.z)/(st.y>st.x?uDur.x:uDur.y),0.,1.);
    bool falling=st.x>.5&&st.y<.5&&k>0.&&k<1.; float up=mix(st.x,st.y,k); if(st.y>st.x){ float e=1.-k; up=1.-e*e*(1.-2.2*k*0.6); }
    bool show = seat ? uPass==0 : uPass==0 ? !(card&&falling)&&!(card&&up<.02) : uPass==1 ? card&&falling : mark&&(!card||up>.5);
    if(uPass==0&&mark) show=false; if(!show){ gl_Position=vec4(2.,2.,2.,1.); return; }
    float m=uPass==2?uMark.z:1., h=sz.x*m, cw=sz.y*m; float sway=sin(uTime.y*(1.1+sd.x*.9)+sd.y*40.)*.03*h; vec3 p=pos; vec2 q=a; uv=a; al=1.; float turn=1.;
    if(seat){ p.x+=(a.x-.5)*cw*.74; p.y+=h*.12+a.y*h*.52; }
    else if(!card){ float hold=st.y<.5&&st.x>.5?step(k,.08):step(.45,up); p.x+=(a.x-.5)*h*1.16+sway*a.y*.5; p.y+=a.y*h*1.74+(st.y>st.x?sin(k*3.14)*.08*h:0.); uv=vec2((floor(sd.x*7.99)+a.x)/8.,(hold+a.y)*.5); }
    else { vec2 c=(a-.5)*vec2(min(cw*.88,h)+.16*h,h*.76); float tilt=(sd.w-.5)*.2+sway*.5; float Y=h*1.53;
      if(uPass==1){ float a1=k*(9.+sd.x*9.), a2=k*(sd.y-.5)*9.; turn=cos(a1); c.y*=turn; tilt+=a2; Y+=h*(1.1*k-8.5*k*k); p.z+=k*3.; p.x+=h*(sd.z-.5)*3.*k*k; al=1.-smoothstep(.72,1.,k); }
      else { Y=h*(mix(.7,1.53,up)+.045*up*sin(uTime.y*(1.5+sd.z*1.4)+sd.x*50.)); tilt+=.06*sin(uTime.y*(.9+sd.y)+sd.z*40.); c.y*=mix(.25,1.,up); c.x*=mix(.7,1.,up); }
      p.x+=c.x*cos(tilt)-c.y*sin(tilt)+sway; p.y+=Y+c.x*sin(tilt)+c.y*cos(tilt); }
    seed=sd; L=vec3(lt.x*(!card&&id.x==0.?1.-.28*uAfter:1.),lt.y,turn); S=vec4(seat?2.:card?1.:0.,me?1.:0.,mark?1.:0.,uTime.y); gl_Position=proj(p); }`,
  HEAD + `in vec2 uv; in vec4 seed; in vec3 L; flat in vec4 S; in float al; out vec4 o; uniform sampler2D uTex; uniform vec4 uTime;
  vec3 coat(float s){ float i=floor(s*9.); return i<1.?vec3(.10,.19,.27):i<2.?vec3(.17,.27,.36):i<3.?vec3(.30,.34,.38):i<4.?vec3(.09,.10,.13):i<5.?vec3(.20,.17,.29):i<6.?vec3(.13,.27,.27):i<7.?vec3(.45,.47,.48):i<8.?vec3(.26,.14,.15):vec3(.12,.15,.32); }
  vec3 skin(float s){ float i=floor(s*5.); return i<1.?vec3(.86,.64,.50):i<2.?vec3(.66,.44,.30):i<3.?vec3(.42,.26,.17):i<4.?vec3(.27,.165,.11):vec3(.78,.55,.41); }
  vec3 hair(float s){ float i=floor(s*6.); return i<2.?vec3(.10,.075,.065):i<3.?vec3(.25,.155,.09):i<4.?vec3(.5,.36,.2):i<5.?vec3(.55,.56,.57):vec3(.16,.22,.36); }
  void main(){ float P=uTime.z, li=max(L.x,S.y*.8+S.z*.35)*P; vec3 haze=vec3(.09,.15,.20)*P; vec3 c; float a;
    if(S.x>1.5){ vec2 e=abs(uv-.5)*2.; a=1.-smoothstep(.82,1.,max(e.x,e.y)*.7+length(e)*.3); c=mix(vec3(.05,.10,.17),vec3(.17,.29,.44),uv.y)*li*1.5*a; c=mix(c,haze*a,L.y*.4); }
    else if(S.x<.5){ vec4 t=texture(uTex,uv,-.9); a=t.a; vec3 co=S.y>.5?vec3(.60,.07,.15):coat(seed.y); c=(t.r*co+t.g*skin(seed.z)+t.b*hair(seed.w))*(li*1.35+.12*P)*vec3(1.1,1.16,1.2)*1.18; c=mix(c,haze*a*1.15,L.y*L.y*.5+.04); }
    else { vec2 r0=vec2(.075,.092), g=(uv-r0)/(1.-2.*r0), b=max(-g,g-1.); float rim=max(b.x*1.2,b.y); if(rim>0.){ a=.62*(1.-smoothstep(.0,.13,rim))*abs(L.z); o=vec4(vec3(.01,.015,.03)*a*al,a*al); return; } a=1.; vec2 e=min(g,1.-g); vec3 y=vec3(1.,.73,.09); float sh=.80+.26*uv.y+.10*smoothstep(.25,0.,abs(uv.x-uv.y*.5-.25-.2*sin(S.w*.7+seed.x*30.)));
      if(L.z<0.) y=vec3(.17,.23,.28); c=y*sh*mix(.5,1.12,clamp(li,0.,1.))*mix(.55,1.,abs(L.z)); c*=mix(.72,1.,smoothstep(0.,.09,min(e.x*1.4,e.y))); c=mix(c,haze,L.y*L.y*.2); c+=vec3(1.,.72,.3)*pow(abs(L.z),6.)*step(.001,1.-abs(L.z))*.12*P; }
    o=vec4(c*al,a*al); }`];

// Light added on top. 0: round glow, 1: shaft from A to B, 2: a bank of lamps, 3: a streak
export const GLOW = [PROJ + `layout(location=0) in vec2 a; uniform float uKind; uniform vec3 uA,uB; uniform vec2 uW; out vec2 q; void main(){ q=a; vec3 p=uA; vec2 c=a-.5; if((uKind>.5&&uKind<1.5)||uKind>3.5){ p=mix(uA,uB,a.y); p.x+=c.x*mix(uW.x,uW.y,a.y)*2.; } else p.xy+=c*uW; gl_Position=proj(p); }`,
  HEAD + `in vec2 q; out vec4 o; uniform float uKind; uniform vec4 uCol; void main(){ vec2 c=q-.5; float v; float r=length(c)*2.;
    if(uKind>3.5){ float x=abs(c.x)*2.; float soft=1.-smoothstep(.0,1.,x); o=vec4(uCol.rgb*uCol.a*soft*soft*(3.-2.*soft)*smoothstep(.05,.6,q.y)*.3*smoothstep(1.,.8,q.y),0.); return; }
    if(uKind<.5){ float m=max(0.,1.-r); v=.62*pow(m,5.)+.42*m*m; } else if(uKind<1.5){ float x=abs(c.x)*2.; v=pow(max(0.,1.-x*x),2.)*pow(1.-q.y,1.25)*smoothstep(0.,.05,q.y); }
    else if(uKind<2.5){ vec2 g=q*vec2(5.,2.), f=fract(g)-.5; float d=length(f); v=smoothstep(.46,.3,d)*1.1+.16; v*=step(r*.0,1.); }
    else { v=pow(max(0.,1.-abs(c.x)*2.),3.)*pow(max(0.,1.-abs(c.y)*2.),2.); } o=vec4(uCol.rgb*uCol.a*v,0.); }`];

export const PIC = [PROJ + `layout(location=0) in vec2 a; uniform vec4 uPos; uniform vec2 uSize; out vec2 uv; void main(){ uv=a; gl_Position=proj(uPos.xyz+vec3(a*uSize,0.)); }`,
  HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform float uAlpha; void main(){ o=texture(uTex,uv,-.7)*uAlpha; }`];

export const COIN = [PROJ + `layout(location=0) in vec3 a; layout(location=1) in vec3 n; layout(location=2) in vec3 f; uniform vec4 uCoin,uTurn; out vec3 w,N,T,B; out vec3 uv;
  mat3 rx(float a){ float c=cos(a),s=sin(a); return mat3(1,0,0,0,c,s,0,-s,c); } mat3 rz(float a){ float c=cos(a),s=sin(a); return mat3(c,s,0,-s,c,0,0,0,1); }
  void main(){ mat3 m=rz(uTurn.y*smoothstep(0.,.1,uTurn.w))*rx(uTurn.x); w=uCoin.xyz+m*a*uCoin.w; N=m*n; T=m*vec3(1,0,0); B=m*vec3(0,0,f.z>.5?1.:-1.); uv=f; gl_Position=proj(w); }`,
  HEAD + NOISE + `in vec3 w,N,T,B; in vec3 uv; out vec4 o; uniform sampler2D uTex; uniform vec4 uTurn; uniform float uFace; uniform vec2 uShow;
  vec3 env(vec3 d){ float e=d.y, a=atan(d.x,-d.z); vec3 c=mix(vec3(.16,.22,.27),vec3(.05,.08,.12),smoothstep(0.,.8,e)); c=mix(c,vec3(.15,.19,.19),smoothstep(.02,-.12,e));
    float band=smoothstep(.12,.2,e)*smoothstep(.62,.42,e); c+=vec3(.26,.33,.39)*band*(.65+.5*sin(a*3.)); float l=smoothstep(.30,.36,e)*smoothstep(.56,.48,e)*smoothstep(.1,.6,sin(a*5.+.6)); c+=vec3(1.5,1.65,1.75)*l; c+=vec3(.75,.85,.95)*smoothstep(.82,1.,e); return c; }
  void main(){ vec3 n=normalize(N); float h=.5;
    if(uv.z<1.5){ vec2 q=vec2((uv.x+(uv.z<.5?uFace:1.))/3.,uv.y), d=vec2(1./768.,1./256.); h=texture(uTex,q).r; float hx=texture(uTex,q+vec2(d.x,0)).r-texture(uTex,q-vec2(d.x,0)).r, hy=texture(uTex,q+vec2(0,d.y)).r-texture(uTex,q-vec2(0,d.y)).r; n=normalize(n-.55*(hx*normalize(T)+hy*normalize(B))); }
    else n=normalize(n+.35*sin(atan(uv.x-.5,uv.y-.5)*110.)*normalize(cross(n,normalize(N.yzx+.01))));
    vec3 v=normalize(w-uCam.xyz), r=reflect(v,n); vec3 key=normalize(vec3(-.35,.8,.45)); float df=max(0.,dot(n,key)); vec3 c=env(r)*vec3(.94,.98,1.)*.95+vec3(.24,.27,.30)*df+vec3(.30,.34,.37)*pow(max(0.,dot(n,-v)),1.5); c*=mix(.40,1.05,smoothstep(.36,.85,h)); c+=vec3(1.)*pow(max(0.,dot(r,key)),40.)*.5;
    if(uv.z<1.5){ vec2 q=normalize(uv.xy-.5+1e-4); float a=uTurn.x*.9+.7; float s=dot(q,vec2(cos(a),sin(a))), s2=dot(q,vec2(-sin(a*.7),cos(a*.7))); c+=(vec3(.34,.38,.41)*pow(abs(s),9.)+vec3(.10,.12,.13)*pow(abs(s2),5.))*mix(.7,1.,h)*smoothstep(0.,.14,length(uv.xy-.5)); }
    float g=.93+.1*noise(uv.xy*vec2(170.,30.)); o=vec4(c*g*mix(.72,1.,uTurn.z)*uShow.y,1.)*uShow.x; }`];
