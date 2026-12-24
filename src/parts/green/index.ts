import * as T from "three";

import { FLAGPOLES, HYDRANTS, KERB_HEIGHT as K, LAMPS, LOTS, TREES, type P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Loose } from "../../core/loose";
import type { Build, Solid } from "../../core/types";
import { bunch, cart, wagon } from "./carts";
import { Kit } from "./kit";
import { globes, lantern } from "./lamps";
import { CELL, grow } from "./leaves";
import { looks, wind } from "./look";
import { Soup } from "./soup";
import { HUB, square } from "./square";
import { bench, bin, board, chair, guard, hitch, hydrant, letterbox, mast, paperMap, planter, pushchair, rope, spread, tub } from "./things";

export const build: Build = (ctx) => {
  const group = new T.Group(), look = looks(ctx), k = new Kit(), solids: Solid[] = [], benches: { x: number; z: number; yaw: number }[] = [];
  const mesh = (g: T.BufferGeometry, m: T.Material, cast = true, receive = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = receive; group.add(o); return o; };
  const put = (x: number, z: number, yaw: number, make: () => void, r = 0) => { k.put(x, K, z, yaw, make); if (r) solids.push({ x, z, r }); };
  const sit = (x: number, z: number, yaw: number) => {
    put(x, z, yaw + Math.PI, () => bench(k));
    benches.push({ x, z, yaw });
    const [c, s] = [Math.cos(yaw) * 0.9, -Math.sin(yaw) * 0.9];
    solids.push({ a: [x - c, z - s], b: [x + c, z + s] });
  };
  const E = -Math.PI / 2, W = Math.PI / 2, loose: Loose[] = [];
  const free = (x: number, z: number, yaw: number, size: [number, number, number], mass: number, ring: Loose["ring"], make: (q: Kit) => void, r = Math.max(size[0], size[2]) * 0.62, more: Partial<Loose> = {}) => {
    const q = new Kit(), o = new T.Group();
    q.put(0, 0, 0, 0, () => make(q));
    for (const [soup, m] of [[q.paint, look.paint], [q.wood, look.wood], [q.print, look.print], [q.petal, look.petal], [q.glow, look.glow], [q.glass, look.glass]] as const) if (soup.p.length) { const g = new T.Mesh(soup.build(), m); g.castShadow = m === look.paint || m === look.wood; g.receiveShadow = m !== look.glass; if (m === look.glass) g.renderOrder = 2; o.add(g); }
    if (q.leaves.p.length) { const g = new T.Mesh(q.leaves.build(), look.leaf); g.castShadow = g.receiveShadow = true; g.customDepthMaterial = look.leafDepth; o.add(g); }
    o.position.set(x, K, z); o.rotation.y = yaw;
    group.add(o);
    loose.push({ group: o, size, mass, ring, ...more });
    if (r) solids.push({ x, z, r, loose: true });
  };

  LAMPS.forEach(([x, z], n) => { if (z < 5) put(x, z, 0, () => lantern(k, n), 0.2); });
  HYDRANTS.forEach(([x, z]) => free(x, z, E, [0.3, 0.77, 0.3], 0.8, "tin", hydrant, 0.2, { id: "hydrant", bolt: 3.3 }));
  FLAGPOLES.forEach(([x, z], n) => put(x, z, 0.3 * n, () => mast(k, n ? 13.2 : 14.6)));

  free(6.32, -14.1, E, [1.1, 1.3, 0.44], 1.6, "wood", cart, 0, { id: "balloons", bolt: 3.3 }); solids.push({ a: [6.32, -14.75], b: [6.32, -13.65], loose: true });
  free(6.22, -32.3, E, [1.72, 2.3, 0.78], 2.4, "wood", wagon, 0, { id: "wagon", bolt: 3.3 }); solids.push({ a: [6.2, -33.2], b: [6.2, -31.4], loose: true });
  sit(-5.64, -13.4, E); sit(-5.5, -31.92, E); sit(6.12, -23.85, W);
  for (const [x, z] of [[-5.56, -11.75], [-5.42, -35.5], [6.22, -15.35], [6.06, -30.5]]) free(x, z, W, [0.52, 1.0, 0.46], 0.9, "tin", bin, 0.33);
  put(-5.5, -15.4, W, () => letterbox(k), 0.26);
  put(-5.27, -28.6, W, () => hitch(k), 0.12); put(-5.26, -30.0, W, () => hitch(k), 0.12);
  for (const [x, z, i] of [[0, 0, 0], [-0.04, 1.68, 1]]) free(-5.62 + x, -38.2 + z, 0.05 * i, [0.6, i ? 0.76 : 1.5, 0.6], 0.6, "tin", (q) => spread(q, i), 0);
  for (const [x, z, yaw] of [[0.03, 0.56, Math.PI + 0.15], [-0.04, -0.6, -0.3], [0, 1.12, 0.2], [0.05, 2.3, Math.PI - 0.5]]) free(-5.62 + x, -38.2 + z, yaw, [0.42, 0.86, 0.44], 0.3, "brass", chair, 0);
  solids.push({ a: [-5.62, -39], b: [-5.62, -35.95], loose: true });
  const ropes: [number, number][][] = [[[6.18, -16.75], [6.15, -17.55]], [[6.12, -20.35], [6.12, -21.3]]];
  for (const [a, b] of ropes) {
    const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    free(x, z, Math.atan2(b[0] - a[0], b[1] - a[1]), [0.2, 1, long + 0.2], 0.45, "brass", (q) => rope(q, [[0, 0, -long / 2], [0, 0, long / 2]]), 0);
    solids.push({ a, b, loose: true });
  }
  free(6.26, -16.1, Math.PI + 0.12, [0.56, 1.02, 0.36], 0.35, "wood", (q) => board(q, "board"), 0.28); free(-5.36, -27.6, 0.1, [0.56, 0.76, 0.3], 0.3, "wood", (q) => board(q, "today"), 0.28);
  free(-5.56, -14.65, 0, [0.42, 0.95, 0.42], 0.9, "clay", (q) => planter(q, "pink", true), 0.27);
  put(-7.38, -30.66, 0, () => planter(k, "mixed", false), 0.27);
  free(6.12, -27.75, 0.35, [0.54, 1.04, 0.95], 0.45, "tin", pushchair, 0.34);
  put(-5.72, -13.95, 0, () => tub(k, [0, 0.438, 0])); k.put(-5.72, K + 0.444, -12.95, 1.1, () => paperMap(k));

  const [lawn, soil, bricks] = [new Soup(), new Soup(), new Soup()];
  const park = new Kit();
  LAMPS.forEach(([x, z], n) => { if (z > 5) { park.put(x, K, z, 0, () => globes(park, n)); solids.push({ x, z, r: 0.2 }); } });
  square(park, lawn, soil, bricks, benches);
  for (let j = 0; j < 28; j++) { const [a, b] = [(j / 28) * Math.PI * 2, ((j + 1) / 28) * Math.PI * 2]; solids.push({ a: [HUB[0] + Math.sin(a) * 6.95, HUB[1] - Math.cos(a) * 6.95], b: [HUB[0] + Math.sin(b) * 6.95, HUB[1] - Math.cos(b) * 6.95] }); }

  const r = random(8);
  const instanced = (shape: { wood: T.BufferGeometry; leaves: T.BufferGeometry }, spots: [number, number, number, number, number][], near: boolean, tones?: string[]) => {
    const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), c = new T.Color();
    const parts = [new T.InstancedMesh(shape.wood, look.bark, spots.length), new T.InstancedMesh(shape.leaves, look.leaf, spots.length)];
    spots.forEach(([x, y, z, yaw, s], j) => {
      m.compose(new T.Vector3(x, y, z), q.setFromAxisAngle(up, yaw), new T.Vector3(s, s, s));
      parts.forEach((p) => p.setMatrixAt(j, m));
      parts[1].setColorAt(j, tones ? c.set(tones[j]) : c.setHSL(0.15 + r() * 0.1, 0.1 + r() * 0.1, 0.64 + r() * 0.2));
    });
    parts.forEach((p) => { p.castShadow = near; p.receiveShadow = true; p.computeBoundingSphere(); group.add(p); });
    parts[1].customDepthMaterial = look.leafDepth;
    return parts;
  };
  const dark = ["#b0b49c", "#9ca590", "#bcbc9e", "#8f9b88", "#c2c09c"];
  type Road = { treePits?: P[]; height?: (x: number, z: number) => number };
  const road = () => (ctx.parts.road ?? {}) as Road, pits = (): P[] => ctx.groves?.map(([x, z]): P => [x, z]) ?? TREES.map((p, n) => road().treePits?.[n] ?? p);
  const spot = (n: number, yaw: number, s = 1): [number, number, number, number, number] => { const [x, z] = pits()[n]; return [x, (road().height?.(x, z) ?? K) - 0.02, z, yaw, s]; };
  const near = ctx.low ? 0.5 : 1;
  if (!ctx.groves) instanced(grow({ seed: 21, trunk: 2.1, high: 5.4, wide: 5, points: 3000, step: 0.1, sprays: 27000 * near, size: 0.26, cells: CELL.elm, tints: dark, girth: 0.25, loose: 0.3, clumps: 120, puff: 0.15, thin: 0.009, twigs: 90 }), [[0.3, 0.18, 21.5, 0.5, 1]], true);
  const kind = (seed: number, trunk: number, high: number, wide: number, clumps: number, puff: number, sprays: number) => grow({ seed, trunk, high, wide, clumps, puff, points: 1500, step: 0.115, sprays: sprays * near, size: 0.19, loose: 0.68, cells: CELL.elm, tints: dark, girth: 0.07, thin: 0.0055, twigs: 60 });
  const tall = (seed: number, trunk: number, high: number, wide: number) => grow({ seed, trunk, high, wide, clumps: 84, puff: 0.21, points: 1500, step: 0.17, sprays: 19000, size: 0.215, loose: 0.6, cells: CELL.elm, tints: dark, girth: 0.115, thin: 0.008, twigs: 90 });
  const kinds = ctx.groves ? [tall(3, 3.1, 4.7, 2.75), tall(14, 2.9, 4.3, 2.9), tall(37, 3.2, 5, 2.55)] : [kind(3, 1.9, 3.35, 1.62, 62, 0.235, 14300), kind(14, 2.05, 3.05, 1.72, 58, 0.24, 14300), kind(37, 1.8, 3.6, 1.5, 58, 0.255, 13400)];
  const street: [number, number, number, number, number][] = [];
  for (let j = 0; j < 11; j++) for (const e of [-1, 1]) { const z = -61 - j * 4.6 - (e > 0 ? 2.1 : 0); if (z > -99 && !ctx.groves) street.push([e * (5.75 - (j / 11) * 0.7), 0, z, r() * 6, 0.95 + r() * 0.25]); }
  const rows = instanced(grow({ seed: 5, trunk: 2.0, high: 2.9, wide: 1.7, points: 260, sprays: 900 * near, size: 0.52, cells: CELL.elm, tints: dark, girth: 0.075, steps: [1, 1], thin: 0.016, sides: 4 }), street, false);
  const SHOWN = 4, fine = ctx.low ? [] : instanced(kinds[0], street.slice(0, SHOWN), false), order = street.map((_, i) => i), stood = new T.Vector3(1e6, 0, 0), put4 = new T.Matrix4(), up4 = new T.Vector3(0, 1, 0), turn4 = new T.Quaternion(), hues = rows.map((p) => (p.instanceColor ? p.instanceColor.array.slice() : null));
  let coarse = street.length;
  for (const p of fine) { p.castShadow = false; p.frustumCulled = false; }
  if (fine.length) for (const p of rows) p.frustumCulled = false;
  const closer = () => {
    const { x, z } = ctx.camera.position;
    if (!fine.length || (x - stood.x) ** 2 + (z - stood.z) ** 2 < 1.4) return;
    stood.set(x, 0, z);
    const far = (i: number) => Math.hypot(street[i][0] - x, street[i][2] - z);
    order.sort((a, b) => far(b) - far(a));
    const close = order.filter((i) => far(i) < 17).length, n = Math.min(SHOWN, close);
    coarse = street.length - n;
    order.forEach((i, slot) => {
      const [tx, ty, tz, yaw, s] = street[i], m = put4.compose(new T.Vector3(tx, ty, tz), turn4.setFromAxisAngle(up4, yaw), new T.Vector3(s, s, s));
      rows.forEach((p, k) => { p.setMatrixAt(slot, m); const h = hues[k]; if (h) p.instanceColor!.array.set(h.subarray(i * 3, i * 3 + 3), slot * 3); });
      if (slot >= coarse) fine.forEach((p, k) => { p.setMatrixAt(slot - coarse, m); const h = hues[k]; if (h && p.instanceColor) (p.instanceColor.array as Float32Array).set(h.subarray(i * 3, i * 3 + 3), (slot - coarse) * 3); });
    });
    for (const p of [...rows, ...fine]) { p.instanceMatrix.needsUpdate = true; if (p.instanceColor) p.instanceColor.needsUpdate = true; }
    rows.forEach((p) => { p.count = coarse; }); fine.forEach((p) => { p.count = n; });
  };

  const tie = new T.Vector3(6.32, K + 1.255, -14.26), middle = new T.Vector3(6.02, 3.12, -14.05), b = bunch(tie, middle, ctx.low ? 26 : ctx.groves ? 30 : 50);
  const skin = new Soup();
  skin.turn(b.profile, [0, 0, 0], 18, { sharp: 1.5 }); skin.turn([[0.03, -1.15], [0.05, -1.17], [0.1, -1.25], [0.085, -1.26], [0.001, -1.2]], [0, 0, 0], 10);
  const air = new T.InstancedMesh(skin.build(), look.balloon, b.seats.length), seat: number[] = [], along: number[] = [], cord = new Soup(), m = new T.Matrix4(), c = new T.Color(), tone = new T.Color();
  b.seats.sort((p, q) => p.p.x - q.p.x).forEach((s, j) => {
    const lean = s.p.clone().sub(tie).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), lean.lerp(new T.Vector3(0, 1, 0), 0.55).normalize());
    air.setMatrixAt(j, m.compose(s.p, q, new T.Vector3(s.r, s.r, s.r)));
    c.set(b.colours[(j * 7) % b.colours.length]); if (ctx.groves) { const v = c.r * 0.3 + c.g * 0.6 + c.b * 0.1; c.lerp(tone.setRGB(v, v, v), 0.2); } air.setColorAt(j, c);
    const knot = new T.Vector3(0, -1.24, 0).applyMatrix4(m), pt = (f: number) => tie.clone().lerp(knot, f).add(new T.Vector3(0, -0.05 * Math.sin(f * Math.PI), 0));
    if (ctx.groves && j % 3) return;
    const first = cord.p.length / 3;
    cord.tube([...Array(8)].map((_, i) => pt(i / 7)), 0.002, 3, 0, false);
    for (let i = first; i < cord.p.length / 3; i++) { seat.push(...s.p.toArray()); along.push(Math.floor((i - first) / 4) / 7); }
  });
  air.castShadow = air.userData.moves = true; air.computeBoundingSphere(); group.add(air);
  const lines = cord.build();
  lines.setAttribute("seat", new T.Float32BufferAttribute(seat, 3)); lines.setAttribute("along", new T.Float32BufferAttribute(along, 1));
  const string = new T.MeshBasicMaterial({ color: "#a39c8d" });
  string.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: wind.time, uForce: wind.force });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 seat; attribute float along; uniform float uTime; uniform float uForce;").replace("#include <begin_vertex>", `#include <begin_vertex>\n transformed += normal * max( 0.0, distance( cameraPosition, ( modelMatrix * vec4( position, 1.0 ) ).xyz ) * ${ctx.groves ? "0.00034" : "0.00062"} - 0.002 );\n float ph = seat.x * 9.0 + seat.z * 7.0 + seat.y * 3.0;\n transformed += along * uForce * vec3( sin( uTime * 0.7 ) * 0.09 + sin( uTime * 1.3 + ph ) * 0.025, sin( uTime * 1.1 + ph ) * 0.02, cos( uTime * 0.6 ) * 0.07 + cos( uTime * 1.2 + ph ) * 0.025 );`);
  };
  const strings = mesh(lines, string, false);

  for (const q of [k, park]) {
    mesh(q.paint.build(), look.paint); mesh(q.wood.build(), look.wood); mesh(q.glow.build(), look.glow);
    mesh(q.print.build(), look.print);
    if (q === k) { mesh(q.glass.build(), look.glass, false, false).renderOrder = 2; }
    mesh(q.leaves.build(), look.leaf).customDepthMaterial = look.leafDepth;
    mesh(q.petal.build(), look.petal, false);
  }
  mesh(lawn.build(), look.ground("leafy_grass", ctx.groves ? "#5a6638" : "#5f6b34", 2.2, [151, 131, 89]), false);
  mesh(soil.build(), look.ground("wood_chips", "#4a3423", 1.1, [80, 56, 27]), false);
  mesh(bricks.build(), look.ground("short_bricks_floor", ctx.groves ? "#735a50" : "#8a5546", 1.6, [111, 86, 70]), false);

  type Sill = { x: number; y: number; z: number; yaw: number; w: number };
  const late = (sills: Sill[]) => {
    const q = new Kit(), t = random(19);
    pits().forEach(([x, z], n) => { if (n < 5 || ctx.groves) q.put(x, K, z, n, () => guard(q)); });
    sills.forEach((s, n) => q.put(s.x, s.y, s.z, s.yaw, () => {
      q.paint.paint({ c: "#26402f", k: [0, 0.45, 0.3, 0.6] }).box([s.w, 0.17, 0.19], [0, 0.085, 0.1], 0.008); q.paint.box([s.w + 0.03, 0.025, 0.22], [0, 0.165, 0.1], 0.006);
      q.bloom(() => { const u = t() * 2 - 1, d = t(); return { p: new T.Vector3(u * s.w * 0.5, 0.17 + 0.08 * (1 - d) + t() * 0.05, 0.03 + d * 0.2), n: new T.Vector3(u * 0.4, 0.8, d).normalize() }; }, Math.round(s.w * 46), Math.round(s.w * 62), n % 3 ? "warm" : "pink", { leaf: 0.11, head: 0.027, lift: 0.05 });
      for (let j = 0; j < s.w * 12; j++) q.leaves.add({ at: [(t() - 0.5) * s.w, 0.17, 0.2], dir: [(t() - 0.5) * 0.5, -1, 0.12], out: [0, 0.2, 1], flat: [0, 0, 1], size: 0.08 + t() * 0.11, cell: CELL.ivy[j % 2], tint: j % 2 ? "#7f9070" : "#98a884", ao: 0.7 + t() * 0.3, flex: 0.6 });
    }));
    mesh(q.paint.build(), look.paint);
    if (sills.length) { mesh(q.petal.build(), look.petal, false); mesh(q.leaves.build(), look.leaf).customDepthMaterial = look.leafDepth; }
  };

  return {
    group, benches, loose, air, strings, balloon: { shape: air.geometry, skin: look.balloon, colours: b.colours }, solids: () => [...solids, ...pits().map(([x, z]) => ({ x, z, r: 0.24 }))],
    after: () => {
      if (ctx.groves) kinds.forEach((shape, k) => instanced(shape, ctx.groves!.filter((_, i) => i % 3 === k).map(([x, z, yaw, s]) => [x, (road().height?.(x, z) ?? K) - 0.02, z, yaw, s]), true, ["#d6d2bc", "#c0c6b4", "#dcdac0", "#b0b8a8", "#b8c0b2"]).forEach((p, i) => { p.userData.grove = i ? "leaves" : "wood"; }));
      else {
      instanced(kinds[0], [spot(0, 0.4), spot(3, 3.9, 0.94)], true, ["#d6d2bc", "#c0c6b4"]);
      instanced(kinds[1], [spot(1, 1.2, 0.98), spot(4, 5)], true, ["#dcdac0", "#b0b8a8"]);
      instanced(kinds[2], [spot(2, 2.1), spot(5, 4, 1.06)], true, ["#b8c0b2", "#d8d0b6"]);
      }
      const spots: [string, number, number, number][] = [["w1", 3.7, 4.5, 0.98], ["w1", 10, 4.5, 0.98], ["w2", 0.89, 4.55, 0.86], ["w2", 2.66, 4.55, 0.86], ["w3", 1.15, 4.5, 0.92], ["w3", 3.09, 4.5, 1.04], ["w3", 5.03, 4.5, 0.92], ["e2", 1.5, 4.52, 1.8], ["e2", 5.14, 4.52, 1.8], ["e4", 3.85, 4.55, 1.36]];
      late(!ctx.parts.upper ? [] : spots.map(([id, u, y, w]) => {
        const l = LOTS.find((q) => q.id === id)!, [p, q] = id[0] === "w" ? [l.a, l.b] : [l.b, l.a], d = Math.hypot(q[0] - p[0], q[1] - p[1]), [dx, dz] = [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
        return { x: p[0] + dx * u - dz * 0.06, y: y - 0.2, z: p[1] + dz * u + dx * 0.06, yaw: Math.atan2(-dz, dx), w };
      }));
    },
    update: (dt: number) => { closer(); wind.force.value = ctx.calm ? 0 : 1; if (!ctx.calm) wind.time.value += dt; },
  };
};
