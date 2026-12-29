import { pace } from "../../core/pace";
import { dim, door, Frame, type Kit, rgb, type Rgb, type V2 } from "../castle/kit";
import { hole, lantern, light, merlons, timberDoor } from "../castle/trim";
import { BEAM, BRICK, BROWN, CREAM, DARK, FLOOR, GREY, hipped, joists, PLASTER, PLUM, quoin, ROCK, SAND, TAN, THATCH, timber, voussoirs, WARM, WHITE } from "./kit";
import { EAST, type Look, ring, type Run, WEST } from "./plan";

const LOW = -1;
const roofs: Record<Look, Rgb> = { ward: GREY, tudor: PLUM, manor: BROWN, alpine: BROWN, hat: THATCH, plain: GREY, post: PLUM };
export const opening = (f: Frame, u: number, half: number, spring: number, rise: number, c = TAN, wood: Rgb | null = BEAM) => {
  const p = door(u, 0.02, spring, half, rise, 6);
  hole(f, p, 0.012);
  if (!f.k.fine) return;
  if (wood) timberDoor(f, u, half * 0.96, spring, rise * 0.96, 0.05, wood);
  voussoirs(f, [...p.slice(1), p[0]], 0.3, c, 0.1);
};
const crenels = (k: Kit, p: V2[], y: number) => {
  k.sweep("cast", p, [[0, y - 0.5, 0.6], [0.09, y - 0.42], [0.12, y - 0.26], [0.02, y - 0.2]], TAN, false, false);
  k.sweep("stone", p, [[0.02, y - 0.22], [0.02, y + 0.35], [-0.34, y + 0.35], [-0.34, y - 0.4]], SAND);
  p.slice(1).forEach((q, i) => { const f = Frame.between(k, p[i], q, y + 0.35), n = Math.max(1, Math.round(f.len / 1.2)); merlons(Array.from({ length: n }, (_, j) => f.at(((j + 0.5) / n) * f.len, 0, 0.02, f.len / n)), { h: 0.55, wide: 0.58, d: 0.34, c: SAND, cap: TAN }); });
};
const run = (k: Kit, s: Run) => {
  const { p, look, eave, rise, depth } = s, stone = look === "ward" || look === "tudor" || look === "post", split = look === "tudor" || look === "alpine" ? 2.75 : eave;
  const tone = look === "alpine" ? WARM : look === "hat" ? WHITE : look === "plain" ? dim(CREAM, 0.86) : look === "ward" ? SAND : look === "manor" ? [1, 1, 1] as Rgb : ROCK, m = stone ? "stone" : look === "manor" ? BRICK : PLASTER;
  k.sweep(m, p, [[0, LOW, 0.8], [0, split]], tone, false, false);
  if (look !== "plain") k.sweep("stone", p, [[0.12, LOW], [0.1, FLOOR + 0.55], [0, FLOOR + 0.66]], look === "ward" || look === "alpine" ? SAND : ROCK, false, false);
  if (look === "ward") crenels(k, p, eave);
  if (look === "manor") { k.sweep("cast", p, [[0, 2.95, 0.6], [0.08, 3], [0.08, 3.14], [0, 3.2]], TAN, false, false); if (!s.roof) k.sweep("cast", p, [[0, eave - 0.2, 0.6], [0.1, eave - 0.12], [0.12, eave], [0, eave]], TAN, false, false); }
  p.slice(1).forEach((q, i) => {
    const f = Frame.between(k, p[i], q, 0), L = f.len, g = f.at(0, FLOOR, 0);
    if (look === "tudor" || look === "alpine") {
      const out = 0.32, F = f.at(0, 0, out);
      timber(F, { u0: -0.12, u1: L + 0.12, v0: split, v1: eave + 0.05, c: look === "tudor" ? WHITE : CREAM, b: look === "tudor" ? DARK : BEAM });
      f.face("wood", [[-0.12, split, 0], [L + 0.12, split, 0], [L + 0.12, split, out], [-0.12, split, out]], dim(BEAM, 0.5), { n: [0, -1, 0] });
      for (const [u, a] of [[-0.12, 1], [L + 0.12, 0]]) F.face(PLASTER, a ? [[u, split, -out], [u, split, 0], [u, eave, 0], [u, eave, -out]] : [[u, split, 0], [u, split, -out], [u, eave, -out], [u, eave, 0]], CREAM, { a: 0.8 });
      joists(f, split, out, look === "tudor" ? DARK : BEAM);
    }
    if (k.fine && look !== "plain" && L > 2.1) {
      const n = Math.max(1, Math.floor(L / 2.4));
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) / n) * L, enter = (i + j) % 3 === 0;
        if (enter) opening(g, u, 0.55, 1.45, 0.5);
        else light(g, u, 0.95, 0.42, 1.55, look === "manor" ? 0.001 : 0.28, { trim: 0.13, mull: look === "manor" ? 2 : 1, bars: [0.5], c: TAN, frame: look === "alpine" ? rgb(76, 104, 88) : DARK });
        if (look === "manor") light(f, u, 3.55, 0.42, 4.35, 0.001, { trim: 0.13, mull: 2, bars: [0.5], c: TAN, frame: DARK });
        if (enter) lantern(g, u + 0.95, 1.85, 1.1, 0.32);
      }
    }
    if (k.fine && (look === "alpine" || look === "hat") && L > 1.8) { quoin(f, 0, 1, FLOOR + 0.6, split - 0.3); quoin(f, L, -1, FLOOR + 0.6, split - 0.3); }
    if (s.roof !== false && rise && L > 2.3) hipped(f, 0, L, depth, eave, rise * Math.min(1, L / 4.6 + 0.25), { tint: roofs[look], tile: k.fine ? 0.24 : 0.5, row: look === "plain" ? 0.34 : 0.2 });
  });
};
export const walls = async (k: Kit) => {
  for (const side of [EAST, WEST]) { for (const s of side) { if (pace.due()) await pace.rest(); run(k, s); } k.lid(PLASTER, ring(side), side === EAST ? 4.62 : 4.9, rgb(120, 116, 110)); }
};
