import * as T from "three";

import { W_BUILDINGS } from "../../core/west-plan";

export type V = [number, number, number];

const ROUTE: V[] = [
  [-117.75, 0.2, -234.55], [-122.7, 0.2, -237.1], [-127.6, 0.2, -239.62], [-132.5, 0.2, -242.15], [-137.46, 0.2, -244.7],
  [-142.2, 0.22, -248], [-145, 0.35, -252.6], [-145.9, 0.6, -258.5],
  [-145.4, 2.2, -268], [-143.9, 4.9, -283], [-141.6, 7.6, -299], [-138.6, 10.4, -315], [-135, 12.9, -328.5],
  [-131, 13.6, -336.5], [-126.6, 13.5, -342.4], [-121.2, 13.1, -345.4], [-116.2, 12.4, -343.5], [-113.7, 11.5, -338.6], [-113.6, 10.2, -331],
  [-113.4, 8.5, -321.35], [-113.64, 7.7, -310.84], [-114.4, 7.7, -303], [-116.49, 7.4, -292.55], [-118.7, 6.6, -283.5], [-119.9, 5.5, -276.5], [-118.4, 4.5, -270.9],
  [-114.3, 3.9, -268.4], [-109.6, 3.4, -268.3], [-105.6, 2.9, -271], [-103.6, 2.4, -276.7], [-102.9, 1.7, -286], [-101.7, 1.3, -298], [-99.6, 1.2, -307.5],
  [-98.9, 1.7, -315.5], [-98.9, 2.5, -322.5], [-97.3, 3.1, -328.3], [-92.8, 3.6, -331.9], [-87.4, 3.6, -332.2], [-83.2, 3.2, -329], [-81.5, 2.6, -323], [-82.5, 1.7, -315],
  [-85, 1.1, -306.5], [-87.4, 0.9, -298], [-87.6, 1.2, -287], [-85.6, 1.6, -277], [-83.2, 1.4, -269], [-82.2, 1, -262.5], [-84.2, 0.8, -258], [-88.2, 0.7, -257.2], [-92.4, 0.7, -260.4],
  [-94.6, 0.9, -266], [-96, 1.5, -273.6], [-97.9, 3.1, -283], [-100.4, 5.5, -294.5], [-103, 8.4, -306], [-104.9, 10.9, -315.3], [-104, 11.3, -321.3], [-99.8, 11, -324.8], [-95, 10.5, -323],
  [-92.5, 10, -317.6], [-92.6, 9.7, -311], [-94.6, 9.5, -304.5], [-98, 9.3, -295], [-101.4, 8.7, -285.5], [-104.6, 7.5, -276.9], [-108, 6, -272.8], [-112.4, 4.6, -272.2], [-115.8, 3.5, -275],
  [-116.6, 2.8, -279.5], [-117.4, 2.4, -285], [-119.8, 2.2, -290], [-122.2, 2.1, -296], [-122.7, 2.1, -303], [-121.4, 2, -311], [-120.1, 2, -318], [-121.4, 2, -323.2], [-125.4, 2, -325.6], [-129.7, 2.1, -323.8], [-131.7, 2.5, -318.5],
  [-132.4, 4.6, -309], [-133.2, 7.4, -297], [-134.3, 9.9, -285.5], [-135.3, 10, -278], [-136.1, 8.2, -270.5], [-136, 5.2, -262.8], [-133.6, 2.9, -256.6], [-128.6, 1.7, -254.7], [-122.6, 1.4, -256.4], [-116.9, 1.5, -257.9],
  [-112.2, 1.6, -257.2], [-109, 1.6, -253.9], [-107, 1.5, -248.5], [-104.8, 1.3, -242.2], [-102.7, 1.1, -236.2], [-102, 0.9, -231.2], [-103.8, 0.7, -227], [-107.6, 0.5, -225.4], [-111.3, 0.32, -227.1], [-114.1, 0.22, -231.1],
];

const curve = new T.CatmullRomCurve3(ROUTE.map((p) => new T.Vector3(...p)), true, "centripetal");
curve.arcLengthDivisions = 4000;
export const LENGTH = curve.getLength();
export const STEP = 0.5;
export const N = Math.round(LENGTH / STEP);
const raw = curve.getSpacedPoints(N).slice(0, N);
const smooth = (list: T.Vector3[], span: number) => list.map((_, i) => { const m = new T.Vector3(); for (let k = -span; k <= span; k++) m.add(list[(i + k + N) % N]); return m.divideScalar(2 * span + 1); });
export const SPOTS = smooth(smooth(raw, 3), 2);
const D = LENGTH / N;
export const wrap = (s: number) => ((s % LENGTH) + LENGTH) % LENGTH;
const yaws = SPOTS.map((_, i) => { const a = SPOTS[(i + N - 1) % N], b = SPOTS[(i + 1) % N]; return Math.atan2(b.x - a.x, b.z - a.z); });
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const bend = yaws.map((_, i) => turn(yaws[(i + 4) % N] - yaws[(i + N - 4) % N]) / (8 * D));

