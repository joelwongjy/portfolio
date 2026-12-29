import * as T from "three";

import type { Control, Spot } from "../../core/rides";
import { Fittings, shape } from "../orbit/kit";
import type { Motion } from "./motion";

export const buildDesk = (fit: Fittings, root: T.Object3D, ride: Motion) => {
  const gold = { c: "#d9a63c", rough: 0.28, metal: 0.9, vary: 0 }, TOPY = 1.02, TILT = 0.42;
  fit.add("stand", root, shape((s) => {
    s.coat({ c: "#3c2a73", rough: 0.4 }).box(0, 0.05, 0, 0.62, 0.1, 0.4, 0.015);
    s.box(0, 0.52, 0, 0.52, 0.86, 0.32, 0.02);
    s.coat({ c: "#f3ead2", rough: 0.4 }).box(0, 0.52, 0.165, 0.38, 0.6, 0.012, 0.004);
    s.coat({ ...gold });
    for (const k of [-1, 1]) { s.box(k * 0.19, 0.52, 0.172, 0.022, 0.62, 0.02, 0.004); s.box(0, 0.52 + k * 0.3, 0.172, 0.4, 0.022, 0.02, 0.004); }
    s.box(0, 0.94, 0, 0.6, 0.04, 0.4, 0.012);
    s.put(0, TOPY, 0, 0, () => { s.coat({ c: "#4a2716", rough: 0.35 }).box(0, 0, 0, 0.62, 0.05, 0.42, 0.012); s.coat({ ...gold, rough: 0.35 }).box(0, 0.027, 0, 0.54, 0.006, 0.34, 0.002); s.coat({ c: "#1b1714", rough: 0.6 }); for (const [x, w] of [[-0.19, 0.09], [-0.065, 0.08], [0.17, 0.13]]) s.box(x, 0.031, 0.13, w, 0.003, 0.026); for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.55; s.put(0.17 + Math.sin(a) * 0.082, 0.031, -0.02 - Math.cos(a) * 0.082, -a, () => { if (i > 6) s.coat({ c: "#d1261c", rough: 0.4 }); s.box(0, 0, 0, i > 6 ? 0.012 : 0.006, 0.003, 0.02); }); } }, TILT);
    s.coat({ ...gold }).tube([[-0.24, 0.96, -0.16], [-0.24, 1.42, -0.18], [-0.12, 1.5, -0.18], [-0.02, 1.44, -0.18]], 0.014, 7, 14);
  }));
  const face = new T.Group();
  face.position.set(0, TOPY, 0);
  face.rotation.x = TILT;
  root.add(face);
  const cap = (name: string, c: string, x: number, r: number) => { const o = fit.add(name, face, shape((s) => { s.coat({ c, rough: 0.25, vary: 0 }).turn([[r, 0], [r, 0.018], [r * 0.8, 0.026], [0, 0.028]], [0, 0, 0], 18); })); o.position.set(x, 0.03, -0.02); return o; };
  const start = cap("start", "#1f7a3c", -0.19, 0.03), stop = cap("stop", "#b8211d", -0.065, 0.042);
  const dial = fit.add("speed", face, shape((s) => { s.coat({ c: "#2a1a12", rough: 0.3 }).turn([[0.052, 0], [0.05, 0.03], [0.04, 0.038], [0, 0.04]], [0, 0, 0], 20); s.coat({ c: "#f3ead2", rough: 0.4 }).box(0, 0.041, -0.024, 0.008, 0.004, 0.044); }));
  dial.position.set(0.17, 0.03, -0.02);
  const bell = fit.add("bell", root, shape((s) => { s.coat({ c: "#e2b24a", rough: 0.16, metal: 1 }).turn([[0.075, -0.13], [0.07, -0.11], [0.05, -0.06], [0.042, -0.02], [0.02, 0], [0, 0.003]], [0, 0, 0], 20); s.turn([[0, -0.02], [0.038, -0.025], [0.05, -0.08], [0.07, -0.13]].reverse() as [number, number][], [0, 0, 0], 20); s.coat({ c: "#8c1d26", rough: 0.8 }).tube([[0, -0.1, 0], [0, -0.26, 0]], 0.007, 5); s.ball(0, -0.28, 0, 0.018, 8); }));
  bell.position.set(-0.02, 1.43, -0.18);
  const press = { start: 0, stop: 0 };
  const make = (id: string, kind: Control["kind"], object: T.Object3D, value: number, act: (v: number, was: number) => void, rest?: number): Control => {
    const c: Control = { id: `carousel.${id}`, kind, object, min: 0, max: 1, value, live: true, set(v) { v = T.MathUtils.clamp(v, 0, 1); const was = c.value; c.value = v; act(v, was); } };
    if (rest !== undefined) c.rest = rest;
    return c;
  };
  const down = (v: number, was: number) => v > 0.5 && was <= 0.5;
  const list = [
    make("start", "button", start, 0, (v, was) => { if (down(v, was)) { press.start = 1; ride.start(); } }, 0),
    make("stop", "button", stop, 0, (v, was) => { if (down(v, was)) { press.stop = 1; ride.stop(); } }, 0),
    make("speed", "dial", dial, ride.dial, (v) => { ride.dial = v; }),
    make("bell", "button", bell, 0, (v, was) => { if (down(v, was)) ride.ring(); }, 0),
  ];
  const hands = new T.Group();
  hands.name = "carousel.desk.hands"; hands.visible = false;
  root.add(hands);
  const spot: Spot & { words: string } = { words: "to run the carousel", id: "carousel.desk", kind: "stand", frame: root, eye: [0, 1.6, 0.56], yaw: 0, pitch: -0.22, swing: [1.6, 0.8], from: [0, 0, 0.56], reach: 1.1, axis: "carousel.speed", keys: { " ": "carousel.start", x: "carousel.stop", b: "carousel.bell" }, controls: list, hands, free: () => true, enter: () => { ride.manual = true; }, leave: () => { ride.manual = false; ride.dial = Math.min(0.75, ride.dial); } };
  return {
    spot,
    update(dt: number, time: number, calm: boolean) {
      press.start = Math.max(0, press.start - dt * 3); press.stop = Math.max(0, press.stop - dt * 3);
      start.position.y = 0.03 - 0.012 * Math.min(1, press.start * 2); stop.position.y = 0.03 - 0.012 * Math.min(1, press.stop * 2);
      list[2].value = ride.dial;
      dial.rotation.y = 2.2 - 4.4 * ride.dial;
      bell.rotation.z = calm ? 0 : Math.sin(time * 17) * 0.4 * ride.bell;
    },
  };
};
