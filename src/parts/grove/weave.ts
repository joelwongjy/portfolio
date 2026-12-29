import * as T from "three";

export type N3 = [number, number, number];
export type Tint = [number, number, number];
export type Spray = { at: N3; dir: N3; out: N3; size: number; cell: number; tint: Tint; rank: number; ao?: number; flex?: number; shine?: number; soft?: number; lie?: boolean; quarter?: number; hang?: boolean; wide?: number; bend?: number; mid?: boolean };
export type Shape = { geometry: T.BufferGeometry; ranks: Float32Array };

export const GROVE = 16, BARK = 32, BOUGH = 64, REACH = 8, FINE = 50;
export const hex = (s: string): Tint => { const c = new T.Color(s); return [c.r, c.g, c.b]; };
export const vary = (c: Tint, r: () => number, a = 0.18): Tint => { const k = 1 + (r() - 0.5) * 2 * a, w = (r() - 0.5) * a * 0.7; return [c[0] * k * (1 + w), c[1] * k, c[2] * k * (1 - w)]; };
const unit = (x: number, y: number, z: number): N3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

export class Weave {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; k: number[] = []; o: number[] = [];
  faces: { rank: number; i: number[] }[] = [];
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
    const size = s.size, wide = size * (s.wide ?? 1), soft = s.soft ?? 0.45, bend = (s.bend ?? 0.2) * size, bough = s.cell >= BOUGH, own = !bough && s.cell >= GROVE, cell = bough ? s.cell - BOUGH : own ? s.cell - GROVE : s.cell;
    const cols = bough ? 2 : 4, span = (s.quarter === undefined ? 1 : 0.5) / cols, cx = (cell % cols) / cols + ((s.quarter ?? 0) % 2) * span, cy = Math.floor(cell / cols) / cols + ((s.quarter ?? 0) >> 1) * span, pad = own ? 0.0025 : 0.004, flip = r() < 0.5, phase = r(), flex = s.flex ?? 0.5;
    const back = s.mid ? 0.5 : 0, [ax, ay, az] = s.at, mx = ax + dx * size * (0.5 - back), my = ay + dy * size * (0.5 - back), mz = az + dz * size * (0.5 - back), id: number[] = [];
    for (let q = 0; q < 4; q++) {
      const a = q & 1, b = q >> 1, x = (a - 0.5) * wide, y = (b - back) * size, sag = b * bend, [nx, ny, nz] = unit((fx + sx * (a - 0.5) * 0.7 + dx * (b - 0.5) * 0.4) * (1 - soft) + ox * soft, (fy + sy * (a - 0.5) * 0.7 + dy * (b - 0.5) * 0.4) * (1 - soft) + oy * soft, (fz + sz * (a - 0.5) * 0.7 + dz * (b - 0.5) * 0.4) * (1 - soft) + oz * soft);
      const u = cx + pad + (flip ? 1 - a : a) * (span - pad * 2), v = 1 - (cy + pad + (s.hang ? b : 1 - b) * (span - pad * 2));
      id.push(this.point(ax + dx * y + sx * x - fx * sag, ay + dy * y + sy * x - fy * sag, az + dz * y + sz * x - fz * sag, nx, ny, nz, u + (own ? 1 : bough ? -3 : 0), v, s.tint, s.ao ?? 1, flex * (0.35 + 0.65 * b), phase, s.shine ?? 0.5, mx, my, mz, s.rank));
    }
    this.faces.push({ rank: s.rank, i: [id[0], id[1], id[3], id[0], id[3], id[2]] });
  }

  tube(line: number[], sides: number, tint: Tint, rank: number, flex = 0, ao = 1) {
    const n = line.length / 4, spin = this.r() * 7;
    let sx = 1, sy = 0, sz = 0.01, long = this.r() * 5, last: number[] = [];
    for (let j = 0; j < n; j++) {
      const a = Math.max(0, j - 1) * 4, b = Math.min(n - 1, j + 1) * 4, q = j * 4, [dx, dy, dz] = unit(line[b] - line[a], line[b + 1] - line[a + 1], line[b + 2] - line[a + 2]);
      let d = sx * dx + sy * dy + sz * dz;
      [sx, sy, sz] = unit(sx - dx * d, sy - dy * d, sz - dz * d);
      const tx = dy * sz - dz * sy, ty = dz * sx - dx * sz, tz = dx * sy - dy * sx, rad = line[q + 3];
      if (j) long += Math.hypot(line[q] - line[q - 4], line[q + 1] - line[q - 3], line[q + 2] - line[q - 2]);
      const row: number[] = [];
      for (let s = 0; s <= sides; s++) {
        const t = (s / sides) * Math.PI * 2, c = Math.cos(t), w = Math.sin(t), nx = sx * c + tx * w, ny = sy * c + ty * w, nz = sz * c + tz * w;
        row.push(this.point(line[q] + nx * rad, line[q + 1] + ny * rad, line[q + 2] + nz * rad, nx, ny, nz, 2.001 + (((s / sides) * Math.max(1, Math.round(line[3] * 9)) + spin) % 50) , long * 0.8, tint, ao, flex * (j / Math.max(1, n - 1)), 0.5, 0.1, line[q], line[q + 1], line[q + 2], rank));
      }
      if (j) for (let s = 0; s < sides; s++) this.faces.push({ rank, i: [last[s], row[s + 1], last[s + 1], last[s], row[s], row[s + 1]] });
      last = row;
    }
  }

  slab(a: N3, b: N3, c: N3, d: N3, n: N3, tint: Tint, ao: number, leaf = 0) {
    const id = [a, b, c, d].map((p) => this.point(...p, ...n, leaf ? 90 : 40 + (p[0] + p[2]) * 0.6, leaf ? 1 / leaf : p[1] * 0.6, tint, ao, 0, 0, 0.1, ...p, 0));
    this.faces.push({ rank: 0, i: [id[0], id[1], id[2], id[0], id[2], id[3]] });
  }

  build(): Shape {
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
    this.p = this.n = this.u = this.c = this.k = this.o = []; this.faces = [];
    return { geometry: g, ranks };
  }
}

