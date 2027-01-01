import { BEAM } from "./plan";
import { limitAt } from "./motion";

// Where the camera flies that follows the monorail, worked out from the track by the same sums as drive/index.ts and drive/lens.ts: straight behind on a straight, thrown wide of the beam on a bend. Plants keep out of it, whoever sets them.
export type Clear = { x: number; z: number; r: number; y0: number; y1: number };
// `REACH`: lens.ts lets no ride's camera go farther back than this (its rail limit), whatever a ride asks for
const EYE = 1.47, AHEAD = 1.96, YAW = -0.06, DIP = 0.23, UP = 1.5, REACH = 9, MORE = 11 * 0.12, DT = 1 / 30, STEP = 1.2, ROUND = 2.1;
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, most = (v: number, m: number) => Math.max(-m, Math.min(m, v));

export const SIGHT: Clear[] = (() => {
  const cells = new Map<string, Clear>(), middle = 5.42, reach = middle - 1.5;
  const put = (x: number, z: number, y0: number, y1: number) => {
    const i = Math.round(x / STEP), j = Math.round(z / STEP), had = cells.get(`${i},${j}`);
    if (had) { had.y0 = Math.min(had.y0, y0); had.y1 = Math.max(had.y1, y1); } else cells.set(`${i},${j}`, { x: i * STEP, z: j * STEP, r: ROUND, y0, y1 });
  };
  // the front car, 10.84 long (train.ts), lies between two points of the beam; the driver sits a little ahead of its middle
  const seat = (s: number) => { const a = BEAM.at(s - middle + reach), b = BEAM.at(s - middle - reach), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); return { x: (a[0] + b[0]) / 2 - Math.sin(yaw) * AHEAD, y: (a[1] + b[1]) / 2 + EYE, z: (a[2] + b[2]) / 2 - Math.cos(yaw) * AHEAD, yaw }; };
  let s = -80, was = seat(s), bend = 0, yaw = was.yaw + YAW, { x, y, z } = was, last = -1e9;     // a run-up, so that the springs have settled where the round begins
  while (s < BEAM.length + 2) {
    const v = Math.max(1, limitAt(s)), now = seat((s += v * DT)), k = 1 - Math.exp(-DT * 2.5);
    bend += (most(turn(now.yaw - was.yaw) / DT, 0.6) - bend) * k;
    const lead = most(bend * 1.1, 0.38) * step(1, 5, v);
    yaw += turn(now.yaw + YAW + lead - yaw) * (1 - Math.exp(-DT * 2.6));
    const f = 1 - Math.exp(-DT * 11);
    x += (now.x - x) * f; z += (now.z - z) * f; y += (now.y - y) * (1 - Math.exp(-DT * 7));
    was = now;
    if (s < 0 || s - last < 1) continue;
    last = s;
    for (let t = 0; t <= REACH + 1; t += 1) {
      const flat = t * Math.cos(DIP), rise = y + UP + t * Math.sin(DIP);
      put(x + Math.sin(yaw) * flat, z + Math.cos(yaw) * flat, rise - 1.3, rise + MORE + 1.4);
    }
  }
  return [...cells.values()];
})();

const CELL = 12, grid = new Map<string, Clear[]>();
for (const c of SIGHT) { const key = `${Math.floor(c.x / CELL)},${Math.floor(c.z / CELL)}`, had = grid.get(key); if (had) had.push(c); else grid.set(key, [c]); }
// whether something `wide` to either side and `top` high reaches into it
export const inSight = (x: number, z: number, wide: number, top: number) => {
  const n = Math.ceil((wide + ROUND) / CELL), i = Math.floor(x / CELL), j = Math.floor(z / CELL);
  for (let a = i - n; a <= i + n; a++) for (let b = j - n; b <= j + n; b++) for (const c of grid.get(`${a},${b}`) ?? []) if (top > c.y0 && Math.hypot(c.x - x, c.z - z) < wide + c.r) return true;
  return false;
};
