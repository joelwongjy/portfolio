import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";

type Bird = { x: number; y: number; z: number; yaw: number; v: number; state: "walk" | "peck" | "fly"; t: number; from: T.Vector3; to: T.Vector3; long: number; high: number; phase: number; peck: number; shade: number; size: number; hop: number };
type Body = { x: number; z: number };

const tint = (g: T.BufferGeometry, paint: (x: number, y: number, z: number) => [number, number, number]) => {
  const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new T.Color();
  for (let i = 0; i < p.count; i++) { k.setRGB(...paint(p.getX(i), p.getY(i), p.getZ(i)), T.SRGBColorSpace); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute("color", new T.BufferAttribute(c, 3));
  for (const n of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(n)) g.deleteAttribute(n);
  return g.index ? g.toNonIndexed() : g;
};
const loft = (rings: [number, number, number, number][], sides = 10) => {
  const p: number[] = [], ix: number[] = [];
  rings.forEach(([z, y, w, h]) => { for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; p.push(Math.cos(a) * w, y + Math.sin(a) * h, z); } });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < sides; i++) { const a = r * sides + i, b = r * sides + ((i + 1) % sides); ix.push(a, a + sides, b, b, a + sides, b + sides); }
  const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};
const shapes = () => {
  const body = tint(loft([[0.17, 0.105, 0.001, 0.001], [0.165, 0.105, 0.03, 0.006], [0.1, 0.112, 0.034, 0.012], [0.055, 0.118, 0.05, 0.036], [0, 0.118, 0.062, 0.056], [-0.05, 0.128, 0.056, 0.058], [-0.085, 0.146, 0.042, 0.05], [-0.105, 0.17, 0.03, 0.036], [-0.112, 0.176, 0.001, 0.001]]), (_, y, z) => (z > 0.14 ? [0.2, 0.21, 0.23] : z > 0.06 ? [0.5, 0.53, 0.57] : z < -0.05 ? (y > 0.14 ? [0.3, 0.38, 0.35] : [0.4, 0.33, 0.41]) : [0.55, 0.58, 0.62]));
  const head = tint(mergeGeometries([loft([[0.012, -0.05, 0.022, 0.022], [0.0, -0.01, 0.02, 0.02], [-0.012, 0.022, 0.0215, 0.021], [-0.028, 0.028, 0.017, 0.016], [-0.04, 0.026, 0.008, 0.007], [-0.045, 0.022, 0.0035, 0.004], [-0.062, 0.017, 0.001, 0.001]], 8)]), (_, y, z) => (z < -0.04 ? [0.17, 0.16, 0.16] : y < 0 ? [0.27, 0.38, 0.35] : [0.4, 0.43, 0.47]));
  const leg = (s: number) => { const g = new T.CylinderGeometry(0.0035, 0.003, 0.075, 5).translate(s * 0.02, 0.038, 0.005), f = new T.BoxGeometry(0.018, 0.003, 0.034).translate(s * 0.02, 0.0015, -0.006); return mergeGeometries([g.toNonIndexed(), f.toNonIndexed()]); };
  const legs = tint(mergeGeometries([leg(1), leg(-1)]), () => [0.72, 0.33, 0.27]);
  const wing = (s: number, open: boolean) => {
    const pts = open ? [[0, 0, -0.055], [0.1, 0.006, -0.075], [0.21, 0.004, -0.045], [0.26, 0, 0.02], [0.19, 0, 0.04], [0.1, 0, 0.055], [0, 0, 0.06]] : [[0, 0, -0.07], [0.012, -0.034, -0.05], [0.014, -0.045, 0.01], [0.004, -0.03, 0.1], [-0.02, 0.0, 0.135], [-0.022, 0.012, 0.06], [-0.018, 0.02, -0.03]], p: number[] = [];
    for (let i = 1; i < pts.length - 1; i++) for (const k of s > 0 ? [0, i, i + 1] : [0, i + 1, i]) p.push(pts[k][0] * s, pts[k][1], pts[k][2]);
    const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return tint(g, (x, _, z) => (open ? (Math.abs(x) > 0.2 || z > 0.045 ? [0.25, 0.26, 0.29] : [0.6, 0.63, 0.67]) : z > 0.095 ? [0.19, 0.2, 0.22] : Math.abs(z - 0.04) < 0.018 || Math.abs(z - 0.078) < 0.01 ? [0.2, 0.21, 0.23] : [0.62, 0.65, 0.69]));
  };
  return { body, head, legs, shutL: wing(-1, false), shutR: wing(1, false), openL: wing(-1, true), openR: wing(1, true) };
};

