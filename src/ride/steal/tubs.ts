import * as T from "three";

import type { Ctx } from "../../core/types";
import { area } from "../../parts/green/kit";
import { random } from "../../core/tools";
import { Loose, type Make } from "../crash/wreck";
import type { World } from "../fall/ragdoll";

const V = T.Vector3;
/** Half height and the radius half way up: what a hand closes round. */
export const TUB = { high: 0.15, r: 0.064, mid: 0.085 };
const MAKE: Make = { dots: [...[0, 1.57, 3.14, 4.71].map((a): [number, number, number, number] => [Math.cos(a) * 0.05, 0.004, Math.sin(a) * 0.05, 0.004]), ...[0.6, 2.17, 3.74, 5.31].map((a): [number, number, number, number] => [Math.cos(a) * 0.074, 0.15, Math.sin(a) * 0.074, 0.004])], mid: [0, 0.07, 0], mass: 0.4, heft: [0.0016, 0.0013, 0.0016], grip: 0.5, bounce: 0.3, drag: 0.5 };

/** Paper tubs of popcorn: the ones that stand on the carts' ledge, the one he has, and those he loses. All of them are one mesh, `fill` of each says how full it is. */
export const tubs = (ctx: Ctx, stand: T.Matrix4[], low: boolean, heard: (force: number, x: number, z: number) => void) => {
  const LOST = 3, count = stand.length + 1 + LOST, p: number[] = [], n: number[] = [], uv: number[] = [], c: number[] = [], pop: number[] = [], ix: number[] = [], r = random(31), [u0, v0, u1, v1] = area("bucket"), [w0, h0, w1, h1] = area("linen"), white = [(w0 + w1) / 2, (h0 + h1) / 2];
  const put = (x: number, y: number, z: number, a: number, b: number, d: number, u: number, v: number, col: number[], loose = 0) => { p.push(x, y, z); n.push(a, b, d); uv.push(u, v); c.push(...col); pop.push(loose); return p.length / 3 - 1; };
  const around = low ? 16 : 26;
  // the paper: outside, a rolled rim, the inside, the bottom
  const wall = (k: number, v: number): [number, number, number, number, number] => { const a = (k / around) * Math.PI * 2, q = 0.052 + v * 0.024; return [Math.cos(a), Math.sin(a), q, v * 0.15 + (v > 0.9 ? 0.005 * Math.sin(a * 12) : 0), a]; };
  for (const inside of [0, 1]) { const start = p.length / 3, tone = inside ? [0.62, 0.55, 0.42] : [1, 1, 1]; for (let k = 0; k <= around; k++) for (const v of [0, 1]) { const [x, z, q, y] = wall(k, v), s = inside ? -1 : 1, t = q - inside * 0.0015; put(x * t, y, z * t, x * s, -0.16 * s, z * s, inside ? white[0] : u0 + (u1 - u0) * (1 - k / around), inside ? white[1] : v0 + (v1 - v0) * v, tone); } for (let k = 0; k < around; k++) { const a = start + k * 2; if (inside) ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  { const mid = put(0, 0.002, 0, 0, -1, 0, ...(white as [number, number]), [0.7, 0.66, 0.6]), first = p.length / 3; for (let k = 0; k <= around; k++) { const [x, z, q] = wall(k, 0); put(x * q, 0.002, z * q, 0, -1, 0, ...(white as [number, number]), [0.7, 0.66, 0.6]); } for (let k = 0; k < around; k++) ix.push(mid, first + k, first + k + 1); }
  // the popcorn: a dull bed and loose kernels on it; both sink as he eats (loose = 1)
  { const mid = put(0, 0.142, 0, 0, 1, 0, ...(white as [number, number]), [0.72, 0.55, 0.28], 1), first = p.length / 3; for (let k = 0; k <= around; k++) { const [x, z] = wall(k, 0); put(x * 0.069, 0.128, z * 0.069, 0, 1, 0, ...(white as [number, number]), [0.6, 0.44, 0.22], 1); } for (let k = 0; k < around; k++) ix.push(mid, first + k + 1, first + k); }
  for (let j = 0; j < (low ? 26 : 52); j++) {
    const g = new T.IcosahedronGeometry(0.0105 * (0.85 + r() * 0.45), 0), q = g.attributes.position, a = r() * 6.283, d = Math.sqrt(r()) * 0.064, wob = (i: number) => 0.62 + 0.75 * Math.abs((Math.sin(q.getX(i) * 9177 + q.getY(i) * 7331 + q.getZ(i) * 5519 + j) * 43758.5) % 1), burnt = r() < 0.25 ? [0.74, 0.55, 0.22] : [0.86, 0.77, 0.56];
    for (let i = 0; i < q.count; i++) { const w = wob(i); q.setXYZ(i, q.getX(i) * w, q.getY(i) * w, q.getZ(i) * w); } g.computeVertexNormals(); const y = 0.146 + (0.066 - d) * 0.42 + r() * 0.01, e = g.attributes.normal, s = p.length / 3;
    for (let i = 0; i < q.count; i++) { const l = Math.hypot(q.getX(i), q.getY(i), q.getZ(i)) / 0.0105, k = 0.62 + 0.42 * Math.min(1, l); put(q.getX(i) + Math.cos(a) * d, q.getY(i) + y, q.getZ(i) + Math.sin(a) * d, e.getX(i), e.getY(i), e.getZ(i), ...(white as [number, number]), burnt.map((x) => x * k), 1); ix.push(s + i); }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setAttribute("loose", new T.Float32BufferAttribute(pop, 1)); g.setIndex(ix);
  const fill = new T.InstancedBufferAttribute(new Float32Array(count).fill(1), 1); g.setAttribute("fill", fill);
  const paper = new T.MeshStandardMaterial({ map: ctx.tex("green/print.webp", { srgb: true, clamp: true }), vertexColors: true, roughness: 0.82, side: T.FrontSide });
  paper.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float loose, fill;").replace("#include <begin_vertex>", "vec3 transformed = position; { float sink = loose * (1. - fill); transformed.y -= sink * .118; transformed.xz *= 1. - sink * .3; }"); }; paper.customProgramCacheKey = () => "steal-tub";
  const mesh = new T.InstancedMesh(g, paper, count); mesh.name = "steal/tubs"; mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.moves = true; mesh.frustumCulled = false;
  const none = new T.Matrix4().makeScale(0, 0, 0), gone = stand.map(() => 0), m = new T.Matrix4(), q = new T.Quaternion(), at = new V(), one = new V(1, 1, 1), O = [0, 0, 0];
  const HIS = stand.length, set = (i: number, x: T.Matrix4 | null) => { mesh.setMatrixAt(i, x ?? none); mesh.instanceMatrix.needsUpdate = true; };
  stand.forEach((s, i) => set(i, s)); for (let i = HIS; i < count; i++) set(i, null); mesh.computeBoundingSphere();
  const lost = Array.from({ length: LOST }, (_, i) => ({ i: HIS + 1 + i, on: false, t: 0, body: new Loose(MAKE, (f, x, z) => heard(f, x, z)) })); let turn = 0;
  return {
    mesh, stand, gone, HIS,
    get full() { return fill.array[HIS]; },
    fill(v: number, i = HIS) { fill.array[i] = Math.max(0, Math.min(1, v)); fill.needsUpdate = true; },
    take(i: number) { gone[i] = 1; set(i, null); },
    /** the one he has: where it is, or nowhere */
    his(x: T.Matrix4 | null) { set(HIS, x); },
    /** a cart that rolls or falls over throws its own off too, so they only stand there while it stands */
    show(i: number, x: T.Matrix4 | null) { if (!gone[i]) set(i, x); },
    back(i: number) { if (gone[i]) { gone[i] = 0; set(i, stand[i]); } },
    toss(x: T.Matrix4, full: number, v: number[], w: number[]) { const l = lost[(turn = (turn + 1) % LOST)]; x.decompose(at, q, one); one.set(1, 1, 1); l.on = true; l.t = 0; l.body.begin([at.x, at.y, at.z], [q.x, q.y, q.z, q.w], v, w); this.fill(full, l.i); set(l.i, x); return l; },
    lost,
    /** the ones waiting on the carts are not worth a pass of their own through the shadow maps */
    update(dt: number, world: World, far: (x: number, z: number) => number, held: boolean) { mesh.castShadow = held || lost.some((l) => l.on && !l.body.asleep); for (const l of lost) if (l.on) { l.t += dt; if (l.t > 30 && far(l.body.x[0], l.body.x[2]) > 25) { l.on = false; set(l.i, null); continue; } if (l.body.asleep) continue; l.body.run(dt, world); l.body.origin(O); set(l.i, m.compose(at.set(O[0], O[1], O[2]), q.set(l.body.q[0], l.body.q[1], l.body.q[2], l.body.q[3]), one)); } },
    reset() { gone.forEach((_, i) => this.back(i)); this.his(null); for (const l of lost) { l.on = false; set(l.i, null); } this.fill(1); },
  };
};
export type Tubs = ReturnType<typeof tubs>;
