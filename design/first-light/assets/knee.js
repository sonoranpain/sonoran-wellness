/* global document, window, requestAnimationFrame, ResizeObserver, IntersectionObserver */
/* A spare scene for a service page's opening, on <canvas id="knee">: a knee joint, solid and lit, etched with scan lines.
   The bones are distance fields, marched per pixel in WebGL2. A band of light reveals the joint as the
   page opens. After that the knee bends and straightens while it turns, with light passing up the leg,
   until it is paused or leaves the screen.
   The .scene-slot box in the page sets where it sits and how large it is.
   An illustration of anatomy. It does not show a treatment or a result. */
(() => {
  "use strict";

  const canvas = document.querySelector("#knee");
  const slot = document.querySelector(".scene-slot");
  if (!canvas || !slot) return;
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const VERTEX = `#version 300 es
  void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

  const FRAGMENT = `#version 300 es
  precision highp float;
  uniform vec2 uSize, uCenter; uniform float uUnit, uTurn, uScan, uFade, uBend, uPulse;
  out vec4 outColor;
  const float D=7.5, TILT=.17;

  float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
  float smax(float a,float b,float k){ return -smin(-a,-b,k); }
  float ball(vec3 p,vec3 c,vec3 r){ p-=c; float d=length(p/r), n=length(p/(r*r)); return d*(d-1.)/max(n,1e-4); }
  float rod(vec3 p,vec3 a,vec3 b,float ra,float rb){ vec3 ab=b-a, ap=p-a; float t=clamp(dot(ab,ap)/dot(ab,ab),0.,1.); return length(ap-ab*t)-mix(ra,rb,t); }
  float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float hash3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }

  // x runs across the knee with the fibula on the positive side, y points forward, z runs up the leg
  float femur(vec3 p){
    float d=rod(p,vec3(.3,.1,3.2),vec3(.02,.03,.9),.185,.175);
    d=smin(d,ball(p,vec3(0,.02,.66),vec3(.35,.21,.36)),.22);
    d=smin(d,ball(p,vec3(-.245,-.06,.3),vec3(.215,.37,.3)),.1);
    d=smin(d,ball(p,vec3(.245,-.05,.31),vec3(.21,.36,.29)),.1);
    d=smin(d,ball(p,vec3(-.4,-.02,.46),vec3(.08,.12,.13)),.1);
    d=smin(d,ball(p,vec3(.4,-.02,.44),vec3(.07,.11,.12)),.1);
    d=smax(d,-ball(p,vec3(0,-.36,.16),vec3(.1,.34,.3)),.07);
    return smax(d,-ball(p,vec3(0,.42,.34),vec3(.12,.14,.36)),.09);
  }
  float tibia(vec3 p){
    float d=ball(p,vec3(0,-.04,-.2),vec3(.5,.34,.16));
    d=smin(d,ball(p,vec3(0,-.02,-.44),vec3(.35,.25,.38)),.13);
    d=smin(d,rod(p,vec3(0,0,-.75),vec3(.03,0,-3.2),.185,.135),.24);
    d=smin(d,rod(p,vec3(0,.2,-.54),vec3(0,.07,-3.),.075,.06),.15);
    d=smin(d,ball(p,vec3(0,-.04,-.06),vec3(.07,.12,.1)),.06);
    d=smax(d,-ball(p,vec3(-.25,-.05,.07),vec3(.2,.26,.14)),.05);
    return smax(d,-ball(p,vec3(.25,-.05,.07),vec3(.2,.26,.14)),.05);
  }
  float fibula(vec3 p){ return smin(ball(p,vec3(.43,-.24,-.46),vec3(.1,.1,.15)),rod(p,vec3(.43,-.24,-.55),vec3(.36,-.2,-3.2),.055,.062),.09); }
  float patella(vec3 p){ float d=ball(p,vec3(0,.475,.37),vec3(.185,.095,.2)); return smin(d,ball(p,vec3(0,.46,.2),vec3(.09,.06,.1)),.1); }
  // The thigh and shin each take half of the bend, around the center of the condyles. The kneecap stays between them.
  const vec2 HINGE=vec2(-.03,.27);
  vec3 thigh(vec3 p){ float c=cos(uBend), s=sin(uBend); vec2 q=p.yz-HINGE; return vec3(p.x,vec2(c*q.x+s*q.y,-s*q.x+c*q.y)+HINGE); }
  vec3 shin(vec3 p){ float c=cos(uBend), s=sin(uBend); vec2 q=p.yz-HINGE; return vec3(p.x,vec2(c*q.x-s*q.y,s*q.x+c*q.y)+HINGE); }
  float bones(vec3 p){ vec3 s=shin(p); return min(min(femur(thigh(p)),patella(p)),min(tibia(s),fibula(s))); }
  // the tendon that runs from the thigh, over the kneecap, to the front of the shin
  vec3 onShin(vec3 p){ float c=cos(uBend), s=sin(uBend); vec2 q=p.yz-HINGE; return vec3(p.x,vec2(c*q.x+s*q.y,-s*q.x+c*q.y)+HINGE); }
  vec3 onThigh(vec3 p){ float c=cos(uBend), s=sin(uBend); vec2 q=p.yz-HINGE; return vec3(p.x,vec2(c*q.x-s*q.y,s*q.x+c*q.y)+HINGE); }
  float tendon(vec3 p){
    const vec3 k=vec3(1.,1.7,1.);
    float d=rod(p*k,onShin(vec3(0,.2,-.62))*k,vec3(0,.485,.24)*k,.07,.1);
    return min(d,rod(p*k,vec3(0,.485,.5)*k,onThigh(vec3(.06,.26,1.9))*k,.1,.17))/1.7;
  }
  float leg(vec3 p){
    vec3 t=thigh(p), s=shin(p);
    float d=rod(t,vec3(.16,-.1,3.2),vec3(0,-.04,.6),.95,.62);
    d=smin(d,ball(p,vec3(0,.04,.32),vec3(.63,.62,.55)),.3);
    return smin(d,smin(rod(s,vec3(0,-.14,-.5),vec3(.04,-.1,-3.2),.55,.4),ball(s,vec3(0,-.3,-1.25),vec3(.5,.46,.8)),.3),.34);
  }
  float solid(vec3 p){ return min(bones(p),tendon(p)); }
  vec3 normalOf(vec3 p){ const vec2 e=vec2(1,-1)*.0035; return normalize(e.xyy*solid(p+e.xyy)+e.yyx*solid(p+e.yyx)+e.yxy*solid(p+e.yxy)+e.xxx*solid(p+e.xxx)); }
  vec3 legNormal(vec3 p){ const vec2 e=vec2(1,-1)*.006; return normalize(e.xyy*leg(p+e.xyy)+e.yyx*leg(p+e.yyx)+e.yxy*leg(p+e.yxy)+e.xxx*leg(p+e.xxx)); }

  vec3 toBody(vec3 v){
    float ca=cos(TILT), sa=sin(TILT), ct=cos(uTurn), st=sin(uTurn);
    float f=ca*v.z-sa*v.y, u=sa*v.z+ca*v.y;
    return vec3(v.x*ct+f*st,-v.x*st+f*ct,u);
  }
  // thin level lines, kept one pixel wide whatever the slope
  float lines(float z,float count,float wide){ float v=z*count, w=fwidth(v); float l=abs(fract(v-.5)-.5)/max(w,1e-4); return (1.-smoothstep(wide*.5,wide*.5+1.,l))*smoothstep(.7,.25,w); }

  void main(){
    vec2 px=gl_FragCoord.xy, uv=(px-uCenter)/uUnit, sc=px/uSize;
    // the room: near black, warmed by the joint
    float r=length(uv*vec2(1.,.72)-vec2(0.,.06));
    vec3 col=vec3(.0062,.0068,.0070);
    col+=vec3(.30,.070,.014)*exp(-r*r*1.5)*.50+vec3(.16,.036,.008)*exp(-r*1.5)*.42;

    vec3 ro=toBody(vec3(0,0,D)), rd=toBody(normalize(vec3(uv,-D)));
    vec3 L=toBody(normalize(vec3(.62,.62,.55))), B=toBody(normalize(vec3(-.85,.18,-.42)));
    // everything sits in an upright cylinder, so most of the panel costs nothing
    float a=dot(rd.xy,rd.xy), b=dot(ro.xy,rd.xy), c=dot(ro.xy,ro.xy)-2.6, h=b*b-a*c;
    float zl=0.,zb=0.,legHit=0.,boneHit=0.,cover=0.; vec3 lp=vec3(0),bp=vec3(0);
    float t0=0.,t1=0.;
    if(h>0.){ h=sqrt(h); t0=(-b-h)/a; t1=(-b+h)/a;
      float t=t0; for(int i=0;i<44;i++){ lp=ro+rd*t; float d=leg(lp); if(d<.003){ legHit=1.; break; } t+=d*.92; if(t>t1) break; }
      // the bones are inside the leg, so a ray that misses it is finished
      float s=t, best=1e3, at=s;
      if(legHit>.5) for(int i=0;i<80;i++){ bp=ro+rd*s; float d=solid(bp); if(d<best){ best=d; at=s; } if(d<.0012){ boneHit=1.; break; } s+=d*.86; if(s>t1) break; }
      bp=ro+rd*at; cover=legHit<.5?0.:boneHit>.5?1.:smoothstep(1.3/uUnit,0.,best);
    }
    vec3 pf=thigh(bp), ps=shin(bp); float df=min(femur(pf),patella(bp)), dt=min(tibia(ps),fibula(ps));
    float cord=step(tendon(bp),min(df,dt)); zb=df<dt?pf.z:ps.z; zl=lp.z;
    float ringsB=lines(zb,26.,1.), ringsL=lines(zl,9.,1.);
    float ends=smoothstep(uv.y>0.?1.62:1.95,uv.y>0.?.75:.95,abs(uv.y));           // both ends of the leg fall into shadow
    float lit=smoothstep(uScan+.04,uScan-.04,zb), band=exp(-pow((zb-uScan)*11.,2.)), pulse=exp(-pow((zb-uPulse)*3.4,2.));

    // light gathers where the two bones meet
    if(h>0.&&t1>t0){ float g=0.; for(int i=0;i<10;i++){ vec3 p=ro+rd*mix(t0,t1,(float(i)+hash(px))/10.); vec3 q=(p-vec3(0,0,.02))/vec3(.5,.36,.085); g+=exp(-dot(q,q)*1.6); }
      col+=vec3(1.,.36,.09)*g*.075*smoothstep(-.2,.4,uScan); }

    if(cover>0.){
      vec3 n=normalOf(bp), v=-rd;
      float grain=noise(bp*vec3(34.,34.,11.))*.6+noise(bp*vec3(80.,80.,26.))*.4;
      n=normalize(n+.11*(vec3(noise(bp*38.),noise(bp*38.+7.),noise(bp*38.+13.))-.5));
      float key=max(dot(n,L),0.), back=pow(max(dot(n,B),0.),1.5), fr=pow(1.-max(dot(n,v),0.),3.);
      float ao=1.; for(int i=1;i<=4;i++){ float e=.06*float(i); ao-=(e-bones(bp+n*e))*1.7/float(i); } ao=clamp(ao,.06,1.);
      float sh=1., t=.03; for(int i=0;i<14;i++){ float d=bones(bp+L*t); sh=min(sh,9.*d/t); t+=clamp(d,.03,.14); if(sh<.02||t>1.3) break; } sh=clamp(sh,0.,1.);
      float thin=smoothstep(.0,.22,bones(bp-n*.2)+.2);      // light bleeding through the thinner bone
      // joint surfaces are smoother and paler than the shafts
      float cap=smoothstep(.5,.12,abs(zb-.04))*smoothstep(.1,.5,abs(n.z)+.12);
      vec3 alb=mix(vec3(.60,.43,.32),vec3(.95,.84,.73),clamp(cap*.7+.55*grain,0.,1.));
      float fibre=noise(vec3(bp.x*60.,bp.y*60.,zb*3.)); alb=mix(alb,mix(vec3(.50,.16,.07),vec3(.92,.48,.28),fibre),cord);
      vec3 hv=normalize(L+v); float spec=pow(max(dot(n,hv),0.),mix(26.,70.,cap))*mix(.16,.5,cap);
      vec3 s=alb*(vec3(.030,.016,.013)*ao+vec3(1.0,.74,.54)*key*sh*(.25+.75*ao)*.92);
      s+=alb*vec3(.95,.22,.045)*(thin*.06+back*.62)*ao;
      s+=vec3(1.,.83,.62)*spec*sh+vec3(1.,.38,.10)*fr*(.34+.6*back)*(.3+.7*ao);
      s+=vec3(1.,.40,.11)*exp(-pow((bp.z-.02)*5.5,2.))*(1.-ao*.6)*.30;   // glow from the joint line
      float dark=1.-smoothstep(.0,.5,key*sh);
      s+=vec3(1.,.42,.12)*ringsB*(1.-cord)*(.05+.16*dark+.2*fr+pulse*.55)+vec3(1.,.36,.10)*pulse*(.05+.35*fr);
      vec3 ghost=vec3(1.,.36,.09)*(ringsB*.16+fr*.14);
      vec3 body=mix(col*.55+ghost,s,lit)+vec3(1.,.68,.36)*band*(.35+ringsB)*step(uScan,2.6);
      col=mix(col,mix(col*.4,body,ends),cover*mix(.0,1.,smoothstep(0.,.35,ends)));
    }
    // skin: a faint shell in front
    if(legHit>.5){ vec3 n=legNormal(lp); float nv=max(dot(n,-rd),0.), f=pow(1.-nv,2.6)*smoothstep(0.,.2,nv);
      col+=vec3(1.,.40,.13)*(f*.17+ringsL*(.012+.16*f)+exp(-pow((zl-uPulse)*3.4,2.))*(ringsL*.10+f*.12))*ends*smoothstep(uScan+.9,uScan-.2,zl); }

    col=mix(vec3(.0062,.0068,.0070),col,uFade);
    col=1.-exp(-col*1.5); col=pow(col,vec3(1./2.2)); col=mix(col,col*col*(3.-2.*col),.35);
    outColor=vec4(col+(hash(px+.5)-.5)/190.,1.);
  }`;

  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const u = Object.fromEntries(["uSize", "uCenter", "uUnit", "uTurn", "uScan", "uFade", "uBend", "uPulse"].map((n) => [n, gl.getUniformLocation(program, n)]));

  const SWEEP = 3.4;            // seconds for the band of light to pass
  const MOST = 1.9e6;           // pixels drawn per frame, at most
  let time = still ? 19.5 : 0, scale = 1, ratio = 1, last = 0, frame = 0, paused = false, visible = true, slow = 0;

  const clamp = (x) => Math.min(1, Math.max(0, x));
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST / (w * h))) * scale;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    draw();
  }
  function draw() {
    const c = canvas.getBoundingClientRect(), s = slot.getBoundingClientRect();
    const t = clamp(time / SWEEP), rise = t * t * (3 - 2 * t);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uSize, canvas.width, canvas.height);
    gl.uniform2f(u.uCenter, (s.left + s.width / 2 - c.left) * ratio, (c.bottom - s.top - s.height * 0.5) * ratio);
    gl.uniform1f(u.uUnit, (s.height / 3.1) * ratio);
    // One bend takes about seven seconds, at walking-it-out pace. The turn is slower, so no two bends look alike.
    const eased = clamp((time - 1.4) / 2.5), bend = 0.5 - 0.5 * Math.cos((time - 1.4) * 0.9);
    gl.uniform1f(u.uBend, 0.05 + 0.33 * bend * eased * eased);
    gl.uniform1f(u.uTurn, 0.78 + 0.3 * Math.sin(time * 0.31 - 1.1));
    gl.uniform1f(u.uPulse, still || time < SWEEP + 1 ? -9 : -2.6 + (((time - SWEEP - 1) % 7) / 7) * 5.6);
    gl.uniform1f(u.uScan, t < 1 ? -2 + rise * 4.4 : 9);
    gl.uniform1f(u.uFade, still ? 1 : clamp(time / 0.9));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    frame = 0;
    if (paused || !visible) { last = 0; return; }
    const step = last ? Math.min(now - last, 100) : 16;
    last = now; time += step / 1000;
    // Ease the resolution down if this device cannot keep up.
    slow = step > 30 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 14 && scale > 0.5) { scale *= 0.82; slow = 0; size(); } else draw();
    frame = requestAnimationFrame(tick);
  }
  function run() { if (!still && !frame && !paused && visible) frame = requestAnimationFrame(tick); }

  size();
  new ResizeObserver(size).observe(canvas);
  canvas.closest(".intro").classList.add(still ? "is-drawn" : "is-live");
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { last = 0; });
  window.addEventListener("motion:toggle", (e) => { paused = e.detail.paused; run(); });
  window.serviceScene = { at(t) { time = t; paused = true; draw(); }, get scale() { return scale; } };
  run();
})();
