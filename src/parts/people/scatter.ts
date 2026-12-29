import { LOTS } from "../../core/plan";
import type { Ctx } from "../../core/types";
import { play } from "./guests";
import type { Guest, Role } from "./guests";
import { at, EDGES, kerb } from "./net";
import type { Ground } from "./net";
import type { Clip } from "./rig";
import { benches, doorways, ledges, patio, tables } from "./seats";
import type { Seat } from "./seats";
import type { Agent, Group, Sim, Spot } from "./walk";

type Mark = [number, number, number];
const N = Math.PI;
const CHAT: Mark[] = [
  [-4.1, -5.2, 3], [4.9, -7.9, 2], [-6.5, -14.4, 3], [7, -19.2, 2], [-3.9, -21.8, 4], [4.7, -26.3, 3], [-6.3, -31.6, 2], [-3.6, -40.8, 3], [6.9, -33.6, 2], [2.6, -46, 4], [-6.2, -52.5, 3], [6.6, -57.8, 3], [-7.4, 5.2, 3], [7.4, 4.4, 2],
  [3.4, -66, 3], [-4.4, -71.5, 4], [6, -80, 3], [-6, -88, 2], [2.4, -95, 3], [-3.2, -108, 3], [5.6, -113, 4], [-6, -120.5, 3], [6.6, -128, 2], [-5, -135.5, 4],
  [7, -143.5, 4], [-8.4, -144.8, 3], [23.8, -158, 3], [-25, -160, 4], [29, -167, 2], [-29, -178, 3], [23, -194.5, 3], [-22, -197, 2], [4.6, -200.6, 3], [-6.4, -201.4, 4], [10.4, -206.4, 3], [-9.4, -208, 3], [-3.2, -199.4, 3], [8, -201.8, 4], [-11.6, -204.6, 3], [2.8, -209.6, 2], [-2.8, -210.4, 3], [6.8, -211.6, 3], [-6.4, -212.2, 2], [13.6, -203.4, 2], [3.4, -146, 3], [-13.6, -197.6, 3], [13, -198, 2],
  [47, -164.6, 3], [49.4, -175.8, 4], [55.4, -190, 2], [66, -187.4, 3], [57, -161, 3], [76.6, -161.4, 2], [80.6, -181.2, 3], [97, -179, 2], [110.6, -169.4, 4], [113, -163.6, 3], [124.6, -163.6, 3], [134.4, -163, 2], [112, -175.6, 3], [126.4, -178.2, 3], [135.4, -179.4, 3], [142.6, -159.2, 3],
  [150.6, -155, 4], [161.4, -154.4, 3], [167, -150.8, 3], [181, -150.6, 4], [189.4, -147, 3], [189, -135.4, 3], [165.4, -136, 3], [170.6, -128, 2], [180.6, -131.8, 3], [163.4, -140, 2], [187.4, -163.6, 3], [179.4, -164.4, 3], [178.6, -176.6, 2], [185, -179.6, 3], [172.6, -192.6, 4], [178, -198.4, 3], [178.2, -206.4, 3], [174.4, -215.6, 2],
  [158.6, -229, 3], [171.4, -231.4, 3], [184, -231.6, 3], [146, -240, 3], [136.6, -243.6, 4], [124, -237.6, 2], [111, -236.2, 3], [92, -237.6, 2], [77, -235.8, 3], [64, -243.4, 4], [54.6, -236.4, 3], [44, -221.6, 2],
  [-60, -175.4, 3], [-74, -176.6, 4], [-88, -177.6, 3], [-97, -183.6, 4], [-109.4, -184, 3], [-112, -187.4, 2], [-121.6, -184, 4], [-129, -186, 3], [-104, -192.6, 3], [-99, -203.6, 3], [-107.6, -202.8, 4], [-93, -208.6, 3], [-136, -193.4, 3], [-138.4, -177, 2], [-136.4, -161, 3], [-138.6, -143, 3], [-136.4, -124.6, 4], [-131, -108.6, 3], [-124.4, -128.6, 4], [-118.8, -124.4, 3], [-127.6, -122, 3], [-114, -108.6, 3], [-107.6, -114.8, 4], [-96, -114, 3], [-84.6, -121, 3], [-78, -124, 4], [-76.4, -131.6, 2], [-71, -143, 4], [-65, -150.6, 3], [-48.6, -147.6, 3], [-70.6, -160, 2],
  [-5, -259, 3], [5.4, -262, 4], [-4.2, -266.4, 2], [0.8, -274.4, 3], [-3.2, -281, 3], [6.2, -257.6, 2], [-7.6, -256.4, 3],
];
const PHOTO: [number, number, number, number][] = [
  [-1.7, -15.2, 0, 5], [3.4, -36.5, 0, 4], [-2.8, -61, 0, 4], [2, -84, 0, 4], [-2, -127, 0, 5], [2.4, -149.4, 0, 5], [-10.4, -150.6, 0.4, 4], [-4.8, -214.8, 0, 5], [4.6, -213.4, 0, 5], [-7.4, -207.4, 0.1, 4], [6.6, -204.6, -0.1, 4], [3, -196.4, 0, 4], [46.8, -168.4, -N / 2, 5], [47.4, -176.6, -N / 2 - 0.2, 4], [104.6, -165.2, N / 2 + 0.3, 4], [172.4, -133.6, 2.8, 4], [184.4, -152.4, 2.7, 5], [150, -238.6, 1, 4], [131, -238.4, 0.6, 5], [178.6, -186.6, 0.6, 4], [-92, -181.6, N, 4], [-115, -183.6, -N / 2, 5], [-101.6, -196, N, 4], [-136.6, -181, -N / 2, 4], [-137, -155, -N / 2, 4], [-99.6, -116, 0.2, 4], [-76, -127.6, 0, 5], [-61.6, -151, N / 2, 4], [-3.2, -260.6, N, 5], [3.2, -266, N, 4],
];
const LOOK: [number, number, number, number][] = [
  [-3, -217.4, N, 2], [3.2, -216.4, N, 3], [8.4, -210.8, N + 0.3, 2], [-9.6, -211.6, N - 0.3, 2], [1.6, -203.8, N, 2], [-2.6, -204.6, N, 3], [2.6, -141, N, 2], [-1.2, -164.6, N, 2], [48.4, -171.2, N / 2, 3], [52, -183.6, 0.7, 2], [54.4, -160.4, 2.6, 3], [67.4, -184.8, -0.46, 2], [65.6, -159.9, -2.9, 2], [181, -173.6, -N / 2, 3], [157.4, -156.6, 2.7, 2], [167.6, -131.6, -0.37, 3], [184.6, -139, -0.45, 2], [178.4, -157.4, -2.3, 2], [160, -237.4, N, 3], [172, -237, N, 2], [142, -240.6, 2.2, 3], [186, -238.6, -2.5, 3], [119, -236.4, -2.8, 2], [88, -233.6, 2.8, 2], [-81, -176.4, -N / 2, 2], [-106.6, -188, N, 3], [-125, -187.6, -N / 2, 2], [-139, -190, -N / 2, 3], [-139, -172.6, -N / 2, 2], [-139.4, -147, -N / 2, 3], [-139.4, -128, -N / 2, 2], [-90.6, -114.6, 0, 3], [-118.6, -127.6, N / 2, 2], [-125.4, -120.4, 0.24, 2], [-126.6, -141, N / 2, 2], [-73.6, -147, N / 2, 2], [-98, -207.6, N, 3], [4.4, -270.5, 0, 1], [-3.6, -272, 0, 3], [-1.2, -265.5, 0, 2], [1.2, -179.6, N, 1], [-5, -98, N, 2],
];
const LEAN: Mark[] = [[162.4, -239, 2], [165.6, -239, 2], [178, -239.6, 2], [187, -245.6, 2], [190.6, -247.6, 2], [1.8, -226.6, 2], [-1.8, -227.2, 2], [2.6, -229.95, 2], [-2.6, -230.05, 2], [-1.8, -233, 1], [1.8, -232.8, 2], [2.5, -235.7, 1], [-2.6, -235.6, 2], [4.75, -218.5, 1], [-4.75, -218.5, 1]];
const QUEUE: [number, number, number, number, number, number][] = [
  [158.1, -207.4, 0.02, -0.72, -N / 2, 4], [158.1, -201.4, 0.02, 0.72, -N / 2, 4], [153.4, -126.6, 0.3, -0.68, 0, 4], [170.4, -120.6, 0.62, -0.36, -1.05, 4], [85.4, -165.2, -0.72, 0.6, 1.9, 3],
];
const ALONE: Mark[] = [
  [50.6, -187, 1.2], [63.6, -161, 2.8], [74.8, -165, -2], [94.6, -174.6, -1.3], [106, -168.4, 0.4], [118, -168.6, 2.6], [129.6, -169, -0.5], [120, -178.6, 1.4], [141.6, -165.6, -2.6], [152.6, -159, 1.1], [175, -155.6, -2.8], [191, -140, -1.6], [168.6, -138, 1], [186, -131.6, -2.2], [172, -125.6, 0.4], [188.4, -176, -1.8], [178.6, -193.6, -0.8], [173.4, -206.6, 1.3], [180, -224.6, -2.6], [163.6, -233.6, 2.6], [133, -234.6, -0.6], [99, -237, 1.5], [70, -237, -1.2], [152.4, -184, 0.3],
  [-66, -172, 1.4], [-90, -175.6, -1.7], [-119, -188.4, 2.6], [-101, -190, 0.3], [-134.6, -198, -1.4], [-135.6, -168.6, -1.7], [-136.6, -137, 1.2], [-126, -106.6, 0.8], [-110, -110, -2.4], [-87.6, -118, 1.6], [-80.6, -129, 0.4], [-60, -148, -1.2],
  [-5, -11.9, 1.9], [6.9, -13.7, -1.4], [-6.9, -24, 1.2], [5.3, -20.4, -2.2], [-6.8, -38.3, 1.7], [6.7, -37.9, -1.2], [-4.6, -45.2, 2.6], [5, -50.6, 3], [-6.2, -65, 1.4], [6, -72, -1.5], [-6, -80, 1.6], [6, -101, -2], [-6.6, -113, 1], [-7.6, -137.6, 0.6], [7.8, -138.6, -2.4],
  [21, -196, 2.6], [-24.6, -193.6, 1.4], [-10.8, -203, 2.8], [11.8, -210.6, 3], [5.4, -215.6, 2.4], [-6.6, -262.6, 0.7], [2.2, -258.4, 0.2], [1.6, -283, 0.4], [-27.4, -167.6, 1.5], [28.6, -176.6, -1.4],
];
const KERB: Mark[] = [[-1, -8.4, 1], [-1, -10.6, 1], [1, -10.3, 1], [1, -12.7, 1], [1, -16.8, 1], [1, -19.1, 1], [-1, -26.4, 2], [-1, -29.2, 1], [1, -31.4, 2], [1, -34, 1], [-1, -35.6, 2], [-1, -38.4, 1], [1, -52, 2], [-1, -58, 2], [1, -55, 1], [-1, -61.5, 1], [1, -63, 2], [-1, -76, 2], [1, -84, 1], [-1, -92, 2]];