export type Plant = { shape: number; x: number; y: number; z: number; yaw: number; size: number; tint: Tint; near: number; tilt?: number };
type Inner = { _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _indirectTexture: T.DataTexture };
type Multi = { multiDrawElementsWEBGL(mode: number, counts: Int32Array, a: number, type: number, starts: Int32Array, b: number, n: number): void; multiDrawElementsInstancedWEBGL(mode: number, counts: Int32Array, a: number, type: number, starts: Int32Array, b: number, many: Int32Array, c: number, n: number): void };

const TIERS = 48, TOP = 1.4, M = new T.Matrix4(), eye = new T.Vector3(), ball = new T.Sphere(), sight = new T.Frustum();
const below = (ranks: Float32Array, k: number) => { let a = 0, b = ranks.length; while (a < b) { const m = (a + b) >> 1; if (ranks[m] < k) a = m + 1; else b = m; } return a; };
let crowd: Int32Array | null = null;
const taught = new WeakMap<T.WebGLRenderer, boolean>();
const teach = (renderer: T.WebGLRenderer) => {
  const known = taught.get(renderer);
  if (known !== undefined) return known;
  const multi = renderer.getContext().getExtension("WEBGL_multi_draw") as Multi | null;
  taught.set(renderer, Boolean(multi));
  if (!multi) return false;
  const draw = multi.multiDrawElementsWEBGL.bind(multi), many = multi.multiDrawElementsInstancedWEBGL.bind(multi);
  multi.multiDrawElementsWEBGL = (mode, counts, a, type, starts, b, n) => {
    if (!crowd) return draw(mode, counts, a, type, starts, b, n);
    many(mode, counts, a, type, starts, b, crowd, 0, n);
    for (let i = 0; i < n; i++) renderer.info.render.triangles += (counts[i] * (crowd[i] - 1)) / 3;
  };
  return true;
};

