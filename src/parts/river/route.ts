import * as T from "three";

import { WATER_LEVEL } from "../../core/castle-plan";
import type { P } from "../../core/plan";

export const WL = WATER_LEVEL;
const PTS: P[] = [[-150, -194], [-150.6, -183.5], [-154.4, -174.6], [-161.5, -168.6], [-171.5, -166], [-190, -166], [-212, -166.5], [-236, -168.5], [-255, -176], [-267, -192], [-271.5, -214], [-272, -240], [-271.5, -266], [-268, -290], [-257, -309], [-238, -319], [-216, -319.5], [-198, -311], [-187, -295], [-181.5, -276], [-177.5, -258], [-170, -240], [-159, -224], [-151.5, -210]];
const line = new T.CatmullRomCurve3(PTS.map(([x, z]) => new T.Vector3(x, 0, z)), true, "centripetal");
line.arcLengthDivisions = 1600;
export const LENGTH = line.getLength();
export const N = 520;
const step = LENGTH / N;
type Mark = { x: number; z: number; h: number; k: number };
const marks: Mark[] = line.getSpacedPoints(N).slice(0, N).map((p) => ({ x: p.x, z: p.z, h: 0, k: 0 }));
const turn = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
marks.forEach((m, i) => { const a = marks[(i + N - 2) % N], b = marks[(i + 2) % N]; m.h = Math.atan2(a.x - b.x, a.z - b.z); });
marks.forEach((m, i) => { let sum = 0; for (let j = -4; j < 4; j++) sum += turn(marks[(i + j + 1 + N) % N].h - marks[(i + j + N) % N].h); m.k = sum / (8 * step); });

export const wrap = (s: number) => ((s % LENGTH) + LENGTH) % LENGTH;
export const gone = (s: number) => { const w = wrap(s); return w > LENGTH / 2 ? w - LENGTH : w; };
export const at = (s: number): Mark => {
  const f = wrap(s) / step, i = Math.floor(f) % N, t = f - Math.floor(f), a = marks[i], b = marks[(i + 1) % N];
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, h: a.h + turn(b.h - a.h) * t, k: a.k + (b.k - a.k) * t };
};
const ease = T.MathUtils.smoothstep;
export const HALF = 14;
// how far the water runs from the boat's line to the outer bank. By the promenade it reaches right to the walk, as the real river does, and on round the corner.
const WALK = -139.6, SOUTH = -152.6;
const plain = (s: number) => { const d = Math.abs(gone(s) + 2); return 9.2 + (HALF - 9.2) * ease(d, 17, 44); };
const reachTo = marks.map((m, i) => {
  const [dx, dz] = [Math.cos(m.h), -Math.sin(m.h)], s = i * step;
  if (m.x < -182 || m.z < -187 || m.z > -160) return plain(s);
  const a = dx < -0.05 ? (WALK - m.x) / -dx : 1e9, b = dz < -0.05 ? (SOUTH - m.z) / -dz : 1e9;
  return Math.max(plain(s), Math.min(a, b, 27));
});
const eased = reachTo.map((_, i) => { let n = 0; for (let j = -3; j <= 3; j++) n += reachTo[(i + j + N) % N]; return n / 7; });
export const outer = (s: number) => { const f = wrap(s) / step, i = Math.floor(f) % N, t = f - Math.floor(f); return eased[i] + (eased[(i + 1) % N] - eased[i]) * t; };
export const beside = (s: number, off: number): P => { const m = at(s); return [m.x - Math.cos(m.h) * off, m.z + Math.sin(m.h) * off]; };
export const near = (x: number, z: number) => {
  let best = 1e9, s = 0;
  for (let i = 0; i < N; i++) { const m = marks[i], d = (m.x - x) ** 2 + (m.z - z) ** 2; if (d < best) { best = d; s = i; } }
  const m = marks[s];
  return { s: s * step, off: Math.sqrt(best) * Math.sign(-(x - m.x) * Math.cos(m.h) + (z - m.z) * Math.sin(m.h)) };
};
export const wet = (x: number, z: number) => { const { s, off } = near(x, z); return Math.min(outer(s) - off, HALF + off); };

export const FIELD = { x: -300, z: -348, w: 176, h: 208 };
export const field = () => {
  const [w, h] = [FIELD.w / 2, FIELD.h / 2], out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.set([Math.max(0, Math.min(255, (wet(FIELD.x + x * 2 + 1, FIELD.z + y * 2 + 1) + 2) * 14)), 0, 0, 255], (y * w + x) * 4);
  const t = new T.DataTexture(out, w, h, T.RGBAFormat);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
};