export function scatter(ctx: Ctx, ground: Ground, guests: Guest[], groups: Group[], bags: { x: number; z: number; yaw: number; group: Group; on: boolean }[], sim: () => Sim, clips: Record<string, Clip>, rand: () => number) {
  const who = new Map<Agent, Guest[]>();
  for (const g of guests) who.set(g.agent, [...(who.get(g.agent) ?? []), g]);
  const spots: Spot[] = [];
  const add = (kind: Spot["kind"], x: number, z: number, yaw: number, n: number) => spots.push({ kind, x, z, yaw, n, taken: null });
  const loose = (x: number, z: number, gap: number) => (ground.clear(x, z) < gap ? ground.against(x, z, gap) : { x, z });
  for (const [x, z, n] of CHAT) { const q = loose(x, z, 1.05); add("chat", q.x, q.z, rand() * 6.28, n); }
  for (const [x, z, yaw, n] of PHOTO) add("photo", x, z, yaw, n);
  for (const [x, z, yaw, n] of LOOK) add("look", x, z, yaw, n);
  for (const [x, z, n] of LEAN) { const q = ground.against(x, z, 0.3); add("lean", q.x, q.z, q.yaw, n); if (x > 55) spots[spots.length - 1].high = 1.05; }
  for (const [x, z, yaw] of ALONE) { const q = loose(x, z, 0.5); add("alone", q.x, q.z, yaw, 1); }
  for (const [s, z, n] of KERB) add("kerb", s, z, (-s * Math.PI) / 2, n);
  const doors = doorways(ctx);
  for (const [x, z, dx, dz, yaw, n] of QUEUE) spots.push({ kind: "queue", x, z, yaw, n, taken: null, chairs: Array.from({ length: n }, (_, i) => ({ x: x + dx * i * 1.08, z: z + dz * i * 1.08, yaw: i ? Math.atan2(-dx, -dz) : yaw })) });
  for (const t of [...tables(ctx), ...patio(ctx)]) spots.push({ kind: "table", x: t.x, z: t.z, yaw: 0, n: t.chairs.length, taken: null, chairs: t.chairs });
  for (const l of ledges(ground, doors)) spots.push({ kind: "ledge", x: l.x, z: l.z, yaw: l.yaw, n: 2, taken: null, high: l.high });
  // the street's benches say which way the player looks out from them, half a turn from the way a visitor faces; one of Tomorrow's was never built
  for (const b of [...((ctx.parts.green?.benches as Seat[]) ?? []).map((q) => ({ ...q, yaw: q.yaw + Math.PI })), ...((ctx.parts.hub?.benches as Seat[]) ?? []).filter((q) => q.x < 55), ...benches().filter((q) => !(q.x > 146 && q.x < 147 && q.z < -169))]) add("bench", b.x, b.z, b.yaw, Math.abs(b.z + 32) < 1.6 ? 1 : 2);
  const mid = (LOTS[3].a[1] + LOTS[3].b[1]) / 2;
  for (const [x, z, yaw] of [[-6.95, -9.2, N / 2], [7.15, -24.6, -N / 2], [-7.15, mid, N / 2], [-9, -154.8, 3.56], [-13.8, -182.3, -2.35], [-3.6, -220.4, 0.5], [4.4, -255, N - 0.4], [104, -172.6, N / 2], [184.4, -168.6, 0.2], [173.4, -190, 0.4]] as Mark[]) { const q = loose(x, z, 0.45); add("staff", q.x, q.z, yaw, 1); }

  const open = spots.filter((s) => (s.x < 40 && s.x > -52) || !["chat", "look", "photo", "alone", "queue", "staff"].includes(s.kind) || ground.clear(s.x, s.z) > (s.x < -52 ? 0.45 : 0.3));
  spots.splice(0, spots.length, ...open);

  const cam = { x: 0, z: 0, fx: 0, fz: -1, edge: 0.58 };
  const visible = (x: number, z: number) => {
    const [ox, oz] = [x - cam.x, z - cam.z];
    const d = Math.hypot(ox, oz);
    return d < 4 || (ox * cam.fx + oz * cam.fz) / d > cam.edge;
  };
  const corridor = (x: number, z: number) => {
    const m = sim().me;
    const [ox, oz] = [x - m.x, z - m.z];
    const d = Math.hypot(ox, oz);
    const ahead = ox * m.fx + oz * m.fz;
    return d < 2.9 || (ahead > -1 && ahead < 7 && Math.abs(ox * m.fz - oz * m.fx) < (z < -221 && z > -252 ? 1.15 : 2 + Math.max(0, ahead) * 0.24));
  };
  const inDoor = (s: Spot) => s.kind !== "queue" && s.kind !== "table" && doors.some((d) => Math.hypot(d.x - s.x, d.z - s.z) < 3.2);
  const crowded = (g: Group, x: number, z: number, gap: number) => {
    const mine = g.agents.map((a) => who.get(a)![0].cast);
    return groups.some((o) => o !== g && !o.parked && o.agents.some((a) => {
      const d = Math.hypot(a.x - x, a.z - z);
      return d < gap || (d < 5 && mine.includes(who.get(a)![0].cast));
    }));
  };
  const set = (a: Agent, x: number, z: number, yaw: number) => {
    Object.assign(a, { x, z, yaw, hx: x, hz: z, hyaw: yaw, vx: 0, vz: 0, dx: 0, dz: 0, speed: 0, alert: 0, move: undefined, halt: undefined, round: 0 });
    for (const g of who.get(a)!) Object.assign(g, { snap: true, glance: 0, wave: 0, turn: 0 });
  };
  const wanted = (x: number, z: number, fresh: boolean) => {
    const m = sim().me;
    const d = Math.hypot(x - m.x, z - m.z);
    if (d > 62) return false;
    if (fresh) return !corridor(x, z);
    return visible(x, z) ? d > 53 : d > 16;
  };
  const free = (g: Group) => {
    if (g.spot) g.spot.taken = null;
    g.spot = null;
    for (const b of bags) if (b.group === g) b.on = false;
  };

  const stroll = (g: Group, fresh: boolean) => {
    const m = sim().me;
    const close = EDGES.filter((e) => { const i = e.x.length >> 1; return Math.hypot(e.x[i] - m.x, e.z[i] - m.z) < 62 + e.long / 2; });
    const total = close.reduce((n, e) => n + e.long * e.busy, 0);
    for (let t = 0; t < (fresh ? 160 : 20); t++) {
      let r = rand() * total;
      const e = close.find((k) => (r -= k.long * k.busy) <= 0) ?? close[0];
      if (!e) return false;
      const s = rand() * e.long;
      const q = at(e, s);
      if (e.narrow && g.wide > 1.9 && t < 20) continue;
      const lane = (rand() * 2 - 1) * 0.86;
      const half = g.wide / 2 + 0.3;
      const off = q.w > half ? Math.max(-q.w + half, Math.min(q.w - half, lane * q.w)) : 0;
      const [x, z] = [q.x - q.tz * off, q.z + q.tx * off];
      if (!wanted(x, z, fresh) || ground.clear(x, z) < 0.4 || crowded(g, x, z, 1.5 + g.wide / 2)) continue;
      const dir = rand() < (e.a === "south" || e.a === "street" || e.a === "fore" || e.a === "deck" ? 0.64 : 0.5) ? 1 : -1;
      Object.assign(g, { edge: e, s, dir, off, lane, side: 0, x, z, wait: 0, rest: 2 + rand() * 45, hx: q.tx * dir, hz: q.tz * dir, file: e.narrow ? 0.8 : 0 });
      const yaw = Math.atan2(g.hx, g.hz);
      for (const a of g.agents) {
        sim().home(a);
        set(a, a.hx, a.hz, yaw);
        Object.assign(a, { vx: g.hx * g.pace, vz: g.hz * g.pace, dx: g.hx * g.pace, dz: g.hz * g.pace });
      }
      if (g.agents.some((a) => ground.clear(a.x, a.z) < 0.22 || (fresh && corridor(a.x, a.z)))) continue;
      return true;
    }
    return false;
  };

  const settle = (g: Group, spot: Spot) => {
    const { x, z, yaw } = spot;
    const n = g.agents.length;
    const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
    const role = (a: Agent, r: Role) => who.get(a)!.forEach((p) => play(p, r, clips, rand));
    const row = (i: number, m: number, gap: number, out = 0) => { const o = (i - (m - 1) / 2) * gap; return [x + fz * o + fx * out, z - fx * o + fz * out] as const; };
    g.agents.forEach((a, i) => {
      a.fixed = ["bench", "kerb", "table", "ledge", "lean"].includes(spot.kind);
      if (spot.kind === "chat") {
        const h = yaw + (i / n) * N * 2 + (rand() - 0.5) * 0.5;
        const r = n === 2 ? 0.42 : n === 1 ? 0 : 0.56 + rand() * 0.14;
        set(a, x + Math.sin(h) * r, z + Math.cos(h) * r, h + N + (rand() - 0.5) * 0.7);
        role(a, n === 1 ? "alone" : "chat");
      } else if (spot.kind === "photo") {
        if (!i) set(a, x + fx * 2.9 + fz * 0.3, z + fz * 2.9 - fx * 0.3, yaw + N - 0.1);
        else {
          const m = n - 1;
          const [px, pz] = row(i - 1, m, 0.41, i % 2 ? 0 : 0.14);
          set(a, px, pz, yaw + (i - 1 - (m - 1) / 2) * -0.2 + (rand() - 0.5) * 0.24);
        }
        role(a, i ? "subject" : "taker");
      } else if (spot.kind === "kerb") {
        const pz = z - i * 0.62;
        const px = kerb(x, pz) + x * 0.16;
        set(a, px, pz, yaw + (rand() - 0.5) * 0.7);
        role(a, "kerb");
      } else if (spot.kind === "table" || spot.kind === "queue") {
        const c = spot.chairs![i];
        set(a, c.x + (spot.kind === "queue" ? (rand() - 0.5) * 0.16 : 0), c.z, c.yaw + (rand() - 0.5) * (spot.kind === "queue" ? 0.5 : 0.1));
        role(a, spot.kind);
        if (spot.kind === "table") for (const p of who.get(a)!) { p.seat = c.top ? c.top - ground.height(c.x, c.z) : 0.46; p.board = c.top ? c.top + 0.311 - ground.height(c.x, c.z) : 0.8; }
      } else if (spot.kind === "bench" || spot.kind === "ledge") {
        const [px, pz] = n === 1 ? row(0, 1, 0, 0.02) : row(i, n, 0.8, 0.02);
        const o = n === 1 ? (rand() - 0.5) * 0.6 : 0;
        set(a, px + fz * o, pz - fx * o, yaw);
        role(a, "bench");
        if (spot.high) for (const p of who.get(a)!) p.seat = spot.high;
      } else {
        const [px, pz] = row(i, n, 0.58 + rand() * 0.1);
        set(a, px, pz, yaw + (spot.kind === "staff" ? 0 : (rand() - 0.5) * 0.4));
        role(a, spot.kind === "staff" ? "staff" : spot.kind === "look" ? "look" : spot.kind === "lean" ? "lean" : "alone");
      }
      if (a.fixed) a.r = spot.kind === "lean" ? 0.3 : 0.42;
      else a.r = who.get(a)![0].kid ? 0.24 : 0.3;
    });
    g.agents.forEach((a, i) => who.get(a)!.forEach((p) => (p.watch = spot.kind === "photo" ? (i ? g.agents[0] : g.agents[1]) : n > 1 && spot.kind !== "look" ? g.agents[(i + 1) % n] : null)));
    for (const b of bags) if (b.group === g) {
      const a = g.agents[0];
      const side = spot.kind === "kerb" ? spot.x : 0;
      Object.assign(b, { x: side ? a.x + side * 0.4 : a.x + fz * 0.75 + fx * 0.15, z: side ? a.z + 0.34 : a.z - fx * 0.75 + fz * 0.15, yaw: yaw + N + rand() - 0.5, on: true });
    }
    g.x = x;
    g.z = z;
    if (spot.kind === "kerb") g.x = g.agents[0].x;
    g.spot = spot;
    spot.taken = g;
  };
  const fits = (g: Group, s: Spot) => {
    const n = g.agents.length;
    if (s.taken || n > s.n) return false;
    if (g.kind === "sit") return s.kind === "bench" || s.kind === "kerb" || s.kind === "ledge" || s.kind === "table";
    if (g.kind === "staff") return s.kind === "staff";
    if (s.kind === "photo") return n > 2;
    if (s.kind === "queue") return n > 2;
    if (s.kind === "table") return n > 1 && g.agents.every((a) => who.get(a)!.every((p) => !p.look.pack));
    if (s.kind === "chat") return n > 1 && n >= s.n - 1;
    return s.kind === "look" || s.kind === "lean" || (s.kind === "alone" && n === 1);
  };
  const stand = (g: Group, fresh: boolean) => {
    const m = sim().me;
    const list = spots.filter((s) => Math.hypot((s.kind === "kerb" ? 0 : s.x) - m.x, s.z - m.z) < 70 && fits(g, s) && !inDoor(s));
    const rank = (s: Spot) => rand() * ((s.x < 30 && s.z < -195 && s.z > -237) || s.kind === "queue" || s.kind === "table" ? 0.5 : s.x > 84 && s.x < 192 && s.z > -190 ? 0.65 : 1) * (s.kind === "lean" || s.kind === "photo" ? 0.45 : s.kind === "look" ? 0.7 : 1) * (fresh ? 0.35 + Math.min(1.2, Math.hypot((s.kind === "kerb" ? 0 : s.x) - m.x, s.z - m.z) / 40) : 1);
    const order = new Map(list.map((s) => [s, rank(s)]));
    list.sort((a, b) => order.get(a)! - order.get(b)!);
    for (let t = 0; t < 40 && list.length; t++) {
      const i = 0;
      const [s] = list.splice(i, 1);
      const x = s.kind === "kerb" ? kerb(s.x, s.z) : s.x;
      if (!wanted(x, s.z, fresh) || crowded(g, x, s.z, g.kind === "sit" ? 1.25 : 1.5)) continue;
      if (s.kind === "photo" && !fresh && !wanted(x + Math.sin(s.yaw) * 2.9, s.z + Math.cos(s.yaw) * 2.9, false)) continue;
      if (g.spot) free(g);
      settle(g, s);
      return true;
    }
    return false;
  };
  const place = (g: Group, fresh: boolean) => (g.kind === "walk" ? stroll(g, fresh) : stand(g, fresh));

  let tick = 0;
  let turn = 0;
  const look = () => {
    const e = ctx.camera.matrixWorld.elements;
    const l = Math.hypot(e[8], e[10]) || 1;
    Object.assign(cam, { x: ctx.camera.position.x, z: ctx.camera.position.z, fx: -e[8] / l, fz: -e[10] / l, edge: Math.cos(Math.min(1.5, Math.atan(Math.tan((ctx.camera.fov * Math.PI) / 360) * ctx.camera.aspect) + 0.16)) });
  };
  /** somebody who came off a ride goes on along the nearest way */
  const rejoin = (g: Group) => {
    const a = g.agents[0]; let best = 1e9;
    for (const e of EDGES) for (let i = 0; i < e.x.length; i += 2) { const d = Math.hypot(e.x[i] - a.x, e.z[i] - a.z); if (d < best) { best = d; Object.assign(g, { edge: e, s: (i / (e.x.length - 1)) * e.long, dir: 1, off: 0, lane: 0, side: 0, x: e.x[i], z: e.z[i], hx: e.tx[i], hz: e.tz[i], file: 0 }); } }
    Object.assign(g, { wait: 0, ride: false, parked: false, leaving: false, fade: 1 });
  };
  return {
    rejoin, set,
    spots,
    fresh() {
      for (const g of groups) {
        free(g);
        g.parked = true;
      }
      for (const g of [...groups].sort((a, b) => (a.kind === "walk" ? 1 : 0) - (b.kind === "walk" ? 1 : 0) || b.agents.length - a.agents.length)) {
        g.parked = Boolean(g.ride) || !place(g, true);
        g.fade = g.parked ? 0 : 1;
        g.leaving = false;
      }
    },
    tend(dt: number) {
      look();
      tick++;
      const m = sim().me;
      const start = performance.now();
      for (let k = 0; k < groups.length && performance.now() - start < 0.35; k++) {
        turn = (turn + 1) % groups.length;
        const g = groups[turn];
        if (!g.parked || g.ride || !place(g, false)) continue;
        g.parked = false;
        g.fade = g.agents.some((a) => visible(a.x, a.z)) ? 0 : 1;
        break;
      }
      groups.forEach((g, i) => {
        if (g.leaving) {
          const seen = g.agents.some((a) => visible(a.x, a.z));
          if (seen && g.fade === 1 && Math.hypot(g.x - m.x, g.z - m.z) < 60) {
            g.leaving = false;
            return;
          }
          g.fade = seen ? Math.max(0, g.fade - dt / 1.1) : 0;
          if (g.fade > 0) return;
          g.leaving = false;
          g.parked = true;
          free(g);
        } else if (!g.parked && g.fade < 1) g.fade = Math.min(1, g.fade + dt / 1.1);
        if ((tick + i) % 13) return;
        if (g.parked) return;
        const [ax, az] = [g.agents[0].x, g.agents[0].z];
        const d = Math.hypot(ax - m.x, az - m.z);
        const lost = g.kind === "walk" && d > 16 && g.agents.some((a) => Math.hypot(a.hx - a.x, a.hz - a.z) > 5);
        const behind = (lost || (d > 34 && Math.abs(m.v) > 0.6)) && !g.agents.some((a) => visible(a.x, a.z));
        if ((d > 67 || behind) && !g.agents.some((a) => a.fall || (a.hurt && d < 67))) g.leaving = true;
      });
    },
  };
}
