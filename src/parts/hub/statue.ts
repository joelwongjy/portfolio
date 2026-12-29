import * as T from "three";

import type { Ctx } from "../../core/types";
import { random } from "../../core/tools";
import { picker } from "./lod";
import { IRON, type Kit } from "./kit";
import { BUFF, courses, Path, type Rock } from "./rock";
import { Soup } from "./soup";

export const CENTRE: [number, number] = [-0.25, -172];
const HIGH = 1.36;

type Kind = [number, number, number, number];
const BROWN: Kind = [0.84, 0.04, 0, 0], WORN: Kind = [0.95, 0.72, 0, 0], DEEP: Kind = [0.6, 0, 0, 0];
const mix = (a: Kind, b: Kind, t: number): Kind => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0, 0];
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// Larkmere's lark going up through the hour ring of a sundial, out of a bed of reeds. All of it bronze: [tarnish kept off, rubbed bright] is the paint
const HOOP = { y: 1.52, r: 0.86, tilt: [-0.2, 0.34] as const };
const lark = (s: Soup, fine: boolean) => {
  const put = (p: T.Vector3, n: T.Vector3, k: Kind) => s.v(p, n, 0, 0, undefined, k);
  /** Rings of an ellipse along the bird, each [z, y, half width, half height]. */
  const loft = (rows: number[][], seg: number, tone: (j: number, a: number) => Kind) => {
    let last: number[] = [];
    rows.forEach(([z, y, w, h], j) => {
      const [a, b] = [rows[Math.max(0, j - 1)], rows[Math.min(rows.length - 1, j + 1)]], run = Math.max(0.01, b[0] - a[0]), row: number[] = [];
      for (let q = 0; q <= seg; q++) { const t = (q / seg) * Math.PI * 2, [c, d] = [Math.cos(t), Math.sin(t)]; row.push(put(vec(c * w, y + d * h, z), vec(c * h, d * w, 0).normalize().add(vec(0, 0, -((b[2] - a[2]) * c * c + (b[3] - a[3] + (b[1] - a[1]) * Math.sign(d)) * d * d) / run)).normalize(), tone(j, d))); }
      if (j) for (let q = 0; q < seg; q++) s.quad(last[q], last[q + 1], row[q + 1], row[q]);
      last = row;
    });
  };
  const body = [[-0.44, 0.035, 0.03, 0.018], [-0.36, 0.03, 0.062, 0.04], [-0.24, 0.012, 0.108, 0.084], [-0.1, -0.006, 0.146, 0.13], [0.04, -0.006, 0.16, 0.152], [0.16, 0.012, 0.148, 0.146], [0.26, 0.048, 0.112, 0.114], [0.33, 0.088, 0.088, 0.09], [0.39, 0.122, 0.088, 0.088], [0.45, 0.138, 0.086, 0.084], [0.505, 0.136, 0.066, 0.063], [0.54, 0.128, 0.036, 0.034], [0.548, 0.126, 0.002, 0.002]];
  loft(fine ? body : body.filter((_, i) => i % 2 === 0), fine ? 20 : 8, (j, d) => mix(BROWN, WORN, (j > 8 ? 0.5 : 0) + Math.max(0, d) * 0.3));
  // the bill, open in song
  for (const [y, tilt] of [[0.133, 0.16], [0.112, -0.2]]) loft([[0.52, y, 0.022, 0.014], [0.6, y + tilt * 0.08, 0.014, 0.009], [0.67, y + tilt * 0.15, 0.002, 0.002]], fine ? 7 : 4, () => WORN);
  /** A feather: `at` lays (along, across) on the surface it belongs to. */
  const feather = (at: (o: number, f: number) => T.Vector3, base: [number, number], dir: number, long: number, wide: number, lift: number, up: number, k: Kind = BROWN) => {
    const [c, d] = [Math.cos(dir), Math.sin(dir)], rows = fine ? 6 : 2, e = 0.01;
    const spot = (u: number, v: number) => at(base[0] + c * u - d * v, base[1] + d * u + c * v);
    const norm = (u: number, v: number) => { const p = spot(u, v), n = spot(u + e, v).sub(p).cross(spot(u, v + e).sub(p)).normalize(); return n.multiplyScalar(up); };
    for (const face of [1, -1]) {
      let last: number[] = [];
      for (let j = 0; j <= rows; j++) {
        const t = j / rows, w = wide * (0.62 + 0.38 * Math.min(1, t * 2.4)) * (t > 0.7 ? Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2)) : 1), row = [-1, 0, 1].map((q) => {
          const v = q * w, n = norm(t * long, v), p = spot(t * long, v).addScaledVector(n, lift + (q ? -0.007 : 0.004) + face * (q ? 0.001 : 0.007));
          const lean = spot(t * long, v + e).sub(spot(t * long, v)).normalize();
          return put(p, n.clone().multiplyScalar(face).addScaledVector(lean, q * 0.42).normalize(), q ? mix(k, WORN, 0.35 + 0.5 * t) : mix(k, DEEP, 0.7 * (1 - t)));
        });
        if (j) for (const q of [0, 1]) s.quad(last[q], last[q + 1], row[q + 1], row[q]);
        last = row;
      }
    }
  };
  for (const e of [-1, 1]) {
    // the wing is a sheet that rises as it goes out; o runs along the arm, f towards the head
    const wing = (o: number, f: number) => vec(e * (0.09 + o * 0.8), 0.07 + o * 0.42 + o * o * 0.34 - f * f * 0.12, 0.1 + f);
    const joints: [number, number][] = [[0, 0.02], [0.24, -0.05], [0.47, 0.1], [0.6, 0.06]], along = (t: number): [number, number] => { const q = Math.min(2.999, t * 3), i = Math.floor(q), r = q - i; return [joints[i][0] + (joints[i + 1][0] - joints[i][0]) * r, joints[i][1] + (joints[i + 1][1] - joints[i][1]) * r]; };
    const [far, near] = fine ? [10, 9] : [5, 4];
    for (let i = 0; i < far; i++) { const t = i / (far - 1); feather(wing, along(0.66 + 0.34 * t), -1.35 + 1.28 * t ** 0.9, 0.44 + 0.2 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62), fine ? 0.036 : 0.062, 0.004 * (i % 2) + i * 0.0022, -e); }
    for (let i = 0; i < near; i++) { const t = i / (near - 1); feather(wing, along(0.03 + 0.62 * t), -1.72 + 0.34 * t, 0.36 + 0.06 * t, fine ? 0.038 : 0.075, 0.004 * (i % 2) - i * 0.001, -e); }
    if (fine) for (const [n, long, wide, lift] of [[13, 0.23, 0.032, 0.022], [15, 0.13, 0.026, 0.036]]) for (let i = 0; i < n; i++) { const t = i / (n - 1); feather(wing, along(0.02 + 0.96 * t), -1.66 + 1.05 * t ** 1.6, long * (1 - 0.2 * t), wide, lift + 0.003 * (i % 2), -e, WORN); }
    s.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => wing(...along(t))), (t) => 0.05 - 0.034 * t, fine ? 8 : 4, fine ? 14 : 0);
    // legs trailing, toes shut
    if (fine) { s.tube([[e * 0.05, -0.11, -0.06], [e * 0.055, -0.19, -0.16], [e * 0.05, -0.23, -0.3]], (t) => 0.02 - 0.012 * t, 6, 6); for (const q of [-1, 0, 1]) s.tube([[e * 0.05, -0.23, -0.3], [e * 0.05 + q * 0.014, -0.255, -0.35], [e * 0.05 + q * 0.018, -0.29, -0.385]], 0.0055, 4, 4); }
    s.ball(0.013, [e * 0.079, 0.15, 0.462], fine ? 8 : 4);
  }
  const tail = (o: number, f: number) => vec(o, 0.045 + 0.25 * f * f - o * o * 0.5, -0.36 + f), many = fine ? 9 : 5;
  for (let i = 0; i < many; i++) { const t = (i / (many - 1)) * 2 - 1; feather(tail, [t * 0.032, 0], -Math.PI / 2 + t * 0.46, 0.37 - 0.05 * (1 - Math.abs(t)), fine ? 0.03 : 0.05, 0.004 * (1 - Math.abs(t)) * many, -1); }
  // the crest, which no other bird on the mere has
  const comb = (o: number, f: number) => vec(o, 0.2 - 0.9 * f - 1.6 * f * f, 0.45 + f);
  for (const [t, long] of [[-0.5, 0.11], [0.5, 0.11], [0, 0.15]]) feather(comb, [t * 0.045, 0], -Math.PI / 2 + t * 0.4, long, 0.02, 0.004, -1, WORN);
};
const sculpt = (fine: boolean) => {
  const s = new Soup(), r = random(77), paint = (k: Kind) => s.paint({ c: "#ffffff", k });
  // still water, with the rings going out from the reeds
  const pool: [number, number][] = [[0.95, -0.03], [0.95, 0.05], [0.92, 0.064]];
  for (let i = fine ? 22 : 2; i >= 0; i--) { const x = (i / (fine ? 22 : 2)) * 0.88 + 0.001; pool.push([x, 0.056 + 0.011 * Math.cos(x * 34) * (1 - x * 0.6)]); }
  paint(BROWN).turn(pool, [0, 0, 0], fine ? 44 : 14);
  // the hour ring: a flat band with a proud lip, a stud for every hour and a longer bar at each quarter
  s.at(0, HOOP.y, 0, HOOP.tilt[1], () => {
    const seg = fine ? 64 : 20, { r: R } = HOOP, edge: [number, number, number, number][] = fine ? [[0.0, -0.062, 0, -1], [0.034, -0.062, 0, -1], [0.034, -0.062, 1, 0], [0.034, -0.044, 1, 0], [0.024, -0.04, 1, 0], [0.024, 0.04, 1, 0], [0.034, 0.044, 1, 0], [0.034, 0.062, 1, 0], [0.034, 0.062, 0, 1], [0, 0.062, 0, 1], [0, 0.062, -1, 0], [0, -0.062, -1, 0]] : [[0, -0.062, -0.7, -0.7], [0.034, -0.062, 0.7, -0.7], [0.034, 0.062, 0.7, 0.7], [0, 0.062, -0.7, 0.7], [0, -0.062, -0.7, -0.7]];
    let last: number[] = [];
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2, [c, d] = [Math.cos(a), Math.sin(a)], row = edge.map(([o, z, nr, nz]) => s.v(vec(c * (R + o), d * (R + o), z), vec(c * nr, d * nr, nz), 0, 0, undefined, nr > 0.5 && Math.abs(z) < 0.041 ? DEEP : nz ? WORN : BROWN));
      if (j) for (let q = 0; q < edge.length - 1; q++) if (!fine || ![1, 7, 9].includes(q)) s.quad(last[q], last[q + 1], row[q + 1], row[q]);
      last = row;
    }
    paint(WORN);
    if (fine) for (let h = 0; h < 24; h++) { const a = (h / 24) * Math.PI * 2, big = h % 6 === 0, l = big ? 0.13 : h % 2 ? 0.035 : 0.065; s.box([l, big ? 0.03 : 0.016, big ? 0.05 : 0.03], [Math.cos(a) * (R - l / 2), Math.sin(a) * (R - l / 2), 0], 0.004, [0, 0, a]); }
    if (fine) for (const a of [0.5, 1, 1.5, 2].map((q) => q * Math.PI)) s.ball(0.034, [Math.cos(a) * (R + 0.06), Math.sin(a) * (R + 0.06), 0], 10);
  }, 1, [HOOP.tilt[0], 0, 0]);
  // two stems curl up from the pool to carry it
  paint(BROWN);
  for (const e of [-1, 1]) s.tube([[e * 0.12, 0.03, 0.1], [e * 0.3, 0.3, 0.03], [e * 0.62, 0.62, -0.08 - e * 0.14], [e * 0.86, 1.1, -0.08 - e * 0.27], [e * 0.96, 1.3, -0.02 - e * 0.32], [e * 1.0, 1.2, 0.03 - e * 0.33]], (t) => 0.036 - 0.024 * t, fine ? 9 : 4, fine ? 26 : 5);
  // the reeds: stalks with a dark head, and long leaves that bend over
  const stalks = fine ? 24 : 9, leaves = fine ? 30 : 9;
  for (let i = 0; i < stalks; i++) {
    const a = i * 2.399 + r() * 0.3, from = 0.07 + 0.36 * Math.sqrt(i / stalks), out = from + 0.1 + r() * 0.2, tall = (1.12 - from * 0.95) * (0.82 + r() * 0.3), [c, d] = [Math.cos(a), Math.sin(a)], top = vec(c * out, tall, d * out), low = vec(c * from, 0.03, d * from), bend = low.clone().lerp(top, 0.55).add(vec(-c * 0.05, 0.05, -d * 0.05)), way = top.clone().sub(bend).normalize();
    paint(BROWN).tube([low, bend, top], (t) => 0.0125 - 0.004 * t, fine ? 6 : 3, fine ? 8 : 0);
    if (i % 3) { paint(i % 2 ? WORN : BROWN).tube([0, 0.02, 0.05, 0.15, 0.18, 0.2].map((t) => top.clone().addScaledVector(way, t)), (t) => (t < 0.05 || t > 0.95 ? 0.012 : 0.03), fine ? 9 : 4); s.tube([top.clone().addScaledVector(way, 0.2), top.clone().addScaledVector(way, 0.29)], (t) => 0.006 - 0.004 * t, 4); }
  }
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.399 + 1.1, from = 0.1 + r() * 0.34, reach = 0.24 + r() * 0.24, tall = 0.5 + r() * 0.5, [c, d] = [Math.cos(a), Math.sin(a)], n = fine ? 8 : 3, side = vec(-d, 0, c);
    const at = (t: number) => vec(c * (from + reach * t ** 2.1), 0.03 + tall * Math.sin(t * 2.25) / Math.sin(1.5708) * (1 - 0.12 * t), d * (from + reach * t ** 2.1));
    for (const face of [1, -1]) {
      let last: number[] = [];
      for (let j = 0; j <= n; j++) {
        const t = j / n, w = 0.026 * (0.6 + 0.4 * Math.min(1, t * 3)) * (1 - t ** 3) + 0.001, p = at(t), way = at(t + 0.02).sub(at(Math.max(0, t - 0.02))).normalize(), up = side.clone().cross(way).normalize().multiplyScalar(face);
        const row = [-1, 0, 1].map((q) => s.v(p.clone().addScaledVector(side, q * w).addScaledVector(up, face * (q ? 0.006 : -0.004) + 0.002), up.clone().addScaledVector(side, -q * face * 0.4).normalize(), 0, 0, undefined, q ? mix(BROWN, WORN, 0.6 * t + 0.1) : DEEP));
        if (j) for (const q of [0, 1]) s.quad(last[q], last[q + 1], row[q + 1], row[q]);
        last = row;
      }
    }
  }
  // up, forward to the street, and a little to its own left
  const old = s.m.clone(), z = vec(0.42, 0.62, 0.66).normalize(), x = vec(0, 1, 0).cross(z).normalize().applyAxisAngle(z, -0.16), y = z.clone().cross(x);
  s.m = new T.Matrix4().makeBasis(x, y, z).scale(vec(1.12, 1.12, 1.12)).setPosition(-0.02, 1.56, 0.02);
  paint(BROWN); lark(s, fine);
  s.m = old;
  return s;
};