export const flock = (ctx: Ctx, group: T.Group, height: (x: number, z: number) => number, homes: [number, number, number][], clear: (x: number, z: number) => boolean, noise: (x: number, z: number, n: number) => void) => {
  const r = random(77), shape = shapes(), skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: T.DoubleSide }), birds: Bird[] = [];
  homes.forEach(([x, z, n]) => { for (let i = 0; i < n; i++) birds.push({ x: x + (r() - 0.5) * 2.6, y: 0, z: z + (r() - 0.5) * 2.6, yaw: r() * 6.3, v: 0, state: "peck", t: r() * 3, from: new T.Vector3(), to: new T.Vector3(), long: 1, high: 0, phase: r(), peck: 0, shade: r() < 0.14 ? 1.35 : 0.62 + r() * 0.3, size: 0.98 + r() * 0.2, hop: 0 }); });
  const names = Object.keys(shape) as (keyof typeof shape)[];
  const mesh = Object.fromEntries(names.map((n) => { const m = new T.InstancedMesh(shape[n], skin, birds.length); m.castShadow = n === "body" || n.startsWith("open"); m.receiveShadow = true; m.frustumCulled = false; m.userData.moves = true; birds.forEach((b, i) => m.setColorAt(i, new T.Color().setScalar(b.shade))); group.add(m); return [n, m]; })) as unknown as Record<keyof typeof shape, T.InstancedMesh>;
  const none = new T.Matrix4().makeScale(0, 0, 0), m = new T.Matrix4(), q = new T.Matrix4(), e = new T.Euler(0, 0, 0, "YXZ"), quat = new T.Quaternion(), at = new T.Vector3(), one = new T.Vector3();
  const homeOf = (i: number): [number, number] => { let k = 0; for (const h of homes) { if (i < k + h[2]) { const a = i * 2.4 + Math.floor(ctx.time / 23 + i * 0.37) * 1.9, far = 0.5 + ((i * 0.618) % 1) * 2; return [h[0] + Math.sin(a) * far, h[1] + Math.cos(a) * far]; } k += h[2]; } return [homes[0][0], homes[0][1]]; };
  const rise = (b: Bird, i: number, x: number, z: number, far = 5 + r() * 9) => {
    const away = Math.atan2(b.x - x, b.z - z) + (r() - 0.5) * 1.1, [hx, hz] = homeOf(i);
    let [tx, tz] = [b.x + Math.sin(away) * far, b.z + Math.cos(away) * far];
    for (let k = 0; k < 8 && (Math.abs(tx) > 4.4 && tz < -3 || !clear(tx, tz)); k++) [tx, tz] = [hx + (r() - 0.5) * 7, hz + (r() - 0.5) * 9];
    Object.assign(b, { state: "fly", t: 0, long: 1.5 + far * 0.13 + r() * 0.5, high: 1.7 + r() * 2.2 + far * 0.12 });
    b.from.set(b.x, b.y, b.z);
    b.to.set(tx, height(tx, tz), tz);
  };
  return {
    birds,
    update(dt: number, scare: { x: number; z: number; fast: number }[], people: Body[], crumbs: Body | null) {
      let left = 0, lx = 0, lz = 0;
      birds.forEach((b, i) => {
        b.t += dt;
        b.hop = Math.max(0, b.hop - dt);
        if (b.state !== "fly") {
          let threat = false;
          for (const s of scare) { const d = Math.hypot(b.x - s.x, b.z - s.z); if (d < 0.5 + s.fast * 0.85 && s.fast > 0.5) { threat = true; rise(b, i, s.x, s.z); left++; lx += b.x; lz += b.z; } }
          if (threat) return;
          let [ax, az] = [0, 0];
          for (const p of people) { const [dx, dz] = [b.x - p.x, b.z - p.z], d = Math.hypot(dx, dz); if (d < 0.42) { rise(b, i, p.x, p.z, 2.5 + r() * 2); return; } if (d < 1.15) { ax += (dx / d) * (1.2 - d); az += (dz / d) * (1.2 - d); } }
          const goal = crumbs && Math.hypot(crumbs.x - b.x, crumbs.z - b.z) < 20 ? crumbs : null, [hx, hz] = goal ? [goal.x + Math.sin(i * 2.4) * (0.75 + (i % 4) * 0.2), goal.z + Math.cos(i * 2.4) * (0.75 + (i % 4) * 0.2)] : homeOf(i);
          const lost = Math.hypot(hx - b.x, hz - b.z), pushed = Math.hypot(ax, az) > 0.02;
          if (pushed) { b.yaw += Math.atan2(Math.sin(Math.atan2(-ax, -az) - b.yaw), Math.cos(Math.atan2(-ax, -az) - b.yaw)) * Math.min(1, dt * 9); b.v += (0.75 - b.v) * Math.min(1, dt * 8); b.state = "walk"; b.t = 0; }
          else if (goal && lost > 3.5 && b.t > 0.3 + (i % 6) * 0.45 && clear(hx, hz)) { Object.assign(b, { state: "fly", t: 0, long: 1 + lost * 0.13, high: 0.7 + lost * 0.11 }); b.from.set(b.x, b.y, b.z); b.to.set(hx, height(hx, hz), hz); return; } // steal: word gets round when there is popcorn in the road
          else if (b.state === "walk") {
            if (lost > (goal ? 0.3 : 0.9)) b.yaw += Math.atan2(Math.sin(Math.atan2(b.x - hx, b.z - hz) - b.yaw), Math.cos(Math.atan2(b.x - hx, b.z - hz) - b.yaw)) * Math.min(1, dt * 3);
            else b.yaw += Math.sin(ctx.time * 1.7 + i * 5) * dt * 1.4;
            b.v += ((goal && lost > 1 ? 0.62 : 0.26) - b.v) * Math.min(1, dt * 6);
            if (b.t > (goal && lost > 0.5 ? 9 : 0.9 + (i % 5) * 0.4)) Object.assign(b, { state: "peck", t: 0 });
          } else { b.v *= Math.exp(-dt * 9); if (b.t > 0.8 + (i % 4) * 0.7) Object.assign(b, { state: "walk", t: 0 }); }
          const [nx, nz] = [b.x - Math.sin(b.yaw) * b.v * dt, b.z - Math.cos(b.yaw) * b.v * dt];
          if (clear(nx, nz)) { b.x = nx; b.z = nz; } else b.yaw += dt * 4;
          b.y = height(b.x, b.z);
          b.phase += b.v * dt * 13;
        } else {
          const k = Math.min(1, b.t / b.long), s = k * k * (3 - 2 * k), was = [b.x, b.z];
          b.x = b.from.x + (b.to.x - b.from.x) * s;
          b.z = b.from.z + (b.to.z - b.from.z) * s;
          b.y = b.from.y + (b.to.y - b.from.y) * s + b.high * Math.sin(Math.PI * Math.min(1, k ** 0.75));
          const [dx, dz] = [b.x - was[0], b.z - was[1]];
          if (Math.hypot(dx, dz) > 1e-4) b.yaw += Math.atan2(Math.sin(Math.atan2(-dx, -dz) - b.yaw), Math.cos(Math.atan2(-dx, -dz) - b.yaw)) * Math.min(1, dt * 9);
          b.phase += dt * (k > 0.82 ? 11 : 7.5);
          if (k >= 1) Object.assign(b, { state: "walk", t: 0, v: 0.3 });
        }
        const fly = b.state === "fly", near = Math.hypot(b.x - ctx.camera.position.x, b.z - ctx.camera.position.z) < 45;
        if (!near) { for (const n of names) mesh[n].setMatrixAt(i, none); return; }
        const k = fly ? Math.min(1, b.t / b.long) : 0, nose = fly ? (k < 0.25 ? 0.55 : k > 0.8 ? 0.45 : 0.05) : b.state === "peck" ? -0.5 * Math.max(0, Math.sin(b.t * 7 + i)) ** 0.6 : 0;
        m.compose(at.set(b.x, b.y, b.z), quat.setFromEuler(e.set(nose, b.yaw, 0)), one.setScalar(b.size));
        mesh.body.setMatrixAt(i, m);
        const bob = fly ? -0.02 : 0.014 * Math.sin(b.phase * 6.28), dip = b.state === "peck" ? Math.max(0, Math.sin(b.t * 7 + i)) : 0;
        mesh.head.setMatrixAt(i, q.compose(at.set(0, 0.215 - dip * 0.05, -0.1 + bob - dip * 0.03), quat.setFromEuler(e.set(-dip * 0.9, 0, 0)), one.setScalar(1)).premultiply(m));
        mesh.legs.setMatrixAt(i, fly && k > 0.05 && k < 0.92 ? none : m);
        for (const s of [1, -1]) {
          const [shut, open] = s > 0 ? [mesh.shutR, mesh.openR] : [mesh.shutL, mesh.openL];
          shut.setMatrixAt(i, fly ? none : q.compose(at.set(s * 0.05, 0.145, -0.01), quat.identity(), one.setScalar(1)).premultiply(m));
          open.setMatrixAt(i, fly ? q.compose(at.set(s * 0.045, 0.15, -0.01), quat.setFromEuler(e.set(0, 0, s * (0.25 + Math.sin(b.phase * 6.28) * 0.95))), one.setScalar(1)).premultiply(m) : none);
        }
      });
      for (const n of names) mesh[n].instanceMatrix.needsUpdate = true;
      if (left) noise(lx / left, lz / left, left);
    },
  };
};
