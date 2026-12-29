import { chromium } from "playwright-core";
import { mkdirSync, rmdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
const root = resolve(dirname(new URL(import.meta.url).pathname), "..");
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split("=")));
const seed = Number(args.seed ?? 1), only = args.only ? `&only=${args.only}` : "", jobs = (args.run ?? "tour,ram,weave").split(","), area = args.area ?? "street", [slice, slices] = (args.slice ?? "1/1").split("/").map(Number);
const share = { tour: 26000, ram: Number(args.seconds ?? 40) * 1000, weave: 9000 };
let slot;
while (!slot) {
  for (const n of [0, 1, 2]) { const p = `${root}/.lock${n}`; try { mkdirSync(p); slot = p; break; } catch { try { if (Date.now() - statSync(p).mtimeMs > 150000) rmdirSync(p); } catch {} } }
  if (!slot) await new Promise((r) => setTimeout(r, 400));
}
const harness = async ([seed, area, slice, slices, crowded]) => {
  const { ctx } = window.game, { ride, parts } = ctx, { drive } = parts;
  if (parts.light) parts.light.render = () => {};
  ctx.renderer.render = () => {};
  for (const [name, p] of Object.entries(parts)) if (!["drive", "scooter", ...(crowded ? ["people"] : [])].includes(name)) p.update = () => {};
  if (!crowded) { parts.people.solids = () => []; delete parts.people.closest; }
  let s = seed;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const held = new Set();
  const keys = (...want) => {
    for (const k of [...held]) if (!want.includes(k)) { held.delete(k); dispatchEvent(new KeyboardEvent("keyup", { code: k })); }
    for (const k of want) if (!held.has(k)) { held.add(k); dispatchEvent(new KeyboardEvent("keydown", { code: k, key: k })); }
  };
  const owner = new Map();
  for (const [name, p] of Object.entries(parts)) if (name !== "people") for (const o of (typeof p.solids === "function" ? p.solids() : p.solids) ?? []) owner.set(o, name);
  const info = drive.probe(), soft = new Set(info.soft), fence = new Set(info.fence);
  const AREAS = { street: [-60, 55, -100, 20], plaza: [-60, 55, -206, -100], moat: [-60, 55, -243, -206], castle: [-60, 55, -300, -243], avenue: [55, 137, -206, -90], north: [55, 137, -300, -206], stage: [137, 260, -190, -153], square: [137, 260, -153, -90], terrace: [137, 260, -300, -190] };
  const beyond = (x, z) => (x <= 55 ? x < -57 || z > 8.5 || z < -291 : x > 203 || z > -104 || z < -258 || (x < 146.5 && z > -143) || (x > 95 && x < 134 && z < -192 && z > -226));
  const who = (o) => owner.get(o) ?? (soft.has(o) ? "kerb" : fence.has(o) ? "edge" : "facade");
  const found = new Map();
  const at = (x = ride.x, z = ride.z) => `${x.toFixed(1)},${z.toFixed(1)}`;
  const report = (part, kind, where, value = 0) => { const k = `${part}|${kind}|${where}`, o = found.get(k); if (!o) found.set(k, { part, kind, where, n: 1, value }); else { o.n++; o.value = Math.max(o.value, value); } };
  const crosses = (ax, az, bx, bz, o) => {
    if (!o.a) return false;
    const side = (px, pz, q, r) => (r[0] - q[0]) * (pz - q[1]) - (r[1] - q[1]) * (px - q[0]);
    return side(ax, az, o.a, o.b) * side(bx, bz, o.a, o.b) < 0 && side(o.a[0], o.a[1], [ax, az], [bx, bz]) * side(o.b[0], o.b[1], [ax, az], [bx, bz]) < 0;
  };
  const gap = (o) => Math.min(...[-0.3, -0.1, 0.1, 0.3].map((h) => Math.hypot(ride.x - Math.sin(ride.heading) * h - o.x, ride.z - Math.cos(ride.heading) * h - o.z))) - 0.285;
  const people = () => { const f = parts.people?.solids; return (typeof f === "function" ? f() : f ?? []).filter((o) => "r" in o); };
  let trail = null, clock = null, sim = 0, near = 0, closest = 9, deep = 0, fair = 0, close = false;
  const D = 1 / 30;
  const nearest = () => { const f = parts.people?.closest; return typeof f === "function" ? f().seat : Math.min(9, ...people().map((p) => Math.hypot(p.x - ride.x, p.z - ride.z))); };
  const contact = (o) => {
    const [fx, fz] = [-Math.sin(ride.heading), -Math.cos(ride.heading)];
    let best = 9;
    for (const h of [-0.3, -0.15, 0, 0.15, 0.3]) {
      const x = ride.x + fx * h, z = ride.z + fz * h;
      if (o.a) { const ex = o.b[0] - o.a[0], ez = o.b[1] - o.a[1], t = Math.min(1, Math.max(0, ((x - o.a[0]) * ex + (z - o.a[1]) * ez) / (ex * ex + ez * ez || 1))); best = Math.min(best, Math.hypot(x - o.a[0] - ex * t, z - o.a[1] - ez * t)); }
      else best = Math.min(best, Math.hypot(x - o.x, z - o.z) - o.r);
    }
    return 0.285 - best;
  };
  const tick = (n = 1) => {
    for (let i = 0; i < Math.max(1, Math.round(n / 2)); i++) {
      const [x, z] = [ride.x, ride.z];
      window.game.step(D * 0.99, D);
      sim += D;
      if (clock && ride.z < -40) { const k = Math.ceil(ride.z / 20) * 20; clock[k] ??= +(sim).toFixed(0); }
      fair += D;
      if (trail && Math.floor(sim / 5) > Math.floor((sim - D) / 5)) trail.push(`${sim.toFixed(0)}:${at()}`);
      if (![ride.x, ride.z, ride.heading, ride.speed, ride.lean, ride.bump].every(Number.isFinite)) { report("drive", "NaN", at(x, z)); place(1.9, 1.2, 0); }
      const jump = Math.hypot(ride.x - x, ride.z - z);
      if (jump > 0.3) report("drive", "jump", at(x, z), jump);
      if (jump > 1e-5) for (const o of info.near(x, z)) if (crosses(x, z, ride.x, ride.z, o)) report(who(o), "pass-through", at());
      const y = info.height(ride.x, ride.z), rise = Math.abs(y - info.height(x, z));
      if (wet(ride.x, ride.z)) { report(ride.x > 55 ? "avenue" : "moat", "in the water", at()); place(1.9, 1.2, 0); }
      else if (rise > 0.1) report("ground", "climbs a step", at(), rise);
      if (beyond(ride.x, ride.z)) { report("drive", "escape", at()); place(1.9, 1.2, 0); }
      const into = drive.probe().into;
      deep = into > 0.05 ? deep + 1 : 0;
      if (deep === 8) report(info.near(ride.x, ride.z).filter((o) => contact(o) > 0.03).map(who).filter((v, i, a) => a.indexOf(v) === i).join("+") || "drive", "embedded", at(), into);
      if (fair > 2) {
        const d = nearest(), pace = Math.abs(ride.speed) > 0.1 ? "while riding" : "while standing";
        closest = Math.min(closest, d);
        if (d < 1.1) near++;
        if (d < 1.1 && !close) report("people", `closer than 1.1 m ${pace}`, at(), 1.1 - d);
        close = d < 1.1;
      }
    }
  };
  const place = (x, z, heading) => { keys(); Object.assign(ride, { x, z, heading, speed: 0, steer: 0, throttle: 0 }); deep = 0; fair = 0; };
  const free = (x, z, r = 0.29) => info.near(x, z).every((o) => { if (o.a) { const ex = o.b[0] - o.a[0], ez = o.b[1] - o.a[1], t = Math.min(1, Math.max(0, ((x - o.a[0]) * ex + (z - o.a[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - o.a[0] - ex * t, z - o.a[1] - ez * t) > r; } return Math.hypot(x - o.x, z - o.z) > o.r + r; });
  const banks = await import("/src/parts/moat/plan.ts").catch(() => null), basin = parts.avenue?.height, wet = (x, z) => x > 55 ? (basin ? basin(x, z) < -0.25 : false) : !(Math.abs(x) < 3.25 && z > -242 && z < -222) && (banks ? banks.wet(x, z) && !banks.crossed(x, z, 0.35) : info.height(x, z) < -0.3);
  const C = 0.2, I0 = -300, J0 = -1480, NI = 1400, NJ = 1545, open = new Uint8Array(NI * NJ), roomy = new Uint8Array(NI * NJ), cell = (i, j) => (j - J0) * NI + i - I0, within = (i, j) => i > I0 && j > J0 && i < I0 + NI - 1 && j < J0 + NJ - 1;
  const queue = [Math.round(1.9 / C), Math.round(1.2 / C)], cells = [];
  open[cell(queue[0], queue[1])] = 1;
  let leak = 0;
  while (queue.length) {
    const j = queue.pop(), i = queue.pop(), x = i * C, z = j * C, y = info.height(x, z);
    cells.push([i, j]);
    roomy[cell(i, j)] = free(x, z, 0.42) ? 1 : 0;
    if (wet(x, z) && leak++ < 40) report(x > 55 ? "avenue" : "moat", "open water in reach", at(x, z));
    else if (y < -0.3) report("hub", "height says water on dry ground", `${(Math.round(x / 2) * 2).toFixed(0)},${(Math.round(z / 2) * 2).toFixed(0)}`);
    if (beyond(x, z) && leak++ < 40) report("drive", "map is not sealed", at(x, z));
    if (!within(i, j)) continue;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = cell(i + di, j + dj), nx = x + di * C, nz = z + dj * C;
      if (!free(nx, nz)) continue;
      if (di + dj > 0 && Math.abs(info.height(nx, nz) - y) > 0.12) report("ground", "step with no kerb", `${(Math.round(nx / 3) * 3).toFixed(0)},${(Math.round(nz / 3) * 3).toFixed(0)}`, Math.abs(info.height(nx, nz) - y));
      if (!open[k]) { open[k] = 1; queue.push(i + di, j + dj); }
    }
  }
  const reach = (x, z) => { const i = Math.round(x / C), j = Math.round(z / C); return within(i, j) && open[cell(i, j)] === 1; };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const route = (tx, tz, narrow = false) => {
    const from = new Int32Array(NI * NJ).fill(-1), start = cell(Math.round(ride.x / C), Math.round(ride.z / C)), goal = [Math.round(tx / C), Math.round(tz / C)], line = [start], busy = new Set();
    for (const p of people()) for (let i = -9; i < 10; i++) for (let j = -9; j < 10; j++) if (Math.hypot(i, j) * C < p.r + 0.75) busy.add(cell(Math.round(p.x / C) + i, Math.round(p.z / C) + j));
    from[start] = start;
    for (let q = 0; q < line.length; q++) {
      const k = line[q], i = (k % NI) + I0, j = Math.floor(k / NI) + J0;
      if (Math.hypot(i - goal[0], j - goal[1]) < 3) { const out = []; for (let n = k; ; n = from[n]) { out.unshift([((n % NI) + I0) * C, (Math.floor(n / NI) + J0) * C]); if (n === start) return out; } }
      if (!within(i, j)) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = cell(i + a, j + b); if (from[n] < 0 && (narrow ? open[n] : roomy[n]) && !busy.has(n)) { from[n] = k; line.push(n); } }
    }
    return narrow ? null : route(tx, tz, true);
  };
  const steer = (tx, tz, back = false) => { const want = Math.atan2(-(tx - ride.x), -(tz - ride.z)), off = wrap(want - ride.heading); return Math.abs(off) < 0.07 ? [back ? "KeyS" : "KeyW"] : [back ? "KeyS" : "KeyW", off > 0 ? "KeyA" : "KeyD"]; };
  const shake = () => {
    const [x, z] = [ride.x, ride.z], dial = ride.dial;
    let far = 0;
    ride.dial = 1;
    for (const [a, b] of [["KeyS", "KeyA"], ["KeyW", "KeyD"], ["KeyS", "KeyD"], ["KeyW", "KeyA"], ["KeyS", "KeyS"], ["KeyW", "KeyW"]]) { keys(a, b); for (let i = 0; i < 80; i++) { tick(); far = Math.max(far, Math.hypot(ride.x - x, ride.z - z)); } keys(); tick(25); }
    const by = () => { const hard = info.near(ride.x, ride.z).filter((o) => contact(o) > -0.03).map(who), crowd = people().some((p) => gap(p) < p.r + 0.08); return [...new Set([...hard, ...(crowd ? ["people"] : [])])].join("+") || "drive"; };
    const first = by();
    let kind = far < 0.35 ? "tight" : null;
    for (const [a, b] of [["KeyA", "KeyD"], ["KeyD", "KeyA"]]) for (let i = 0; i < 5 && far < 0.35; i++) {
      for (const pair of [["KeyS", a], ["KeyW", b]]) { keys(...pair); for (let j = 0; j < 70; j++) { tick(); far = Math.max(far, Math.hypot(ride.x - x, ride.z - z)); } }
      keys("KeyW"); for (let j = 0; j < 40; j++) { tick(); far = Math.max(far, Math.hypot(ride.x - x, ride.z - z)); }
    }
    if (far < 0.35) kind = "stuck";
    keys();
    ride.dial = dial;
    if (kind) report(first, kind, at(x, z));
    if (kind === "stuck") return false;
    return true;
  };
  const visit = (id) => {
    const door = info.doors.find((d) => d.id === id), side = Math.sign(door.x), begin = sim, broad = id === "castle" || door.x > 55;
    let spot = null;
    for (const [i, j] of cells) { const x = i * C, z = j * C, d = Math.hypot(x - door.x, z - door.z); if (d < door.reach - 0.3 && d > (broad ? 0 : 1) && (broad || Math.abs(x) < 5.6) && free(x, z, 0.5) && !info.doors.some((o) => o.id !== id && Math.hypot(o.x - x, o.z - z) < d + 0.3)) if (!spot || d < spot[2]) spot = [x, z, d]; }
    if (!spot) { report("shops", "door out of reach", id); return { id, ok: false }; }
    let path = route(spot[0], spot[1]), stall = 0, fails = 0, planned = sim;
    while (sim - begin < 320) {
      if (!path || sim - planned > 2.5) { path = route(spot[0], spot[1]) ?? path; planned = sim; }
      const left = Math.hypot(spot[0] - ride.x, spot[1] - ride.z);
      if (left < 0.75) { keys(); tick(135); if (drive.probe().panel === id) return { id, ok: true, seconds: +(sim - begin - 0.6).toFixed(1), side }; break; }
      const ahead = path?.find((p, i) => i >= path.length - 1 || Math.hypot(p[0] - ride.x, p[1] - ride.z) > 1.1 && path.slice(0, i).some((q) => Math.hypot(q[0] - ride.x, q[1] - ride.z) < 0.7)) ?? spot;
      const off = Math.abs(wrap(Math.atan2(-(ahead[0] - ride.x), -(ahead[1] - ride.z)) - ride.heading));
      if (off > 2 && fails % 2 === 0) { const [, turn] = steer(ahead[0], ahead[1]); keys("KeyS", turn === "KeyA" ? "KeyD" : "KeyA"); } else keys(...steer(ahead[0], ahead[1]));
      const [x, z] = [ride.x, ride.z];
      tick(4);
      stall = Math.hypot(ride.x - x, ride.z - z) < 0.01 ? stall + 4 : 0;
      if (stall > 70 && trail) trail.push(`[held near ${people().filter((p) => Math.hypot(p.x - ride.x, p.z - ride.z) < 4).map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)} r${p.r.toFixed(2)}`).join(" ")}]`);
      if (stall > 70) { fails++; stall = 0; if (fails > 4) shake(); else { keys("KeyS", rnd() > 0.5 ? "KeyA" : "KeyD"); tick(70); } }
    }
    report("drive", `shop not opened, panel ${drive.probe().panel}`, `${id} at ${at()}`);
    return { id, ok: false, seconds: +(sim - begin).toFixed(1) };
  };
  keys("KeyH"); keys(); tick(60);
  const dash = (dial) => { ride.dial = dial; place(1.9, 1.2, 0); keys("KeyW"); const t = sim; while (ride.z > -42.4 && sim - t < 90) { const off = 1.9 - ride.x + Math.sin(ride.heading) * -2; keys("KeyW", ...(Math.abs(off) > 0.25 ? [off > 0 ? "KeyD" : "KeyA"] : [])); tick(); } const out = +(sim - t).toFixed(1); place(1.9, 1.2, 0); tick(20); return out; };
  const lap = (way) => {
    ride.dial = 1;
    place(way > 0 ? -25 : 25, -172, 0);
    const t = sim, m = [0, -172];
    let turned = 0, last = Math.atan2(ride.z - m[1], ride.x - m[0]), top = 0, stall = 0;
    while (Math.abs(turned) < 6.3 && sim - t < 120) {
      const a = last + way * 0.16;
      keys(...steer(m[0] + Math.cos(a) * 25.5, m[1] + Math.sin(a) * 25.5));
      const [x, z] = [ride.x, ride.z];
      tick(4);
      stall = Math.hypot(ride.x - x, ride.z - z) < 0.01 ? stall + 4 : 0;
      if (stall > 90) { shake(); stall = 0; }
      top = Math.max(top, ride.speed);
      const now = Math.atan2(ride.z - m[1], ride.x - m[0]);
      turned += wrap(now - last);
      last = now;
    }
    keys();
    const ok = Math.abs(turned) >= 6.28;
    if (!ok) report("drive", "lap not finished", at());
    return { ok, seconds: +(sim - t).toFixed(1), top: +top.toFixed(2) };
  };
  let list = null;
  window.robot = {
    dash: () => ({ hare: dash(1), start: dash(0.55), tortoise: dash(0) }),
    ride() {
      const out = {}, at_ = {};
      for (const [name, dial] of [["hare", 1], ["start", 0.55]]) {
        ride.dial = dial;
        place(1.9, 1.2, 0);
        const t = sim, way = [[1.7, -60], [0.8, -140], [15, -153.5], [24.5, -166], [24.5, -180], [15, -193], [2, -206], [0, -222], [0, -250], [-1.4, -260]], laps = [];
        for (const [x, z] of way) {
          while (Math.hypot(x - ride.x, z - ride.z) > 1.6 && sim - t < 260) { const off = wrap(Math.atan2(-(x - ride.x), -(z - ride.z)) - ride.heading); keys("KeyW", ...(Math.abs(off) > 0.06 ? [off > 0 ? "KeyA" : "KeyD"] : [])); tick(2); if (drive.probe().panel) drive.close(); }
          laps.push(+(sim - t).toFixed(0));
        }
        keys(); tick(40);
        out[name] = laps.at(-1); at_[name] = laps.join(" ");
      }
      return { out, at_ };
    },
    laps: () => ({ clockwise: lap(1), counter: lap(-1) }),
    castle() {
      ride.dial = 1;
      place(1.9, 1.2, 0);
      clock = {};
      const there = visit("castle"), arch = drive.probe().passed, marks = [...ride.visited];
      drive.close();
      const back = visit("tiktok");
      drive.close();
      return { there, arch, back, marks: marks.includes("castle"), clock };
    },
    east() {
      ride.dial = 1;
      const legs = [];
      trail = [];
      for (const id of ["peerprep", "youtube", "wadio", "openjio"]) { legs.push(visit(id)); drive.close(); }
      return legs;
    },
    whole(ms, state) {
      const end = performance.now() + ms, out = [];
      ride.dial = 1;
      while (state.length && performance.now() < end) { out.push(visit(state.shift())); drive.close(); }
      return { out, state, sim: +sim.toFixed(0) };
    },
    tour(ms, state) { const end = performance.now() + ms, out = []; ride.dial = 1; while (state.length && performance.now() < end) { const id = state.shift(); out.push(visit(id)); drive.close(); } return { out, state }; },
    ram(ms) {
      list ??= info.solids.filter((o) => { const [x, z] = o.a ? [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2] : [o.x, o.z], [x0, x1, z0, z1] = AREAS[area]; return x > x0 && x <= x1 && z > z0 && z <= z1; }).flatMap((o) => { if (!o.a) return [[o, o.x, o.z, null]]; const l = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), n = Math.max(1, Math.round(l / 1.6)); return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [o, o.a[0] + (o.b[0] - o.a[0]) * t, o.a[1] + (o.b[1] - o.a[1]) * t, Math.atan2(o.b[1] - o.a[1], o.b[0] - o.a[0]) + Math.PI / 2]; }); }).filter(([, x, z], n) => n % slices === slice - 1 && [0.5, 0.9, 1.4].some((d) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => reach(x + Math.cos(k * 0.785) * d, z + Math.sin(k * 0.785) * d)))).sort(() => rnd() - 0.5);
      const end = performance.now() + ms;
      let done = 0;
      while (list.length && performance.now() < end) {
        const [o, tx, tz, normal] = list.pop();
        let from = null;
        for (let i = 0; i < 16 && !from; i++) { const a = normal === null ? rnd() * 6.283 : normal + (i % 2) * Math.PI + (rnd() - 0.5) * 1.9, d = (o.r ?? 0) + 1 + rnd() * 0.8, x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d; if (reach(x, z) && free(x, z, 0.6) && people().every((p) => Math.hypot(p.x - x, p.z - z) > p.r + 1)) from = [x, z]; }
        if (!from) continue;
        const back = rnd() < 0.3, h = Math.atan2(-(tx - from[0]), -(tz - from[1])) + (back ? Math.PI : 0);
        place(from[0], from[1], h);
        ride.dial = 1;
        keys(back ? "KeyS" : "KeyW");
        tick(80);
        keys(back ? "KeyS" : "KeyW", rnd() > 0.5 ? "KeyA" : "KeyD");
        tick(70);
        const [x, z] = [ride.x, ride.z];
        keys(back ? "KeyW" : "KeyS");
        tick(75);
        if (Math.hypot(ride.x - x, ride.z - z) < 0.15) shake();
        done++;
        drive.close();
      }
      keys();
      return { done, left: list.length };
    },
    weave(ms) {
      const end = performance.now() + ms, t = sim, [bx, bz] = { street: [1.9, 1.2], plaza: [0, -140], moat: [0, -212], castle: [-1.4, -260], avenue: [98, -178], north: [80, -235], stage: [150, -160], square: [165, -152], terrace: [178, -190] }[area];
      place(bx, bz, 0);
      while (performance.now() < end) {
        if (rnd() < 0.08) ride.dial = rnd();
        const go = rnd() < 0.72 ? "KeyW" : rnd() < 0.7 ? "KeyS" : "KeyH", turn = rnd(), x = ride.x, z = ride.z;
        keys(go, ...(turn < 0.36 ? ["KeyA"] : turn < 0.72 ? ["KeyD"] : []));
        tick(20 + Math.floor(rnd() * 130));
        if (go !== "KeyH" && Math.hypot(ride.x - x, ride.z - z) < 0.02 && rnd() < 0.3) shake();
      }
      keys();
      return +(sim - t).toFixed(0);
    },
    trail: () => trail?.join(" "),
    result: () => ({ sim: +sim.toFixed(0), found: [...found.values()], closest: +closest.toFixed(2), secondsNear: +(near / 30).toFixed(1), people: people().length, solids: info.solids.length, ramps: info.ramps.length, area: +(cells.length * C * C).toFixed(0), unreachable: info.doors.filter((d) => !cells.some(([i, j]) => Math.hypot(i * C - d.x, j * C - d.z) < d.reach - 0.1)).map((d) => d.id), water: cells.filter(([i, j]) => wet(i * C, j * C)).length, north: +Math.min(...cells.map(([, j]) => j * C).filter((_, i) => i % 7 === 0)).toFixed(1) }),
  };
};
let b;
const clock = Date.now(), noise = new Map();
try {
  b = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const log = (t) => noise.set(t.slice(0, 220), (noise.get(t.slice(0, 220)) ?? 0) + 1);
  p.on("console", (m) => ["error", "warning"].includes(m.type()) && log(m.text()));
  p.on("pageerror", (e) => log(`uncaught ${e.message}`));
  await p.goto(`http://localhost:4400/?still${only}`);
  await p.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 170000 });
  await p.evaluate(harness, [seed, area, slice, slices, args.people ? args.people === "yes" : area === "street" || jobs.some((j) => ["tour", "east", "whole"].includes(j))]);
  console.log("ready", ((Date.now() - clock) / 1000).toFixed(1), "s");
  if (jobs.includes("tour")) {
    console.log("seconds from start to Center Street", JSON.stringify(await p.evaluate(() => window.robot.dash())));
    let state = ["about", "propel", "projects", "school", "resume", "shopee", "kisi", "skills", "tiktok"];
    const end = Date.now() + share.tour;
    while (state.length && Date.now() < end) { const r = await p.evaluate(([ms, s]) => window.robot.tour(ms, s), [4000, state]); state = r.state; for (const o of r.out) console.log(`  ${o.ok ? "opened" : "FAILED"} ${o.id} ${o.seconds ?? "-"} s`); }
    if (state.length) console.log("  out of time before", state.join(", "));
  }
  if (jobs.includes("castle")) console.log("castle and back", JSON.stringify(await p.evaluate(() => window.robot.castle())));
  if (jobs.includes("east")) {
    for (const o of await p.evaluate(() => window.robot.east())) console.log(`  ${o.ok ? "opened" : "FAILED"} ${o.id} ${o.seconds ?? "-"} s`);
    if (args.trail) console.log(await p.evaluate(() => window.robot.trail()));
    console.log("home", JSON.stringify(await p.evaluate(() => window.robot.whole(20000, ["tiktok"]))));
  }
  if (jobs.includes("whole")) {
    let state = ["about", "projects", "tiktok", "castle", "peerprep", "youtube", "wadio", "openjio", "about"];
    const end = Date.now() + 50000;
    while (state.length && Date.now() < end) { const r = await p.evaluate(([ms, s]) => window.robot.whole(ms, s), [4000, state]); state = r.state; for (const o of r.out) console.log(`  ${o.ok ? "opened" : "FAILED"} ${o.id} ${o.seconds ?? "-"} s`); if (!state.length) console.log("street, castle, Tomorrow and home in", r.sim, "s"); }
    if (state.length) console.log("  out of time before", state.join(", "));
  }
  if (jobs.includes("ride")) console.log("seconds from start to the courtyard", JSON.stringify(await p.evaluate(() => window.robot.ride())));
  if (jobs.includes("plaza")) console.log("plaza laps", JSON.stringify(await p.evaluate(() => window.robot.laps())));
  if (jobs.includes("ram")) console.log(`rammed ${area}`, JSON.stringify(await p.evaluate((ms) => window.robot.ram(ms), share.ram)));
  if (jobs.includes("weave")) console.log(`weaved ${area} for`, await p.evaluate((ms) => window.robot.weave(ms), share.weave), "simulated seconds");
  const r = await p.evaluate(() => window.robot.result());
  const { found, ...rest } = r;
  console.log(JSON.stringify(rest));
  const parts = [...new Set(found.map((f) => f.part))].sort();
  if (!found.length) console.log("no faults");
  for (const part of parts) for (const kind of [...new Set(found.filter((f) => f.part === part).map((f) => f.kind))]) { const hits = found.filter((f) => f.part === part && f.kind === kind); console.log(`${part}: ${kind} x${hits.length}, worst ${Math.max(...hits.map((h) => h.value)).toFixed(2)}, at ${hits.slice(0, 8).map((h) => h.where).join("  ")}`); }
  for (const [t, n] of [...noise].slice(0, 12)) console.log(`console x${n}: ${t.split("\n")[0]}`);
  if (args.out) writeFileSync(args.out, JSON.stringify(r, null, 1));
  console.log("took", ((Date.now() - clock) / 1000).toFixed(0), "s");
} finally {
  await b?.close();
  try { rmdirSync(slot); } catch {}
}