export const buildStatue = async (ctx: Ctx, k: Kit, rock: Rock, material: T.Material, ground: number) => {
  const near = sculpt(true); await ctx.rest?.();
  const far = sculpt(false), n = near.p.length / 3, all = [...near.i, ...far.i.map((v) => v + n)], g = new T.BufferGeometry(), both = (key: "p" | "n" | "k") => [...near[key], ...far[key]], kinds = both("k");
  g.setAttribute("position", new T.Float32BufferAttribute(both("p"), 3));
  g.setAttribute("normal", new T.BufferAttribute(Int8Array.from(both("n"), (v) => Math.round(v * 127)), 3, true));
  g.setAttribute("tone", new T.BufferAttribute(Uint8Array.from({ length: kinds.length / 2 }, (_, i) => kinds[(i >> 1) * 4 + (i & 1)] * 255), 2, true));
  const lod = picker(g, all, [{ x: 0, z: 0, r: 0, levels: [[0, near.i.length], [near.i.length, far.i.length]] }], [17]);
  const mesh = new T.Mesh(g, material);
  mesh.name = "bronze"; mesh.position.set(CENTRE[0], ground + HIGH, CENTRE[1]); mesh.castShadow = mesh.receiveShadow = true;

  const circle = (r: number) => new Path(Array.from({ length: 41 }, (_, j): [number, number] => { const a = (j / 40) * Math.PI * 2; return [CENTRE[0] + Math.cos(a) * r, CENTRE[1] + Math.sin(a) * r]; }));
  const buff = (c: number) => rock.paint({ c: BUFF[c], kind: 1, rough: 0.8, vary: 0.05 });
  const spot: [number, number, number] = [CENTRE[0], ground, CENTRE[1]];
  buff(1).turn([[1.5, -0.1], [1.5, 0.16], [1.47, 0.19], [1.3, 0.2]], spot, 40);
  buff(0).turn([[1.3, 0.19], [1.3, 0.34], [1.26, 0.37], [1.14, 0.4], [1.1, 0.44]], spot, 40);
  courses(rock, circle(1.06), { off: 0, out: -1, top: () => ground + 1.12, low: () => ground + 0.42, tall: 0.35, long: 0.62, plain: true });
  buff(2).turn([[1.05, 1.1], [1.13, 1.13], [1.2, 1.18], [1.22, 1.22], [1.22, 1.29], [1.19, 1.33], [1.1, 1.345], [0.001, HIGH - 0.012]], spot, 40);
  k.put(CENTRE[0], ground + 0.77, CENTRE[1] + 1.105, 0, () => { k.ware.paint(IRON).box([0.72, 0.55, 0.03], [0, 0, -0.012], 0.008); k.panel("plaque", [0, 0, 0.006], 0.68, 0.51); });
  return { mesh, pick: (x: number, z: number) => lod.pick(x - CENTRE[0], z - CENTRE[1]) };
};
