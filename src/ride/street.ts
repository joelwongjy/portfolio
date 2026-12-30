import * as T from "three";

import type { Loose } from "../core/loose";
import type { Ctx, Part } from "../core/types";
import { random, SUN } from "../core/tools";
import { cart, wagon } from "../parts/green/carts";
import { Kit } from "../parts/green/kit";
import { looks } from "../parts/green/look";
import { close } from "../parts/orbit/paint";
import { Fittings, shape } from "../parts/orbit/kit";
import { CAR, carriage } from "../parts/wheels/carriage";
import { TYRE, wheel } from "../parts/wheels/kit";
import { prints } from "../parts/wheels/print";
import type { Box, Ground } from "./model";
import { COACH, coach, wheel as rim } from "./omnibus";

export const GROVES: [number, number, number, number][] = [
  [-5.65, -6.11, 0.4, 0.96], [6.73, -9.6, 1.2, 0.9], [-5.15, -21.25, 2.1, 1.06], [6.2, -29, 3.9, 0.92], [-5.54, -40.54, 5, 0.98], [5.56, -53.82, 4, 0.95], [-5.45, -53.2, 0.9, 1.08],
  [-5.4, -63.5, 2.7, 1], [5.6, -70.6, 5.5, 0.96], [-5.3, -74.8, 1.7, 1.1], [5.5, -85, 0.2, 1], [-5.2, -87.4, 3.3, 1.02], [5.1, -98.5, 2.4, 1.05], [-5.1, -99.5, 4.4, 1],
];
type Row = [number, number][];

