/* global document, window, requestAnimationFrame, ResizeObserver, IntersectionObserver */
/* The scene in the stem cell page's opening: a small cluster of stem cells, one of them always dividing.
   Each division runs in the real order. The chromosomes gather into a plate, the spindle draws them apart,
   the cell pinches in two, and two nuclei form again. Older cells drift away from the cluster and change color,
   for "stem cells can develop into specialized cells".
   The cells are moved here and drawn per pixel in WebGL2. The .scene-slot box in the page sets where they sit.
   An illustration of cell biology. It does not show a product, a treatment, or a result. */
(() => {
  "use strict";

  const canvas = document.querySelector("#cells");
  const slot = document.querySelector(".scene-slot");
  if (!canvas || !slot) return;
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const MAX = 12;       // cells on stage at once
  const R = 0.54;       // a grown cell

  /* ---------- Life of the cluster ---------- */

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const len = (v) => Math.hypot(v[0], v[1], v[2]) || 1e-6;

  let cells, clock, nextDivision, seedState;
  const random = () => { seedState = (seedState * 16807) % 2147483647; return seedState / 2147483647; };
  const born = (p, r, look) => ({ p, v: [0, 0, 0], r, age: 0, seed: random() * 40, leaving: false, dir: null, tint: 0, look, div: null });

  function seedCells() {
    seedState = 4711; clock = 0; nextDivision = 0.2;
    cells = [born([0, 0, 0], R, 0), born([0.7, 0.5, -0.5], R * 0.95, 0), born([0.4, -0.75, -0.35], R * 0.92, 0), born([-0.6, 0.5, -0.4], R * 0.9, 0)];
    cells.forEach((c) => { c.age = 10; });
  }
  // The two halves of a dividing cell. Their shared volume stays the same from start to finish.
  function halves(c) {
    const t = c.div.t, part = ease(0.3, 0.97, t), k = mix(0.62, 0.03, ease(0.42, 0.98, t)) * c.r;
    const r = mix(c.r - k / 4, c.r * 0.8, ease(0.2, 0.9, t)), half = part * c.r * 0.79, a = c.div.axis;
    return { r, k, half, a: c.p.map((x, i) => x - a[i] * half), b: c.p.map((x, i) => x + a[i] * half) };
  }
  const balls = (c) => {
    if (!c.div) return [[c.p, c.r]];
    const h = halves(c);
    return [[h.a, h.r], [h.b, h.r]];
  };
  function live(dt) {
    clock += dt; nextDivision -= dt;
    const core = cells.filter((c) => !c.leaving);
    if (nextDivision <= 0 && cells.length < MAX - 1) {
      // the cell nearest the viewer goes next, so nothing stands in front of it
      const depth = (c) => len([c.p[0], c.p[1], 0]) - 1.6 * c.p[2];
      const ready = core.filter((c) => !c.div && c.age > 4).sort((a, b) => depth(a) - depth(b))[0];
      if (ready) {
        const turn = random() * Math.PI, z = (random() - 0.5) * 0.7, n = Math.hypot(1, z);
        ready.div = { t: 0, axis: [Math.cos(turn) / n, Math.sin(turn) / n, z / n] };
        nextDivision = 7;
      }
    }
    if (core.length > 5) {
      const far = core.filter((c) => !c.div && c.age > 2.5).sort((a, b) => len(b.p) + b.p[0] - len(a.p) - a.p[0])[0];
      if (far) {
        // Never toward the headline on the left, or the menu above.
        const away = mix(-1.35, 0.3, random());
        far.leaving = true; far.dir = [Math.cos(away), Math.sin(away), mix(-0.75, 0.3, random())];
      }
    }
    for (const c of cells) {
      c.age += dt;
      if (c.div) c.div.t += dt / 8;
      else if (c.r < R) c.r = Math.min(R, c.r + dt * 0.022);
      const f = [0, 0, 0];
      for (const o of cells) {
        if (o === c) continue;
        for (const [pa, ra] of balls(c)) for (const [pb, rb] of balls(o)) {
          const d = pa.map((x, i) => x - pb[i]), l = len(d), rest = 0.9 * (ra + rb), gap = rest - l;
          const push = gap > 0 ? gap * 5 : (!c.leaving && !o.leaving && gap > -0.35 ? gap * 0.5 : 0);
          for (let i = 0; i < 3; i++) f[i] += (d[i] / l) * push;
        }
      }
      // A dividing cell is drawn to the front and center. The rest gather behind it.
      const home = c.div && c.div.t < 0.8 ? [0.05, 0, 0.75] : [0, 0, -0.25];
      for (let i = 0; i < 3; i++) f[i] += c.leaving ? c.dir[i] * 0.42 : (home[i] - c.p[i]) * (c.div ? 0.9 : 0.5);
      if (!c.leaving) { f[0] += c.p[2] * 0.16; f[2] -= c.p[0] * 0.16; }
      c.v = c.v.map((v, i) => (v + f[i] * dt) * Math.exp(-dt * 1.9));
      c.p = c.p.map((x, i) => x + c.v[i] * dt);
      if (c.leaving) c.tint = Math.min(1, c.tint + dt / 9);
    }
    cells = cells.flatMap((c) => {
      if (c.leaving && len(c.p) > 4.6) return [];
      if (!c.div || c.div.t < 1) return [c];
      const h = halves(c);
      return [h.a, h.b].map((p) => Object.assign(born(p, h.r, 0), { v: c.v.slice() }));
    });
  }
  function liveTo(t) { seedCells(); for (let i = 0, n = Math.round(t * 60); i < n; i++) live(1 / 60); }

  /* ---------- Drawing ---------- */

  const VERTEX = `#version 300 es
  void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

  const FRAGMENT = `#version 300 es
  precision highp float; precision highp sampler3D;
  #define MAX ${MAX}
  uniform vec2 uSize, uCenter; uniform float uUnit, uTime, uFade; uniform int uCount; uniform vec4 uBlob[7], uDust[14];
  uniform vec4 uA[MAX], uB[MAX], uLook[MAX];   // two halves (center, radius); blend, division, tint, seed
  uniform sampler3D uNoise;
  out vec4 outColor;
  const float D=8.5;
  int hits=0, found=0;   // the cells this pixel can meet, four bits each

  float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
  vec2 tex(vec3 p){ return textureLod(uNoise,p,0.).rg; }
  float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float cell(int i,vec3 p){ float a=length(p-uA[i].xyz)-uA[i].w; if(uLook[i].y<=0.) return a; return smin(a,length(p-uB[i].xyz)-uB[i].w,uLook[i].x); }
  // distance to the cluster, whose cell this is, and how far the wall to its neighbor is
  float field(vec3 p,out int id,out float wall){
    float s=1e3,d1=1e3,d2=1e3; id=0;
    for(int j=0;j<found;j++){ int i=(hits>>(4*j))&15; float d=cell(i,p); s=smin(s,d,.05); if(d<d1){ d2=d1; d1=d; id=i; } else d2=min(d2,d); }
    wall=d2-d1; return s;
  }
  float shape(vec3 p){ float s=1e3; for(int j=0;j<found;j++) s=smin(s,cell((hits>>(4*j))&15,p),.05); return s>.06?s-.015:s-.030*(tex(p*.16+uTime*.004).r-.5); }
  // every nearby surface pulls on the normal, the nearest one most
  vec3 normalOf(vec3 p){ vec3 n=vec3(0);
    for(int j=0;j<found;j++){ int i=(hits>>(4*j))&15; vec3 a=p-uA[i].xyz; float la=length(a), da=la-uA[i].w; vec3 g=a/la; float d=da;
      if(uLook[i].y>0.){ vec3 b=p-uB[i].xyz; float lb=length(b), db=lb-uB[i].w; float h=clamp(.5+.5*(db-da)/uLook[i].x,0.,1.); g=mix(b/lb,g,h); d=smin(da,db,uLook[i].x); }
      n+=g*exp(-max(d,0.)*55.); }
    return normalize(n+1e-5); }

  // chromatin, and the threads that pull it apart. x: chromatin, y: threads, z: envelope of the nucleus
  vec3 nucleus(int i,vec3 p){
    vec4 A=uA[i],B=uB[i],K=uLook[i]; float t=K.y;
    if(t<=0.){ vec3 q=p-A.xyz; float r=length(q)/(A.w*.46); if(r>1.15) return vec3(0);
      float n=tex(q*1.7+K.w).r*.55+tex(q*3.1+K.w).g*.45, seed=length(q-vec3(.07,.05,.09)*A.w*1.4)/(.12*A.w);
      return vec3(smoothstep(1.,.80,r)*(.10+.95*smoothstep(.50,.64,n))+1.5*smoothstep(1.,.5,seed),0.,smoothstep(1.06,.99,r)*smoothstep(.84,.97,r)); }
    vec3 mid=(A.xyz+B.xyz)*.5, u=uLook[i].z<-5.?vec3(1,0,0):normalize(B.xyz-A.xyz+vec3(1e-5,0,0)); float R=A.w, half_=length(B.xyz-A.xyz)*.5;
    vec3 q=p-mid; float a=dot(q,u); vec3 e=q-a*u; float rad=length(e);
    float cond=smoothstep(.02,.2,t), apart=smoothstep(.3,.56,t), form=smoothstep(.76,1.,t);
    float off=apart*mix(max(half_,.30*R)+.10*R,half_,form);
    float thick=mix(mix(.46,.085,cond),.46,form)*R, wide=mix(mix(.46,.40,cond),.46,form)*R;
    // the arms of the chromosomes trail behind as they are pulled
    float side=abs(a)-off, bow=apart*(1.-form)*.16*R*pow(rad/wide,2.);
    float g=length(vec2((side+bow)/thick,rad/wide));
    float n=tex(q*1.7+K.w).r*.55+tex(q*3.1+K.w).g*.45;
    float dens=smoothstep(1.12,.62,g+(n-.5)*1.5*cond*(1.-form))*mix(.10+.95*smoothstep(.50,.64,n),1.,cond*(1.-form)*.9);
    float spin=smoothstep(.08,.26,t)*(1.-smoothstep(.66,.86,t)), pole=off+mix(.62,.42,apart)*R;
    float env=sqrt(max(1.-pow(a/pole,2.),0.))*.40*R, ang=atan(dot(e,normalize(cross(u,vec3(.13,.21,.97)))),dot(e,normalize(cross(u,cross(u,vec3(.13,.21,.97))))));
    float th=pow(.5+.5*cos(ang*9.+2.*sin(rad/R*9.)),5.)*smoothstep(1.25,.75,rad/max(env,.001))*smoothstep(.12,.5,rad/max(env,.001))*step(abs(a),pole);
    float star=exp(-pow(length(vec2(abs(a)-pole,rad))/(.075*R),2.));
    float ring=length(vec2(side,rad))/(.46*R), old=length(q)/(.46*R);
    float skin=smoothstep(1.06,.98,ring)*smoothstep(.80,.97,ring)*form+smoothstep(1.06,.98,old)*smoothstep(.80,.97,old)*(1.-cond);
    return vec3(dens,spin*(th*1.1+star*1.3),skin);
  }

  void main(){
    vec2 px=gl_FragCoord.xy, uv=(px-uCenter)/uUnit;
    float r=length(uv*vec2(.85,.8));
    vec3 room=vec3(.0062,.0068,.0070)+vec3(.24,.050,.010)*exp(-r*r*.75)*.30+vec3(.13,.028,.006)*exp(-r*1.1)*.30;
    // cells far behind the focus
    for(int i=0;i<7;i++){ float d=length(uv-uBlob[i].xy)/uBlob[i].z; if(d<1.3) room+=vec3(.55,.155,.036)*(smoothstep(1.25,.70,d)*.050+smoothstep(.35,.0,abs(d-.88))*.052)*uBlob[i].w; }

    vec3 ro=vec3(0,0,D), rd=normalize(vec3(uv,-D)), L=normalize(vec3(.55,.70,.10)), L2=normalize(vec3(-.8,-.15,-.35));
    float t0=1e3,t1=0.,air=1e3;
    for(int i=0;i<uCount;i++){ if(found>6) break; vec3 c=uA[i].xyz; float R=uA[i].w+.03; if(uLook[i].y>0.){ c=(c+uB[i].xyz)*.5; R=length(uA[i].xyz-uB[i].xyz)*.5+uA[i].w+uLook[i].x*.3+.03; }
      vec3 o=ro-c; float b=dot(o,rd), q=dot(o,o)-b*b, h=R*R-q; 
      vec3 oa=ro-uA[i].xyz, ob=ro-uB[i].xyz; float ba=dot(oa,rd), bb=dot(ob,rd), swell=uLook[i].y>0.?uLook[i].x*.25:0.;
      air=min(air,min(sqrt(max(dot(oa,oa)-ba*ba,0.)),sqrt(max(dot(ob,ob)-bb*bb,0.)))-uA[i].w-swell); if(h>0.){ h=sqrt(h); hits|=i<<(4*found); found++; t0=min(t0,-b-h); t1=max(t1,-b+h); } }

    vec3 col=vec3(0); float T=1.;
    if(found>0){
      float t=t0, jit=hash(px+fract(uTime)*61.), miss=1e3;
      // up to twice: reach a surface, light it, then step through the inside to the far wall
      for(int layer=0;layer<2;layer++){
        float d=1.; vec3 p=ro+rd*t;
        for(int s=0;s<40;s++){ p=ro+rd*t; d=shape(p); if(layer==0) miss=min(miss,d); if(d<.0025||t>t1) break; t+=max(d*.9,.003); }
        if(d>=.0025) break;
        int id; float wall; field(p,id,wall);
        { vec3 n=normalOf(p); float tint=uLook[id].z;
          vec3 m=normalize(n+.12*(vec3(tex(p*2.3).r,tex(p*2.3+.37).r,tex(p*2.3+.71).r)-.5)+.07*(vec3(tex(p*5.1).g,tex(p*5.1+.3).g,tex(p*5.1+.6).g)-.5));
          float nv=max(dot(m,-rd),0.), soft=max(dot(n,-rd),0.), fr=pow(1.-soft,3.2), film=pow(1.-nv,1.4), edge=mix(.55,1.,smoothstep(0.,.12,soft));
          float lit=max(dot(m,L)*.5+.5,0.), back=max(dot(n,L2),0.);
          vec3 rim=mix(vec3(1.,.40,.10),vec3(1.,.62,.42),tint), hv=normalize(normalize(vec3(.50,.66,.62))+vec3(0,0,1));
          // one wet highlight, with a wide warm sheen around it
          vec3 slick=normalize(mix(n,m,.10)); float sheen=pow(max(dot(slick,hv),0.),14.), sp=pow(max(dot(slick,hv),0.),260.);
          col+=T*edge*(rim*fr*(.16+1.5*lit*lit+1.0*back)+mix(rim,vec3(1.,.9,.8),.55)*pow(1.-soft,9.)*(.25+.9*lit)+vec3(1.,.50,.22)*sheen*.085+vec3(1.,.84,.66)*sp*.75+rim*film*(.018+.05*lit));
          T*=1.-(.06+.45*fr)*edge; }
        t+=.006+.056*jit;
        for(int s=0;s<40;s++){
          p=ro+rd*t; d=field(p,id,wall); if(d>.022){ float fr=pow(1.-abs(dot(normalOf(p),rd)),3.); col+=T*mix(vec3(1.,.30,.06),vec3(1.,.52,.32),uLook[id].z)*fr*.30; T*=1.-.15*fr; break; }
          const float dt=.058; float R=uA[id].w, tint=uLook[id].z, t_=uLook[id].y;
          vec3 N=vec3(0); if(uLook[id].y>0.||length(p-uA[id].xyz)<uA[id].w*.54) N=nucleus(id,p);
          float org=tex(p*1.5+uLook[id].w+uTime*.006).g, fine=tex(p*4.2+uLook[id].w).r;
          float reach=clamp(cell(id,p+L*.34)/R+1.,0.,1.2);             // nearer the light, brighter
          vec3 warm=mix(vec3(.95,.170,.022),vec3(.95,.34,.19),tint), pale=mix(vec3(1.,.50,.15),vec3(1.,.74,.56),tint);
          float grains=smoothstep(.60,.72,org)*smoothstep(.42,.62,fine), busy=smoothstep(0.,.3,t_)*(1.-smoothstep(.7,1.,t_));
          vec3 em=warm*(.014+.20*pow(reach,3.))*(.6+.8*(org-.3))+pale*grains*(.12+.75*reach*reach);
          em+=mix(mix(vec3(1.,.36,.07),vec3(1.,.60,.40),tint),vec3(1.,.70,.36),busy)*N.x*(3.2+8.*busy)*(.45+.85*reach)+pale*N.y*(3.4)+warm*N.z*1.8;
          em+=pale*exp(-pow(wall/.022,2.))*.55;                        // the wall two cells share
          col+=T*em*dt*1.22; T*=exp(-(.75+grains*1.2+N.x*5.+N.z*1.)*dt); t+=dt;
        }
        if(T<.03||t>t1) break;
        t+=.03;
      }
      if(T>.999) col+=vec3(1.,.50,.18)*.34*smoothstep(1.6/uUnit,0.,miss);   // softens the outline
    }
    if(T>.999) col+=vec3(1.,.33,.08)*(.16*exp(-max(air,0.)*26.)+.075*exp(-max(air,0.)*6.));
    col=col+room*T;
    // dust in the light
    for(int i=0;i<14;i++){ float d=length(uv-uDust[i].xy)/uDust[i].z; if(d<1.) col+=vec3(1.,.55,.25)*smoothstep(1.,.2,d)*uDust[i].w; }
    col=mix(vec3(.0062,.0068,.0070),col,uFade);
    col=1.-exp(-col*1.5); col=pow(col,vec3(1./2.2)); col=mix(col,col*col*(3.-2.*col),.5);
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
  const u = Object.fromEntries(["uSize", "uCenter", "uUnit", "uTime", "uFade", "uCount", "uA", "uB", "uLook", "uNoise", "uBlob", "uDust"].map((n) => [n, gl.getUniformLocation(program, n)]));

  // Repeating noise, made once. Two layers: smooth lumps in red, finer ones in green.
  (() => {
    const N = 64, data = new Uint8Array(N * N * N * 2);
    const lattice = (n) => Float32Array.from({ length: n * n * n }, () => random());
    seedState = 99;
    const octaves = [[8, 1], [16, 0.55], [32, 0.28]].map(([n, w]) => ({ n, w, g: lattice(n) })), fine = [[16, 1], [32, 0.6]].map(([n, w]) => ({ n, w, g: lattice(n) }));
    const read = ({ n, g }, x, y, z) => {
      const s = n / N, X = x * s, Y = y * s, Z = z * s, i = X | 0, j = Y | 0, k = Z | 0;
      const c = (v) => v * v * (3 - 2 * v), a = c(X - i), b = c(Y - j), d = c(Z - k);
      const at = (p, q, r) => g[((p % n) * n + (q % n)) * n + (r % n)];
      const face = (r) => mix(mix(at(i, j, r), at(i + 1, j, r), a), mix(at(i, j + 1, r), at(i + 1, j + 1, r), a), b);
      return mix(face(k), face(k + 1), d);
    };
    const sum = (set, x, y, z) => { let v = 0, w = 0; for (const o of set) { v += read(o, x, y, z) * o.w; w += o.w; } return clamp((v / w - 0.5) * 1.7 + 0.5); };
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { data[o++] = sum(octaves, x, y, z) * 255; data[o++] = sum(fine, x, y, z) * 255; }
    gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, N, N, N, 0, gl.RG, gl.UNSIGNED_BYTE, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
    gl.uniform1i(u.uNoise, 0);
  })();

  /* ---------- Running ---------- */

  // Out-of-focus cells far behind, and dust in the light. Each has a home and a slow drift.
  seedState = 2024;
  const blobs = Array.from({ length: 7 }, () => ({ x: mix(-1.5, 3.2, random()), y: mix(-1.7, 1.7, random()), r: mix(0.16, 0.42, random()), a: 0.5 + 0.5 * random(), f: random() * 6 }));
  const dust = Array.from({ length: 14 }, () => ({ x: mix(-2.6, 3.3, random()), y: random() * 3.6, r: mix(0.006, 0.02, random() ** 3), v: mix(0.012, 0.032, random()), f: random() * 6 }));

  const START = 12;             // the cluster has lived this long when the page opens
  const MOST = 1.1e6;           // pixels drawn per frame, at most
  let shown = still ? 9 : 0, scale = 1, ratio = 1, last = 0, frame = 0, paused = false, visible = true, slow = 0;
  const A = new Float32Array(MAX * 4), B = new Float32Array(MAX * 4), K = new Float32Array(MAX * 4);

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST / (w * h))) * scale;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    draw();
  }
  function draw() {
    const c = canvas.getBoundingClientRect(), s = slot.getBoundingClientRect();
    cells.slice(0, MAX).forEach((cell, i) => {
      const h = cell.div ? halves(cell) : { a: cell.p, b: cell.p, r: cell.r, k: 0.01 };
      // While the halves still share a center, the axis needs a hair of length to be known.
      const nudge = cell.div ? cell.div.axis.map((x) => x * 0.002) : [0, 0, 0];
      A.set([...h.a.map((x, n) => x - nudge[n]), h.r], i * 4);
      B.set([...h.b.map((x, n) => x + nudge[n]), h.r], i * 4);
      K.set([h.k, cell.div ? Math.max(cell.div.t, 0.0001) : 0, ease(0, 1, cell.tint), cell.seed], i * 4);
    });
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uSize, canvas.width, canvas.height);
    gl.uniform2f(u.uCenter, (s.left + s.width / 2 - c.left) * ratio, (c.bottom - s.top - s.height * 0.53) * ratio);
    gl.uniform1f(u.uUnit, (s.height / 3.1) * ratio);
    gl.uniform1f(u.uTime, clock);
    gl.uniform1f(u.uFade, still ? 1 : ease(0, 1.6, shown));
    gl.uniform1i(u.uCount, Math.min(cells.length, MAX));
    gl.uniform4fv(u.uBlob, blobs.flatMap((b) => [b.x + 0.16 * Math.sin(clock * 0.05 + b.f), b.y + 0.2 * Math.sin(clock * 0.06 + b.f * 2), b.r, b.a]));
    gl.uniform4fv(u.uDust, dust.flatMap((d) => [d.x + 0.25 * Math.sin(clock * 0.07 + d.f), ((d.y + clock * d.v) % 3.6) - 1.8, d.r, 0.28 * (0.6 + 0.4 * Math.sin(clock * 0.5 + d.f))]));
    gl.uniform4fv(u.uA, A); gl.uniform4fv(u.uB, B); gl.uniform4fv(u.uLook, K);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    frame = 0;
    if (paused || !visible) { last = 0; return; }
    // The movement is slow, so about 40 frames a second is plenty, and it spares the battery.
    if (last && now - last < 22) { frame = requestAnimationFrame(tick); return; }
    const step = last ? Math.min(now - last, 100) : 16;
    last = now; shown += step / 1000;
    for (let left = step / 1000; left > 0; left -= 0.02) live(Math.min(left, 0.02));
    // Ease the resolution down if this device cannot keep up.
    slow = step > 38 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 8 && scale > 0.45) { scale *= 0.8; slow = 0; size(); } else draw();
    frame = requestAnimationFrame(tick);
  }
  function run() { if (!still && !frame && !paused && visible) frame = requestAnimationFrame(tick); }

  liveTo(START + shown);
  size();
  new ResizeObserver(size).observe(canvas);
  // If the graphics card gives up, the still picture takes over.
  canvas.addEventListener("webglcontextlost", () => { paused = true; canvas.closest(".intro").classList.remove("is-live", "is-drawn"); });
  canvas.closest(".intro").classList.add(still ? "is-drawn" : "is-live");
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { last = 0; });
  window.addEventListener("motion:toggle", (e) => { paused = e.detail.paused; run(); });
  window.serviceScene = { at(t) { shown = t; paused = true; liveTo(START + t); draw(); return cells.length; }, get scale() { return scale; } };
  run();
})();
