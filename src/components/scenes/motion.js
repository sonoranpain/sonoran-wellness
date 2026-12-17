/* global document, window, requestAnimationFrame */
import { displayDensity, observeSize } from "./display";
/* The motion study under "Start with an activity you miss".
   After Étienne-Jules Marey's geometric chronophotographs, which recorded a moving body as one line
   per limb, many times a second. The two activities come from the approved copy. Scrolling moves the
   figure, so it only moves when the visitor does. All lengths are fractions of body height. */
export function start(root, signal) {

  const canvas = root.querySelector("#motion");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const buttons = Array.from(root.querySelectorAll("[data-activity]"));
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let paused = false, visible = false;

  const THIGH = 0.245, SHANK = 0.246, TRUNK = 0.288, UPPER = 0.175, FORE = 0.2;
  const RUN = 0.285, RISE = 0.066;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rad = (d) => (d * Math.PI) / 180;

  // Two-bone solve. `side` picks which way the joint bends.
  function bend(a, b, l1, l2, side) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1e-4) || 1e-4;
    const base = Math.atan2(dy, dx);
    const k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    return [a[0] + l1 * Math.cos(base + side * k), a[1] + l1 * Math.sin(base + side * k)];
  }

  /* ---------- Taking the stairs, seen from the side ---------- */

  function footOnStairs(s, odd) {
    // This foot lands on step k at s = k and leaves it at s = k + 1.2.
    const k = Math.floor((s - odd) / 2) * 2 + odd;
    const into = s - k;
    const planted = (step, heel) => {
      const toe = [step * RUN + 0.085, Math.max(step, 0) * RISE];
      const t = rad(heel), x = -0.115, y = 0.04;
      return { toe, ankle: [toe[0] + x * Math.cos(-t) - y * Math.sin(-t), toe[1] + x * Math.sin(-t) + y * Math.cos(-t)] };
    };
    if (into <= 1.2) return planted(k, 46 * ease(0.7, 1.2, into));
    const t = (into - 1.2) / 0.8;
    const from = planted(k, 46), to = planted(k + 2, 0);
    const go = ease(0, 1, t), lift = Math.sin(Math.PI * t ** 0.8);
    const ankle = [mix(from.ankle[0], to.ankle[0], go), mix(from.ankle[1], to.ankle[1], ease(0, 0.8, t)) + 0.075 * lift];
    const pitch = rad(mix(-64, -19, ease(0, 0.7, t)) + 12 * lift);
    return { ankle, toe: [ankle[0] + 0.122 * Math.cos(pitch), ankle[1] + 0.122 * Math.sin(pitch)] };
  }

  function stairs(s) {
    const hip = [(s - 0.52) * RUN, RISE * Math.max(s - 0.5, 0) + 0.502 + 0.007 * Math.sin(2 * Math.PI * s - 0.6)];
    const lean = rad(9 + 2 * Math.sin(2 * Math.PI * s));
    const shoulder = [hip[0] + TRUNK * Math.sin(lean), hip[1] + TRUNK * Math.cos(lean)];
    const head = [shoulder[0] + 0.03, shoulder[1] + 0.128];
    const legs = [0, 1].map((odd) => {
      const f = footOnStairs(s, odd);
      return { knee: bend(hip, f.ankle, THIGH, SHANK, 1), ankle: f.ankle, toe: f.toe };
    });
    const arms = [0, 1].map((odd) => {
      const swing = Math.sin(Math.PI * (s - odd) - 0.4);
      const a = rad(-90 + 4 - 25 * swing), e = a + rad(30 + 14 * (1 - swing) * 0.5);
      const elbow = [shoulder[0] + UPPER * Math.cos(a), shoulder[1] + UPPER * Math.sin(a)];
      return { elbow, hand: [elbow[0] + FORE * Math.cos(e), elbow[1] + FORE * Math.sin(e)] };
    });
    return { hip, shoulder, head, legs, arms };
  }

  /* ---------- A golf swing, seen face on ---------- */

  //            address  away   mid    top    down   drop   impact after  through finish
  const KEY_T = [0, 0.17, 0.29, 0.43, 0.52, 0.575, 0.61, 0.665, 0.77, 1];
  const KEYS = {
    arm: [-90, -146, -192, -229, -204, -146, -86, -28, 26, 62],
    club: [-93, -190, -284, -350, -318, -246, -88, 22, 118, 214],
    reach: [0.37, 0.37, 0.36, 0.335, 0.35, 0.37, 0.385, 0.375, 0.34, 0.27],
    turn: [0.112, 0.085, 0.05, 0.025, 0.06, 0.095, 0.1, 0.085, 0.05, -0.02],
    tilt: [-5, 4, 12, 18, 8, -6, -14, -16, -12, -4],
    shift: [0, -0.012, -0.02, -0.022, 0.008, 0.03, 0.042, 0.052, 0.064, 0.078],
    heel: [0, 0, 0, 0, 0, 4, 14, 32, 54, 66]
  };
  function key(name, u) {
    const v = KEYS[name];
    let i = 0;
    while (i < KEY_T.length - 2 && u > KEY_T[i + 1]) i++;
    const h = KEY_T[i + 1] - KEY_T[i], t = clamp((u - KEY_T[i]) / h);
    const slope = (j) => {
      if (j <= 0 || j >= v.length - 1) return 0;
      const a = (v[j] - v[j - 1]) / (KEY_T[j] - KEY_T[j - 1]), b = (v[j + 1] - v[j]) / (KEY_T[j + 1] - KEY_T[j]);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b); // keeps the swing from overshooting its keys
    };
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * v[i] + (t3 - 2 * t2 + t) * h * slope(i) + (-2 * t3 + 3 * t2) * v[i + 1] + (t3 - t2) * h * slope(i + 1);
  }

  function golf(u) {
    const shift = key("shift", u), turn = key("turn", u), tilt = rad(key("tilt", u)), heel = rad(key("heel", u));
    const hip = [shift, 0.485 + 0.014 * ease(0.5, 0.66, u) - 0.008 * ease(0.1, 0.4, u) * (1 - ease(0.5, 0.6, u))];
    const chest = [shift * 0.55 - 0.012, hip[1] + TRUNK * 0.97];
    const head = [mix(-0.018, 0.05, ease(0.68, 1, u)), chest[1] + 0.125];
    const arm = rad(key("arm", u)), club = rad(key("club", u)), reach = key("reach", u);
    const hand = [chest[0] + reach * Math.cos(arm), chest[1] - 0.03 + reach * Math.sin(arm)];
    const lead = [chest[0] + turn * Math.cos(tilt), chest[1] + turn * Math.sin(tilt)];
    const trail = [chest[0] - turn * Math.cos(tilt), chest[1] - turn * Math.sin(tilt)];
    const hipW = mix(0.06, 0.03, ease(0.65, 1, u));
    const leadHip = [hip[0] + hipW, hip[1]], trailHip = [hip[0] - hipW, hip[1]];
    const toeT = [-0.155, 0.004];
    const trailAnkle = [toeT[0] + 0.03 * Math.cos(heel) + 0.02 * Math.sin(heel), 0.04 + 0.1 * Math.sin(heel)];
    const leadAnkle = [0.145, 0.04];
    const tuck = ease(0.56, 0.9, u);
    const trailKnee = [mix(-0.128, -0.02, tuck) + shift * 0.4, mix(0.268, 0.27, tuck)];
    const leadKnee = [mix(0.128, 0.135, tuck) + shift * 0.25 - 0.03 * ease(0.1, 0.42, u) * (1 - ease(0.48, 0.6, u)), 0.27];
    return {
      hip, shoulder: lead, chest, head, hand,
      tip: [hand[0] + 0.6 * Math.cos(club), hand[1] + 0.6 * Math.sin(club)],
      legs: [
        { hip: leadHip, knee: leadKnee, ankle: leadAnkle, toe: [0.19, 0.012] },
        { hip: trailHip, knee: trailKnee, ankle: trailAnkle, toe: toeT }
      ],
      arms: [
        { root: lead, elbow: bend(lead, hand, UPPER, FORE, u > 0.66 ? -1 : 1), hand },
        { root: trail, elbow: bend(trail, hand, UPPER, FORE, u > 0.62 ? 1 : -1), hand }
      ]
    };
  }

  /* ---------- Drawing ---------- */

  let width = 0, height = 0, ratio = 1;
  let activity = buttons.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.activity || "stairs", shown = still ? 1 : 0, target = still ? 1 : 0, frame = 0;

  const tone = (t, a) => {
    // terracotta, copper, cream along the length of the exposure
    const stops = [[158, 58, 22], [222, 113, 30], [255, 214, 170]];
    const i = t < 0.6 ? 0 : 1, k = i ? (t - 0.6) / 0.4 : t / 0.6;
    const c = stops[i].map((v, n) => Math.round(mix(v, stops[i + 1][n], k)));
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  };

  function path(points) {
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  }
  // The body is drawn the way a surface scan records one: a run of centres and half-widths from the
  // crown down, smoothed into one silhouette, crossed by evenly spaced sections that bow around it.
  function form(spine, F) {
    const at = (i) => spine[clamp(i, 0, spine.length - 1)], out = [];
    const curve = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < spine.length - 1; i++) {
      const p = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const n = Math.max(3, Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / 2));
      for (let j = i ? 1 : 0; j <= n; j++) out.push([0, 1, 2].map((k) => curve(p[0][k], p[1][k], p[2][k], p[3][k], j / n)));
    }
    let run = 0;
    out.forEach((p, i) => {
      const q = out[Math.max(i - 2, 0)], w = out[Math.min(i + 2, out.length - 1)];
      p.angle = Math.atan2(w[1] - q[1], w[0] - q[0]);
      if (i) run += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]);
      p.run = run;
    });
    // both ends close in a round
    for (const p of out) {
      const r = Math.max(p[2], 0.004) * F, d = Math.min(p.run, run - p.run), k = clamp(d / r);
      p.r = r * Math.sqrt(1 - (1 - k) * (1 - k));
    }
    return out;
  }
  function body(spines, F, top, foot, far = false) {
    const gap = Math.max(3, F * 0.0108);
    for (const spine of spines) {
      const f = form(spine, F), side = (p, d) => [p[0] + d * p.r * Math.sin(p.angle), p[1] - d * p.r * Math.cos(p.angle)];
      path([...f.map((p) => side(p, 1)), ...f.map((p) => side(p, -1)).reverse()]);
      ctx.closePath();
      ctx.lineJoin = "round";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#1B1F1F"; // a breath of ground between one limb and the next
      ctx.stroke();
      ctx.fillStyle = light(top, foot, F, far ? ["#3A1B0F", "#2A140C", "#1F1311"] : ["#7E4220", "#54240F", "#30150D"]);
      ctx.fill("nonzero");
      ctx.save();
      ctx.clip("nonzero");
      ctx.strokeStyle = light(top, foot, F, far ? ["#A8561F", "#7C3513", "#54210D"] : ["#FFF0DC", "#FFC489", "#E9803A"]);
      ctx.lineWidth = far ? 0.8 : 1;
      ctx.globalAlpha = far ? 0.7 : 0.82;
      let next = gap * 0.5;
      for (const p of f) {
        if (p.run < next) continue;
        next += gap;
        ctx.beginPath();
        ctx.ellipse(p[0], p[1], p.r * 0.34, p.r, p.angle, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // Half-widths in body heights. `m` turns a body point into pixels.
  const between = (a, b, t, x = 0, y = 0) => [mix(a[0], b[0], t) + x, mix(a[1], b[1], t) + y];
  const spine = (m, list) => list.map(([p, w]) => [...m(p), w]);
  const headAndNeck = (S, H) => [[[H[0] + 0.002, H[1] + 0.07], 0.05], [[H[0] + 0.004, H[1] + 0.014], 0.05], [[H[0] + 0.003, H[1] - 0.032], 0.038],
    [[H[0] - 0.006, H[1] - 0.062], 0.026], [[S[0] + 0.006, S[1] + 0.038], 0.03]];
  const legFrom = (P, K, A, back) => [[between(P, K, 0.26), 0.053], [between(P, K, 0.74), 0.039], [K, 0.034], [between(K, A, 0.28, -back, 0), 0.035],
    [between(K, A, 0.74), 0.021], [A, 0.018], [between(K, A, 1.05), 0.016]];
  const footOf = (A, T) => {
    const d = Math.hypot(T[0] - A[0], T[1] - A[1]) || 1, ux = (T[0] - A[0]) / d, uy = (T[1] - A[1]) / d;
    return [[[A[0] - ux * 0.03, A[1] - uy * 0.03], 0.02], [A, 0.022], [between(A, T, 0.6), 0.017], [[T[0] + ux * 0.012, T[1] + uy * 0.012], 0.011]];
  };
  const armOf = (S, E, H) => {
    const d = Math.hypot(H[0] - E[0], H[1] - E[1]) || 1, ux = (H[0] - E[0]) / d, uy = (H[1] - E[1]) / d;
    return [[between(S, E, -0.16), 0.034], [between(S, E, 0.3), 0.031], [E, 0.023], [between(E, H, 0.26), 0.024], [between(E, H, 0.84), 0.0135],
      [H, 0.017], [[H[0] + ux * 0.04, H[1] + uy * 0.04], 0.012]];
  };
  // Light falls from the upper right.
  function light(top, foot, F, colors) {
    const g = ctx.createLinearGradient(top[0] + F * 0.3, top[1] - F * 0.1, foot[0] - F * 0.22, foot[1]);
    colors.forEach((c, i) => g.addColorStop([0, 0.45, 1][i], c));
    return g;
  }

  function marks(list, F, left) {
    ctx.font = `500 ${width < 600 ? 16 : 17}px "Mona Sans", system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    for (const [label, p] of list) {
      const dir = left ? -1 : 1, x1 = p[0] + dir * F * 0.2, x2 = x1 + dir * 14;
      ctx.strokeStyle = "rgba(255,226,196,.6)";
      ctx.lineWidth = 1;
      path([[p[0] + dir * 11, p[1]], [x2 - dir * 4, p[1]]]);
      ctx.stroke();
      ctx.fillStyle = "#FBEEE0";
      ctx.textAlign = left ? "right" : "left";
      ctx.fillText(label, x2, p[1] + 1);
      ctx.beginPath();
      ctx.arc(p[0], p[1], 10, 0, 7);
      ctx.fillStyle = "rgba(27,31,31,.62)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p[0], p[1], 5, 0, 7);
      ctx.fillStyle = "#FFDDB8";
      ctx.fill();
    }
  }

  function drawStairs(q) {
    const F = Math.min(height * 0.6, width * 0.62, 410);
    const steps = Math.max(3.4, Math.min(11, (width * 0.8) / F / RUN));
    const rise = steps * RISE * F;
    const ox = (width - steps * RUN * F) / 2 - 0.05 * F;
    const oy = height - Math.max(26, (height - rise - F * 1.05) / 2);
    const at = (p) => [ox + p[0] * F, oy - p[1] * F];
    const end = steps * q, dt = 0.075;

    // the steps themselves
    const line = [];
    const first = Math.floor(-ox / (RUN * F)) - 1, lastStep = Math.ceil((width - ox) / (RUN * F)) + 1;
    for (let k = first; k <= lastStep; k++) {
      const x = k * RUN - 0.085;
      line.push(at([x, Math.max(k - 1, 0) * RISE]), at([x, Math.max(k, 0) * RISE]));
    }
    path([...line, [width + 4, height + 4], [-4, height + 4]]);
    const ground = ctx.createLinearGradient(0, oy - rise, 0, height);
    ground.addColorStop(0, "rgba(149,43,8,.34)");
    ground.addColorStop(1, "rgba(149,43,8,0)");
    ctx.fillStyle = ground;
    ctx.fill();
    path(line);
    ctx.strokeStyle = "rgba(240,170,115,.55)";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    const trace = { shoulder: [], hip: [], knee: [] };
    ctx.globalCompositeOperation = "lighter";
    for (let s = 0; s <= end + 1e-6; s += dt) {
      const p = stairs(s), l = p.legs[0], a = p.arms[0], t = end ? s / Math.max(end, 1) : 0;
      ctx.strokeStyle = tone(t, 0.2 + 0.34 * t);
      ctx.lineWidth = 1.1;
      path([p.shoulder, p.hip, l.knee, l.ankle, l.toe].map(at));
      ctx.stroke();
      ctx.strokeStyle = tone(t, 0.12 + 0.2 * t);
      path([p.shoulder, a.elbow, a.hand].map(at));
      ctx.stroke();
      trace.shoulder.push(at(p.shoulder)); trace.hip.push(at(p.hip)); trace.knee.push(at(l.knee));
    }
    for (const pts of Object.values(trace)) {
      pts.forEach((p, i) => {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 1.9, 0, 7);
        ctx.fillStyle = tone(i / pts.length, 0.5 + 0.5 * (i / pts.length));
        ctx.fill();
      });
    }
    ctx.globalCompositeOperation = "source-over";

    const p = stairs(end), m = (v) => at(v);
    const S = p.shoulder, P = p.hip, [near, other] = p.legs;
    const top = m(p.head), foot = m([P[0], P[1] - 0.5]);
    body([spine(m, armOf(S, p.arms[1].elbow, p.arms[1].hand)), spine(m, footOf(other.ankle, other.toe)), spine(m, [[P, 0.05], ...legFrom(P, other.knee, other.ankle, 0.006)])], F, top, foot, true);
    body([spine(m, footOf(near.ankle, near.toe)), spine(m, [...headAndNeck(S, p.head), [between(S, P, 0.06), 0.054], [between(S, P, 0.3, 0.006), 0.066],
      [between(S, P, 0.66, 0.004), 0.05], [between(S, P, 0.95, -0.006), 0.06], ...legFrom(P, near.knee, near.ankle, 0.006)]),
    spine(m, armOf(S, p.arms[0].elbow, p.arms[0].hand))], F, top, foot);
    marks([["Shoulder", m(p.shoulder)], ["Hip", m(p.hip)], ["Knee", m(p.legs[0].knee)]], F, m(p.hip)[0] > width * 0.62);
  }

  function drawGolf(q) {
    const F = Math.min(height * 0.555, width * 0.47, 400);
    const ox = width < 700 ? width * 0.47 : width * 0.4, oy = height - Math.max(26, (height - F * 1.72) / 2);
    const at = (p) => [ox + p[0] * F, oy - p[1] * F];
    const u = q;

    const ground = ctx.createLinearGradient(0, oy, 0, height);
    ground.addColorStop(0, "rgba(149,43,8,.34)");
    ground.addColorStop(1, "rgba(149,43,8,0)");
    ctx.fillStyle = ground;
    ctx.fillRect(0, oy, width, height - oy);
    path([[0, oy], [width, oy]]);
    ctx.strokeStyle = "rgba(240,170,115,.55)";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.globalCompositeOperation = "lighter";
    const heads = [];
    for (let t = 0; t <= u + 1e-6; t += 0.0058) {
      const p = golf(t);
      ctx.strokeStyle = tone(t, 0.13 + 0.3 * t);
      ctx.lineWidth = 1.1;
      path([p.shoulder, p.hand, p.tip].map(at));
      ctx.stroke();
      heads.push([at(p.tip), t]);
    }
    for (const [p, t] of heads) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 2, 0, 7);
      ctx.fillStyle = tone(t, 0.9);
      ctx.fill();
    }
    // the ball, strobed at the same interval
    const ball = [0.028, 0.022];
    const flight = (t) => [ball[0] + t * 3.1, ball[1] + t * 1.62 - t * t * 0.72];
    if (u > 0.61) {
      for (let t = 0; t <= (u - 0.61) / 0.39; t += 0.035) {
        const p = at(flight(t * 1.25));
        ctx.beginPath();
        ctx.arc(p[0], p[1], 3.2, 0, 7);
        ctx.fillStyle = `rgba(255,232,206,${0.95 - 0.5 * t})`;
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = "source-over";

    const p = golf(u), m = at;
    const [L, T] = p.legs, [A, B] = p.arms;
    const top = m(p.head), foot = m([p.hip[0], 0]);
    const C = p.chest, wide = 0.074 + 0.22 * Math.abs(A.root[0] - C[0]);
    body([spine(m, armOf(B.root, B.elbow, B.hand))], F, top, foot, true);
    body([spine(m, footOf(T.ankle, T.toe)), spine(m, [[T.hip, 0.05], ...legFrom(T.hip, T.knee, T.ankle, 0)]), spine(m, footOf(L.ankle, L.toe)),
      spine(m, [...headAndNeck(C, p.head), [[C[0], C[1] - 0.005], 0.06], [between(C, p.hip, 0.2), wide], [between(C, p.hip, 0.64), 0.06],
        [between(C, p.hip, 0.92, 0.008), 0.07], ...legFrom(L.hip, L.knee, L.ankle, 0)])], F, top, foot);
    ctx.lineCap = "round";
    path([m(p.hand), m(p.tip)]);
    ctx.strokeStyle = "#FFE9D0";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(...m(p.tip), 6, 0, 7);
    ctx.fillStyle = "#FFE9D0";
    ctx.fill();
    body([spine(m, armOf(A.root, A.elbow, A.hand))], F, top, foot);
    if (u < 0.61) {
      ctx.beginPath();
      ctx.arc(...m(ball), 4, 0, 7);
      ctx.fillStyle = "#FFF3E6";
      ctx.fill();
    }
    marks([["Shoulder", m(p.shoulder)], ["Hip", m(L.hip)], ["Knee", m(L.knee)]], F, false);
  }

  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    ratio = displayDensity();
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    read(); draw(); place();
  }
  function draw() {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    (activity === "stairs" ? drawStairs : drawGolf)(shown);
  }
  function read() {
    if (still) return;
    const b = canvas.getBoundingClientRect(), v = window.innerHeight;
    // begins as the study enters, completes while the whole of it is on screen
    target = clamp((v * 0.82 - b.top) / (v * 0.36 + b.height * 0.5));
  }
  function tick() {
    frame = 0;
    if (!visible || paused || document.hidden) return;
    const gap = target - shown;
    shown = Math.abs(gap) < 0.0006 ? target : shown + Math.sign(gap) * Math.min(Math.abs(gap) * 0.09, 0.0095, 0.0012 + shown * 0.06);
    draw();
    if (shown !== target) frame = requestAnimationFrame(tick);
  }
  function go() {
    if (!visible || paused || document.hidden) return;
    read();
    if (!frame && shown !== target) frame = requestAnimationFrame(tick);
  }

  // The pill behind the chosen activity.
  function place() {
    const on = buttons.find((b) => b.getAttribute("aria-pressed") === "true"), track = on?.parentElement;
    if (!on || !track) return;
    track.style.setProperty("--x", `${on.offsetLeft}px`);
    track.style.setProperty("--w", `${on.offsetWidth}px`);
  }
  let swap = 0;
  for (const b of buttons) {
    b.addEventListener("click", () => {
      if (b.getAttribute("aria-pressed") === "true") return;
      for (const other of buttons) other.setAttribute("aria-pressed", String(other === b));
      canvas.setAttribute("aria-label", b.dataset.label);
      place();
      const change = () => {
        activity = b.dataset.activity;
        shown = still || paused ? 1 : 0;
        draw();
        go();
        canvas.classList.remove("is-changing");
      };
      window.clearTimeout(swap);
      if (still) { change(); return; }
      canvas.classList.add("is-changing");
      swap = window.setTimeout(change, 220);
    }, { signal });
  }
  window.addEventListener("scroll", go, { signal, passive: true });
  document.addEventListener("visibilitychange", go, { signal });
  root.addEventListener("motion:toggle", event => { paused = event.detail.paused; go(); }, { signal });
  const visibility = new window.IntersectionObserver(([entry]) => { visible = entry.isIntersecting; go(); });
  visibility.observe(canvas);
  observeSize(canvas, resize, signal);
  document.fonts?.ready.then(() => { if (!signal.aborted) { draw(); place(); } });
  signal.addEventListener("abort", () => {
    visibility.disconnect();
    window.cancelAnimationFrame(frame);
    window.clearTimeout(swap);
  }, { once: true });
  resize();
  go();
}
