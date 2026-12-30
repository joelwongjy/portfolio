import * as T from "three";

import type { Control, Floor, Rides, Spot, V3 } from "../../core/rides";
import type { Build } from "../../core/types";
import { screen } from "../beds/screen";
import { Fittings, shape } from "../orbit/kit";
import { close } from "../orbit/paint";
import { Person } from "../orbit/person";
import { BENCH, car, chain, ROWS, WIDE } from "./car";
import { bell, BIG, brake, BRK, cord, crosshead, DIAL_Z, DIALS, DRIVERS, engine, fire, firedoor, mainRod, needle, PONY, REG, regulator, rod, SMALL, tender, wheels } from "./engine";
import { buildMotion } from "./motion";
import { CAB_DOOR, CAR_DOOR, CAR_LONG, CARS, FLOOR, GATES, GAUGE, HALF_GATE, LINE, PLATFORM, slope, spot as spotAt, TENDER, wrap } from "./plan";
import { prints } from "./print";
import { bricks, floors, gate, lots, masonry, platform, solids } from "./station";
import { buildSteam } from "./steam";
import { ballast, bank, clear, grass, LONGER, PIECES, planting, track } from "./way";

const EYE: V3 = [0.55, FLOOR + 1.36, 1.66], SEEN = 170, PAINTS = [["#59130f", "#ddcda0"], ["#152f4e", "#ddcda0"], ["#a87a1e", "#e8dec4"], ["#0e3121", "#ddcda0"]];
export const build: Build = async (ctx) => {
  const group = new T.Group(), print = await prints(), kit = close(ctx, print.map), motion = buildMotion(ctx.calm), { now } = motion, eye = ctx.camera.position;
  group.name = "rails";
  const way = new Fittings(), root = new T.Group(), mids = Array.from({ length: PIECES }, (_, i) => new T.Vector3(...spotAt((i + 0.5) * LONGER)));
  group.add(root);
  for (let i = 0; i < PIECES; i++) way.add(`track${i}`, root, shape((s) => track(s, i)), () => eye.distanceToSquared(mids[i]) < SEEN ** 2);
  const middle = new T.Vector3(0, PLATFORM.y, 62), atStation = () => eye.distanceToSquared(middle) < 150 ** 2;
  way.add("station", root, shape((s) => platform(s, print)), atStation);
  const lane = way.bake("rails-way", kit), hill = new T.Mesh(bank(), grass(ctx)), wall = new T.Mesh(masonry(), bricks(ctx)), wood = screen(ctx, planting(ctx.low));
  hill.name = "rails-bank"; wall.name = "rails-brick"; wood.name = "rails-trees"; hill.receiveShadow = wall.receiveShadow = wall.castShadow = true;
  lane.castShadow = !ctx.low;
  group.add(lane, ballast(ctx), hill, wall, wood);

  const live = new Fittings(), loco = new T.Group(), fuel = new T.Group(), coaches = CARS.map(() => new T.Group()), frames = [loco, fuel, ...coaches], back = [0, TENDER, ...CARS];
  frames.forEach((f, i) => { f.name = `rails-frame${i}`; f.rotation.order = "YXZ"; group.add(f); });
  const close2 = () => eye.distanceToSquared(loco.position) < 40 ** 2, trainNear = () => eye.distanceToSquared(loco.position) < 420 ** 2;
  live.add("engine", loco, shape((s) => engine(s, print)), trainNear);
  live.add("tender", fuel, shape((s) => tender(s, print)), trainNear);
  coaches.forEach((f, i) => live.add(`coach${i}`, f, shape((s) => car(s, print, PAINTS[i][0], PAINTS[i][1])), trainNear));
  const rolling: { o: T.Object3D; r: number }[] = [], axle = (f: T.Object3D, z: number, r: number, spokes: number, crank = false) => { const o = live.add("axle", f, shape((s) => wheels(s, r, spokes, crank)), trainNear); o.position.set(0, r, z); rolling.push({ o, r }); };
  for (const z of DRIVERS) axle(loco, z, BIG, 14, true);
  for (const z of PONY) axle(loco, z, SMALL, 8);
  for (const z of [-0.82, 0.9]) for (const k of [-0.42, 0.42]) axle(fuel, z + k, SMALL, 8);
  for (const f of coaches) for (const z of [-2.5, 2.5]) for (const k of [-0.42, 0.42]) axle(f, z + k, SMALL, 8);
  const rods = [-1, 1].map((e) => ({ e, side: live.add("rod", loco, shape((s) => rod(s, e)), trainNear), main: live.add("main", loco, shape((s) => mainRod(s, e)), trainNear), head: live.add("head", loco, shape((s) => crosshead(s, e)), trainNear) }));
  const ringer = live.add("bell", loco, shape(bell), trainNear); ringer.position.set(0, 2.3, -1.18);
  const lever = live.add("regulator", loco, shape(regulator), close2); lever.position.set(...REG.at);
  const stopper = live.add("brake", loco, shape(brake), close2); stopper.position.set(...BRK.at);
  const whistle = live.add("whistle", loco, shape((s) => cord(s, 0.36, true)), close2); whistle.position.set(0.3, 2.72, 1.18);
  const rope = live.add("rope", loco, shape((s) => cord(s, 0.36, false)), close2); rope.position.set(-0.22, 2.75, 1.18);
  const glow = live.add("fire", loco, shape(fire), close2), flaps = [-1, 1].map((e) => { const o = live.add("flap", loco, shape(firedoor).scale(1, 1, 1), close2); o.position.set(e * 0.215, 1.23, 0.83); return { o, e }; });
  const hands2 = DIALS.map((d) => { const o = live.add("needle", loco, shape((s) => needle(s, d.r)), close2); o.position.set(d.x, d.y, DIAL_Z); return o; });
  coaches.forEach((f) => { const o = live.add("chain", f, shape(chain), () => trainNear() && !now.atMark); o.position.set(WIDE, FLOOR, 0); });
  const gates = GATES.map((x) => { const o = live.add("gate", root, shape(gate), atStation); o.position.set(x - HALF_GATE + 0.02, PLATFORM.y, PLATFORM.z1 - 0.12); return o; });
  const body = live.bake("rails-train", kit);
  body.userData.moves = true;
  const steam = buildSteam();
  group.add(body, steam.mesh);

  const person = new Person(), hands = new T.Group();
  hands.name = "rails.cab.hands"; hands.visible = false; loco.add(hands);
  const wheel = new T.Vector3(), point = (o: T.Object3D, x: number, y: number, z: number) => { o.updateWorldMatrix(true, false); return wheel.set(x, y, z).applyMatrix4(o.matrixWorld).clone(); };
  const state = { whistle: 0, bell: 0, swing: 0, open: now.atMark ? 1 : 0, reg: 0, brk: 0, beat: 0, last: 0, shut: 0 };
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const regulate: Control = { id: "rails.regulator", kind: "lever", object: lever, grip: lever, min: -1, max: 1, value: 0, live: true, set(v) { this.value = clamp(v, -1, 1); if (now.mode !== "driver") return; now.regulator = clasp.value > 0.5 ? 0 : Math.max(0, this.value); if (clasp.value > 0.5) return; const b = Math.max(0, -this.value); if (b !== braking.value) { braking.value = b; now.brake = b; } } };
  const braking: Control = { id: "rails.brake", kind: "lever", object: stopper, grip: stopper, min: 0, max: 1, value: 0, live: true, set(v) { this.value = clamp(v, 0, 1); if (now.mode !== "driver") return; now.brake = this.value; regulate.value = this.value > 0 ? -this.value : Math.max(0, regulate.value); now.regulator = Math.max(0, regulate.value); } };
  // Space holds the brake on for as long as it is down, whatever the regulator says
  const clasp: Control = { id: "rails.stop", kind: "button", object: stopper, grip: stopper, min: 0, max: 1, rest: 0, value: 0, live: true, set(v) { this.value = v; if (now.mode !== "driver") return; now.brake = v > 0.5 ? 1 : Math.max(0, -regulate.value); now.regulator = v > 0.5 ? 0 : Math.max(0, regulate.value); } };
  const pull = (id: "whistle" | "bell", object: T.Object3D, side: 0 | 1): Control => ({ id: `rails.${id}`, kind: "button", object, grip: object, min: 0, max: 1, rest: 0, value: 0, live: true, set(v) { this.value = v; state[id] = v; if (v > 0.5) person.reach(side, wheel.set(object.position.x, object.position.y - 0.38, object.position.z).clone(), false); } });
  const sit = (n: number, row: number, id: string): Spot & { words: string } => ({ id, words: "to sit down", kind: "seat", frame: coaches[n], eye: [-0.12, BENCH.y + 0.74, ROWS[row] + 0.02], yaw: 0, pitch: -0.04, swing: [2.8, 1], from: [0.62, FLOOR, ROWS[row] - 0.1], reach: 0.62, controls: [], free: () => true });
  const cab: Spot & { words: string } = {
    id: "rails.cab", chase: { up: 1.3, far: 11.5, low: -0.1, clear: () => true }, words: "to drive the engine", kind: "seat", frame: loco, eye: EYE, yaw: 0.16, pitch: -0.13, swing: [2.7, 1.1], from: [0.38, FLOOR, 2.1], reach: 0.95, axis: "rails.regulator", keys: { h: "rails.whistle", b: "rails.bell", " ": "rails.stop" }, controls: [regulate, braking, clasp, pull("whistle", whistle, 1), pull("bell", rope, 0)], hands,
    free: () => true, enter() { regulate.value = braking.value = 0; motion.setMode("driver"); }, leave() { state.whistle = state.bell = 0; motion.setMode("auto"); regulate.value = braking.value = 0; },
  };
  const box = (x0: number, z0: number, x1: number, z1: number) => [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]].map(([a, b, c, d]) => ({ a: [a, b] as [number, number], b: [c, d] as [number, number] }));
  const L = CAR_LONG / 2, line = (a: number, b: number, c: number, d: number) => ({ a: [a, b] as [number, number], b: [c, d] as [number, number] });
  const still = () => now.atMark;
  const inside: Floor[] = [
    { id: "rails.cab", frame: loco, y: FLOOR, edge: [[-1.12, 0.6], [1.12, 0.6], [1.12, 2.9], [-1.12, 2.9]], walls: [line(-1, 0.84, 1, 0.84), line(-0.98, 0.7, -0.98, 2.9), line(0.98, 0.7, 0.98, CAB_DOOR[0]), line(0.98, CAB_DOOR[1] + 0.06, 0.98, 2.9), line(-1, 2.74, 1, 2.74), { x: 0.78, z: 1.35, r: 0.05 }], open: still },
    ...coaches.map((f, i): Floor => ({ id: `rails.coach${i}`, frame: f, y: FLOOR, edge: [[-WIDE, -L], [WIDE + 0.08, -L], [WIDE + 0.08, L], [-WIDE, L]], walls: [line(-WIDE, -L, -WIDE, L), line(WIDE, -L, WIDE, -CAR_DOOR), line(WIDE, CAR_DOOR, WIDE, L), line(-WIDE, -L, WIDE, -L), line(-WIDE, L, WIDE, L), ...ROWS.flatMap((z) => box(BENCH.x0, z - 0.02, BENCH.x1 - 0.06, z + 0.16))], open: still })),
  ];
  const seats = coaches.flatMap((_, n) => [2, 3, 4].map((row) => sit(n, row, n === 0 && row === 2 ? "rails.seat" : `rails.seat${n}${row}`)));
  const rides: Rides = { spots: [cab, ...seats], floors: [...floors(still), ...inside], lots };

  const at = new T.Vector3(), push = new T.Vector3(), rests = [new T.Matrix4(), new T.Matrix4()], hold = new T.Matrix4();
  const pose = (dt: number) => {
    frames.forEach((f, i) => { const s = wrap(now.s - back[i]), k = i < 2 ? 1.1 : 2.5, a = spotAt(s + k), b = spotAt(s - k); f.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); f.rotation.set(slope(s), Math.atan2(a[0] - b[0], a[2] - b[2]) + Math.PI, ctx.calm ? 0 : Math.sin(now.turned * 0.9 + i * 1.7) * 0.0035 * Math.min(1, now.speed / 4)); f.updateMatrixWorld(true); });
    for (const { o, r } of rolling) o.rotation.x = -(now.turned / r) % (Math.PI * 2);
    const turn = -now.turned / BIG;
    for (const { e, side, main, head } of rods) {
      const a = turn + (e > 0 ? 0 : Math.PI / 2), y = BIG + Math.cos(a) * 0.22, z = Math.sin(a) * 0.22, pin = DRIVERS[0] + z, drop = y - 0.62, from = pin - Math.sqrt(0.72 ** 2 - drop ** 2);
      side.position.set(0, y, (DRIVERS[0] + DRIVERS[1]) / 2 + z);
      head.position.set(0, 0.62, from);
      main.position.set(0, 0.62, from); main.rotation.x = -Math.asin(drop / 0.72);
    }
    const auto = now.mode === "auto", q = Math.min(1, dt * 9);
    state.reg += ((auto ? now.power * 0.8 : Math.max(0, regulate.value)) - state.reg) * q; state.brk += ((auto ? (now.stopped ? 0.8 : 0) : now.brake) - state.brk) * q;
    lever.rotation.y = 0.35 - state.reg * 0.95; stopper.rotation.y = 0.5 - state.brk * 0.95;
    whistle.position.y = 2.72 - state.whistle * 0.07; rope.position.y = 2.75 - state.bell * 0.07;
    state.open += clamp((now.atMark ? 1 : 0) - state.open, -dt * 1.2, dt * 1.2);
    gates.forEach((o) => { o.rotation.y = state.open * 1.5; });
    const ringing = state.bell > 0.5 || (auto && !now.stopped && now.speed < 2.5);
    state.swing += ((ringing && !ctx.calm ? 0.62 : 0) - state.swing) * Math.min(1, dt * 2.5);
    ringer.rotation.x = Math.sin(ctx.time * 5.6) * state.swing;
    const values = [now.steam, Math.min(1, (now.speed * 2.237) / 30), 1 - state.brk * 0.75];
    hands2.forEach((o, i) => { const want = 2.269 - values[i] * 4.538 + (ctx.calm ? 0 : Math.sin(ctx.time * (3 + i)) * 0.006 * (1 + now.power * 4)); o.rotation.z += (want - o.rotation.z) * Math.min(1, dt * 5); });
    const ajar = 0.55 + now.power * 0.35;
    for (const { o, e } of flaps) o.rotation.y = e > 0 ? Math.PI + ajar : -ajar;
    live.glow(glow, 0.42 + now.power * 0.4 + (ctx.calm ? 0 : 0.1 * Math.sin(ctx.time * 11) * Math.sin(ctx.time * 7.3)));
  };
  const puffs = (dt: number) => {
    if (!trainNear()) { steam.mesh.visible = false; return; }
    const ahead = at.set(0, 0, -1).applyQuaternion(loco.quaternion).multiplyScalar(now.speed * 0.45).clone();
    if (!ctx.calm || now.mode === "driver") {
      const beat = Math.floor(now.turned / ((Math.PI * 2 * BIG) / (now.speed > 4 ? 2 : 4)));
      state.last += dt;
      if (now.speed > 0.05 && beat !== state.beat && state.last > 0.09) { state.beat = beat; state.last = 0; steam.puff(point(loco, 0, 3.05, -2.72), push.copy(ahead).add(new T.Vector3(0, 2.1 + now.power * 1.6, 0)), 0.4 + now.power * 0.22, 1.7 + now.power, 0.3 + now.power * 0.42); }
      else if (now.speed <= 0.05 && state.last > 0.42) { state.last = 0; steam.puff(point(loco, 0, 3.05, -2.72), push.set(0.12, 0.9, 0), 0.26, 2.2, 0.26); if (Math.sin(ctx.time * 0.9) > 0.35) steam.puff(point(loco, 0.8, 0.5, -2.4), push.set(0, 0.2, -0.7), 0.16, 1.2, 0.3); }
      if (state.whistle > 0.5 && state.shut <= 0) { state.shut = 0.06; steam.puff(point(loco, -0.13, 2.98, -0.4), push.copy(ahead).add(new T.Vector3(0, 3, 0)), 0.13, 0.8, 0.7); }
      state.shut -= dt;
    }
    steam.step(dt, ctx.renderer.domElement.height);
  };
  const people = (dt: number) => {
    const on = hands.visible || eye.distanceToSquared(at.set(...EYE).applyMatrix4(loco.matrixWorld)) < 0.02;
    person.group.visible = on;
    if (!on) return;
    person.sit(loco, EYE as [number, number, number], false, true);
    lever.updateMatrix(); stopper.updateMatrix();
    rests[0].copy(lever.matrix).multiply(hold.makeTranslation(...REG.grip)); rests[1].copy(stopper.matrix).multiply(hold.makeTranslation(...BRK.grip));
    person.turn(ctx.camera);
    person.update(dt, rests, ctx.calm ? 0 : Math.sin(ctx.time * 1.55) * 0.002);
  };
  pose(1); live.follow(); way.follow();
  let looked = 1;
  return {
    group, solids, rides, rails: Object.assign(motion, { state, frames, line: LINE, gauge: GAUGE }),
    after() { person.dress(ctx); clear(ctx); },
    update(dt: number) {
      const n = Math.max(1, Math.ceil(dt / 0.04));
      for (let i = 0; i < n && dt > 0; i++) motion.step(dt / n);
      pose(dt); puffs(dt); people(dt); live.follow();
      if ((looked += dt) > 0.4) { looked = 0; way.follow(); wall.visible = atStation(); }
    },
  };
};
