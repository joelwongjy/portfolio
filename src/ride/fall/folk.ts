import type { Ctx, Troupe } from "../../core/types";
import { populate, type Guest, type Hold } from "../../parts/people/guests";
import type { Prop } from "../../parts/people/props";
import type { Cast, Clip } from "../../parts/people/rig";
import type { Agent, Group } from "../../parts/people/walk";

/** How somebody passes the time until a scooter turns up. */
export type Habit = { kind: "stand" } | { kind: "crowd" } | { kind: "wander"; x: number; z: number } | { kind: "cross"; to: number; wait: number } | { kind: "along"; dir: 1 | -1; far: number };
type Part = {
  at: [x: number, z: number, yaw: number]; sex: "F" | "M"; clip: string; habit?: Habit; pace?: number; gear?: Hold; hat?: Prop; shades?: boolean; pack?: string;
  /** 0 sees everything coming, 1 never looks up */
  dreamy?: number;
};
const N = Math.PI, S = 0;                    // facing the castle, and facing the scooter
// People in the road, party by party, thin enough to steer round. Everybody here is a grown-up who could take a tumble.
const PARTIES: { small?: boolean; of: Part[] }[] = [
  { small: true, of: [{ at: [-0.35, -13.6, N], sex: "M", clip: "photoM", gear: "phone", dreamy: 0.9, pack: "#4a5360" }, { at: [-0.75, -16.9, S], sex: "F", clip: "idleF2", hat: "straw", shades: true, dreamy: 0.1 }, { at: [-0.12, -16.9, S - 0.1], sex: "M", clip: "idleM2", dreamy: 0.35 }] },
  { small: true, of: [{ at: [1.75, -29.5, S], sex: "F", clip: "lookF", habit: { kind: "along", dir: 1, far: -12 }, pace: 0.95, gear: "popcorn", hat: "bucket", dreamy: 0.7 }] },
  { small: true, of: [{ at: [3.9, -33.8, -N / 2], sex: "M", clip: "textM", habit: { kind: "cross", to: -3.6, wait: 15 }, pace: 1.25, gear: "phone", hat: "cap", dreamy: 1 }] },
  { of: [{ at: [-1.5, -40.6, N], sex: "F", clip: "lookF", habit: { kind: "along", dir: -1, far: -72 }, pace: 0.8, gear: "tote", dreamy: 0.5 }, { at: [-0.8, -40.8, N], sex: "F", clip: "lookF", habit: { kind: "along", dir: -1, far: -72 }, pace: 0.8, shades: true, dreamy: 0.6 }, { at: [-0.08, -40.5, N], sex: "M", clip: "lookM", habit: { kind: "along", dir: -1, far: -72 }, pace: 0.8, gear: "cup", dreamy: 0.8 }] },
  { small: true, of: [{ at: [1.35, -50.2, N + 0.15], sex: "M", clip: "lookM", gear: "cone", hat: "straw", pack: "#6a3a37", dreamy: 0.85 }] },
  { of: [{ at: [-1.9, -54.6, 1.2], sex: "F", clip: "idleF1", gear: "cup", dreamy: 0.5 }, { at: [-1.15, -54.3, -1.9], sex: "M", clip: "idleM1", dreamy: 0.45, shades: true }] },
  { small: true, of: [{ at: [-3.6, -59.2, N / 2], sex: "F", clip: "waitF", habit: { kind: "cross", to: 3.7, wait: 16 }, pace: 1.3, gear: "tote", hat: "straw", dreamy: 0.6 }] },
  { of: [{ at: [0.9, -69.8, S + 0.3], sex: "M", clip: "drinkM", gear: "popcorn", hat: "cap", dreamy: 0.75 }, { at: [1.6, -69.3, -1.9], sex: "F", clip: "laugh", dreamy: 0.5 }] },
];

export type Person = { guest: Guest; habit: Habit; home: { x: number; z: number; yaw: number; stand: Clip }; pace: number; dreamy: number; party: number };
export type Town = { cast: Cast[]; clips: Record<string, Clip>; people: Person[]; move: ((dt: number) => void) | null };
export let town: Town | null = null;

/**
 * Hook: call once, right after `crowd(ctx)` and before the people are built. Adds the people in the road to whatever the crowd already is,
 * and lets the falls have the last word on where anybody stands. Nothing else in the crowd changes.
 */
