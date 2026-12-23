import * as T from "three";

import { random } from "../../core/tools";
import { CELL } from "./leaves";
import { IRON, STONE, type Hue, type Kit } from "./kit";
import { Soup, type V } from "./soup";
import { bench, bin, fence } from "./things";

export const HUB: [number, number] = [0.1, 20.7];
const [KERB, WALK] = [8.8, 6.95];

export const square = (k: Kit, lawn: Soup, soil: Soup, bricks: Soup, benches: { x: number; z: number; yaw: number }[]) => {
  const r = random(33), at = (a: number, q: number, y = 0): V => [Math.sin(a) * q, y, -Math.cos(a) * q];
  k.put(HUB[0], 0.13, HUB[1], 0, () => {
    for (let j = 0; j < 64; j++) { const a = ((j + 0.5) / 64) * Math.PI * 2, p = at(a, KERB - 0.08); k.paint.paint(STONE).box([(Math.PI * 2 * KERB) / 64 - 0.008, 0.3, 0.17], [p[0], -0.147, p[2]], 0.014, [0, -a, 0]); }
    for (let j = 0; j < 72; j++) { const a = (j / 72) * Math.PI * 2, p = at(a, WALK + 0.03); k.paint.paint(STONE).box([(Math.PI * 2 * WALK) / 72 - 0.006, 0.16, 0.1], [p[0], 0.02, p[2]], 0.012, [0, -a, 0]); }
    const posts: V[] = [];
    for (let j = 0; j <= 40; j++) posts.push(at((j / 40) * Math.PI * 2, WALK + 0.03, 0.1));
    fence(k, posts, 0.4);
    const leaf = k.leaves.r;
    for (let j = 0; j < 9000; j++) {
      const a = r() * Math.PI * 2, front = Math.cos(a) > -0.2;
      if (!front && j % 3) continue;
      const side = r() * 1.3, [q, y] = side < 0.42 ? [5.62, side] : side < 0.88 ? [5.62 - (side - 0.42), 0.42] : [5.16, side - 0.88], n = new T.Vector3(...at(a, side < 0.42 ? 1 : side < 0.88 ? 0.1 : -1, side < 0.42 ? 0.15 : side < 0.88 ? 1 : 0.15)).normalize();
      const dir = n.clone().multiplyScalar(0.6).add(new T.Vector3(leaf() - 0.5, leaf() * 0.9, leaf() - 0.5)).normalize(), p = at(a, q + (leaf() - 0.5) * 0.05, 0.08 + y);
      k.leaves.add({ at: p, dir, out: n, size: 0.085 + leaf() * 0.07, cell: CELL.box[j % 2], tint: j % 9 === 0 ? "#c0c994" : "#87986d", ao: 0.45 + 0.55 * Math.min(1, y * 2 + 0.2) * (0.7 + 0.3 * leaf()), flex: 0.06, soft: 0.6, steps: [1, 1] });
    }
    k.paint.paint({ c: "#141c0e", k: [0, 1, 0, 0] });
    k.paint.turn([[5.56, 0], [5.56, 0.43], [5.22, 0.43], [5.22, 0]], [0, 0.06, 0], 72);
    const bands: [number, number, Hue, number][] = [[5.78, 6.22, "mixed", 0.24], [6.24, 6.56, "gold", 0.17], [6.58, 6.88, "pink", 0.13]];
    for (const [q0, q1, hue, high] of bands) for (const [from, to, dense] of [[-1.75, 1.75, 1], [1.75, 4.53, 0.4]]) {
      const l = ((q0 + q1) / 2) * (to - from), spot = () => { const a = from + r() * (to - from), p = at(a, q0 + r() * (q1 - q0), 0.06 + high * (0.45 + 0.55 * r())); return { p: new T.Vector3(...p), n: new T.Vector3((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7).normalize() }; };
      k.bloom(spot, Math.round(l * 40 * dense), Math.round(l * 66 * dense), hue, { leaf: 0.15 / Math.sqrt(dense), head: 0.038 / Math.sqrt(dense), lift: 0.075, lite: true });
    }
    for (let j = 0; j < 5200; j++) { const a = r() * Math.PI * 2, q = j < 2200 ? 4.2 + r() * 0.95 : Math.sqrt(r()) * 5.1, p = at(a, q, 0.075); k.leaves.add({ at: p, dir: [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7], out: [0, 1, 0], size: 0.07 + r() * 0.07, cell: CELL.grass[j % 2], tint: ["#93a45e", "#a7b06c", "#84965a"][j % 3], ao: 0.85, flex: 0.18, soft: 0.85, steps: [1, 1] }); }
    k.leaves.paint({ c: "#fff" });
    for (const a of [-0.95, 0.95, 2.3, -2.3]) { const p = at(a, WALK + 0.62); k.put(p[0], 0, p[2], -a + Math.PI, () => bench(k)); benches.push({ x: HUB[0] + p[0], z: HUB[1] + p[2], yaw: -a }); }
    for (const a of [-0.62, 0.62]) { const p = at(a, WALK + 0.55); k.put(p[0], 0, p[2], -a, () => bin(k)); }
    k.paint.paint(IRON);
  });
  const disc = (s: Soup, a: number, b: number, y: number, seg = 72) => {
    s.paint({ c: "#ffffff", wash: 0 });
    for (let j = 0; j < seg; j++) { const [p, q] = [(j / seg) * Math.PI * 2, ((j + 1) / seg) * Math.PI * 2], up = new T.Vector3(0, 1, 0), v = (t: number, d: number) => { const [x, , z] = at(t, d); return s.v(new T.Vector3(x + HUB[0], y, z + HUB[1]), up, x + HUB[0], z + HUB[1]); }; s.quad(v(p, a), v(q, a), v(q, b), v(p, b)); }
  };
  disc(bricks, WALK, KERB - 0.15, 0.131); disc(soil, 5.15, WALK, 0.19); disc(lawn, 0.001, 5.2, 0.2);
};
