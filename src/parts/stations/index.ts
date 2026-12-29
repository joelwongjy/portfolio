import * as T from "three";

import type { Rides, Spot } from "../../core/rides";
import type { Build } from "../../core/types";
import { Soup } from "../moat/kit";
import { STAGE } from "../track/plan";
import { bezel, buildDesk, button, dial, lamp, lever, makeHands, needle, onPanel, panelSpot } from "./desk";
import { beltMaterial, buildMaterial, meshMaterial } from "./mats";
import { buildMono, buildMonoFar } from "./mono";
import { buildBelts, buildMover, buildTable, deskAt } from "./mover";
import { flat, HALL, MOVER_DESK, TOP } from "./plan";
import { art } from "./print";
import { lots, MONO_DESK, monoFloors, moverFloors, solids } from "./rides";

type Train = { doors: number; atMark: boolean; stopped: boolean; mode: string; hold: number; speed: number; setDoors: (open: boolean) => void };
type Mover = { running: boolean; turn: number; setRunning: (on: boolean) => void; setSpeed: (v: number) => void };

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group();
  await ctx.rest();
  group.name = "stations"; near.name = "near"; far.name = "far";
  group.add(near, far);
  await ctx.rest();
  far.visible = false;
  const train = () => (ctx.parts.track as { monorail?: Train } | undefined)?.monorail, mover = () => (ctx.parts.track as { mover?: Mover } | undefined)?.mover;
  const solid = buildMaterial(ctx), local = buildMaterial(ctx, true), paper = new T.MeshStandardMaterial({ map: await art(), roughness: 0.55, side: T.DoubleSide });
  await ctx.rest();
  const add = (to: T.Object3D, name: string, s: Soup, m: T.Material, cast = true) => { const mesh = new T.Mesh(s.geometry(), m); mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; to.add(mesh); return mesh; };
  const mono = new Soup(), pane = new Soup(), print = new Soup(), distant = new Soup(), stage = new Soup(), top = new Soup();
  await ctx.rest();
  await buildMono(mono, pane, print);
  await ctx.rest();
  buildMonoFar(distant);
  await ctx.rest();
  buildMover(stage, print);
  await ctx.rest();
  buildTable(top);

  await ctx.rest();
  const [dx, dz] = flat(MONO_DESK.s, MONO_DESK.n), [ex, ez] = flat(MONO_DESK.s, MONO_DESK.n - 1), [mx, mz] = deskAt(5.86);
  await ctx.rest();
  const stand = (x: number, y: number, z: number, turn: number) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = turn; near.add(g); g.updateMatrixWorld(true); return g; };
  const desks = [stand(dx, TOP, dz, Math.atan2(dx - ex, dz - ez)), stand(mx, HALL, mz, MOVER_DESK + Math.PI)], works = desks.map((d) => { const g = new T.Group(); d.add(g); return g; });
  await ctx.rest();
  const inside = (g: T.Object3D, draw: (k: Soup, p: Soup) => void, k: Soup) => { const [old, was] = [k.m, print.m]; k.m = print.m = g.matrixWorld.clone(); draw(k, print); k.m = old; print.m = was; };
  const dials: ((v: number) => void)[] = [];
  inside(desks[0], (k, p) => { buildDesk(k, p, "mono", 0.5); bezel(k, panelSpot(3), 0.02); dials.push(needle(works[0], k, p, [0.22, 1.27, -0.77])); }, mono);
  await ctx.rest();
  inside(desks[1], (k, p) => { buildDesk(k, p, "board", 0.5); k.paint({ c: "#b8934a", kind: 2, rough: 0.3, vary: 0 }).turn([[0.075, -0.045], [0.072, -0.02], [0.055, 0.015], [0.02, 0.035], [0, 0.037]], [-0.5, 1.5, -0.7], 18); k.paint({ c: "#4c5053", kind: 1, vary: 0 }).tube([[-0.5, 0.9, -0.7], [-0.5, 1.54, -0.7]], 0.014, 6); }, stage);

  await ctx.rest();
  add(near, "mono", mono, solid);
  await ctx.rest();
  add(near, "stage", stage, solid);
  await ctx.rest();
  const table = add(near, "table", top, local);
  await ctx.rest();
  table.position.set(STAGE[0], 0, STAGE[1]);
  await ctx.rest();
  const belts = beltMaterial(), raw = buildBelts(), strap = new T.BufferGeometry();
  await ctx.rest();
  strap.setAttribute("position", new T.Float32BufferAttribute(raw.p, 3));
  await ctx.rest();
  strap.setAttribute("uv", new T.Float32BufferAttribute(raw.uv, 2));
  await ctx.rest();
  strap.setAttribute("way", new T.Float32BufferAttribute(raw.way, 1));
  await ctx.rest();
  strap.setIndex(raw.ix);
  await ctx.rest();
  strap.computeVertexNormals();
  await ctx.rest();
  const belt = new T.Mesh(strap, belts.material);
  await ctx.rest();
  belt.name = "belt"; belt.receiveShadow = true;
  near.add(belt);
  await ctx.rest();
  add(near, "print", print, paper, false);
  await ctx.rest();
  add(near, "pane", pane, meshMaterial(), false).renderOrder = 4;
  await ctx.rest();
  add(far, "distant", distant, solid, false);

  await ctx.rest();
  const state = { held: false, spin: 0, belt: ctx.calm ? 0 : 1, lamp: true, bell: 0, power: 1, table: 0, last: Number.NaN };
  const power = lamp(works[0], onPanel(0.365, 0.255, 0.004), "#3fbf57", 0.019), beacon = lamp(works[0], [0.5, 1.765, -0.7], "#d2321f", 0.05, false), light = lamp(works[1], [0.5, 1.765, -0.7], "#e8a02c", 0.05, false);
  await ctx.rest();
  const doors = lever(works[0], "doors", 0, "#1c1d20", local, { value: ctx.calm ? 1 : 0, live: () => Boolean(train()?.atMark), set: (v) => { if (!v) state.held = false; train()?.setDoors(v > 0); } }) as ReturnType<typeof lever> & { show: (v: number) => void };
  await ctx.rest();
  const hold = button(works[0], "hold", 2, "#a92a1f", true, true, local, { value: 0, live: () => true, set: (v) => { state.held = v > 0; } });
  await ctx.rest();
  const dispatch = button(works[0], "dispatch", 1, "#2f8a46", false, false, local, { value: 0, live: () => Boolean(train()?.atMark), set: (v) => { if (!v) return; hold.set(0); state.held = false; train()?.setDoors(false); } });
  await ctx.rest();
  const run = lever(works[1], "run", 0, "#2f8a46", local, { value: ctx.calm ? 0 : 1, live: () => Boolean(mover()), set: (v) => mover()?.setRunning(v > 0) }) as typeof doors;
  await ctx.rest();
  const speed = dial(works[1], "speed", 1, local, { value: 1, live: () => Boolean(mover()?.running), set: (v) => mover()?.setSpeed(v) });
  await ctx.rest();
  const glow = button(works[1], "lamp", 2, "#d9a53a", false, true, local, { value: 1, live: () => true, set: (v) => { state.lamp = v > 0; } });
  await ctx.rest();
  const bell = button(works[1], "bell", 3, "#25272a", false, false, local, { value: 0, live: () => true, set: (v) => { if (v) state.bell++; } });

  await ctx.rest();
  const hands = await makeHands(ctx), pairs = desks.map((d) => { const h = hands.clone(); h.position.set(0, 0.012, 0.235); h.visible = false; d.add(h); return h; });
  await ctx.rest();
  const spot = (id: string, i: number, controls: Spot["controls"]): Spot => ({ id, kind: "stand", frame: desks[i], eye: [0, 1.6, 0.18], yaw: 0, pitch: -0.5, swing: [1.9, 1.0], from: [0, 0, 0], reach: 1.1, controls, hands: pairs[i], free: () => true });
  const rides: Rides = {
    spots: [spot("monorail.desk", 0, [doors, dispatch, hold]), spot("mover.desk", 1, [run, speed, glow, bell])],
    floors: [...monoFloors(() => { const m = train(); return Boolean(m && m.atMark && m.doors > 0.6); }), ...moverFloors(() => state.belt, () => state.spin)],
    lots,
  };
  await ctx.rest();
  const eye = new T.Vector3(), here = desks.map((d) => d.localToWorld(new T.Vector3(0, 1.6, 0.18)));
  await ctx.rest();
  return {
    group, rides, solids, state,
    update(dt: number) {
      const m = train(), p = mover(), on = p ? p.running : !ctx.calm;
      eye.copy(ctx.camera.position);
      here.forEach((h, i) => { const d = eye.distanceTo(h); works[i].visible = d < 16; pairs[i].visible = d < 0.35; });
      if (m && state.held && m.atMark) m.hold = Math.max(m.hold, 20);
      if (dt <= 0) return;
      state.belt += ((on ? 1 : 0) - state.belt) * Math.min(1, dt * 1.6);
      const turn = p ? p.turn : state.table + (on ? 0.06 * dt : 0), moved = Number.isNaN(state.last) ? 0 : turn - state.last;
      state.spin = Math.abs(moved) < 0.2 ? moved / dt : 0;
      state.last = state.table = turn;
      table.rotation.y = -turn;
      belts.run.value = (belts.run.value + state.belt * dt * 0.518) % 892.6;
      if (!works[0].visible && !works[1].visible) return;
      const wink = ctx.calm ? 1 : Number(ctx.time % 1.1 < 0.6);
      power(1); beacon(m?.atMark ? wink : 0.12); light(state.lamp ? (on ? 1 : wink) : 0);
      if (m && doors.value !== Number(m.doors > 0.5)) doors.show(Number(m.doors > 0.5));
      if (p && run.value !== Number(on)) run.show(Number(on));
      dials[0](0.72 - (m ? Math.min(0.12, m.speed * 0.012) : 0) + (ctx.calm ? 0 : Math.sin(ctx.time * 7.3) * 0.006));
    },
  };
};
