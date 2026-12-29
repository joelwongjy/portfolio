import * as T from "three";

export type N3 = [number, number, number];
export type Tint = [number, number, number];
export type Spray = { at: N3; dir: N3; out: N3; size: number; cell: number; tint: Tint; rank: number; ao?: number; flex?: number; shine?: number; soft?: number; lie?: boolean; quarter?: number; hang?: boolean; wide?: number; bend?: number; mid?: boolean };
/** `far` is the same plant for when it stands a long way off: its first leaves as they are, on wood of far fewer sides */
export type Shape = { geometry: T.BufferGeometry; ranks: Float32Array; far?: { geometry: T.BufferGeometry; ranks: Float32Array } };

export const GROVE = 16, BARK = 32, REACH = 8, FINE = 50, FEW = 0.14;
export const hex = (s: string): Tint => { const c = new T.Color(s); return [c.r, c.g, c.b]; };
export const vary = (c: Tint, r: () => number, a = 0.18): Tint => { const k = 1 + (r() - 0.5) * 2 * a, w = (r() - 0.5) * a * 0.7; return [c[0] * k * (1 + w), c[1] * k, c[2] * k * (1 - w)]; };
const unit = (x: number, y: number, z: number): N3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

/** one length of wood: where its points sit in the arrays, how many round, and the line of its heart (x, y, z, radius …) */
export type Limb = { at: number; round: number; line: number[] };
// Where two limbs meet, both skins are eased onto one shared surface (a smooth union), so a fork is one piece of wood and not two pipes pushed together.
export const weld = (p: number[], n: number[], limbs: Limb[], rows = 1) => {
  const boxes = limbs.map(({ line }) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < line.length; i += 4) for (let q = 0; q < 3; q++) { b[q] = Math.min(b[q], line[i + q] - line[i + 3] * 2); b[q + 3] = Math.max(b[q + 3], line[i + q] + line[i + 3] * 2); } return b; });
  for (const [a, own] of limbs.entries()) {
    const near = limbs.filter((_, b) => b !== a && [0, 1, 2].every((q) => boxes[a][q] < boxes[b][q + 3] && boxes[b][q] < boxes[a][q + 3])), order = new Map(near.map((l) => [l, limbs.indexOf(l)]));
    if (!near.length) continue;
    const was = p.slice(own.at * 3, (own.at + (own.line.length / 4) * own.round * rows) * 3), wasN = n.slice(own.at * 3, own.at * 3 + was.length);
    for (let i = 0; i < was.length; i += 3) {
      const thick = own.line[Math.floor(i / 3 / own.round / rows) * 4 + 3];
      let x = was[i], y = was[i + 1], z = was[i + 2], nx = wasN[i], ny = wasN[i + 1], nz = wasN[i + 2], moved = false;
      for (const other of near) {
        const { line } = other; let d = 1e9, gx = 0, gy = 0, gz = 0, r = 0;
        for (let q = 0; q + 7 < line.length; q += 4) {
          const ax = line[q], ay = line[q + 1], az = line[q + 2], bx = line[q + 4] - ax, by = line[q + 5] - ay, bz = line[q + 6] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz || 1))), ex = x - ax - bx * t, ey = y - ay - by * t, ez = z - az - bz * t, l = Math.hypot(ex, ey, ez), w = line[q + 3] + (line[q + 7] - line[q + 3]) * t;
          if (l - w < d) { d = l - w; r = w; gx = ex / (l || 1); gy = ey / (l || 1); gz = ez / (l || 1); }
        }
        const k = Math.min(0.32, 1.1 * Math.min(r, thick)); if (Math.abs(d) >= k) continue;
        const h = 0.5 + (0.5 * d) / k, f = (1 - h) * d - k * h * (1 - h), sx = nx * h + gx * (1 - h), sy = ny * h + gy * (1 - h), sz = nz * h + gz * (1 - h), l = Math.hypot(sx, sy, sz); if (l < 0.2) continue;
        const go = Math.min(k, -f / l) - (d < 0 || (d < k * 0.4 && order.get(other)! < a) ? Math.min(0.006, k * 0.05) : 0);     // of two skins in one place, one lies a hair under
        nx = sx / l; ny = sy / l; nz = sz / l; x += nx * go; y += ny * go; z += nz * go; moved = true;
      }
      if (moved) { const j = own.at * 3 + i; p[j] = x; p[j + 1] = y; p[j + 2] = z; n[j] = nx; n[j + 1] = ny; n[j + 2] = nz; }
    }
  }
};

