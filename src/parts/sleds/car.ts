import { range, type Soup, type V } from "../moat/kit";

export const CAR = { step: 2.36, half: 0.6, long: 2.2 };
const WHITE = { c: "#e9e6dd", kind: 2, rough: 0.3, vary: 0, slip: 0.5 }, DARK = { c: "#17181a", kind: 1, rough: 0.5, vary: 0 }, BLUE = { c: "#1f4f94", kind: 1, rough: 0.55, vary: 0 }, STEEL = { c: "#a9adae", kind: 1, rough: 0.3, vary: 0 };
const NOSE = -1.12, FRONT = -0.62, BACK = 0.98, TAIL = 1.1;
const wide = (z: number) => (z < -0.35 ? 0.08 + 0.52 * Math.sqrt(Math.max(0, 1 - ((-0.35 - z) / 0.77) ** 2.2)) : z > 0.8 ? 0.6 - (z - 0.8) * 0.18 : 0.6);
const sill = (z: number) => (z < -0.2 ? 0.66 - 0.2 * ((-0.2 - z) / 0.92) ** 1.6 : 0.66 + 0.05 * Math.sin(((z + 0.2) / 1.3) * Math.PI));
const keel = (z: number) => (z < -0.5 ? 0.1 + 0.18 * ((-0.5 - z) / 0.62) ** 2 : 0.1);
const hull = (u: number, z: number): V => { const a = u * Math.PI, w = wide(z), [t, b] = [sill(z), keel(z)], c = Math.cos(a), s = Math.sin(a); return [w * Math.sign(c) * Math.abs(c) ** 0.45, t - (t - b) * s ** 0.5, z]; };

export const buildSled = (k: Soup, fine: boolean) => {
  const zs = fine ? [NOSE, -1.1, -1.05, -0.98, -0.88, -0.76, -0.62, -0.45, -0.2, 0.1, 0.4, 0.7, 0.9, TAIL] : [NOSE, -1.02, -0.8, -0.45, 0.3, TAIL], us = range(fine ? 24 : 10, 0, 1);
  k.paint(WHITE).sheet(us, zs, hull, { flip: true, uv: () => [-999, 0], tint: (u, z) => { const [, y] = hull(u, z), t = (y - keel(z)) / (sill(z) - keel(z)); return y < 0.16 ? "#2a2a2c" : t > 0.5 && t < 0.72 ? "#d9581f" : t > 0.36 && t <= 0.5 ? "#a81e1c" : "#e9e6dd"; } });
  k.paint(WHITE).sheet(range(fine ? 12 : 6, -1, 1), zs.filter((z) => z <= FRONT + 0.01), (u, z) => [u * wide(z), sill(z) + 0.1 * (1 - u ** 4) * Math.min(1, (z - NOSE) / 0.3), z], { flip: true, uv: () => [-999, 0], tint: (u) => (Math.abs(u) < 0.22 ? "#d9581f" : "#e9e6dd") });
  k.paint(WHITE).sheet(range(8, -1, 1), [BACK, TAIL], (u, z) => [u * wide(z), sill(z) + 0.03 * (1 - u ** 4), z], { flip: true, uv: () => [-999, 0] });
  k.mesh([[-0.55, 0.12, TAIL], [0.55, 0.12, TAIL], [0.55, sill(TAIL), TAIL], [-0.55, sill(TAIL), TAIL]], [[-999, 0], [-999, 0], [-999, 0], [-999, 0]], [0, 1, 2, 0, 2, 3]);
  const inner = (z: number) => wide(z) - 0.055;
  k.paint(DARK).sheet([-1, 1], [FRONT, 0.2, BACK], (u, z) => [u * inner(z), 0.17, z], { flip: true });
  for (const e of [-1, 1]) {
    k.paint({ ...DARK, c: "#26282b" }).sheet([0, 1], [FRONT, -0.3, 0.2, 0.7, BACK], (u, z) => [e * inner(z), 0.17 + (sill(z) - 0.17) * u, z], { flip: e < 0 });
    k.paint(WHITE).tube([FRONT, -0.3, 0.1, 0.5, 0.8, BACK].map((z): V => [e * (wide(z) - 0.027), sill(z) + 0.005, z]), 0.034, fine ? 8 : 4, fine ? 12 : 4);
  }
  for (const [z, f] of [[FRONT, 1], [BACK, -1]]) k.paint({ ...DARK, c: "#26282b" }).mesh([[-inner(z), 0.17, z], [inner(z), 0.17, z], [inner(z), sill(z) + 0.05, z], [-inner(z), sill(z) + 0.05, z]], [[0, 0], [0, 0], [0, 0], [0, 0]], f > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
  for (const z of [0.12, 0.76]) {
    k.paint(BLUE).box(0, 0.27, z - 0.06, 0.74, 0.12, 0.42, 0.035);
    k.put(0, 0.55, z + 0.17, 0, () => { k.box(0, 0, 0, 0.74, 0.56, 0.08, 0.03); if (fine) for (const e of [-1, 1]) k.box(e * 0.37, -0.05, -0.05, 0.06, 0.4, 0.16, 0.02); }, -0.2);
    if (fine) { k.paint({ c: "#101113", kind: 1, rough: 0.7, vary: 0 }).tube([[-0.38, 0.44, z + 0.06], [-0.2, 0.42, z - 0.14], [0.2, 0.42, z - 0.14], [0.38, 0.44, z + 0.06]], 0.018, 6, 10); }
  }
  k.paint(DARK).tube([[-0.44, 0.6, -0.42], [-0.4, 0.78, -0.42], [0, 0.81, -0.42], [0.4, 0.78, -0.42], [0.44, 0.6, -0.42]], 0.019, fine ? 8 : 4, fine ? 20 : 6);
  if (!fine) return;
  k.tube([[-0.44, 0.62, 0.42], [-0.4, 0.82, 0.4], [0.4, 0.82, 0.4], [0.44, 0.62, 0.42]], 0.017, 8, 16);
  k.paint(STEEL).box(0.4, 0.3, -0.26, 0.05, 0.22, 0.12, 0.01);
  for (const e of [-1, 1]) for (const z of [-0.72, 0.72]) {
    k.paint({ c: "#2c2d2f", kind: 1, vary: 0 }).put(e * 0.42, 0.055, z, 0, () => k.turn([[0, -0.03], [0.055, -0.03], [0.06, 0], [0.055, 0.03], [0, 0.03]], [0, 0, 0], 14), 0, Math.PI / 2);
    k.paint(STEEL).box(e * 0.42, -0.03, z, 0.17, 0.05, 0.16, 0.01);
  }
  k.paint(STEEL).bar([0, 0.12, TAIL - 0.02], [0, 0.12, TAIL + 0.16], 0.07, 0.05);
};
export const buildBrake = (k: Soup) => {
  k.paint(STEEL).tube([[0, 0, 0], [0, 0.2, 0.0], [0, 0.4, 0.02]], 0.013, 10, 8);
  k.paint({ c: "#b3201a", kind: 2, rough: 0.35, vary: 0 }).turn([[0, 0.36], [0.017, 0.362], [0.022, 0.385], [0.022, 0.46], [0.018, 0.485], [0, 0.492]], [0, 0, 0.022], 14);
};
