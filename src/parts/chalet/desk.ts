import { type Soup, type V } from "../moat/kit";
import { METAL, STEEL } from "../stations/mats";
import { onPanel } from "../stations/desk";
import { plate } from "./print";

export const buildDesk = (k: Soup, print: Soup) => {
  const flat = (p: V[]) => k.mesh(p, p.map(() => [-999, 0] as [number, number]), [0, 1, 2, 0, 2, 3]), [a, b] = [onPanel(0, 0), onPanel(0, 0.465)], back = b[2] - 0.02;
  k.paint({ c: "#5a3a26", kind: METAL, rough: 0.6, vary: 0.05 }).box(0, 0.5, -0.6, 1.02, 0.9, 0.4, 0.01);
  for (let i = 0; i < 6; i++) k.paint({ c: "#6b4730", kind: METAL, rough: 0.6, vary: 0.2 }).box(-0.425 + i * 0.17, 0.5, -0.394, 0.16, 0.8, 0.016, 0.004);
  k.paint({ c: "#3a2417", kind: METAL, rough: 0.5, vary: 0.05 }); k.box(0, 0.05, -0.6, 1.1, 0.1, 0.46); k.box(0, 0.94, -0.35, 1.14, 0.06, 0.05, 0.01);
  flat([[-0.55, a[1], a[2]], [0.55, a[1], a[2]], [0.55, b[1], b[2]], [-0.55, b[1], b[2]]]);
  for (const e of [-0.55, 0.55]) flat([[e, 0.92, a[2]], [e, a[1], a[2]], [e, b[1], b[2]], [e, 0.9, back]]);
  flat([[-0.55, 0.9, back], [0.55, 0.9, back], [0.55, b[1], b[2]], [-0.55, b[1], b[2]]]);
  plate(print, "desk", (x, y) => onPanel(x, 0.2325 + y, 0.002), 1.02, 0.44);
  for (const u of [-0.5, 0.5]) for (const v of [0.028, 0.437]) k.paint({ c: "#b08d4a", kind: STEEL, vary: 0.1 }).turn([[0.008, 0], [0.007, 0.004], [0, 0.005]], onPanel(u, v, 0.002), 6);
  k.paint({ c: "#8a6a3a", kind: STEEL, rough: 0.35, vary: 0 }).tube([[-0.44, 0.985, -0.3], [0.44, 0.985, -0.3]], 0.016, 10);
  for (const e of [-0.45, 0, 0.45]) k.bar([e, 0.96, -0.355], [e, 0.985, -0.3], 0.03, 0.014);
  k.paint({ c: "#1d2023", kind: METAL, vary: 0 }).tube([[0.46, 0.9, -0.74], [0.46, 1.62, -0.74], [0.4, 1.7, -0.74], [0.3, 1.68, -0.74]], 0.013, 6, 12);
  k.paint({ c: "#b98f3e", kind: STEEL, rough: 0.25, vary: 0 }).turn([[0.085, -0.13], [0.078, -0.11], [0.055, -0.07], [0.045, -0.02], [0.02, 0.005], [0, 0.01]], [0.3, 1.65, -0.74], 18);
};