export const enlist = (ctx: Ctx) => {
  const crowd = ctx.crowd!, cast0 = crowd.cast, move0 = crowd.move, few = !!ctx.thrift;
  crowd.cast = function (cast, clips) {
    const troupe = cast0.call(this, cast, clips), spare = populate(cast, clips, false).guests, used = new Set(troupe.guests.map((g) => g.row)), people: Person[] = [], extra: Guest[] = [], groups: Group[] = [], late: number[] = [];
    const face = new Map<number, number>(); for (const g of troupe.guests) face.set(g.cast, (face.get(g.cast) ?? 0) + 1);
    const enter = (p: Part, party: number, mates: Agent[]) => {
      const fits = spare.filter((g) => { const c = cast[g.cast]; return !used.has(g.row) && !g.kid && !g.push && !c.old && !c.child && g.act !== "sit" && g.act !== "drive" && c.female === (p.sex === "F") && c.name !== "f019" && !mates.some((m) => extra.find((e) => e.agent === m)?.cast === g.cast); });
      if (!fits.length) return;
      const score = (g: Guest) => (face.get(g.cast) ?? 0) * 2 + (late.includes(g.cast) ? 5 : 0) + g.row * 0.001, g = fits.reduce((a, b) => (score(b) < score(a) ? b : a));
      used.add(g.row); face.set(g.cast, (face.get(g.cast) ?? 0) + 1); late.push(g.cast); if (late.length > 4) late.shift();
      const own = { ...g.agent.group, kind: "stand", agents: [] as Agent[], fade: 1, parked: false, spot: null, rig: false, pace: p.pace ?? 1 } as Group, [x, z, yaw] = p.at, F = cast[g.cast].female;
      own.agents = [g.agent]; groups.push(own); mates.push(g.agent);
      Object.assign(g.agent, { group: own, x, z, yaw, hx: x, hz: z, hyaw: yaw, lat: 0, back: 0, order: 0, speed: 0, fixed: false, rig: false, far: 99, alert: 0, hurt: 0, fall: undefined, flee: undefined, aside: undefined });
      Object.assign(g.look, { hat: p.hat ?? null, shades: !!p.shades, pack: p.pack ?? null, sling: p.gear || p.pack ? null : g.look.sling });
      if (p.hat) g.look.hatColour = { straw: "#c8b283", cap: "#8a4a44", bucket: "#77858f" }[p.hat as string] ?? g.look.hatColour;
      const holds = p.gear && p.gear !== "tote" ? (p.gear === "phone" ? clips[F ? "textF" : "textM"] : clips[F ? "drinkF" : "drinkM"]) : null;
      Object.assign(g, { act: p.habit && p.habit.kind !== "stand" ? "walk" : "stand", stand: clips[p.clip] ?? g.stand, gear: p.gear ?? null, hold: p.gear ?? null, holdClip: holds, role: "", hand: null, watch: null, skip: false, wave: 0, waves: false, snap: true, off: 0 });
      extra.push(g);
      people.push({ guest: g, habit: p.habit ?? { kind: "stand" }, home: { x, z, yaw, stand: g.stand }, pace: p.pace ?? 1, dreamy: p.dreamy ?? 0.5, party });
    };
    PARTIES.forEach((p, i) => { if (few && !p.small) return; const mates: Agent[] = []; p.of.forEach((q) => enter(q, i, mates)); });
    // everybody else who can take a tumble has a mind of their own as well, once something has happened to them
    troupe.guests.forEach((g) => { const c = cast[g.cast], a = g.agent; if (g.kid || c.child || c.old || g.push || a.rig || (g.act !== "walk" && g.act !== "stand")) return; people.push({ guest: g, habit: { kind: "crowd" }, home: { x: a.x, z: a.z, yaw: a.yaw, stand: g.stand }, pace: 1 + ((g.row * 0.618) % 1) * 0.3, dreamy: 0.4, party: -1 - troupe.groups.indexOf(a.group) }); });
    town = { cast, clips, people, move: null };
    return { ...troupe, guests: [...troupe.guests, ...extra], groups: [...troupe.groups, ...groups] } as Troupe;
  };
  crowd.move = function (dt) {
    move0.call(this, dt);
    if (!town) return;
    for (const p of town.people) { const a = p.guest.agent, d = Math.hypot(a.x - ctx.ride.x, a.z - ctx.ride.z); a.far = Math.min(99, d); a.alert = ctx.ride.horn > 0.5 && d < 11 ? 3 : Math.max(0, (a.alert ?? 0) - dt); }
    town.move?.(dt);
  };
};
