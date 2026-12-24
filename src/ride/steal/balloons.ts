import * as T from "three";

import { GROVES } from "../street";
import { SOLID } from "../stands";

type Vec = T.Vector3;
const V = T.Vector3, { clamp } = T.MathUtils;
export const MOST = 14;
const N = 7, H = 1 / 120, SCRAPS = 5;   // points along a string, one step of the reckoning, pieces of rubber from one balloon
type Green = { air: T.InstancedMesh; strings: T.Mesh; balloon: { shape: T.BufferGeometry; skin: T.Material } };
type Kite = { on: boolean; free: boolean; life: number; r: number; long: number; c: T.Color; p: Float32Array; o: Float32Array; tie: number; fast: number; caught: number; popped: number; scrap: { x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number }[]; look: T.Quaternion };
/** Where the pennants hang, so that a balloon let go can be caught there: z at the left and right wall, heights, sag. The same numbers as in street.ts. */
const LINES = [[-16.5, -18], [-27, -25.6], [-36.5, -38], [-55, -56.4], [-66, -64.8], [-77, -78.2], [-90, -88.8]].map(([a, b], i) => [a, b, 6.9 + (i % 2) * 0.3, 7.1 - (i % 2) * 0.2]);
const pennants = (x: number, z: number) => { const t = (x + 7.75) / 15.5; if (t < 0 || t > 1) return 99; for (const [a, b, c, d] of LINES) if (Math.abs(a + (b - a) * t - z) < 0.16) return c + (d - c) * t - 0.95 * 4 * t * (1 - t); return 99; };

