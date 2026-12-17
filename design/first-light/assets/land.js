/* global document, window */
/* The desert: six mountain ridges, two nearer slopes, and the plants standing on them.
   Ridge outlines are the visible horizon of a synthetic mountain range, worked out once at load.
   The plants are drawn once on a 2D canvas, with their spines catching the light from behind. In that
   drawing red stores how light the surface is and green stores how much edge light it takes, so the
   same plants can be colored for dawn or for the pale version in the consultation section. */
window.FirstLight = window.FirstLight || {};
window.FirstLight.land = (() => {
  "use strict";

  const SPAN = 4.8;                        // width of the stored horizons, in scene units
  const PLANT = { left: -1.7, width: 2.6, height: 0.46, root: 0.05 }; // the plant strips, in scene units

  const HORIZON = `#version 300 es
    precision highp float; out vec4 o; uniform float uN;
    vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy)*2.-1.; }
    float grad(vec2 p){ vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
      return mix(mix(dot(h22(i),f),dot(h22(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h22(i+vec2(0,1)),f-vec2(0,1)),dot(h22(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y); }
    // ridged layers, each one only adding detail where the last was already high
    float range(vec2 p){ float s=0.,a=.56,w=1.; mat2 turn=mat2(.8,.6,-.6,.8);
      for(int k=0;k<8;k++){ float n=1.-abs(grad(p))*1.9; n=max(n,0.); n*=n; s+=n*a*w; w=clamp(n*1.5,0.,1.); p=turn*p*2.07+vec2(3.1,1.7); a*=.47; } return s; }
    void main(){
      float x=(gl_FragCoord.x/uN-.5)*${SPAN.toFixed(1)},i=floor(gl_FragCoord.y),m=0.;
      float f=mix(1.25,2.3,i/5.),seed=i*13.7+2.;
      for(int j=0;j<30;j++){ float z=float(j)/30.; m=max(m,range(vec2(x*f+seed,z*1.1+seed*.3))*(1.-.3*z)); }
      float massif=.55+.75*smoothstep(-.25,.35,grad(vec2(x*.85+seed*2.1,seed))),pass=mix(.42,1.,smoothstep(.05,.95,abs(x+.04*i-.1)));
      float base=mix(.175,.082,i/5.),tall=mix(.150,.050,i/5.);
      o=vec4(base+tall*(m-.42)*massif*pass*1.45,0.,0.,1.); }`;

  const RIDGES = `#version 300 es
    precision highp float; out vec4 o;
    uniform vec3 uCell; uniform float uUnit,uSink,uDay,uBase,uPale,uLight; uniform vec2 uLook; uniform sampler2D uHorizon,uPlants;
    vec3 hex(int c){ return vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.; }
    vec3 ramp(vec3 a,vec3 b,vec3 c,float t){ return t<.5?mix(a,b,t*2.):mix(b,c,t*2.-1.); }
    float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
    float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
    float slope(int i,float x){ return i==7?.050+.016*sin(x*1.7+.9)+.008*sin(x*4.1+2.):.094+.018*sin(x*1.25-1.1)+.010*sin(x*3.3+.4); }
    void beneath(inout vec4 d,vec3 c,float a){ d+=vec4(c*a,a)*(1.-d.a); }
    void main(){
      vec2 p=vec2(gl_FragCoord.x-uCell.x,gl_FragCoord.y-uBase)/uUnit; float aa=.75/uUnit; vec4 acc=vec4(0.);
      vec2 sunAt=vec2(0.,(uCell.y-uBase)/uUnit); float lod=max(0.,log2(1180./uUnit));
      for(int i=7;i>=0;i--){ // nearest first, so hidden ridges cost nothing
        if(acc.a>.996) break;
        float k=float(i),t=k/7.,x=p.x+uLook.x*(.002+k*k*.00042),y=p.y+uSink*(.5+k*.13)+uLook.y*k*.0008;
        float near=exp(-max(length(vec2(x,y)-sunAt)-.30,0.)*2.7);
        float crest=i>5?slope(i,x):textureLod(uHorizon,vec2(x/${SPAN.toFixed(1)}+.5,(k+.5)/6.),0.).r;
        vec3 body=ramp(hex(0xC2551E),hex(0x7C290C),hex(0x180805),pow(t,.85)),mist=ramp(hex(0xF08C45),hex(0xB34A19),hex(0x2C0E07),pow(t,.9));
        vec3 pale=ramp(hex(0xF8DDC6),hex(0xEDB48D),hex(0xB9623A),t),paleMist=ramp(hex(0xFCEADB),hex(0xF6D3B5),hex(0xCD7C50),t);
        if(i>5){
          vec2 uv=vec2((x-(${PLANT.left.toFixed(1)}))/${PLANT.width.toFixed(1)},(y-crest)/${PLANT.height.toFixed(2)}+${PLANT.root.toFixed(2)});
          if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
            vec4 s=textureLod(uPlants,vec2(uv.x,uv.y*.5+(i==7?0.:.5)),lod);
            if(s.a>.004){ vec3 m=s.rgb/s.a;
              vec3 c=mix(body*.72+vec3(.02,.004,0.),hex(0x7A2F12),m.r*(i==7?.30:.42))+hex(0xFFA04A)*m.g*(.12+1.05*near)*(i==7?.95:.8);
              vec3 d=mix(pale*.86,pale*1.1,m.r)+vec3(.10,.07,.05)*m.g;
              c=mix(c*uLight,d,uPale); c=mix(c,hex(0xFCE8D6),uDay*.6); beneath(acc,c,s.a); } }
          crest+=.0035*n1(x*260.)*n1(x*37.)+.0016*n1(x*90.);
        }
        float under=crest-y,m=smoothstep(-aa,aa,under);
        if(m>0.){
          float deep=smoothstep(0.,mix(.20,.10,t),under);
          vec3 c=mix(body,mist,deep*(i>5?.35:.88)); c=mix(c,hex(0xFFA654),near*mix(.62,.02,pow(t,.6)));
          c*=1.-.42*smoothstep(.35,1.35,abs(x))*(1.-.5*t);
          c+=hex(0xFFC27C)*exp(-under*320.)*near*(i>5?.28:.5);
          vec3 d=mix(pale,paleMist,deep*(i>5?.4:.9));
          c=mix(c*uLight,d,uPale); c=mix(c,hex(0xFCE8D6),uDay*.6); beneath(acc,c,m);
        }
      }
      o=acc; }`;

  function seeded(seed) {
    let s = seed;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Plants ---------- */

  function drawPlants(W, H) {
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");
    const unit = W / PLANT.width, strip = H / 2;
    const r = seeded(19);
    const px = (x) => (x - PLANT.left) * unit;
    let floor = 0;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // One ribbed limb along a center line. `face` is the side nearer the sun.
    function limb(line, width, face) {
      const left = [], right = [], n = line.length;
      line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = width(i / (n - 1));
        const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
        left.push([p[0] + nx * w, p[1] + ny * w, nx, ny]);
        right.push([p[0] - nx * w, p[1] - ny * w, -nx, -ny]);
      });
      const tip = line[n - 1], cap = width(1);
      ctx.fillStyle = "rgb(46,0,0)";
      ctx.beginPath();
      left.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      right.reverse().forEach((p) => ctx.lineTo(p[0], p[1]));
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tip[0], tip[1], cap, 0, 7);
      ctx.fill();
      right.reverse();
      const ribs = width(0.5) > 5 ? 4 : 2;
      for (let j = -ribs; j <= ribs; j++) {
        const o = Math.sin((j / (ribs + 0.6)) * 1.5708);
        ctx.beginPath();
        line.forEach((p, i) => {
          const q = o > 0 ? right[i] : left[i], k = Math.abs(o);
          const x = p[0] + (q[0] - p[0]) * k, y = p[1] + (q[1] - p[1]) * k;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        });
        ctx.strokeStyle = `rgba(${Math.round(120 + 70 * Math.abs(o))},0,0,.55)`;
        ctx.lineWidth = Math.max(0.6, width(0.5) * 0.09);
        ctx.stroke();
      }
      // spines: a fringe of fine strokes that glows when the light is behind
      for (const [edge, side] of [[left, -1], [right, 1]]) {
        const bright = side === face ? 1 : 0.5;
        ctx.strokeStyle = `rgba(70,255,0,${0.5 * bright})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let i = 0; i < n - 1; i++) {
          const a = edge[i], b = edge[i + 1], steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.2));
          for (let s = 0; s < steps; s++) {
            const t = s / steps, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, l = 1.4 + r() * 3.4, tilt = (r() - 0.5) * 1.5;
            ctx.moveTo(x - a[2], y - a[3]);
            ctx.lineTo(x + (a[2] - a[3] * tilt) * l, y + (a[3] + a[2] * tilt) * l);
          }
        }
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(70,255,0,.5)";
      ctx.beginPath();
      for (let i = 0; i < cap * 2.6; i++) {
        const a = -Math.PI * r(), l = cap + 1.5 + r() * 3.5;
        ctx.moveTo(tip[0] + Math.cos(a) * cap * 0.9, tip[1] + Math.sin(a) * cap * 0.9);
        ctx.lineTo(tip[0] + Math.cos(a) * l, tip[1] + Math.sin(a) * l);
      }
      ctx.stroke();
    }

    // arms: [side, height it leaves the trunk, reach, height of its tip, thickness]
    function saguaro(x, tall, arms, lean = 0) {
      const h = tall * unit, w = h * 0.041, X = px(x), Y = floor, face = x > 0 ? -1 : 1;
      const wobble = r() * 6;
      const trunk = (t) => [X + lean * h * t * t + Math.sin(t * 4 + wobble) * h * 0.004, Y + 8 - (h + 8) * t];
      for (const [side, from, reach, to, thick] of arms) {
        const a = trunk(from), line = [], b = [a[0] + side * reach * h, a[1] - h * 0.035], c = [b[0] + side * h * 0.012, Y - to * h];
        for (let i = 0; i <= 30; i++) {
          const t = i / 30;
          if (t < 0.5) { // out from the trunk and round the elbow
            const s = t * 2, k = 1 - s;
            line.push([k * k * a[0] + 2 * k * s * (b[0] + side * h * 0.012) + s * s * b[0], k * k * a[1] + 2 * k * s * (a[1] + h * 0.018) + s * s * (b[1] - h * 0.035)]);
          } else {
            const s = (t - 0.5) * 2;
            line.push([b[0] + (c[0] - b[0]) * s, b[1] - h * 0.035 + (c[1] - b[1] + h * 0.035) * s]);
          }
        }
        limb(line, (t) => w * thick * (0.78 + 0.26 * Math.sin(Math.min(1, t * 1.15) * 2.6)), face);
      }
      limb(Array.from({ length: 44 }, (_, i) => trunk(i / 43)), (t) => w * (0.80 + 0.24 * Math.sin(Math.min(1, t * 1.06) * 2.7) - 0.1 * t), face);
    }

    function branch(x, y, angle, length, width, depth, leafy) {
      const bend = angle + (r() - 0.5) * 0.35, x2 = x + Math.cos(bend) * length, y2 = y + Math.sin(bend) * length;
      ctx.strokeStyle = `rgba(${40 + (r() * 60 | 0)},${depth < 2 ? 70 : 10},0,.92)`;
      ctx.lineWidth = Math.max(0.7, width);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(angle) * length * 0.6, y + Math.sin(angle) * length * 0.6, x2, y2);
      ctx.stroke();
      if (depth === 0) {
        for (let i = 0; i < leafy; i++) {
          ctx.fillStyle = `rgba(90,${(60 + r() * 195) | 0},0,${0.45 + r() * 0.4})`;
          ctx.beginPath();
          ctx.arc(x2 + (r() - 0.5) * 11, y2 + (r() - 0.5) * 9, 0.7 + r() * 1.2, 0, 7);
          ctx.fill();
        }
        return;
      }
      const forks = depth > 2 ? 3 : 2;
      for (let i = 0; i < forks; i++) branch(x2, y2, bend + (i - (forks - 1) / 2) * 0.5 + (r() - 0.5) * 0.4, length * (0.66 + r() * 0.22), width * 0.64, depth - 1, leafy);
    }
    function shrub(x, tall, leafy = 4) {
      const stems = 6 + (r() * 4 | 0), X = px(x), l = tall * unit * 0.36;
      for (let i = 0; i < stems; i++) branch(X + (r() - 0.5) * l * 0.4, floor + 4, -1.5708 + (i / (stems - 1) - 0.5) * 1.9, l * (0.75 + r() * 0.4), 2, 3, leafy);
    }
    function ocotillo(x, tall) {
      const X = px(x), h = tall * unit, wands = 13;
      for (let i = 0; i < wands; i++) {
        const a = (i / (wands - 1) - 0.5) * 1.15 + (r() - 0.5) * 0.14, l = h * (0.72 + r() * 0.3), line = [];
        for (let j = 0; j <= 24; j++) {
          const t = j / 24;
          line.push([X + Math.sin(a * (0.55 + t * 0.7)) * l * t + Math.sin(t * 9 + i) * 2, floor + 5 - Math.cos(a * 0.9) * l * t]);
        }
        for (let j = 0; j < 24; j++) {
          ctx.strokeStyle = "rgba(60,40,0,.95)";
          ctx.lineWidth = 2.4 * (1 - j / 34);
          ctx.beginPath(); ctx.moveTo(...line[j]); ctx.lineTo(...line[j + 1]); ctx.stroke();
          for (let s = 0; s < 4; s++) {
            ctx.strokeStyle = "rgba(80,210,0,.5)";
            ctx.lineWidth = 0.8;
            const t = r(), x0 = line[j][0] + (line[j + 1][0] - line[j][0]) * t, y0 = line[j][1] + (line[j + 1][1] - line[j][1]) * t, d = (r() < 0.5 ? -1 : 1) * (2 + r() * 3);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + d, y0 - r() * 3); ctx.stroke();
          }
        }
      }
    }
    function grass(count, tall) {
      for (let i = 0; i < count; i++) {
        const x = r() * W, l = tall * unit * (0.3 + r() * 0.7) * (0.4 + 0.6 * Math.abs(Math.sin(x * 0.004)));
        ctx.strokeStyle = `rgba(60,${(r() * 150) | 0},0,.8)`;
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(x, floor + 4); ctx.quadraticCurveTo(x + (r() - 0.5) * l * 0.4, floor - l * 0.6, x + (r() - 0.5) * l, floor - l); ctx.stroke();
      }
    }

    // Canvas y runs down, so the near strip (the lower half of the texture) is the lower half here too.
    floor = H - strip * PLANT.root;
    grass(5200, 0.016);
    for (const [x, h] of [[-1.58, 0.06], [-1.36, 0.045], [-1.12, 0.055], [-0.86, 0.04], [-0.71, 0.062], [-0.47, 0.05], [-0.13, 0.058], [0.02, 0.036], [0.2, 0.05], [0.46, 0.07], [0.62, 0.05], [0.8, 0.06]]) shrub(x, h);
    ocotillo(-0.27, 0.15);
    ocotillo(0.56, 0.17);
    saguaro(0.315, 0.32, [[-1, 0.34, 0.135, 0.72, 0.80], [1, 0.43, 0.115, 0.83, 0.76], [1, 0.29, 0.155, 0.52, 0.70]], 0.012);
    saguaro(-0.42, 0.155, [[1, 0.42, 0.15, 0.74, 0.82]], -0.01);
    saguaro(-1.47, 0.2, [[-1, 0.4, 0.14, 0.8, 0.8], [1, 0.5, 0.13, 0.76, 0.78]]);

    floor = strip - strip * PLANT.root;
    grass(3600, 0.009);
    for (let x = -1.62; x < 0.88; x += 0.085 + r() * 0.08) shrub(x, 0.018 + r() * 0.018, 3);
    saguaro(0.085, 0.115, [[-1, 0.42, 0.15, 0.78, 0.8], [1, 0.5, 0.14, 0.9, 0.76]]);
    saguaro(0.145, 0.066, [[1, 0.5, 0.16, 0.84, 0.8]]);
    saguaro(-0.175, 0.088, [[1, 0.46, 0.15, 0.82, 0.8]]);
    saguaro(-0.6, 0.074, [[-1, 0.44, 0.15, 0.8, 0.82], [1, 0.52, 0.14, 0.74, 0.8]]);
    saguaro(-0.665, 0.044, []);
    saguaro(-1.04, 0.09, [[1, 0.4, 0.15, 0.7, 0.8], [-1, 0.5, 0.14, 0.86, 0.78]]);
    saguaro(-1.25, 0.058, [[-1, 0.5, 0.15, 0.8, 0.8]]);
    saguaro(0.43, 0.08, [[-1, 0.46, 0.15, 0.8, 0.8]]);
    return canvas;
  }

  function create(gl, kit) {
    const horizon = gl.createTexture(), plants = gl.createTexture();

    function bake() {
      const N = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), frame = gl.createFramebuffer();
      gl.disable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, horizon);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, N, 6);
      for (const [k, v] of [["MIN_FILTER", gl.LINEAR], ["MAG_FILTER", gl.LINEAR], ["WRAP_S", gl.CLAMP_TO_EDGE], ["WRAP_T", gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, horizon, 0);
      gl.viewport(0, 0, N, 6);
      gl.uniform1f(kit.use("horizon").uN, N);
      kit.fill();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(frame);

      gl.bindTexture(gl.TEXTURE_2D, plants);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawPlants(3072, 1088));
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [["MIN_FILTER", gl.LINEAR_MIPMAP_LINEAR], ["WRAP_S", gl.CLAMP_TO_EDGE], ["WRAP_T", gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], v);
    }

    function draw(v) {
      const u = kit.use("ridges");
      gl.uniform3fv(u.uCell, v.at);
      gl.uniform1f(u.uUnit, v.unit);
      gl.uniform1f(u.uSink, v.sink);
      gl.uniform1f(u.uDay, v.day);
      gl.uniform1f(u.uBase, v.base);
      gl.uniform1f(u.uPale, v.pale);
      gl.uniform1f(u.uLight, v.light);
      gl.uniform2fv(u.uLook, v.look);
      kit.bind(0, gl.TEXTURE_2D, horizon, u.uHorizon);
      kit.bind(1, gl.TEXTURE_2D, plants, u.uPlants);
      kit.strip(v.unit * 0.56);
    }

    return { bake, draw };
  }

  return { shaders: { horizon: HORIZON, ridges: RIDGES }, create };
})();
