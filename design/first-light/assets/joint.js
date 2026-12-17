/* global document, window, requestAnimationFrame, ResizeObserver */
/* A knee joint drawn as a stack of scan sections, beside "What to expect from the visit".
   Each bone is a simple solid. It is cut into level slices once, then the slices are turned and drawn
   from the bottom up, so each one hides what is behind it. Scrolling turns the joint, so it only moves
   when the visitor does. An illustration of anatomy: it does not show a treatment or a result. */
(() => {
  "use strict";

  const canvas = document.querySelector("#joint");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- The bones: x runs across the knee, y toward the kneecap, z up the leg ---------- */

  const blend = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return mix(b, a, h) - k * h * (1 - h); };
  const ball = (p, c, r) => {
    const q = p.map((v, i) => (v - c[i]) / r[i]), g = p.map((v, i) => (v - c[i]) / (r[i] * r[i]));
    const d = Math.hypot(...q), n = Math.hypot(...g) || 1;
    return (d * (d - 1)) / n;
  };
  const rod = (p, a, b, ra, rb) => {
    const ab = b.map((v, i) => v - a[i]), ap = p.map((v, i) => v - a[i]);
    const t = clamp(ab.reduce((s, v, i) => s + v * ap[i], 0) / ab.reduce((s, v) => s + v * v, 0));
    return Math.hypot(...ap.map((v, i) => v - ab[i] * t)) - mix(ra, rb, t);
  };

  const femur = (p) => {
    let d = rod(p, [0.03, 0.06, 2.7], [0, 0.03, 0.85], 0.17, 0.185);
    d = blend(d, ball(p, [0, 0.03, 0.62], [0.36, 0.22, 0.34]), 0.2);
    d = blend(d, ball(p, [-0.245, -0.06, 0.3], [0.215, 0.37, 0.3]), 0.1);
    d = blend(d, ball(p, [0.245, -0.05, 0.31], [0.21, 0.36, 0.29]), 0.1);
    // the notch behind, between the two condyles, and the groove in front for the kneecap
    d = -blend(-d, ball(p, [0, -0.36, 0.16], [0.1, 0.34, 0.3]), 0.07);
    return -blend(-d, ball(p, [0, 0.4, 0.34], [0.1, 0.13, 0.34]), 0.08);
  };
  const tibia = (p) => {
    let d = ball(p, [0, -0.04, -0.2], [0.5, 0.34, 0.17]);
    d = blend(d, ball(p, [0, -0.02, -0.42], [0.36, 0.26, 0.36]), 0.12);
    d = blend(d, rod(p, [0, 0.0, -0.7], [0.02, 0.0, -2.7], 0.185, 0.14), 0.22);
    d = blend(d, rod(p, [0, 0.21, -0.52], [0, 0.12, -1.2], 0.07, 0.05), 0.14);
    d = blend(d, ball(p, [0, -0.04, -0.06], [0.07, 0.12, 0.1]), 0.06);
    // two shallow seats for the condyles
    d = -blend(-d, ball(p, [-0.25, -0.05, 0.07], [0.2, 0.26, 0.14]), 0.05);
    return -blend(-d, ball(p, [0.25, -0.05, 0.07], [0.2, 0.26, 0.14]), 0.05);
  };
  const fibula = (p) => blend(ball(p, [0.42, -0.24, -0.46], [0.1, 0.1, 0.14]), rod(p, [0.42, -0.24, -0.55], [0.36, -0.2, -2.7], 0.055, 0.062), 0.08);
  const patella = (p) => ball(p, [0, 0.5, 0.36], [0.21, 0.1, 0.25]);
  // the leg around them, drawn faintly
  const leg = (p) => {
    let d = rod(p, [0, -0.06, 2.9], [0, -0.04, 0.5], 0.86, 0.6);
    d = blend(d, ball(p, [0, 0.05, 0.3], [0.64, 0.64, 0.6]), 0.3);
    return blend(d, rod(p, [0, -0.14, -0.5], [0.02, -0.1, -2.9], 0.58, 0.46), 0.3);
  };

  /* ---------- Slicing: marching squares, joined into closed loops ---------- */

  const TOP = 1.95, FOOT = -1.75;
  function slice(field, z, box, n) {
    const [x0, x1, y0, y1] = box, sx = (x1 - x0) / n, sy = (y1 - y0) / n, v = [];
    for (let j = 0; j <= n; j++) { v.push([]); for (let i = 0; i <= n; i++) v[j].push(field([x0 + i * sx, y0 + j * sy, z])); }
    const next = new Map(), points = new Map();
    const edge = (i, j, side) => (side === 0 ? `h${i},${j}` : side === 1 ? `v${i + 1},${j}` : side === 2 ? `h${i},${j + 1}` : `v${i},${j}`);
    const at = (i, j, side) => {
      const ends = [[[i, j], [i + 1, j]], [[i + 1, j], [i + 1, j + 1]], [[i, j + 1], [i + 1, j + 1]], [[i, j], [i, j + 1]]][side];
      const a = v[ends[0][1]][ends[0][0]], b = v[ends[1][1]][ends[1][0]], t = a / (a - b);
      return [x0 + mix(ends[0][0], ends[1][0], t) * sx, y0 + mix(ends[0][1], ends[1][1], t) * sy];
    };
    const CASES = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 2], [1, 0]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]], 10: [[0, 3], [2, 1]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]] };
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const c = (v[j][i] < 0) | ((v[j][i + 1] < 0) << 1) | ((v[j + 1][i + 1] < 0) << 2) | ((v[j + 1][i] < 0) << 3);
        for (const [a, b] of CASES[c] || []) {
          const ka = edge(i, j, a), kb = edge(i, j, b);
          points.set(ka, at(i, j, a)); points.set(kb, at(i, j, b)); next.set(ka, kb);
        }
      }
    }
    const loops = [];
    while (next.size) {
      const start = next.keys().next().value, loop = [];
      let k = start;
      while (next.has(k)) { loop.push(points.get(k)); const to = next.get(k); next.delete(k); k = to; }
      if (loop.length > 6) loops.push(loop);
    }
    return loops;
  }

  let stacks = null, skin = null;
  function build() {
    const bones = [
      { field: femur, box: [-0.6, 0.6, -0.62, 0.5], from: -0.02, to: TOP, center: [0, 0] },
      { field: tibia, box: [-0.62, 0.62, -0.5, 0.46], from: FOOT, to: 0.06, center: [0, -0.02] },
      { field: fibula, box: [0.2, 0.6, -0.44, -0.04], from: FOOT, to: -0.3, n: 20, center: [0.4, -0.22] },
      { field: patella, box: [-0.3, 0.3, 0.3, 0.7], from: 0.08, to: 0.64, n: 24, center: [0, 0.5] }
    ];
    const count = 124, heights = Array.from({ length: count + 1 }, (_, i) => mix(FOOT, TOP, i / count));
    skin = heights.filter((_, i) => i % 4 === 0).flatMap((z) => slice(leg, z, [-1.1, 1.1, -1.1, 1.1], 34).map((loop) => ({ z, loop })));
    stacks = bones.map((b) => ({
      center: b.center,
      rings: heights.filter((z) => z >= b.from && z <= b.to).flatMap((z) => slice(b.field, z, b.box, b.n || 42).map((loop) => ({ z, loop })))
    }));
  }

  /* ---------- Drawing ---------- */

  let width = 0, height = 0, ratio = 1, shown = still ? 0.62 : 0, target = shown, frame = 0;
  const tone = (t) => {
    const stops = [[116, 35, 7], [178, 66, 18], [222, 113, 30]], k = clamp(t) * 2, i = k < 1 ? 0 : 1;
    return stops[i].map((v, n) => Math.round(mix(v, stops[i + 1][n], k - i))).join(",");
  };

  function draw() {
    if (!stacks || !width) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const unit = Math.min(height / 3.95, width / 2.15), tilt = 0.36, lift = Math.sin(tilt), up = Math.cos(tilt);
    const turn = mix(-1.05, 0.62, shown), ct = Math.cos(turn), st = Math.sin(turn);
    const cx = width / 2, cy = height / 2 + 0.1 * unit;
    const drawn = ease(0, 0.42, shown) * (TOP - FOOT) + FOOT; // the scan climbs the leg as it arrives
    ctx.lineJoin = "round";
    const trace = ({ z, loop }) => {
      let lo = Infinity, hi = -Infinity;
      ctx.beginPath();
      loop.forEach(([x, y], i) => {
        // y points toward the viewer, so it also runs a little way down the screen
        const X = cx + (x * ct - y * st) * unit, Y = cy - z * up * unit + (x * st + y * ct) * lift * unit;
        lo = Math.min(lo, X); hi = Math.max(hi, X);
        if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
      });
      ctx.closePath();
      return [lo, hi];
    };
    const fade = (z) => ease(FOOT, FOOT + 0.75, z) * (1 - ease(TOP - 0.75, TOP, z));
    ctx.lineWidth = 1;
    for (const ring of skin) {
      if (ring.z > drawn) break;
      ctx.strokeStyle = `rgba(222,113,30,${0.26 * fade(ring.z)})`;
      trace(ring);
      ctx.stroke();
    }
    // farthest bone first; within a bone, each section covers the one below it
    const depth = ({ center: [x, y] }) => x * st + y * ct;
    ctx.lineWidth = 1.15;
    for (const { rings } of [...stacks].sort((a, b) => depth(a) - depth(b))) {
      for (const ring of rings) {
        if (ring.z > drawn) break;
        const a = fade(ring.z), warm = 0.4 * (1 - ease(0, 0.5, drawn - ring.z)), [lo, hi] = trace(ring);
        ctx.globalAlpha = a;
        ctx.fillStyle = "#FDF7F2";
        ctx.fill();
        const g = ctx.createLinearGradient(lo, 0, hi, 0);
        g.addColorStop(0, `rgb(${tone(0.05 + warm)})`);
        g.addColorStop(0.55, `rgb(${tone(0.45 + warm)})`);
        g.addColorStop(1, `rgb(${tone(0.95)})`);
        ctx.strokeStyle = g;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  function read() {
    if (still) return;
    const b = canvas.getBoundingClientRect(), v = window.innerHeight;
    target = clamp((v * 0.95 - b.top) / (v * 0.95 + b.height * 0.75));
  }
  function tick() {
    frame = 0;
    const gap = target - shown;
    shown = Math.abs(gap) < 0.0006 ? target : shown + Math.sign(gap) * Math.min(Math.abs(gap) * 0.1, 0.014);
    draw();
    if (shown !== target) frame = requestAnimationFrame(tick);
  }
  function go() { read(); if (stacks && !frame && shown !== target) frame = requestAnimationFrame(tick); }

  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    draw();
  }
  // Slicing takes a moment, so it waits until the section is a screen away.
  new window.IntersectionObserver(([entry], seen) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    build(); resize(); go();
  }, { rootMargin: "100% 0px" }).observe(canvas);
  window.addEventListener("scroll", go, { passive: true });
  new ResizeObserver(resize).observe(canvas);
})();