/** The cart's bunch, from which single balloons can be taken, and the balloons he has: strings of seven points that pull, trail, tangle and let go. */
export const balloons = (green: Green, heard: (what: "pop" | "rub", x: number, z: number) => void) => {
  const { air, strings } = green, group = new T.Group(), m = new T.Matrix4(), at = new V(), q = new T.Quaternion(), size = new V(), up = new V(0, 1, 0), d = new V();
  // ---- the cart
  const stock = Array.from({ length: air.count }, (_, i) => { const home = new T.Matrix4(); air.getMatrixAt(i, home); const p = new V(), k = new T.Quaternion(), s = new V(), c = new T.Color(); home.decompose(p, k, s); air.getColorAt(i, c); return { i, home, p, r: s.x, c, gone: false, knot: new V(0, -1.24 * s.x, 0).applyQuaternion(k).add(p) }; });
  const TIE = new V(6.32, stock.length ? 0 : 0, -14.26), cord = strings.geometry.attributes.position as T.BufferAttribute, seat = strings.geometry.attributes.seat as T.BufferAttribute, first = Float32Array.from(cord.array);
  TIE.y = (() => { let y = 9; for (let i = 0; i < cord.count; i++) y = Math.min(y, cord.getY(i)); return y; })();
  const none = new T.Matrix4().makeScale(0, 0, 0);
  const show = () => { cord.array.set(first); for (const s of stock) if (s.gone) for (let i = 0; i < cord.count; i++) if (Math.abs(seat.getX(i) - s.p.x) + Math.abs(seat.getY(i) - s.p.y) + Math.abs(seat.getZ(i) - s.p.z) < 1e-3) cord.setXYZ(i, TIE.x, TIE.y, TIE.z); cord.needsUpdate = true; };
  // ---- his own: the same rubber, without the sway the wind gives a bunch that stands still
  const src = green.balloon.skin as T.MeshPhysicalMaterial, rubber = src.clone();
  rubber.onBeforeCompile = (s, r) => { src.onBeforeCompile(s, r); s.uniforms.uForce = { value: 0 }; }; rubber.customProgramCacheKey = () => src.customProgramCacheKey();
  const skins = new T.InstancedMesh(green.balloon.shape, rubber, MOST * (1 + SCRAPS)); skins.setColorAt(0, new T.Color()); skins.frustumCulled = false; skins.castShadow = true; skins.name = "steal/balloons"; skins.visible = false;
  const line = new Float32Array(MOST * (N - 1) * 6), rope = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(line, 3)), new T.LineBasicMaterial({ color: "#8f897c" })); rope.frustumCulled = false; rope.name = "steal/strings"; rope.visible = false;
  group.add(skins, rope); group.userData.moves = true;
  const kites: Kite[] = Array.from({ length: MOST }, () => ({ on: false, free: false, life: 0, r: 0.155, long: 1.8, c: new T.Color(), p: new Float32Array(N * 3), o: new Float32Array(N * 3), tie: 0, fast: 0, caught: 0, popped: 0, scrap: Array.from({ length: SCRAPS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0 })), look: new T.Quaternion() }));
  const pop = (k: Kite) => {
    const e = (N - 1) * 3, [x, y, z] = [k.p[e], k.p[e + 1] + k.r * 1.2, k.p[e + 2]], v = [0, 1, 2].map((i) => (k.p[e + i] - k.o[e + i]) / H); k.popped = 0.0001; k.free = true; heard("pop", x, z);
    k.scrap.forEach((s, i) => { const a = i * 1.26 + x * 7, u = 1.2 + ((i * 0.618) % 1) * 1.8; Object.assign(s, { x: x + Math.cos(a) * k.r * 0.6, y: y + Math.sin(a * 2.1) * k.r * 0.6, z: z + Math.sin(a) * k.r * 0.6, vx: clamp(v[0], -9, 9) * 0.5 + Math.cos(a) * u, vy: Math.sin(a * 2.1) * u + 0.4, vz: clamp(v[2], -9, 9) * 0.5 + Math.sin(a) * u, a }); });
  };
  let left = 0, time = 0, fast = 0; const wind = new V(), low = new V(), body = new V(), side = new V();
  const step = (ends: Vec[], height: (x: number, z: number) => number) => {
    time += H; wind.set(0.35 + 0.25 * Math.sin(time * 0.9), 0.05 * Math.sin(time * 1.7), -0.2 + 0.25 * Math.cos(time * 0.7));
    for (let n = 0; n < MOST; n++) {
      const k = kites[n]; if (!k.on) continue; const { p, o } = k, e = (N - 1) * 3, live = !k.popped, seg = (k.long * (1 + (k.free ? 0 : 0.7) * Math.exp(-k.life * 3.6))) / (N - 1); k.life += H;
      for (let i = k.free ? 0 : 1; i < N; i++) {
        const j = i * 3, end = i === N - 1 && live; let vx = (p[j] - o[j]) / H, vy = (p[j + 1] - o[j + 1]) / H, vz = (p[j + 2] - o[j + 2]) / H;
        // Air: a string is light and lies in the wind, a balloon pulls upwards until the wind presses it down. The real thing would trail flat at walking pace; it is let off a good part of that.
        const ax = wind.x - vx, ay = wind.y - vy, az = wind.z - vz, a = Math.hypot(ax, ay, az), g = end ? 0.42 + a * 0.068 : 0.9 + a * 0.2, f = 1 - Math.exp(-g * H), gust = end ? 1 : 0; vx += ax * f; vy += ay * f; vz += az * f;
        if (end && !k.free) { const e = pull[k.tie], u = 1 - Math.exp(-3.4 * H); vx += (e.x - vx) * u; vy += (e.y - vy) * u; vz += (e.z - vz) * u; vy *= 1 - 7 * H; }
        vy += (end ? (k.free ? 2.4 : 11) : -2.2) * H;
        if (gust && a > 1.5) { const w = time * (7.5 + n * 0.37) + n * 2.1, s = Math.min(9, a) * 0.42 * H; vx += Math.sin(w) * s * 1.5; vy += Math.sin(w * 0.77 + 1) * s; vz += Math.cos(w * 1.13) * s * 0.7; }
        o[j] = p[j]; o[j + 1] = p[j + 1]; o[j + 2] = p[j + 2]; p[j] += vx * H; p[j + 1] += vy * H; p[j + 2] += vz * H;
      }
      if (k.caught > 0 && live) { p[e] = low.x = k.scrap[0].x; p[e + 1] = k.scrap[0].y; p[e + 2] = k.scrap[0].z; }
      const T0 = ends[k.tie];
      for (let c = 0; c < 9; c++) {
        if (!k.free) { p[0] = T0.x; p[1] = T0.y; p[2] = T0.z; }
        for (let i = 1; i < N; i++) { const a = (i - 1) * 3, b = i * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1e-6; if (l <= seg) continue; const wa = i === 1 && !k.free ? 0 : 1, wb = i === N - 1 && live ? (k.caught > 0 ? 0 : 0.14) : 1, u = ((l - seg) / l) / (wa + wb || 1); p[a] += dx * u * wa; p[a + 1] += dy * u * wa; p[a + 2] += dz * u * wa; p[b] -= dx * u * wb; p[b + 1] -= dy * u * wb; p[b + 2] -= dz * u * wb; }
      }
      for (let i = 1; i < N; i++) { const y = height(p[i * 3], p[i * 3 + 2]) + 0.01; if (p[i * 3 + 1] < y) p[i * 3 + 1] = y; }
      if (!live) continue;
      // ---- balloons push each other apart, and lie against his head and shoulders without going in
      const cx = p[e], cy = p[e + 1] + k.r * 1.2, cz = p[e + 2];
      for (let b = 0; b < n; b++) { const w = kites[b]; if (!w.on || w.popped) continue; const x = cx - w.p[e], y = cy - w.p[e + 1] - w.r * 1.2, z = cz - w.p[e + 2], l = Math.hypot(x, y, z) || 1e-5, need = (k.r + w.r) * 0.97; if (l < need) { const u = ((need - l) / l) * 0.42; p[e] += x * u; p[e + 1] += y * u; p[e + 2] += z * u; w.p[e] -= x * u; w.p[e + 1] -= y * u; w.p[e + 2] -= z * u; } }
      if (!k.free) for (const [c, r] of [[body, 0.2], [low, 0.27]] as const) { side.set(cx - c.x, cy - c.y, cz - c.z); const l = side.length(); if (l < r + k.r && l > 0) { const u = ((r + k.r - l) / l) * 0.5; p[e] += side.x * u; p[e + 1] += side.y * u; p[e + 2] += side.z * u; } }
      // ---- hard things: a lamp post pops it when it comes fast, else it bobs round it; twigs hold it for a moment first
      const over = cy - height(cx, cz), v = Math.hypot(p[e] - o[e], p[e + 2] - o[e + 2]) / H;
      for (const s of SOLID) { const dx = Math.abs(cx - s[0]) - s[2], dz = Math.abs(cz - s[1]) - s[3]; if (dx > k.r || dz > k.r || over > (s[3] > 2 && s[2] > 0.6 ? 3.7 : s[4] + (s[4] === 3 ? 0.75 : 0))) continue; const l = Math.hypot(Math.max(0, dx), Math.max(0, dz)); if (l >= k.r) continue; if ((s[2] < 0.3 && s[3] < 0.3 ? v : dx > dz ? Math.abs(p[e] - o[e]) / H : Math.abs(p[e + 2] - o[e + 2]) / H) > 3.2 && k.life > 0.4 && l < k.r * (s[2] < 0.3 ? 0.6 : 0.95)) { pop(k); break; } const u = k.r - l; if (dx > dz) p[e] += Math.sign(cx - s[0]) * u; else p[e + 2] += Math.sign(cz - s[1]) * u; }
      if (k.popped) continue;
      if (k.caught > 0) { k.caught -= H; const l = Math.hypot(p[e] - T0.x, p[e + 1] - T0.y, p[e + 2] - T0.z); if (!k.free && l > k.long * 1.06) { if ((n * 7 + Math.floor(time)) % 3) { k.free = true; k.life = 0; } else pop(k); } else if (k.caught <= 0) k.fast = 2; }
      else if (k.fast > 0) k.fast -= H;
      else for (const g of GROVES) { const tall = 3.35 * g[3], r = 1.02 * g[3], l = Math.hypot(cx - g[0], (over - tall) * 1.1, cz - g[1]); if (l < r + k.r * 0.4) { k.fast = 1.2; heard("rub", cx, cz); if ((n + Math.floor(time * 3)) % 4 === 0) { k.caught = 1.6; Object.assign(k.scrap[0], { x: p[e], y: p[e + 1], z: p[e + 2] }); } break; } }
      if (k.free && k.life > 0.5) { const y = pennants(cx, cz); if (!k.caught && Math.abs(cy + k.r - y) < 0.12) { if (n % 2) pop(k); else { k.caught = 40; Object.assign(k.scrap[0], { x: p[e], y: p[e + 1], z: p[e + 2] }); } } }
    }
  };
  let shown = 0;
  return {
    group, stock, TIE, kites,
    get count() { let n = 0; for (const k of kites) if (k.on && !k.free) n++; return n; },
    /** what the cart still has */
    get full() { return stock.reduce((n, s) => n + (s.gone ? 0 : 1), 0); },
    /** a point on the strings of balloon i, `u` of the way up from the cart */
    along(i: number, u: number, to: T.Vector3) { return to.copy(TIE).lerp(stock[i].knot, u); },
    /** Takes balloon i off the cart; its string now hangs from ends[tie]. */
    take(i: number, tie: number, from: T.Vector3) {
      const k = kites.find((x) => !x.on), s = stock[i]; if (!k || s.gone) return false; s.gone = true; air.setMatrixAt(i, none); air.instanceMatrix.needsUpdate = true; show();
      Object.assign(k, { on: true, free: false, life: 0, r: s.r, tie, caught: 0, popped: 0, fast: 0 }); k.long = clamp(from.distanceTo(s.knot), 1.25, 2.05); k.c.copy(s.c);
      for (let p = 0; p < N; p++) { at.copy(from).lerp(s.knot, p / (N - 1)); k.p.set([at.x, at.y, at.z], p * 3); k.o.set([at.x, at.y, at.z], p * 3); } k.look.setFromUnitVectors(up, d.copy(s.p).sub(s.knot).normalize()); return true;
    },
    tieTo(tie: number) { for (const k of kites) if (k.on && !k.free && k.tie !== tie) k.tie = tie; },
    release() { for (const k of kites) if (k.on && !k.free) { k.free = true; k.life = 0; } },
    pop: (n: number) => { for (const k of kites) if (n > 0 && k.on && !k.free) { pop(k); n--; } },
    /** the cart has its bunch again (it was stood up, or nobody has looked for a while) */
    refill(all = true) { let any = false; for (const s of stock) if (s.gone) { any = true; s.gone = false; if (all) air.setMatrixAt(s.i, s.home); } if (any) { air.instanceMatrix.needsUpdate = true; show(); } },
    /** the cart was knocked over and havoc has let the whole bunch fly: what he already has is not among it */
    strip() { for (const s of stock) if (s.gone) air.setMatrixAt(s.i, none); },
    update(dt: number, ends: Vec[], head: T.Vector3, chest: T.Vector3, height: (x: number, z: number) => number) {
      let any = 0; for (const k of kites) if (k.on) any++; skins.visible = rope.visible = any > 0; if (!any) return;
      body.copy(head); low.copy(chest); left = Math.min(left + dt, 0.1); fast = left;
      // the ends move evenly through the small steps, or strings would jerk at speed
      const steps = Math.floor(left / H); if (steps) ends.forEach((e, j) => { pull[j].copy(e).sub(was[j]).divideScalar(steps * H); if (pull[j].length() > 14) pull[j].setLength(pull[j].length() > 200 ? 0 : 14); }); for (let i = 0; i < steps; i++) { ends.forEach((e, j) => mid[j].copy(was[j].distanceTo(e) > 3 ? e : was[j]).lerp(e, (i + 1) / steps)); step(mid, height); left -= H; } if (steps) ends.forEach((e, j) => was[j].copy(e)); void fast;
      let n = 0, s = 0; const e = (N - 1) * 3;
      for (const k of kites) {
        if (!k.on) continue; const { p } = k; if (!k.popped) {
          const j = e - 3; d.set(p[e] - p[j], p[e + 1] - p[j + 1], p[e + 2] - p[j + 2]).normalize(); if (k.free) d.lerp(up, 0.7).normalize(); q.setFromUnitVectors(up, d); k.look.slerp(q, 1 - Math.exp(-dt * 14)); at.set(0, 1.24 * k.r, 0).applyQuaternion(k.look); at.x += p[e]; at.y += p[e + 1]; at.z += p[e + 2];
          const v = clamp(Math.hypot(p[e] - k.o[e], p[e + 1] - k.o[e + 1], p[e + 2] - k.o[e + 2]) / H, 0, 9), squash = 1 + 0.004 * v * Math.sin(time * 17 + s * 2); skins.setMatrixAt(n, m.compose(at, k.look, size.set(k.r / Math.sqrt(squash), k.r * squash, k.r / Math.sqrt(squash)))); skins.setColorAt(n++, k.c); if (k.free && (at.y > 34 || k.life > 45)) k.on = false;
        } else { k.popped += dt; for (const c of k.scrap) { c.vy -= 9.8 * dt; const f = Math.exp(-dt * 2.6); c.vx *= f; c.vy *= f; c.vz *= f; c.x += c.vx * dt; c.y = Math.max(height(c.x, c.z) + 0.006, c.y + c.vy * dt); c.z += c.vz * dt; const fade = clamp((3 - k.popped) * 2, 0, 1), flat = c.y < height(c.x, c.z) + 0.01; q.setFromAxisAngle(size.set(Math.cos(c.a), flat ? 0 : 0.4, Math.sin(c.a)).normalize(), flat ? 0 : c.a + k.popped * 13); skins.setMatrixAt(n, m.compose(at.set(c.x, c.y, c.z), q, size.set(0.045 * fade, 0.004, 0.024 * fade))); skins.setColorAt(n++, k.c); } if (k.popped > 3) k.on = false; }
        for (let i = 0; i < N - 1; i++) line.set(p.subarray(i * 3, i * 3 + 6), s++ * 6);
      }
      skins.count = n; skins.instanceMatrix.needsUpdate = true; skins.instanceColor!.needsUpdate = true; rope.geometry.setDrawRange(0, s * 2); rope.geometry.attributes.position.needsUpdate = true; shown = n; void shown;
    },
    reset() { for (const k of kites) k.on = false; skins.visible = rope.visible = false; this.refill(); },
  };
};
const mid = [new V(), new V()], pull = [new V(), new V()], was = [new V(), new V()];
export type Balloons = ReturnType<typeof balloons>;