const at = (list: number[], s: number) => { const f = wrap(s) / D, i = Math.floor(f) % N; return list[i] + (list[(i + 1) % N] - list[i]) * (f % 1); };
export const near = (x: number, z: number) => { let [best, i] = [1e9, 0]; SPOTS.forEach((p, k) => { const d = Math.hypot(p.x - x, p.z - z); if (d < best) [best, i] = [d, k]; }); return i * D; };
export const MARK = near(-136.6, -244.25);
const LIFTS: [number, number][] = [[near(-145.9, -257), near(-131.6, -335.5)], [near(-94.6, -265.5), near(-104.8, -317)], [near(-131.6, -319.5), near(-134.7, -281.5)]];
export const lifting = (s: number) => LIFTS.some(([a, b]) => s >= a && s <= b);
const TUNNELS: [number, number][] = [[near(-145.2, -253.5), near(-124.4, -344)], [near(-113.7, -308), near(-116.2, -293.5)], [near(-122.4, -297), near(-120.4, -316)], [near(-131.9, -316.5), near(-135.9, -262)], [near(-99.7, -307), near(-98.8, -321)]];
export const dark = (s: number) => TUNNELS.some(([a, b]) => s >= a && s <= b);
export const HOME = 26;
export const TRAIN = 19.4;
const lean = SPOTS.map((p, i) => { const s = i * D; return s < HOME + 4 || s > LENGTH - 8 ? 0 : T.MathUtils.clamp(-bend[i] * 90 / 9.8 * 0.72, -0.42, 0.42) * Math.min(1, Math.min(s - HOME - 4, LENGTH - 8 - s) / 6); });
const bank = lean.map((_, i) => { let m = 0; for (let k = -6; k <= 6; k++) m += lean[(i + k + N) % N]; return m / 13; });

export const point = (s: number, out = new T.Vector3()) => { const f = wrap(s) / D, i = Math.floor(f) % N; return out.lerpVectors(SPOTS[i], SPOTS[(i + 1) % N], f % 1); };
export const bankAt = (s: number) => at(bank, s);
const [A, B, Y] = [new T.Vector3(), new T.Vector3(), new T.Vector3(0, 1, 0)];
export const frame = (s: number, half: number, m = new T.Matrix4()) => {
  point(s + half, A); point(s - half, B);
  const ahead = A.clone().sub(B).normalize(), side = new T.Vector3().crossVectors(Y, ahead).normalize(), up = new T.Vector3().crossVectors(ahead, side);
  const b = bankAt(s), c = Math.cos(b), k = Math.sin(b), s2 = side.clone().multiplyScalar(c).addScaledVector(up, k), u2 = up.multiplyScalar(c).addScaledVector(side, -k);
  return m.makeBasis(s2, u2, ahead).setPosition(half > 0.6 ? A.add(B).multiplyScalar(0.5) : point(s, A));
};

const CELL = 5, bins = new Map<number, number[]>();
const key = (x: number, z: number) => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL);
SPOTS.forEach((p, i) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = key(p.x + a * CELL, p.z + b * CELL), l = bins.get(k); if (l) l.push(i); else bins.set(k, [i]); } });
const NONE: number[] = [];
export const around = (x: number, z: number) => bins.get(key(x, z)) ?? NONE;
export const DARK = SPOTS.map((_, i) => dark(i * D));
export const ROOF = 3.1, WIDE = 1.95;
export const bore = (x: number, y: number, z: number, grow = 0) => {
  for (const i of around(x, z)) {
    if (!DARK[i]) continue;
    const p = SPOTS[i], h = y - p.y;
    if (h < -0.75 - grow || h > ROOF + grow) continue;
    const w = grow ? WIDE + grow : h < 1.3 ? WIDE : WIDE * Math.sqrt(Math.max(0, 1 - ((h - 1.3) / (ROOF - 1.3)) ** 2));
    if ((p.x - x) ** 2 + (p.z - z) ** 2 < w * w) return true;
  }
  return false;
};

export const TOWN = W_BUILDINGS.filter((o) => { const [x, z] = o.p[0]; return x > -109 && x < -93 && z > -262 && z < -233; }).flatMap((o, n) => {
  const list = o.p.slice(1), x = list.reduce((t, p) => t + p[0], 0) / list.length, z = list.reduce((t, p) => t + p[1], 0) / list.length;
  const size = Math.min(1, (Math.min(...SPOTS.map((p) => Math.hypot(p.x - x, p.z - z))) - 1.5) / 1.85);
  const to = SPOTS.reduce((m, p) => (p.y < 3 && Math.hypot(p.x - x, p.z - z) < Math.hypot(m.x - x, m.z - z) ? p : m), SPOTS[0]);
  return size < 0.55 ? [] : [{ x, z, n, size, yaw: Math.atan2(to.x - x, to.z - z) }];
});
