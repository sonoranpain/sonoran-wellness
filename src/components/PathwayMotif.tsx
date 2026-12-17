import type { CSSProperties } from "react";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const motifs = {
  // a seedling opening
  Recover(k: number) {
    const a = mix(8, 92, k), side = [];
    for (const d of [-1, 1]) {
      const reach = d < 0 ? 104 : 126, tip = d < 0 ? 62 : 26;
      side.push(`M160 176 C160 ${mix(150, 118, k)} ${160 + d * a * 0.5} ${mix(132, d < 0 ? 46 : 10, k)} ${160 + d * reach} ${tip}`);
    }
    return side.join(" ");
  },
  // strata
  Rebuild(k: number) {
    const y = mix(40, 138, k), w = 118 - 8 * Math.sin(k * 9), h = 34;
    return `M${160 - w} ${y} L160 ${y - h} L${160 + w} ${y} L160 ${y + h} Z`;
  },
  // a ridge lifting out of the plain
  Rise(k: number) {
    const pts = [[14, 0], [56, 26], [82, 20], [132, 92], [152, 78], [192, 138], [222, 88], [244, 96], [306, 0]];
    return pts.map(([x, h], i) => `${i ? "L" : "M"}${x} ${174 - h * (0.06 + 1.02 * k) - 2 * k}`).join(" ");
  }
};

const left = { Recover: 52, Rebuild: 36, Rise: 12 };

export function PathwayMotif({ name }: { name: keyof typeof motifs }) {
  return (
    <svg viewBox={`${left[name]} 0 320 184`} preserveAspectRatio="xMinYMax meet" aria-hidden="true">
      {Array.from({ length: 15 }, (_, i) => (
        <path key={i} d={motifs[name](i / 14)} style={{ "--k": i / 14, "--i": i } as CSSProperties} />
      ))}
    </svg>
  );
}