export const street = async (ctx: Ctx, ground: Ground) => {
  const group = new T.Group(), boxes: Box[] = [], r = random(77), range = (a: number, b: number) => a + (b - a) * r();
  group.name = "street";
  const wear = ctx.tex("road/wear.webp");

  // ---- paint on the road
  const spots: number[] = [], sheet: number[] = [], tone: number[] = [];
  const quad = (p: Row, uv: Row, c: number[]) => { for (const k of [0, 1, 2, 0, 2, 3]) { const [x, z] = p[k]; spots.push(x, ground.height(x, z) + 0.0025, z); sheet.push(...uv[k]); tone.push(...c); } };
  const WHITE = [0.68, 0.67, 0.62], off = [2, 2] as [number, number];
  // u runs 0..1 across the stroke, so its edge can be worn and kept smooth; v is in metres
  const stroke = (a: [number, number], b: [number, number], w: number, c = WHITE) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w / 2, nz = ((b[0] - a[0]) / l) * w / 2, n = Math.max(1, Math.ceil(l / 0.7)), at = (t: number, s: number): [number, number] => [a[0] + (b[0] - a[0]) * t + nx * s, a[1] + (b[1] - a[1]) * t + nz * s];
    for (let i = 0; i < n; i++) { const [t, u] = [i / n, (i + 1) / n]; quad([at(t, -1), at(t, 1), at(u, 1), at(u, -1)], [[0, t * l], [1, t * l], [1, u * l], [0, u * l]], c); }
  };
  const inward = (side: number, z: number, d: number) => { let [a, b] = [0, side * 9]; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (ground.kerb(m, z) > d) a = m; else b = m; } return a; };
  for (const side of [-1, 1]) for (let z = -5; z > -99; z -= 1.5) {
    if (z < -39.5 && z > -51 && side > 0) continue;
    const [x, y] = [inward(side, z, 0.62), inward(side, z - 1.5, 0.62)];
    if (Math.abs(x - y) < 0.5) stroke([x, z], [y, z - 1.5], 0.1);
  }
  const zebra = (z: number, l: number) => { for (let x = -4.4; x < 5; x += 0.92) if (Math.abs(x) > 1.62 && ground.kerb(x, z) > 0.45 && ground.kerb(x, z - l) > 0.45) stroke([x, z], [x, z - l], 0.42); };
  zebra(-43.4, 2.9); zebra(-89.5, 2.9);
  for (let z = -8.5; z > -86; z -= 6.4) if (z < -47 || z > -36) for (const x of [-3.05, 3.05]) stroke([x, z], [x, z - 1.9], 0.09, [0.6, 0.6, 0.56]);
  const letters = new OffscreenCanvas(1024, 512), g = letters.getContext("2d")!;
  g.fillStyle = "#fff"; g.font = "700 210px -apple-system, 'Helvetica Neue', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.letterSpacing = "8px";
  g.fillText("SLOW", 256 + 256, 140, 960); g.fillText("CASTLE", 512, 385, 960);
  const words = new T.CanvasTexture(letters); words.anisotropy = 16;
  const word = (x: number, z: number, w: number, l: number, row: number) => { const n = 8; for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n]; quad([[x - w / 2, z - l * a], [x + w / 2, z - l * a], [x + w / 2, z - l * b], [x - w / 2, z - l * b]].map((q) => q as [number, number]), [[off[0], 0.5 * (1 - row) + a * 0.5], [off[0] + 1, 0.5 * (1 - row) + a * 0.5], [off[0] + 1, 0.5 * (1 - row) + b * 0.5], [off[0], 0.5 * (1 - row) + b * 0.5]], WHITE); } };
  word(3.05, -31.5, 2.1, 3.6, 0); word(-3.05, -57.5, 2.3, 3.8, 1);
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.Float32BufferAttribute(spots, 3)); pg.setAttribute("uv", new T.Float32BufferAttribute(sheet, 2)); pg.setAttribute("color", new T.Float32BufferAttribute(tone, 3)); pg.computeVertexNormals();
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  paint.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uWear: { value: wear }, uWord: { value: words }, uGrit: { value: ctx.tex("road/grit.webp") } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vStroke; varying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvStroke = uv; vAt = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vStroke; varying vec3 vAt; uniform sampler2D uWear, uWord, uGrit;")
      .replace("#include <color_fragment>", `#include <color_fragment>
{ vec3 a = texture2D(uWear, vAt.xz / 3.1).rgb, b = texture2D(uWear, vAt.zx / 7.7 + .3).rgb; vec4 g = texture2D(uGrit, vAt.xz / 1.12); float hit = 0.;
  if (vStroke.x > 1.5) hit = texture2D(uWord, vStroke - vec2(2., 0.)).a;
  else { float d = min(vStroke.x, 1. - vStroke.x), w = max(fwidth(vStroke.x), 1e-4); hit = clamp((d - .03 - .05 * b.g) / w + .5, 0., 1.) * min(1., .45 / w); }
  float tread = smoothstep(.55, .2, a.g * .55 + b.b * .45 + (g.b - .5) * .7);
  diffuseColor.a *= hit * mix(.34, .9, tread) * (1. - .75 * max(a.r, b.r));
  diffuseColor.rgb *= mix(.72, 1.06, g.b) * (1. - .3 * a.b); }`);
  };
  paint.customProgramCacheKey = () => "ride-paint";
  const lines = new T.Mesh(pg, paint);
  lines.name = "ride/paint"; lines.receiveShadow = true; lines.renderOrder = -1;
  group.add(lines);

  // ---- a dark bed under the paving: where two of its meshes meet, a hair of sky used to shine through and dot the edge of every rail
  const bed = new T.PlaneGeometry(9, 104, 18, 104).rotateX(-Math.PI / 2).translate(0, 0, -53), low = bed.attributes.position;
  for (let i = 0; i < low.count; i++) { const x = low.getX(i), z = low.getZ(i); let y = 9; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) y = Math.min(y, ground.height(x + a * 0.13, z + b * 0.26)); low.setY(i, y - 0.05); }
  bed.deleteAttribute("uv"); bed.deleteAttribute("normal");
  const floor = new T.Mesh(bed, new T.MeshBasicMaterial({ color: "#15110f" }));
  floor.name = "ride/bed"; group.add(floor);

  // ---- pennants strung across the street
  const flags = { p: [] as number[], c: [] as number[], i: [] as number[] }, tint = new T.Color(), HUES = ["#f2ede0", "#b3262e", "#f2ede0", "#27457e"];
  const vert = (x: number, y: number, z: number) => { flags.p.push(x, y, z); flags.c.push(tint.r, tint.g, tint.b); return flags.p.length / 3 - 1; };
  const string = (z0: number, z1: number, y0: number, y1: number, sag: number, seed: number) => {
    const at = (t: number) => new T.Vector3(-7.75 + 15.5 * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z0 + (z1 - z0) * t), n = 44, up = new T.Vector3(0, 1, 0);
    tint.set("#57544c");
    let last: number[] | null = null;
    for (let i = 0; i <= n; i++) { const p = at(i / n), k = 0.006, now = [vert(p.x, p.y + k, p.z), vert(p.x, p.y - k, p.z + k), vert(p.x, p.y - k, p.z - k)]; if (last) for (let e = 0; e < 3; e++) { const f = (e + 1) % 3; flags.i.push(last[e], now[e], now[f], last[e], now[f], last[f]); } last = now; }
    for (let i = 1; i < n; i++) {
      const p = at((i + 0.08) / n), q = at((i + 0.86) / n), side = q.clone().sub(p).normalize(), out = side.clone().cross(up).normalize(), swing = Math.sin(i * 1.7 + seed) * 0.3 + 0.28, tip = p.clone().lerp(q, 0.5).addScaledVector(up, -0.4).addScaledVector(out, swing * 0.3), mid = p.clone().lerp(q, 0.5).addScaledVector(up, -0.2).addScaledVector(out, swing * 0.2 + 0.03);
      tint.set(HUES[(i + seed) % 4]).multiplyScalar(0.92);
      const [a, b, c, d, e] = [p, q, tip, p.clone().lerp(mid, 0.5).lerp(tip, 0.25), q.clone().lerp(mid, 0.5).lerp(tip, 0.25)].map((v) => vert(v.x, v.y, v.z));
      flags.i.push(a, b, e, a, e, d, d, e, c);
    }
  };
  [[-16.5, -18], [-27, -25.6], [-36.5, -38], [-55, -56.4], [-66, -64.8], [-77, -78.2], [-90, -88.8]].forEach(([a, b], i) => string(a, b, 6.9 + (i % 2) * 0.3, 7.1 - (i % 2) * 0.2, 0.95, i));
  const fg = new T.BufferGeometry();
  fg.setAttribute("position", new T.Float32BufferAttribute(flags.p, 3)); fg.setAttribute("color", new T.Float32BufferAttribute(flags.c, 3)); fg.setIndex(flags.i); fg.computeVertexNormals();
  const bunting = new T.Mesh(fg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide, shadowSide: T.DoubleSide }));
  { // The flags shade the road and the pavement, but not whoever passes under them: at speed one flag's shadow is on his back for two frames and reads as a stain.
    // So in the shadow map each flag is let down along the sunbeam it hangs in until it is almost on the ground; the shadow it throws there stays the same.
    const d = new T.MeshDepthMaterial({ side: T.DoubleSide }); d.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position - vec3(${SUN.toArray().map((v) => (v / SUN.y).toFixed(5)).join(", ")}) * max(0.0, position.y - 0.24);`); };
    bunting.customDepthMaterial = d;
  }
  bunting.name = "ride/pennants"; bunting.castShadow = bunting.receiveShadow = true;
  group.add(bunting);

  // ---- things parked in the way
  const look = looks(ctx), loose: Loose[] = [];
  // each on its own, because they can be knocked over
  const stall = (x: number, z: number, yaw: number, make: (k: Kit) => void, size: Loose["size"], id: string) => {
    const kit = new Kit(), at = new T.Group(); at.name = "ride/stall"; at.position.set(x, ground.height(x, z), z); at.rotation.y = yaw; kit.put(0, 0, 0, 0, () => make(kit)); group.add(at); loose.push({ group: at, size, mass: 1, ring: "wood", id });
    for (const [soup, m] of [[kit.paint, look.paint], [kit.wood, look.wood], [kit.print, look.print], [kit.petal, look.petal], [kit.glow, look.glow], [kit.glass, look.glass], [kit.leaves, look.leaf]] as const) if (soup.p.length) { const o = new T.Mesh(soup.build(), m); o.name = "ride/stall"; o.castShadow = m === look.paint || m === look.wood; o.receiveShadow = m !== look.glass; if (m === look.glass) o.renderOrder = 2; at.add(o); }
  };
  stall(-2.95, -38.6, 1.35, wagon, [1.72, 2.3, 0.78], "wagon");
  stall(3.35, -63.6, -1.75, cart, [1.1, 1.3, 0.44], "cart");
  const print = await prints(), fit = new Fittings();
  const place = (x: number, z: number, yaw: number) => { const o = new T.Group(); o.position.set(x, ground.height(x, z), z); o.rotation.y = yaw; group.add(o); return o; };
  { // the omnibus
    const o = place(3.95, -24.2, 0.02), fine = !ctx.thrift;
    fit.add("body", o, shape((s) => coach(s, print.at, fine)));
    [COACH.front, COACH.rear].forEach((z, i) => { const g = shape((s) => rim(s, COACH.r[i], COACH.w[i], 14, "#8d1712", fine)); for (const e of [-1, 1]) { const w = fit.add("wheel", o, g); w.position.set(e * COACH.x[i], COACH.r[i], z); if (e < 0) w.rotation.y = Math.PI; } });
    boxes.push({ x: 3.95, z: -24.2, w: COACH.wide, l: COACH.half + 0.1 });
  }
  { // the horseless carriage
    const o = place(-3.7, -80.5, -0.05), tyre = shape((s) => wheel(s, CAR.r, 0.036, 12, "#d9a634", { ...TYRE, c: "#d8cfb8" }));
    fit.add("body", o, shape((s) => carriage(s, print.at)));
    for (const [e, q] of [[-1, CAR.front], [1, CAR.front], [-1, CAR.rear], [1, CAR.rear]]) fit.add("wheel", o, tyre).position.set(e * CAR.x, CAR.r, q);
    boxes.push({ x: -3.7, z: -80.5, w: 0.76, l: CAR.half + 0.1 });
  }
  group.updateMatrixWorld(true);
  const parked = fit.bake("ride/parked", close(ctx, print.map, true));
  group.add(parked);

  // ---- loose leaves that lift as you pass
  const COUNT = 260, cells = [[0, 0.52], [1, 0.52], [2, 0.52], [3, 0.75]], litter = ctx.tex("road/marks_c.webp", { srgb: true, clamp: true });
  const lg = new T.InstancedBufferGeometry(), plane = new T.PlaneGeometry(1, 1, 2, 1).rotateX(-Math.PI / 2), pos = plane.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, Math.abs(pos.getX(i)) * 0.28);
  plane.computeVertexNormals();
  lg.index = plane.index; for (const k of ["position", "normal", "uv"]) lg.setAttribute(k, plane.attributes[k]);
  const cell = new Float32Array(COUNT * 4), leaves = Array.from({ length: COUNT }, (_, i) => {
    const heap = Math.floor(i / 26), hz = -11 - heap * 8.6, hx = [2.1, -2.2, 1.9, -1.9, 2.5, -2.6, 2, -2, 2.4, 1.6][heap], a = range(0, 6.28), d = range(0, 1) ** 0.7, x = hx + Math.cos(a) * d * 0.95, z = hz + Math.sin(a) * d * 2.1, k = Math.floor(r() * 4), [col, ratio] = cells[k], light = range(0.7, 1.15);
    cell.set([col, light, ratio, 0], i * 4);
    return { hx: x, hz: z, x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: range(0, 6.28), tip: range(-0.2, 0.2), roll: range(-0.2, 0.2), sy: 0, st: 0, sr: 0, size: range(0.06, 0.105), up: false, ground: 0 };
  });
  lg.setAttribute("cell", new T.InstancedBufferAttribute(cell, 4));
  const lm = new T.MeshStandardMaterial({ map: litter, roughness: 0.8, side: T.DoubleSide, alphaTest: 0.45 });
  lm.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 cell; varying vec2 vTone;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = vec2((1024. + cell.x * 256. + 6. + uv.x * 244.) / 2048., 1. - (1536. + 6. + (1. - uv.y) * 244.) / 2048.); vTone = cell.yy;").replace("#include <begin_vertex>", "vec3 transformed = position * vec3(1., 1., cell.z);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vTone;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vTone.x * vec3(1.25, 1.12, .95);");
  };
  lm.customProgramCacheKey = () => "ride-leaves";
  const drift = new T.InstancedMesh(lg, lm, COUNT), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3();
  drift.name = "ride/leaves"; drift.frustumCulled = false; drift.receiveShadow = drift.castShadow = true; drift.userData.moves = true;
  group.add(drift);
  const set = (i: number) => { const l = leaves[i]; drift.setMatrixAt(i, m4.compose(v4.set(l.x, l.y, l.z), q4.setFromEuler(e4.set(l.tip, l.yaw, l.roll, "YXZ")), s4.setScalar(l.size))); };
  const lay = () => { leaves.forEach((l, i) => { Object.assign(l, { x: l.hx, z: l.hz, vx: 0, vy: 0, vz: 0, up: false }); l.ground = ground.height(l.hx, l.hz) + 0.006; l.y = l.ground; set(i); }); drift.instanceMatrix.needsUpdate = true; };
  lay();
  const blow = (dt: number, x: number, z: number, vx: number, vz: number) => {
    const v = Math.hypot(vx, vz);
    let changed = false;
    leaves.forEach((l, i) => {
      const dx = l.x - x, dz = l.z - z, d = Math.hypot(dx, dz * 0.8);
      if (v > 2 && d < 0.75 && (dx * vx + dz * vz) / v < 0.45 && l.y < l.ground + 0.25) {
        const k = (v / 10) * (1 - d / 0.8), out = Math.sign(dx || 1);
        l.vx += out * (0.8 + k * 2.6 * (0.6 + ((i * 0.618) % 1))) * 0.5 + vx * 0.32 * k; l.vy += 0.7 + k * 3 * (0.5 + ((i * 0.381) % 1)); l.vz += vz * 0.32 * k;
        l.sy = ((i % 7) - 3) * 4; l.st = ((i % 5) - 2) * 6; l.sr = ((i % 3) - 1) * 7; l.up = true;
      }
      if (!l.up || dt <= 0) return;
      changed = true;
      l.vy -= (l.vy > 0 ? 5 : 2.6) * dt;
      const drag = Math.exp(-dt * 2.2);
      l.vx *= drag; l.vz *= drag; l.vy = Math.max(-1.1, l.vy);
      l.x += (l.vx + Math.sin(i + l.y * 9) * 0.25) * dt; l.z += l.vz * dt; l.y += l.vy * dt;
      l.yaw += l.sy * dt; l.tip += l.st * dt; l.roll += l.sr * dt;
      if (l.y <= l.ground) { l.ground = ground.height(l.x, l.z) + 0.006; l.y = l.ground; l.up = false; l.vx = l.vy = l.vz = 0; l.tip = ((i % 9) - 4) * 0.05; l.roll = ((i % 7) - 3) * 0.06; }
      set(i);
    });
    if (changed) drift.instanceMatrix.needsUpdate = true;
  };
  ctx.parts.stalls = { group: new T.Group(), loose } as unknown as Part;
  return { group, boxes, blow, lay };
};
