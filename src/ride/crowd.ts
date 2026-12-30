import type { Ctx } from "../core/types";
import { play, populate, type Role } from "../parts/people/guests";
import type { Agent, Group } from "../parts/people/walk";

export const NAMES = ["m001", "f019", "f001", "f006", "f012", "f015", "m006", "m017", "m027", "m110"];
// Everyone keeps to the pavements: [x, z, facing, people] for those who stand, [x, z, direction, people] for those who stroll.
const STAND: [number, number, number, number, Role][] = [[-6.35, -9.6, 1.5, 3, "chat"], [6.95, -21.4, -1.7, 2, "chat"], [-6.2, -34.4, 1.2, 2, "look"], [6.6, -62.5, -1.3, 2, "chat"]];
const WALK: [number, number, 1 | -1, number][] = [[6.95, -6.5, -1, 2], [-6.3, -20.5, 1, 1], [6.9, -40.2, 1, 1], [-6.1, -57.5, -1, 2]];

export const crowd = (ctx: Ctx) => {
  const strolls: { g: Group; z: number; x: number; dir: number; way: number }[] = [];
  let all: Agent[] = [];
  ctx.crowd = {
    names: NAMES,
    cast(cast, clips) {
      const made = populate(cast, clips, false), keep = new Set<Group>(), pick = (ok: (g: Group) => boolean) => { const g = made.groups.find((q) => !keep.has(q) && ok(q)); if (g) keep.add(g); return g; };
      const guests = (g: Group) => made.guests.filter((q) => q.agent.group === g), plain = (g: Group) => guests(g).every((q) => q.act !== "sit" && !q.kid && !cast[q.cast].old);
      let turn = 0.37;
      const rand = () => (turn = (turn * 16.7 + 0.131) % 1);
      for (const [x, z, yaw, n, role] of STAND) {
        const g = pick((q) => q.kind === "stand" && q.agents.length === n && plain(q)) ?? pick((q) => q.kind === "stand" && q.agents.length >= n);
        if (!g) continue;
        g.agents.forEach((a, i) => {
          const h = yaw + ((i - (g.agents.length - 1) / 2) * 1.5), r = role === "look" ? 0.36 : 0.5, side = i - (g.agents.length - 1) / 2;
          if (role === "chat") Object.assign(a, { x: x - Math.sin(h) * r, z: z - Math.cos(h) * r, yaw: h });
          else Object.assign(a, { x, z: z + side * 0.72, yaw: yaw + side * 0.3 });
          for (const p of made.guests) if (p.agent === a) play(p, role, clips, rand);
        });
      }
      for (const [x, z, dir, n] of WALK) {
        const g = pick((q) => q.kind === "walk" && !q.rig && q.agents.length === n && plain(q));
        if (g) strolls.push({ g, x, z, dir, way: dir });
      }
      const groups = [...keep], mine = made.guests.filter((g) => keep.has(g.agent.group));
      all = groups.flatMap((g) => g.agents);
      for (const g of groups) Object.assign(g, { fade: 1, parked: false });
      for (const a of all) a.far = 99;
      this.move(0);
      return { ...made, guests: mine, groups, vehicles: [], bags: [], crew: [], watch: [] };
    },
    move(dt) {
      for (const a of all) { const d = Math.hypot(a.x - ctx.ride.x, a.z - ctx.ride.z); a.far = Math.min(99, d); a.alert = ctx.ride.horn > 0.5 && d < 11 ? 3 : Math.max(0, (a.alert ?? 0) - dt); }
      // up and down the pavement for as long as the visit lasts
      for (const s of strolls) {
        if (s.z < -94) s.dir = 1; else if (s.z > -5) s.dir = -1;
        s.way += Math.sign(s.dir - s.way) * Math.min(Math.abs(s.dir - s.way), dt * 1.4);
        const pace = s.g.pace * Math.abs(s.way), out = (Math.sign(s.x) * Math.PI) / 2, yaw = -out + Math.asin(Math.max(-1, Math.min(1, s.way))) * Math.sign(-out) * -1;
        s.z += s.way * s.g.pace * dt;
        for (const a of s.g.agents) Object.assign(a, { x: s.x + a.lat * 0.9 * -s.way, z: s.z - a.back * s.way, yaw: Math.abs(s.way) === 1 ? (s.way > 0 ? 0 : Math.PI) : yaw, speed: pace, vz: s.way * s.g.pace });
      }
    },
  };
  return { reset() { strolls.forEach((s, i) => { s.z = WALK[i][1]; s.dir = s.way = WALK[i][2]; }); }, count: () => all.length };
};
