import * as T from "three";

import type { Control } from "../../core/rides";
import type { Ctx } from "../../core/types";
import { Soup, type V } from "../moat/kit";
import { C, PLAIN } from "./kit";
import { METAL, RUBBER, STEEL } from "./mats";
import { plate } from "./print";

const LOW: V = [0, 0.985, -0.36], TILT = Math.atan2(0.2, 0.42), DEEP = 0.465;
export const onPanel = (u: number, v: number, off = 0): V => [u, LOW[1] + Math.sin(TILT) * v + Math.cos(TILT) * off, LOW[2] - Math.cos(TILT) * v + Math.sin(TILT) * off];
const SLOTS = [-0.36, -0.1, 0.15, 0.365], MIDDLE = 0.255;

export const buildDesk = (k: Soup, print: Soup, face: "mono" | "board", post: number) => {
  const shell = { c: "#c9cac4", kind: METAL, rough: 0.5, vary: 0.02 };
  k.paint(shell);
  k.box(0, 0.5, -0.6, 1.06, 0.92, 0.42, 0.012);
  k.mesh([[-0.55, 0.94, -0.34], [0.55, 0.94, -0.34], [0.55, 0.985, -0.35], [-0.55, 0.985, -0.35]], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
  const [a, b] = [onPanel(0, 0), onPanel(0, DEEP)];
  k.mesh([[-0.55, a[1], a[2]], [0.55, a[1], a[2]], [0.55, b[1], b[2]], [-0.55, b[1], b[2]]], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
  k.mesh([[-0.55, b[1], b[2]], [0.55, b[1], b[2]], [0.55, 0.9, b[2] - 0.02], [-0.55, 0.9, b[2] - 0.02]], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
  for (const e of [-0.55, 0.55]) k.mesh([[e, 0.94, -0.34], [e, a[1], a[2]], [e, b[1], b[2]], [e, 0.9, b[2] - 0.02]], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
  k.paint({ c: "#5a5e60", kind: METAL, vary: 0 }).box(0, 0.03, -0.6, 1.0, 0.06, 0.36);
  k.paint({ c: "#9fa19c", kind: METAL, vary: 0 }); for (const x of [-0.004, 0.27]) k.box(x, 0.48, -0.387, 0.006, 0.8, 0.008);
  k.paint({ c: "#2b2d2f", kind: METAL, vary: 0 }); for (let i = 0; i < 7; i++) k.box(-0.27, 0.2 + i * 0.034, -0.388, 0.34, 0.012, 0.01);
  k.paint({ c: C.steel, kind: STEEL, rough: 0.3 }).turn([[0, 0], [0.018, 0.001], [0.018, 0.012], [0, 0.014]], [0.05, 0.62, -0.385], 10);
  k.box(0.045, 0.55, -0.375, 0.02, 0.09, 0.02);
  plate(print, face, (x, y) => onPanel(x, DEEP / 2 + y, 0.002), 1.02, 0.44);
  for (const u of [-0.5, 0.5]) for (const v of [0.028, DEEP - 0.028]) k.paint({ c: "#8c9092", kind: STEEL, vary: 0.2 }).turn([[0.008, 0], [0.007, 0.004], [0, 0.005]], onPanel(u, v, 0.002), 6);
  k.paint({ c: "#33363a", kind: RUBBER, rough: 0.55, vary: 0 }).tube([[-0.44, 0.985, -0.3], [0.44, 0.985, -0.3]], 0.017, 10);
  k.paint({ c: C.steel, kind: STEEL, vary: 0 }); for (const e of [-0.45, -0.0, 0.45]) k.bar([e, 0.96, -0.355], [e, 0.985, -0.3], 0.03, 0.014);
  k.paint({ c: "#4c5053", kind: METAL, vary: 0 }).tube([[post, 0.9, -0.7], [post, 1.72, -0.7]], 0.02, 6);
  k.box(post, 1.74, -0.7, 0.13, 0.05, 0.13);
  k.paint({ c: "#8a6a3a", kind: METAL, rough: 0.7, vary: 0.05 }).box(-post * 0.62, b[1] + 0.12, b[2] - 0.03, 0.24, 0.3, 0.012);
  plate(print, "hours", (x, y) => [-post * 0.62 + x, b[1] + 0.115 + y, b[2] - 0.022], 0.21, 0.25);
  k.paint({ c: "#cfc9b6", kind: METAL, vary: 0 }); k.turn([[0.001, 0.09], [0.034, 0.09], [0.04, 0], [0.0, 0]], [0.0, 0.0, 0.0].map((_, i) => onPanel(0.0, DEEP + 0.0, 0)[i] + [0.32, -0.012, -0.03][i]) as V, 12);
};

const piece = (parent: T.Object3D, at: V, solid: T.Material, draw: (k: Soup) => void) => {
  const k = new Soup(); draw(k);
  const m = new T.Mesh(k.geometry(), solid); m.position.set(...at); m.rotation.x = TILT; m.castShadow = false; m.receiveShadow = true; parent.add(m);
  return m;
};
export type Act = { value: number; live: () => boolean; set: (v: number) => void };

export const lever = (parent: T.Object3D, id: string, slot: number, colour: string, solid: T.Material, act: Act): Control => {
  const at = onPanel(SLOTS[slot], MIDDLE, 0.004);
  piece(parent, at, solid, (k) => { k.paint({ c: "#6f7477", kind: STEEL, vary: 0 }).box(0, 0.003, 0, 0.11, 0.006, 0.17); k.paint({ c: "#141517", kind: METAL, vary: 0 }).box(0, 0.006, 0, 0.022, 0.006, 0.12); for (const x of [-0.045, 0.045]) for (const z of [-0.073, 0.073]) k.paint({ c: "#a2a6a8", kind: STEEL }).turn([[0.006, 0.006], [0, 0.01]], [x, 0, z], 6); });
  const arm = piece(parent, at, solid, (k) => { k.paint({ c: C.steel, kind: STEEL, rough: 0.25, vary: 0 }).tube([[0, 0, 0], [0, 0.1, 0]], 0.0075, 8); k.paint({ c: colour, kind: STEEL, rough: 0.3, vary: 0 }).turn([[0, 0.088], [0.014, 0.092], [0.021, 0.108], [0.021, 0.12], [0.013, 0.134], [0, 0.137]], [0, 0, 0], 14); });
  const lean = (v: number) => { arm.rotation.x = TILT + (0.5 - v) * 0.95; };
  const c: Control = { id, kind: "switch", object: arm, min: 0, max: 1, value: act.value, get live() { return act.live(); }, set(v) { c.value = v > 0.5 ? 1 : 0; lean(c.value); act.set(c.value); } };
  lean(act.value);
  return Object.assign(c, { show: (v: number) => { c.value = v; lean(v); } });
};
export const button = (parent: T.Object3D, id: string, slot: number, colour: string, wide: boolean, latch: boolean, solid: T.Material, act: Act): Control => {
  const at = onPanel(SLOTS[slot], MIDDLE, 0.004), r = wide ? 0.034 : 0.026;
  piece(parent, at, solid, (k) => { k.paint({ c: "#8c9193", kind: STEEL, rough: 0.3, vary: 0 }).turn([[r + 0.014, 0], [r + 0.014, 0.008], [r + 0.004, 0.014], [r + 0.003, 0.002]], [0, 0, 0], 20); });
  const cap = piece(parent, at, solid, (k) => k.paint({ c: colour, kind: METAL, rough: 0.35, vary: 0 }).turn(wide ? [[0.018, -0.01], [0.018, 0.012], [r, 0.018], [r + 0.002, 0.027], [r - 0.008, 0.036], [0, 0.039]] : [[r, -0.01], [r, 0.017], [r - 0.005, 0.022], [0, 0.023]], [0, 0, 0], 20));
  const home = cap.position.clone(), sink = new T.Vector3(0, -Math.cos(TILT), -Math.sin(TILT)).multiplyScalar(wide ? 0.011 : 0.014);
  const c: Control = { id, kind: "button", object: cap, min: 0, max: 1, rest: latch ? undefined : 0, value: act.value, get live() { return act.live(); }, set(v) { const was = c.value; c.value = v > 0.5 ? 1 : 0; cap.position.copy(home).addScaledVector(sink, c.value); if (was !== c.value) act.set(c.value); } };
  return c;
};
export const dial = (parent: T.Object3D, id: string, slot: number, solid: T.Material, act: Act): Control => {
  const at = onPanel(SLOTS[slot], MIDDLE - 0.018, 0.004), hub = new T.Group();
  hub.position.set(...at); hub.rotation.x = TILT; parent.add(hub);
  const knob = piece(hub, [0, 0, 0], solid, (k) => { k.paint({ c: "#1d1e21", kind: RUBBER, rough: 0.4, vary: 0 }).turn([[0.042, 0], [0.042, 0.006], [0.034, 0.012], [0.031, 0.034], [0.027, 0.038], [0, 0.038]], [0, 0, 0], 24); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.box(Math.sin(a) * 0.0325, 0.022, Math.cos(a) * 0.0325, 0.004, 0.022, 0.004); } k.paint({ c: "#e6e2d2", kind: METAL, vary: 0 }).box(0, 0.039, -0.017, 0.004, 0.002, 0.028); });
  const turn = (v: number) => { knob.rotation.set(0, 2.356 - v * 4.712, 0); };
  const c: Control = { id, kind: "dial", object: knob, min: 0, max: 1, value: act.value, get live() { return act.live(); }, set(v) { c.value = Math.min(1, Math.max(0, v)); turn(c.value); act.set(c.value); } };
  turn(act.value);
  return c;
};
export const lamp = (parent: T.Object3D, at: V, colour: string, size: number, tilt = true) => {
  const m = new T.Mesh(new T.SphereGeometry(size, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), new T.MeshStandardMaterial({ color: colour, emissive: colour, roughness: 0.25 }));
  m.position.set(...at); if (tilt) m.rotation.x = TILT; parent.add(m);
  return (on: number) => { (m.material as T.MeshStandardMaterial).emissiveIntensity = 0.04 + on * 2.6; };
};
export const panelSpot = (slot: number): V => onPanel(SLOTS[slot], MIDDLE, 0.006);
export const bezel = (k: Soup, at: V, r: number) => k.paint({ c: "#85898b", kind: STEEL, vary: 0 }).turn([[r + 0.01, -0.004], [r + 0.01, 0.006], [r, 0.008]], at, 16);
export const needle = (parent: T.Object3D, k: Soup, print: Soup, at: V) => {
  k.paint({ c: "#26282b", kind: METAL, vary: 0 }).box(at[0], at[1], at[2] - 0.012, 0.135, 0.135, 0.05, 0.006);
  plate(print, "meter", (x, y) => [at[0] + x, at[1] + y, at[2] + 0.0145], 0.118, 0.118);
  const m = new T.Mesh(new T.PlaneGeometry(0.003, 0.05).translate(0, 0.025, 0), new T.MeshBasicMaterial({ color: "#8f1d16" }));
  m.position.set(at[0], at[1] - 0.026, at[2] + 0.017); parent.add(m);
  return (v: number) => { m.rotation.z = 0.8 - v * 1.6; };
};

export const makeHands = async (_: Ctx) => {
  const group = new T.Group();
  for (const [name, x] of [["palmL", -0.2], ["palmR", 0.2]] as const) { const o = new T.Object3D(); o.name = name; o.position.set(x, 0.973, -0.535); group.add(o); }
  return group;
};