export class Thicket extends T.BatchedMesh {
  drawn = 0; seen = 0; mirrored = 0;
  private at: Float32Array; private kind: Uint16Array; private tiers: Int32Array; private from: Int32Array; private ranks: Float32Array[];
  private bin: Int32Array; private tally: Int32Array; private near: Float32Array; private many: Int32Array; private order: number[] = [];
  constructor(shapes: Shape[], plants: Plant[], material: T.Material, public depth: T.Material, public full: { value: number }, private want: { value: number }, private gaze: T.Camera, public shade: { value: number }, private dense: number) {
    super(plants.length, shapes.reduce((n, s) => n + s.geometry.attributes.position.count, 0), shapes.reduce((n, s) => n + s.geometry.index!.count, 0), material);
    const ids = shapes.map((s) => { const id = this.addGeometry(s.geometry); s.geometry.dispose(); return id; }), up = new T.Vector3(0, 1, 0), lean = new T.Vector3(1, 0, 0), q = new T.Quaternion(), w = new T.Quaternion(), n = plants.length, bins = shapes.length * TIERS;
    this.at = new Float32Array(n * 8); this.kind = new Uint16Array(n); this.ranks = shapes.map((s) => s.ranks);
    this.from = Int32Array.from(ids, (id) => this.getGeometryRangeAt(id)!.start);
    this.tiers = Int32Array.from({ length: bins }, (_, i) => { const r = shapes[Math.floor(i / TIERS)].ranks, t = i % TIERS; return t ? below(r, 2 ** (TOP - t / 3)) : r.length; });
    this.bin = new Int32Array(n); this.tally = new Int32Array(bins); this.near = new Float32Array(bins); this.many = new Int32Array(n);
    for (const p of plants) {
      const i = this.addInstance(ids[p.shape]), near = Math.abs(p.near);
      this.setMatrixAt(i, M.compose(new T.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(up, p.yaw).multiply(w.setFromAxisAngle(lean, p.tilt ?? 0)), new T.Vector3(p.size, p.size, p.size)));
      this.setColorAt(i, new T.Vector4(...p.tint, near));
      this.getBoundingSphereAt(ids[p.shape], ball)!.applyMatrix4(M);
      this.at.set([ball.center.x, ball.center.y, ball.center.z, ball.radius, p.x, p.y, p.z, p.near > 0 ? near : -near], i * 8);
      this.kind[i] = p.shape;
    }
    const me = this as unknown as Inner, wide = Math.ceil(Math.sqrt(n * 2));
    me._indirectTexture.dispose();
    me._indirectTexture = new T.DataTexture(new Uint32Array(wide * wide), wide, wide, T.RedIntegerFormat, T.UnsignedIntType);
    this.customDepthMaterial = depth;
    this.castShadow = this.receiveShadow = true;
    this.computeBoundingSphere();
    this.computeBoundingBox();
  }
  private sow(renderer: T.WebGLRenderer, camera: T.Camera, fixed: number) {
    const me = this as unknown as Inner, seat = me._indirectTexture.image.data as unknown as Uint32Array, { at, kind, bin, tally, near, tiers, many, order } = this, n = kind.length, planes = sight.planes, group = teach(renderer), full = this.full.value, wide = this.geometry.index!.array.BYTES_PER_ELEMENT;
    sight.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    eye.setFromMatrixPosition(camera.matrixWorld);
    tally.fill(0); near.fill(Infinity); order.length = 0;
    let drawn = 0;
    plant: for (let i = 0, o = 0; i < n; i++, o += 8) {
      bin[i] = -1;
      if (fixed && at[o + 7] < 0) continue;
      const x = at[o], y = at[o + 1], z = at[o + 2], r = -at[o + 3];
      for (let p = 0; p < 6; p++) { const f = planes[p], v = f.normal; if (v.x * x + v.y * y + v.z * z + f.constant < r) continue plant; }
      const dx = at[o + 4] - eye.x, dy = at[o + 5] - eye.y, dz = at[o + 6] - eye.z, far = Math.max(0.01, dx * dx + dy * dy + dz * dz);
      let b = kind[i] * TIERS;
      if (!fixed) {
        const t = Math.max(0, Math.min(TIERS - 1, Math.floor((TOP - Math.log2(Math.min(1, (at[o + 7] * at[o + 7]) / far) * full)) * 3)));
        b += t;
        if (!tiers[b]) continue;
        drawn += tiers[b] + (t < TIERS - 1 ? tiers[b + 1] : tiers[b]);
      }
      bin[i] = b;
      if (!tally[b]++) order.push(b);
      if (far < near[b]) near[b] = far;
    }
    order.sort((a, b) => near[a] - near[b]);
    let groups = group ? order.length : 0, put = 0;
    if (!group) for (const b of order) groups += tally[b];
    let g = 0;
    for (const b of order) {
      const s = Math.floor(b / TIERS), count = fixed ? below(this.ranks[s], fixed) : tiers[b], c = tally[b], start = this.from[s] * wide;
      if (fixed) drawn += count * c * 2;
      for (let j = group ? c - 1 : 0; j < c; j++) {
        me._multiDrawStarts[g] = start;
        me._multiDrawCounts[g] = count * 6;
        many[g] = group ? c : 1;
        seat[g] = groups + put + (group ? 0 : j);
        g++;
      }
      tally[b] = groups + put;
      put += c;
    }
    for (let i = 0; i < n; i++) if (bin[i] >= 0) seat[tally[bin[i]]++] = i;
    me._multiDrawCount = g;
    me._indirectTexture.needsUpdate = true;
    this.drawn = drawn;
    crowd = group ? many : null;
  }
  override onBeforeRender = (renderer: T.WebGLRenderer, _: T.Scene, camera: T.Camera) => {
    const main = camera === this.gaze;
    this.full.value = main ? this.want.value : this.want.value * 0.35;
    this.sow(renderer, camera, 0);
    if (main) this.seen = this.drawn; else this.mirrored += this.drawn;
  };
  override onAfterRender = () => { crowd = null; };
  override onBeforeShadow = (renderer: T.WebGLRenderer, _: T.Object3D, __: T.Camera, camera: T.Camera) => {
    const box = camera as T.OrthographicCamera, wide = box.right - box.left;
    this.shade.value = this.dense * Math.min(1, Math.max(0.2, (FINE / wide) ** 2));
    this.sow(renderer, camera, this.shade.value);
  };
  override onAfterShadow = () => { crowd = null; };
}
