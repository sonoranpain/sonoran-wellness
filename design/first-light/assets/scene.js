/* global document, window, requestAnimationFrame, cancelAnimationFrame, performance, ResizeObserver, CustomEvent */
/* First Light: the opening scene.
   One object does two jobs. At the top of the page the cell is the sun coming up behind the Sonoran
   desert. Scrolling lifts the camera, the desert drops away, the cell passes close enough to see into,
   then settles beside the stem cell section as the thing being discussed.

   Plain WebGL2 with no libraries, so the mockup opens from disk. cell.js draws the cell, land.js draws
   the desert, and this file owns the sky, the light, and the timing. Layout stays in CSS: two empty
   boxes ([data-cell="dawn"] and [data-cell="day"]) say where the cell belongs and how large it is.

   Service pages use the same scene as an orbit (<canvas data-scene="orbit">): no desert, a night sky,
   and a cell so close that its edge becomes the horizon. */
(() => {
  "use strict";

  const root = document.documentElement;
  const canvas = document.querySelector("#scene");
  const hero = document.querySelector("#hero");
  const copy = document.querySelector(".hero-copy"), lead = copy.querySelector(":scope > p");
  const dawnSlot = document.querySelector('[data-cell="dawn"]');
  const daySlot = document.querySelector('[data-cell="day"]');
  const evidence = document.querySelector(".evidence");
  const { cell: Cell, land: Land } = window.FirstLight || {};
  const orbit = canvas?.dataset.scene === "orbit";
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!canvas || !Cell || !Land || still.matches) return; // The stylesheet shows the rendered stills instead.

  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return;

  /* ---------- Shaders ---------- */

  const TRIANGLE = `#version 300 es
    in vec2 aPos; void main(){ gl_Position=vec4(aPos,0.,1.); }`;

  const SKY = `#version 300 es
    precision highp float; precision highp sampler3D; out vec4 o;
    uniform vec2 uRes; uniform vec3 uCell; uniform float uDay,uTime,uUnit,uLift,uLight,uFrame,uDpr,uOrbit; uniform sampler3D uVolume;
    vec3 hex(int c){ return vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.; }
    float grain(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      vec2 px=gl_FragCoord.xy,v=(px-uCell.xy)/uUnit; float d=length(px-uCell.xy)/uCell.z,g=max(d-1.,0.);
      float y=px.y/uUnit+uLift*.35;
      vec3 sky=mix(hex(0xDE6B24),hex(0x9C3711),smoothstep(.14,.44,y)); sky=mix(sky,hex(0x5A1C0B),smoothstep(.34,.76,y)); sky=mix(sky,hex(0x26100D),smoothstep(.62,1.12,y));
      sky=mix(sky,hex(0x35120B),smoothstep(.5,1.5,abs(v.x))*.66);
      // high cloud in long thin bands, brightest where the light is
      vec2 c=vec2(px.x/uUnit*.17+uTime*.0006,y*1.25-px.x/uUnit*.10); float warp=texture(uVolume,vec3(c*.9,.15)).r-.5;
      float cloud=texture(uVolume,vec3(c+vec2(warp*.2,warp*.16),.3)).r*.62+texture(uVolume,vec3(c*vec2(2.1,2.6)+warp*.3,.62)).r*.38;
      cloud=smoothstep(.47,.74,cloud)*smoothstep(.24,.5,y)*(1.-smoothstep(1.02,1.3,y)*.6);
      sky=mix(sky,sky*.72,cloud*.35*smoothstep(.2,1.2,g)); sky+=cloud*mix(hex(0x5E1F0C),hex(0xF09A52),exp(-g*1.25))*.40;
      // the light itself: a tight halo, then a wide one
      sky+=hex(0xE0601C)*.40*exp(-g*1.5); sky+=hex(0x8A2F0D)*.28*exp(-g*.55); sky=mix(sky,hex(0xFFAE6C),.86*exp(-g*4.4));
      sky/=1.+.55*max(max(sky.r,sky.g)-.82,0.);
      // night still overhead, which also keeps the navigation legible above the glow
      sky*=mix(vec3(.46,.36,.34),vec3(1.),smoothstep(56.,250.,(uRes.y-px.y)/uDpr));
      // in orbit: near-black, with a thin atmosphere that brightens toward the light
      if(uOrbit>.5){ float h=(length(px-uCell.xy)-uCell.z)/uUnit,k=h>0.?h:-h*2.4,sun=.28+.72*smoothstep(-.75,.85,dot(normalize(px-uCell.xy),normalize(vec2(.42,.9))));
        sky=mix(hex(0x1E100C),hex(0x100A09),smoothstep(.0,.8,k)); sky+=hex(0xFF9A4A)*.95*sun*exp(-k*46.); sky+=hex(0xC2480F)*.62*sun*exp(-k*12.); sky+=hex(0x5E1F0A)*.62*sun*exp(-k*3.6); }
      sky*=uLight;
      vec3 paper=hex(0xFDF7F2); vec2 ed=min(px,uRes-px)/uUnit; float inside=smoothstep(0.,.12,min(ed.x,ed.y));
      vec3 day=mix(paper,mix(paper,hex(0xFBDCC3),.58*exp(-g*2.6)),inside);
      // Pass through a bright amber sunrise on the way to paper, so midpoints never turn muddy.
      vec3 mid=mix(hex(0xF4A765),hex(0xFCE3CB),smoothstep(-.1,1.,px.y/uUnit)); mid=mix(mid,hex(0xFFEFDC),.8*exp(-g*2.2));
      vec3 col=uDay<.5?mix(sky,mid,smoothstep(0.,1.,uDay*2.)):mix(mid,day,smoothstep(0.,1.,uDay*2.-1.));
      if(uOrbit>.5&&uDay<.5){ vec3 ember=mix(hex(0xB04A17),hex(0xF0A060),smoothstep(.0,.9,exp(-max(length(px-uCell.xy)-uCell.z,0.)/uUnit*2.2))); float t=uDay*2.;
        col=t<.5?mix(sky,ember,smoothstep(0.,.5,t)):mix(ember,mid,smoothstep(.5,1.,t)); }
      col+=(grain(px*.37+uFrame)-.5)/255.*mix(5.,1.5,uDay);
      o=vec4(col,1.); }`;

  // Dust in the light. At dawn it glows, and by day it fades to a few soft flecks.
  const DUST_POINTS = `#version 300 es
    in vec4 aPos; uniform vec2 uRes; uniform vec3 uCell; uniform float uUnit,uTime,uLift,uDpr; uniform vec2 uLook; out float vA; out float vSoft;
    void main(){
      float z=aPos.z,t=uTime*(.006+.012*z)+aPos.w*9.;
      vec2 p=vec2(mod(aPos.x*3.2+t*.5+.06*sin(t*5.+aPos.w*40.)+uLook.x*.03*z,3.2)-1.9,mod(aPos.y*1.3+t+uLift*(.5+1.4*z),1.3)-.62);
      vec2 at=vec2(uCell.x+p.x*uUnit,uRes.y*.5+p.y*uUnit); gl_Position=vec4(at/uRes*2.-1.,0.,1.);
      float near=exp(-max(length(at-uCell.xy)/uCell.z-.8,0.)*.75); vSoft=z;
      vA=near*(.35+.65*aPos.w)*(.7+.3*sin(uTime*.7+aPos.w*50.))*mix(.8,.22,z*z); gl_PointSize=uDpr*mix(1.6,15.,z*z*z); }`;
  const DUST = `#version 300 es
    precision highp float; in float vA; in float vSoft; out vec4 o; uniform float uDay,uLight;
    void main(){ float r=length(gl_PointCoord*2.-1.); float a=vA*smoothstep(1.,mix(.2,.72,vSoft),r)*uLight; a*=mix(1.,.55,uDay);
      vec3 c=mix(vec3(1.,.78,.48),vec3(.86,.46,.26),uDay); o=vec4(c*a,a*mix(.25,1.,uDay)); }`;

  // Dusk behind the hero copy, so its contrast holds wherever the glow reaches.
  const SHADE = `#version 300 es
    precision highp float; out vec4 o; uniform vec4 uBox; uniform float uShade;
    void main(){ vec2 q=abs(gl_FragCoord.xy-uBox.xy)/uBox.zw; float d=pow(pow(q.x,2.6)+pow(q.y,2.6),1./2.6);
      float a=uShade*(1.-smoothstep(.55,1.6,d)); o=vec4(vec3(.14,.04,.025)*a,a); }`;

  const sources = {
    ...Cell.shaders, ...Land.shaders, sky: SKY, shade: SHADE, dust: [DUST_POINTS, DUST]
  };

  /* ---------- Compile without blocking the page ---------- */

  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const programs = {};
  for (const [name, source] of Object.entries(sources)) {
    const [vs, fs] = Array.isArray(source) ? source : [TRIANGLE, source];
    const p = gl.createProgram();
    const parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, text]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
    gl.bindAttribLocation(p, 0, "aPos");
    gl.linkProgram(p);
    programs[name] = { p, parts, u: {} };
  }
  function compiled() {
    return !parallel || Object.values(programs).every(({ p }) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR));
  }
  function check() {
    for (const [name, { p, parts, u }] of Object.entries(programs)) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${parts.map((s) => gl.getShaderInfoLog(s)).join(" ")} ${gl.getProgramInfoLog(p)}`);
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const { name: n } = gl.getActiveUniform(p, i);
        u[n] = gl.getUniformLocation(p, n);
      }
    }
  }

  // The few drawing calls cell.js and land.js share.
  const triangle = gl.createVertexArray();
  gl.bindVertexArray(triangle);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const kit = {
    use(name) { gl.useProgram(programs[name].p); return programs[name].u; },
    fill() { gl.drawArrays(gl.TRIANGLES, 0, 3); },
    bind(unit, target, texture, location) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, texture);
      gl.uniform1i(location, unit);
      gl.activeTexture(gl.TEXTURE0);
    },
    clipped(x, y, w, h) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor(x), Math.floor(y), Math.max(0, Math.ceil(w)), Math.max(0, Math.ceil(h)));
      kit.fill();
      gl.disable(gl.SCISSOR_TEST);
    },
    within([x, y, r], pad) { kit.clipped(x - r * pad, y - r * pad, r * pad * 2, r * pad * 2); },
    strip(h) { kit.clipped(0, 0, canvas.width, h); }
  };
  const cell = Cell.create(gl, kit);
  const land = Land.create(gl, kit);

  const MOTES = 90;
  const dust = gl.createVertexArray();
  gl.bindVertexArray(dust);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: MOTES * 4 }, (_, i) => {
    const v = Math.sin((i + 1) * 78.233) * 43758.5453;
    return v - Math.floor(v);
  }), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(triangle);

  /* ---------- Timing ---------- */

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
  const mix = (a, b, t) => a + (b - a) * t;

  const INTRO = 3.4; // seconds for the cell to rise
  const TRAVEL = 1.2; // screens of scrolling from dawn to day
  const state = { time: 0, paused: false, rise: 0, p: null, look: [0, 0], aim: [0, 0], scale: 1, ready: false, frames: 0 };
  let width = 0, height = 0, ratio = 1;

  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const area = Math.max(width * height, 1);
    ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / area)) * state.scale;
    const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (state.ready) cell.resize(Math.max(dawnSlot.offsetWidth, daySlot.offsetWidth) * ratio * 1.12, orbit ? 1280 : 832);
  }

  function rotation(turn) {
    const a = turn + 0.4 + state.look[0] * 0.22, b = 0.32 - state.look[1] * 0.16;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    return [ca, sa * sb, -sa * cb, 0, cb, sb, sa, -ca * sb, ca * cb];
  }
  function lamp(day) {
    const v = [mix(-0.45, -0.55, day) + state.look[0] * 0.4, mix(0.62, 0.66, day) + state.look[1] * 0.3, mix(-0.35, 0.52, day)];
    const l = Math.hypot(...v);
    return v.map((x) => x / l);
  }

  function progress() {
    const c = canvas.getBoundingClientRect(), heroBox = hero.getBoundingClientRect();
    const scrolled = c.top - heroBox.top; // how far the hero has moved up behind the pinned scene
    const start = Math.max(0, heroBox.height - c.height);
    return { c, scrolled, start, p: clamp((scrolled - start) / (c.height * TRAVEL)) };
  }

  // Everything the scene needs for one moment of the page.
  function compose() {
    const { c, scrolled, start } = progress();
    const p = state.p, a = dawnSlot.getBoundingClientRect(), b = daySlot.getBoundingClientRect(), t = copy.getBoundingClientRect();
    const lift = smooth(0, 0.62, p), go = smooth(0.1, 0.96, p), day = smooth(0.2, 0.66, p);
    const close = orbit ? 0 : Math.sin(Math.PI * smooth(0.06, 0.98, p)) ** 1.5; // the pass near the camera
    const leave = 1 - smooth(0.03, 0.27, p); // white copy is gone before the sky turns pale behind it
    const rise = 1 - (1 - state.rise) ** 4;
    hero.style.setProperty("--leave", leave.toFixed(3));
    const portrait = c.width < c.height * 0.8;
    const across = Math.min(t.width, lead ? lead.getBoundingClientRect().width * 1.06 : t.width); // the dusk follows the paragraph, clear of the cell
    const dawn = { x: a.left + a.width / 2 - c.left, y: a.top + a.height / 2 - c.top + Math.max(0, scrolled - start), r: a.width / 2 };
    const rest = { x: b.left + b.width / 2 - c.left, y: Math.min(b.top + b.height / 2 - c.top, c.height * 0.5), r: b.width / 2 };
    const seen = evidence ? smooth(0, 1, (c.height * 0.95 - (evidence.getBoundingClientRect().top - c.top)) / (c.height * 0.6)) : 1;
    return {
      x: mix(dawn.x, rest.x, go),
      y: mix(dawn.y + (1 - rise) * dawn.r * (orbit ? 0.3 : 1.5) - lift * c.height * 0.05, rest.y, go),
      r: mix(dawn.r * mix(0.94, 1, rise), rest.r, go) * (1 + close * (portrait ? 0.3 : 0.52)),
      day, sink: lift, far: smooth(0.56, 1, p), turn: state.time * 0.055 + go * 1.25,
      focus: mix(0.72, 0.8 + 0.2 * seen, smooth(0.3, 0.8, p)),
      base: Math.min(0, scrolled - start) * ratio, pale: 0,
      light: mix(0.16, 1, smooth(0, 0.85, state.rise)),
      shade: orbit ? 0 : leave * 0.62, box: [t.left + across / 2 - c.left, t.top + t.height / 2 - c.top, across / 2, t.height / 2]
    };
  }

  // Out-of-focus neighbors, placed in cell radii from the center: x, y, radius, blur, turn, opacity.
  const NEIGHBORS = orbit ? [[-1.04, -0.78, 0.09, 2.6, 5.3, 0.85], [-0.86, 0.93, 0.13, 3.6, 2.1, 0.8]] : [
    [-0.95, 0.98, 0.2, 3.4, 2.1, 0.85], [0.84, -1.03, 0.11, 2.2, 5.3, 0.85], [-0.84, -0.92, 0.27, 4.4, 1.1, 0.9]
  ];

  function draw(force) {
    const view = force || compose();
    const W = canvas.width, H = canvas.height;
    const at = [view.x * ratio, H - view.y * ratio, view.r * ratio];
    const unit = Math.min(H, W * 1.45); // portrait screens use a shorter unit so the ridges keep their proportions
    const rot = rotation(view.turn), sun = lamp(view.day), light = view.light ?? 1;

    gl.bindVertexArray(triangle);
    // The cell turns slowly, so its interior is remade on alternate frames when nothing else is moving.
    const moving = force || Math.abs(view.turn - (state.lastTurn ?? 9)) > 0.004;
    if (!view.noCell && (moving || state.frames % 2 === 0)) { cell.march({ day: view.day, time: state.time, rot, sun, seen: force ? null : [at, W, H] }); state.lastTurn = view.turn; }

    gl.viewport(0, 0, W, H);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (view.ground) {
      gl.clearColor(...view.ground, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else {
      const u = kit.use("sky");
      gl.uniform2f(u.uRes, W, H);
      gl.uniform3fv(u.uCell, at);
      gl.uniform1f(u.uDay, view.day);
      gl.uniform1f(u.uTime, state.time);
      gl.uniform1f(u.uUnit, unit);
      gl.uniform1f(u.uLift, view.sink);
      gl.uniform1f(u.uLight, light);
      gl.uniform1f(u.uDpr, ratio);
      gl.uniform1f(u.uOrbit, orbit ? 1 : 0);
      gl.uniform1f(u.uFrame, (state.frames % 64) * 0.137);
      kit.bind(0, gl.TEXTURE_3D, cell.volume, u.uVolume);
      kit.fill();
    }

    if (!view.noCell) {
      if (view.far > 0.002) {
        NEIGHBORS.forEach(([x, y, r, blur, turn, alpha], i) => {
          const come = 1 + (1 - view.far) * (0.3 + r * 1.8), sway = state.time * (0.16 + i * 0.03);
          cell.neighbor([at[0] + at[2] * (x * come + 0.025 * Math.sin(sway)), at[1] + at[2] * (y * come + 0.03 * Math.cos(sway * 0.8 + i)), at[2] * r], blur, turn + state.time * 0.03, alpha * view.far);
        });
      }
      cell.draw({ at, day: view.day, focus: view.focus ?? 1, light: mix(0.55, 1, light), rot, sun, night: orbit ? Math.max(0, 1 - view.day * 3) : 0 });
    }
    if (view.sink < 1 && !orbit) land.draw({ at, unit, sink: view.sink, day: view.day, base: view.base, pale: view.pale, light, look: state.look });

    if (!view.ground) {
      const u = kit.use("dust");
      gl.uniform2f(u.uRes, W, H);
      gl.uniform3fv(u.uCell, at);
      gl.uniform1f(u.uUnit, unit);
      gl.uniform1f(u.uTime, state.time);
      gl.uniform1f(u.uLift, view.sink);
      gl.uniform1f(u.uDpr, ratio * Math.max(1, height / 900));
      gl.uniform2fv(u.uLook, state.look);
      gl.uniform1f(u.uDay, view.day);
      gl.uniform1f(u.uLight, light);
      gl.bindVertexArray(dust);
      gl.drawArrays(gl.POINTS, 0, MOTES);
      gl.bindVertexArray(triangle);
    }
    if (view.shade) {
      const u = kit.use("shade"), [x, y, w, h] = view.box;
      gl.uniform4f(u.uBox, x * ratio, H - y * ratio, w * ratio, h * ratio);
      gl.uniform1f(u.uShade, view.shade);
      kit.fill();
    }
    state.frames++;
  }

  /* ---------- Loop ---------- */

  let frame = 0, last = 0, visible = true, slow = 0, counted = 0;

  function tick(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    // Step resolution down on a slow graphics chip rather than drop frames.
    if (last && !state.paused && counted < 150) {
      counted++;
      if (now - last > 26) slow++;
      if (counted % 50 === 0) {
        if (slow > 24 && state.scale > 0.5) { state.scale *= 0.8; resize(); counted = 0; }
        slow = 0;
      }
    }
    last = now;
    const { p } = progress();
    // The scene follows the scrollbar with a little weight, so wheel steps never show.
    state.p = state.p === null || state.paused ? p : Math.abs(p - state.p) < 0.0004 ? p : state.p + (p - state.p) * (1 - Math.exp(-dt * 8));
    if (!state.paused) {
      state.time += dt;
      state.rise = Math.min(1, state.rise + dt / INTRO);
      for (const i of [0, 1]) state.look[i] += (state.aim[i] - state.look[i]) * Math.min(1, dt * 2.2);
    }
    draw();
    if (!state.paused && visible) request();
  }
  function request() { if (state.ready && !frame && visible && !document.hidden) frame = requestAnimationFrame(tick); }
  function giveUp(reason) {
    window.console.warn("Scene unavailable, showing the still image.", reason);
    visible = false;
    root.classList.remove("live-scene");
  }

  function begin() {
    try {
      check();
      cell.bake();
      land.bake();
    } catch (error) { giveUp(error); return; }
    state.ready = true;
    if (window.scrollY > window.innerHeight * 0.3) state.rise = 1; // arriving partway down the page
    resize();
    last = performance.now();
    tick(last);
    canvas.classList.add("is-ready");
    window.dispatchEvent(new CustomEvent("scene:ready"));
  }
  (function wait() { if (compiled()) begin(); else window.setTimeout(wait, 30); })();

  new ResizeObserver(() => { resize(); request(); }).observe(canvas);
  new window.IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    if (visible) request(); else if (frame) { cancelAnimationFrame(frame); frame = 0; }
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => { last = 0; request(); });
  window.addEventListener("scroll", () => { if (state.paused) request(); }, { passive: true });
  if (window.matchMedia("(hover: hover)").matches) {
    window.addEventListener("pointermove", (e) => {
      state.aim = [(e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2];
    }, { passive: true });
  }
  window.addEventListener("motion:toggle", (e) => {
    state.paused = e.detail.paused;
    if (state.paused) state.rise = 1;
    last = 0;
    request();
  });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); giveUp("The graphics context was lost."); });

  root.classList.add("live-scene");
  resize();
  gl.clearColor(0.05, 0.016, 0.012, 1); // the sky before first light, while the shaders compile
  gl.clear(gl.COLOR_BUFFER_BIT);

  // Handle for rendering the still images in assets/ from this same scene.
  window.firstLight = { state, draw, resize, canvas };
})();