export class Weave {
  limbs: Limb[] = [];
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; k: number[] = []; o: number[] = [];
  faces: { rank: number; i: number[]; wood?: boolean }[] = [];
  private logs: [number[], number, Tint, number, number, number][] = [];
  constructor(public r: () => number) {}
  get count() { return this.p.length / 3; }

  point(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, t: Tint, ao: number, flex: number, phase: number, shine: number, rx: number, ry: number, rz: number, rank: number) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(t[0], t[1], t[2]); this.k.push(ao, flex, phase, shine); this.o.push(x - rx, y - ry, z - rz, rank);
    return this.p.length / 3 - 1;
  }

  spray(s: Spray) {
    const { r } = this, [dx, dy, dz] = unit(...s.dir), [ox, oy, oz] = s.out, j = s.lie ? 0.25 : 1.4;
    let fx = ox + (r() - 0.5) * j, fy = oy + (r() - 0.5) * j, fz = oz + (r() - 0.5) * j;
    const along = fx * dx + fy * dy + fz * dz;
    [fx, fy, fz] = unit(fx - dx * along, fy - dy * along, fz - dz * along);
    const sx = dy * fz - dz * fy, sy = dz * fx - dx * fz, sz = dx * fy - dy * fx;
    const size = s.size, wide = size * (s.wide ?? 1), soft = s.soft ?? 0.45, bend = (s.bend ?? 0.2) * size, own = s.cell >= GROVE, cell = own ? s.cell - GROVE : s.cell;
    const span = s.quarter === undefined ? 0.25 : 0.125, cx = (cell % 4) * 0.25 + ((s.quarter ?? 0) % 2) * span, cy = Math.floor(cell / 4) * 0.25 + ((s.quarter ?? 0) >> 1) * span, pad = own ? 0.0025 : 0.004, flip = r() < 0.5, phase = r(), flex = s.flex ?? 0.5;
    const back = s.mid ? 0.5 : 0, [ax, ay, az] = s.at, mx = ax + dx * size * (0.5 - back), my = ay + dy * size * (0.5 - back), mz = az + dz * size * (0.5 - back), id: number[] = [];
    for (let q = 0; q < 4; q++) {
      const a = q & 1, b = q >> 1, x = (a - 0.5) * wide, y = (b - back) * size, sag = b * bend, [nx, ny, nz] = unit((fx + sx * (a - 0.5) * 0.7 + dx * (b - 0.5) * 0.4) * (1 - soft) + ox * soft, (fy + sy * (a - 0.5) * 0.7 + dy * (b - 0.5) * 0.4) * (1 - soft) + oy * soft, (fz + sz * (a - 0.5) * 0.7 + dz * (b - 0.5) * 0.4) * (1 - soft) + oz * soft);
      const u = cx + pad + (flip ? 1 - a : a) * (span - pad * 2), v = 1 - (cy + pad + (s.hang ? b : 1 - b) * (span - pad * 2));
      id.push(this.point(ax + dx * y + sx * x - fx * sag, ay + dy * y + sy * x - fy * sag, az + dz * y + sz * x - fz * sag, nx, ny, nz, u + (own ? 1 : 0), v, s.tint, s.ao ?? 1, flex * (0.35 + 0.65 * b), phase, s.shine ?? 0.5, mx, my, mz, s.rank));
    }
    this.faces.push({ rank: s.rank, i: [id[0], id[1], id[3], id[0], id[3], id[2]] });
  }

  /** `flare` makes a trunk of it: ribs that run up from the roots and fade; `joint` lets it grow together with the limbs it touches */
  tube(line: number[], sides: number, tint: Tint, rank: number, flex = 0, ao = 1, o: { flare?: number; joint?: boolean } = {}) {
    const n = line.length / 4, spin = this.r() * 7, turns = Math.max(1, Math.round(line[3] * (o.flare ? 5 : 9))), ribs = o.flare ? [4 + Math.floor(this.r() * 3), this.r() * 6.28, this.r() * 6.28] : [];
    let sx = 1, sy = 0, sz = 0.01, long = this.r() * 5, last: number[] = [];
    if (rank < FEW) this.logs.push([line, sides, tint, rank, flex, ao]);
    if (o.joint) this.limbs.push({ at: this.count, round: sides + 1, line });
    for (let j = 0; j < n; j++) {
      const a = Math.max(0, j - 1) * 4, b = Math.min(n - 1, j + 1) * 4, q = j * 4, [dx, dy, dz] = unit(line[b] - line[a], line[b + 1] - line[a + 1], line[b + 2] - line[a + 2]);
      let d = sx * dx + sy * dy + sz * dz;
      [sx, sy, sz] = unit(sx - dx * d, sy - dy * d, sz - dz * d);
      const tx = dy * sz - dz * sy, ty = dz * sx - dx * sz, tz = dx * sy - dy * sx, rad = line[q + 3], slope = (line[b + 3] - line[a + 3]) / (Math.hypot(line[b] - line[a], line[b + 1] - line[a + 1], line[b + 2] - line[a + 2]) || 1);
      if (j) long += Math.hypot(line[q] - line[q - 4], line[q + 1] - line[q - 3], line[q + 2] - line[q - 2]);
      const row: number[] = [], up = Math.max(0, line[q + 1] - line[1]), deep = o.flare ? o.flare * (0.05 + 0.3 * Math.exp(-up * 2.6)) : 0;
      for (let s = 0; s <= sides; s++) {
        const t = (s / sides) * Math.PI * 2, wave = ribs[0] * t + ribs[1] + up * 0.35, two = 2 * t + ribs[2], fat = deep ? 1 + deep * (0.75 * Math.cos(wave) + 0.35 * Math.cos(two)) : 1, tilt = deep ? (deep * (0.75 * ribs[0] * Math.sin(wave) + 0.7 * Math.sin(two))) / fat : 0;
        const c = Math.cos(t), w = Math.sin(t), nx = sx * c + tx * w, ny = sy * c + ty * w, nz = sz * c + tz * w, ex = tx * c - sx * w, ey = ty * c - sy * w, ez = tz * c - sz * w, m = unit(nx + ex * tilt - dx * slope, ny + ey * tilt - dy * slope, nz + ez * tilt - dz * slope);
        row.push(this.point(line[q] + nx * rad * fat, line[q + 1] + ny * rad * fat, line[q + 2] + nz * rad * fat, ...m, 2.001 + (((s / sides) * turns + spin) % 50), long * 0.8, tint, ao * (o.flare ? 0.55 + 0.45 * Math.min(1, up * 2.2) - 0.3 * deep * (1 - Math.cos(wave)) : 1), flex * (j / Math.max(1, n - 1)), 0.5, 0.1, line[q], line[q + 1], line[q + 2], rank));
      }
      if (j) for (let s = 0; s < sides; s++) this.faces.push({ rank, wood: true, i: [last[s], row[s + 1], last[s + 1], last[s], row[s], row[s + 1]] });
      last = row;
    }
  }

  /** the body of a clipped plant under its outer leaves: a soft, dented skin that is itself painted with leaves `leaf` metres long */
  hull(nu: number, nv: number, tint: Tint, leaf: number, at: (u: number, v: number) => { p: N3; n: N3; ao: number }) {
    const id: number[][] = [];
    for (let j = 0; j <= nv; j++) { id.push([]); for (let i = 0; i <= nu; i++) { const q = at(i / nu, j / nv); id[j].push(this.point(...q.p, ...unit(...q.n), 90, 1 / leaf, vary(tint, this.r, 0.08), q.ao, 0, 0, 0.5, ...q.p, 0)); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) this.faces.push({ rank: 0, i: [id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j][i], id[j + 1][i + 1], id[j + 1][i]] });
  }

  knit() {
    const was = this.p.slice(); weld(this.p, this.n, this.limbs);
    for (const l of this.limbs) for (let i = l.at * 3, e = i + (l.line.length / 4) * l.round * 3; i < e; i++) { const v = Math.floor(i / 3), q = i % 3; this.o[v * 4 + q] += this.p[i] - was[i]; }
    this.limbs = [];
  }

  private afar(): Shape | undefined {
    const wood = this.faces.reduce((n, f) => n + (f.wood ? 1 : 0), 0); if (wood < 300) return undefined;
    const w = new Weave(() => 0.37), to = new Map<number, number>();
    for (const [line, sides, tint, rank, flex, ao] of this.logs) {
      const n = line.length / 4, few: number[] = [], step = Math.max(1, Math.round(n / Math.max(2, Math.min(8, n * 0.36)))); for (let j = 0; j < n - 1; j += step) few.push(...line.slice(j * 4, j * 4 + 4)); few.push(...line.slice(-4));
      w.tube(few, Math.max(3, Math.round(sides * 0.42)), tint, rank, flex, ao * 0.95);
    }
    const move = (v: number) => { let q = to.get(v); if (q === undefined) { q = w.count; to.set(v, q); for (const [a, by] of [[0, 3], [1, 3], [2, 2], [3, 3], [4, 4], [5, 4]]) { const [src, dst] = [[this.p, w.p], [this.n, w.n], [this.u, w.u], [this.c, w.c], [this.k, w.k], [this.o, w.o]][a]; for (let i = 0; i < by; i++) dst.push(src[v * by + i]); } } return q; };
    for (const f of this.faces) if (!f.wood && f.rank < FEW) w.faces.push({ rank: f.rank, i: f.i.map(move) });
    w.logs = []; w.limbs = [];
    return w.build(true);
  }

  build(lone = false): Shape {
    if (this.limbs.length > 1) this.knit();
    const far = lone ? undefined : this.afar();
    this.faces.sort((a, b) => a.rank - b.rank);
    const g = new T.BufferGeometry(), n = this.count, index = new Uint32Array(this.faces.length * 6), ranks = new Float32Array(this.faces.length);
    this.faces.forEach((f, j) => { index.set(f.i, j * 6); ranks[j] = f.rank; });
    const bytes = (v: number[], by: number) => { const o = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let q = 0; q < by; q++) o[i * 4 + q] = Math.max(-127, Math.min(127, Math.round(v[i * by + q] * 127))); return o; };
    const paint = new Uint8Array(n * 4), kind = new Uint8Array(n * 4), root = new Int16Array(n * 4);
    for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) {
      paint[i * 4 + q] = q === 3 ? 255 : Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, this.c[i * 3 + q]) / 2) * 255)));
      kind[i * 4 + q] = Math.max(0, Math.min(255, Math.round(this.k[i * 4 + q] * 255)));
      root[i * 4 + q] = Math.round(Math.max(-1, Math.min(1, q === 3 ? this.o[i * 4 + 3] : this.o[i * 4 + q] / REACH)) * 32767);
    }
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute("normal", new T.BufferAttribute(bytes(this.n, 3), 4, true));
    g.setAttribute("uv", new T.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute("paint", new T.BufferAttribute(paint, 4, true));
    g.setAttribute("kind", new T.BufferAttribute(kind, 4, true));
    g.setAttribute("root", new T.BufferAttribute(root, 4, true));
    g.setIndex(new T.BufferAttribute(index, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    this.p = this.n = this.u = this.c = this.k = this.o = []; this.faces = []; this.logs = [];
    return { geometry: g, ranks, far };
  }
}

const eye = new T.Vector3(), M = new T.Matrix4(), sides = new T.Frustum(), P = new Float64Array(24);
export type Plant = { shape: number; x: number; y: number; z: number; yaw: number; size: number; tint: Tint; near: number; tilt?: number };
type Inner = { _multiDrawCounts: Int32Array; _multiDrawCount: number; _multiDrawStarts: Int32Array; _multiDrawBytesPerElement: number; _indirectTexture: T.DataTexture; _instanceInfo: { geometryIndex: number }[]; _geometryInfo: { start: number }[] };

export class Thicket extends T.BatchedMesh {
  spots: { x: number; y: number; z: number; near: number; cast: boolean; ranks: Float32Array; far?: Float32Array }[] = [];
  private least: { value: number; full: number } | undefined; private farStart: Int32Array | null = null; private farIds: (number | undefined)[] = [];
  drawn = 0; seen = 0; mirrored = 0;
  constructor(shapes: Shape[], plants: Plant[], material: T.Material, public depth: T.Material, public full: { value: number }, private want: { value: number }, private gaze: T.Camera, public shade: { value: number }, private dense: number) {
    super(plants.length, shapes.reduce((n, s) => n + s.geometry.attributes.position.count + (s.far?.geometry.attributes.position.count ?? 0), 0), shapes.reduce((n, s) => n + s.geometry.index!.count + (s.far?.geometry.index!.count ?? 0), 0), material);
    this.least = material.userData.least;
    const ids = shapes.map((s) => { const id = this.addGeometry(s.geometry); s.geometry.dispose(); return id; }), afar = shapes.map((s) => { if (!s.far) return undefined; const id = this.addGeometry(s.far.geometry); s.far.geometry.dispose(); return id; }), up = new T.Vector3(0, 1, 0), lean = new T.Vector3(1, 0, 0), q = new T.Quaternion(), w = new T.Quaternion();
    for (const p of plants) {
      const i = this.addInstance(ids[p.shape]);
      this.setMatrixAt(i, M.compose(new T.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(up, p.yaw).multiply(w.setFromAxisAngle(lean, p.tilt ?? 0)), new T.Vector3(p.size, p.size, p.size)));
      this.setColorAt(i, new T.Vector4(...p.tint, Math.abs(p.near)));
      this.spots[i] = { x: p.x, y: p.y, z: p.z, near: Math.abs(p.near), cast: p.near > 0, ranks: shapes[p.shape].ranks, far: shapes[p.shape].far?.ranks }; this.farIds[i] = afar[p.shape];
    }
    this.customDepthMaterial = depth;
    this.castShadow = this.receiveShadow = true;
    this.sortObjects = true;
    this.computeBoundingSphere();
    this.computeBoundingBox();
  }
  // Which trees the camera sees and how many of each one's leaves: worked out in one go over plain numbers, once per camera. Trees never move.
  private balls: Float32Array | null = null;
  private starts!: Int32Array; private keys!: Float64Array; private room!: Int32Array; private from!: Int32Array;
  private lay() {
    const me = this as unknown as Inner, n = this.spots.length, ball = new T.Sphere(), at = new T.Matrix4();
    this.updateWorldMatrix(true, false);
    this.balls = new Float32Array(n * 4); this.starts = new Int32Array(n); this.keys = new Float64Array(n); this.room = new Int32Array(n); this.farStart = new Int32Array(n); this.from = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const id = me._instanceInfo[i].geometryIndex;
      this.getMatrixAt(i, at); this.getBoundingSphereAt(id, ball)!.applyMatrix4(at.premultiply(this.matrixWorld));
      this.balls.set([ball.center.x, ball.center.y, ball.center.z, ball.radius], i * 4);
      this.starts[i] = me._geometryInfo[id].start; const f = this.farIds[i]; if (f !== undefined) this.farStart[i] = me._geometryInfo[f].start;
    }
  }
  private pick(camera: T.Camera, geometry: T.BufferGeometry, fixed: number) {
    if (!this.balls) this.lay();
    const me = this as unknown as Inner, seat = me._indirectTexture.image.data as unknown as Uint32Array, balls = this.balls!, { keys, room, starts, spots, from } = this, wide = geometry.index!.array.BYTES_PER_ELEMENT;
    sides.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    const e = camera.matrixWorld.elements, full = this.full.value, least = this.least?.value ?? 0;
    sides.planes.forEach((q, i) => { P[i * 4] = q.normal.x; P[i * 4 + 1] = q.normal.y; P[i * 4 + 2] = q.normal.z; P[i * 4 + 3] = q.constant; });
    let n = 0, all = 0;
    next: for (let i = 0, j = 0; i < spots.length; i++, j += 4) {
      const s = spots[i];
      if (fixed && !s.cast) continue;
      const x = balls[j], y = balls[j + 1], z = balls[j + 2], r = -balls[j + 3];
      for (let q = 0; q < 24; q += 4) if (P[q] * x + P[q + 1] * y + P[q + 2] * z + P[q + 3] < r) continue next;
      const far = (s.x - eye.x) ** 2 + (s.y - eye.y) ** 2 + (s.z - eye.z) ** 2, k = fixed || Math.max(Math.min(1, (s.near * s.near) / Math.max(0.01, far)) * full, least * Math.min(1, 6400 / Math.max(1, far)));
      const off = !fixed && s.far !== undefined && k < FEW * 0.95 && far > 900, ranks = off ? s.far! : s.ranks; from[i] = off ? this.farStart![i] : starts[i];
      let a = 0, b = ranks.length;
      while (a < b) { const m = (a + b) >> 1; if (ranks[m] < k) a = m + 1; else b = m; }
      if (!a) continue;
      room[i] = a * 6; all += a * 2;
      // nearest first, so what is hidden costs little; the number of the tree rides along in the low digits
      keys[n++] = fixed ? i : Math.round(Math.max(0, 4096 - (e[8] * (x - e[12]) + e[9] * (y - e[13]) + e[10] * (z - e[14]))) * 16) * 65536 + i;
    }
    if (!fixed) keys.subarray(0, n).sort();
    for (let j = 0; j < n; j++) { const i = keys[j] % 65536; seat[j] = i; me._multiDrawStarts[j] = from[i] * wide; me._multiDrawCounts[j] = room[i]; }
    me._multiDrawCount = n; me._multiDrawBytesPerElement = wide; me._indirectTexture.needsUpdate = true;
    this.drawn = all;
  }
  override onBeforeRender = (_: T.WebGLRenderer, __: T.Scene, camera: T.Camera, geometry: T.BufferGeometry) => {
    eye.setFromMatrixPosition(camera.matrixWorld);
    const main = camera === this.gaze;
    this.full.value = main ? this.want.value : this.want.value * 0.35; if (this.least) this.least.value = this.least.full * (main ? 1 : 0.35);
    this.pick(camera, geometry, 0);
    if (main) this.seen = this.drawn; else this.mirrored += this.drawn;
  };
  override onBeforeShadow = (_: T.WebGLRenderer, __: T.Object3D, ___: T.Camera, camera: T.Camera, geometry: T.BufferGeometry) => {
    const box = camera as T.OrthographicCamera, wide = box.right - box.left;
    this.shade.value = this.dense * Math.min(1, Math.max(0.2, (FINE / wide) ** 2));
    this.pick(camera, geometry, this.shade.value);
  };
}
