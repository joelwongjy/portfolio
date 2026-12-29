import { range, Soup, type V } from "../moat/kit";
import { TOWER, type Field } from "./rock";
import { IRON, PLAIN, WOOD } from "./timber";

// what the quarry was worked with: the winding tower on the summit with its engine shed, and the derricks on the benches
const TAR = ["#5b5048", "#685c52", "#4d443d", "#71655a"];
export const works = (f: Field) => {
  const s = new Soup(), wood = (i: number, c?: string) => s.paint({ c: c ?? TAR[Math.abs(i) % 4], kind: WOOD, rough: 0.9, vary: 0.25 }), iron = (c = "#3a3d40", rough = 0.5) => s.paint({ c, kind: IRON, rough });
  const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const ground = (x: number, z: number) => Math.min(f.height(x, z), f.height(x + 0.6, z), f.height(x, z + 0.6)) - 0.3;
  const [X, Z] = TOWER, YAW = 1.5, cos = Math.cos(YAW), sin = Math.sin(YAW), base = f.height(X, Z), HIGH = 9.6;
  const world = (x: number, z: number): [number, number] => [X + x * cos + z * sin, Z - x * sin + z * cos], foot = (x: number, z: number): V => [x, ground(...world(x, z)) - base, z];
  const wheel = (x: number, y: number, z: number, R: number) => s.put(x, y, z, 0, () => {
    iron(); s.turn([[R - 0.12, -0.09], [R, -0.12], [R - 0.05, 0], [R, 0.12], [R - 0.12, 0.09], [R - 0.12, -0.09]], [0, 0, 0], 28); s.turn([[0, -0.2], [0.2, -0.2], [0.2, 0.2], [0, 0.2]], [0, 0, 0], 12);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; s.bar([Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15], [Math.sin(a) * (R - 0.1), 0, Math.cos(a) * (R - 0.1)], 0.07, 0.07); }
  }, 0, Math.PI / 2);
  s.put(X, base, Z, YAW, () => {
    const legs = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => ({ low: foot(a * 3, b * 3 + 1.4), top: [a * 1.4, HIGH, b * 1.4 + 1.4] as V }));
    legs.forEach((l, i) => {
      wood(i); s.bar(l.low, l.top, 0.4, 0.4);
      const n = legs[(i + 1) % 4], bays = [0.03, 0.28, 0.52, 0.76, 0.98];
      for (let k = 1; k < 5; k++) { wood(k + i); s.bar(mix(l.low, l.top, bays[k]), mix(n.low, n.top, bays[k]), 0.24, 0.28); wood(k + i + 2); s.bar(mix(l.low, l.top, bays[k - 1]), mix(n.low, n.top, bays[k]), 0.13, 0.22); if (k > 1) s.bar(mix(n.low, n.top, bays[k - 1]), mix(l.low, l.top, bays[k]), 0.13, 0.22); }
    });
    // back legs lean toward the engine and take the pull of the rope
    for (const e of [-1, 1]) { wood(e + 2); s.bar(foot(e * 2.1, -5.2), [e * 1.05, HIGH + 0.1, 0.4], 0.42, 0.42); } wood(1); for (const t of [0.35, 0.68]) s.bar(mix([-2.1, 0, -5.2], [-1.05, HIGH, 0.4], t), mix([2.1, 0, -5.2], [1.05, HIGH, 0.4], t), 0.24, 0.24);
    // headroom: deck, wheels and a boarded lean-to roof with one long slope
    for (let i = 0; i < 12; i++) { wood(i); s.box(-1.75 + i * 0.32, HIGH + 0.2, 1.4, 0.3, 0.12, 3.9); }
    wheel(-0.55, HIGH + 1.4, 1.3, 1.15); wheel(0.55, HIGH + 1.4, 1.3, 1.15);
    for (const e of [-1, 1]) { wood(3); s.box(e * 0.98, HIGH + 0.85, 1.3, 0.2, 1.2, 2.2); for (const [z, h] of [[-0.35, 3.1], [3.2, 4.3]]) { wood(2); s.bar([e * 1.6, HIGH + 0.2, z], [e * 1.6, HIGH + h, z], 0.2, 0.2); } s.bar([e * 1.6, HIGH + 2.95, -0.8], [e * 1.6, HIGH + 4.45, 3.7], 0.2, 0.22); }
    for (let i = 0; i < 13; i++) { wood(i, ["#4a5258", "#555d62", "#434a50"][i % 3]); s.bar([-2.1 + i * 0.35, HIGH + 2.98, -1.1], [-2.1 + i * 0.35, HIGH + 4.62, 3.95], 0.34, 0.07); }
    iron("#2b2c2d"); for (const e of [-0.55, 0.55]) { s.bar([e, HIGH + 2.5, 1.0], [e, 2.1, -6.4], 0.06, 0.06); s.bar([e, HIGH + 1.4, 2.42], [e, 0.2, 2.42], 0.06, 0.06); }
    // engine shed, boarded and slated
    const floor = Math.min(foot(-2.4, -9.6)[1], foot(2.4, -9.6)[1], foot(-2.4, -5.8)[1], foot(2.4, -5.8)[1]);
    for (let i = 0; i < 16; i++) for (const z of [-9.8, -5.9]) { wood(i, ["#7d8a86", "#74817e", "#87928d"][i % 3]); const x = -2.4 + i * 0.32, h = 3.1 + (2.4 - Math.abs(x)) * 0.5; s.box(x, (floor + h) / 2, z, 0.305, h - floor, 0.08); }
    for (let i = 0; i < 13; i++) for (const e of [-1, 1]) { wood(i, ["#7d8a86", "#74817e", "#87928d"][i % 3]); s.box(e * 2.52, (floor + 3.05) / 2, -9.7 + i * 0.31, 0.08, 3.05 - floor, 0.3); }
    for (const e of [-1, 1]) { s.paint({ c: "#4b545c", kind: PLAIN, rough: 0.75 }); s.sheet(range(8, -10.2, -5.5), [0, 1], (z, v) => [e * v * 2.95, 4.5 - v * 1.6, z], { flip: e < 0 }); s.sheet(range(1, -10.2, -5.5), [0, 1], (z, v) => [e * v * 2.95, 4.4 - v * 1.6, z], { flip: e > 0 }); }
    s.paint({ c: "#1c1f21", kind: PLAIN, rough: 0.3 }); s.box(0, 1.9, -5.84, 1.5, 1.1, 0.06); s.turn([[0.26, 0], [0.24, 3.2], [0.31, 3.25], [0.31, 3.5], [0.2, 3.5]], [1.5, 3.4, -8.6], 12);
  });
  // derricks: a guyed mast and a boom, with a slab on the hook
  for (const [x, z, yaw, h] of [[-142, -287, 0.7, 8], [-110.2, -292, -0.9, 6.5], [-131, -329, 2.4, 6.5]]) {
    const y = ground(x, z);
    s.put(x, y, z, yaw, () => {
      const top: V = [0, h, 0], end: V = [0, h * 0.86, h * 0.72];
      wood(0); s.bar([0, 0, 0], top, 0.32, 0.32); wood(2); s.bar([0, 0.9, 0.1], end, 0.24, 0.28); iron(); s.bar(top, end, 0.045, 0.045);
      for (const a of [2.1, 3.14, 4.2]) { const c = Math.cos(yaw), k = Math.sin(yaw), px = Math.sin(a) * 2.6, pz = Math.cos(a) * 2.6; s.bar(top, [px, f.height(x + px * c + pz * k, z - px * k + pz * c) - y - 0.1, pz], 0.04, 0.04); }
      s.bar(end, [0, h * 0.5, end[2]], 0.04, 0.04); s.paint({ c: "#717b84", kind: PLAIN, rough: 0.9 }); s.box(0, h * 0.5 - 0.35, end[2], 1.2, 0.6, 0.7);
    });
  }
  return s.geometry();
};
