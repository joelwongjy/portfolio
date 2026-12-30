import { BRIDGES, BUILDINGS, CASTLE, FOREST, GARDENS, GRASS, HUB_LAMPS, HUB_TREES, KERBS, MOAT, RAIL, ROCKS, WALLS, WATER } from "../../core/castle-plan";
import type { Shape } from "../../core/castle-plan";
import type { Ride } from "../../core/types";
import { FACADE_EAST, FACADE_WEST, KERB_EAST, KERB_NORTH_EAST, KERB_WEST, LAMPS, LOTS, TRAM, TRAM_NORTH, TRAM_SOUTH, TREES } from "../../core/plan";
import type { P } from "../../core/plan";
import { AVENUE_WEST, T_BUILDINGS, T_FOREST, T_GARDENS, T_GRASS, T_LAMPS, T_PARTS, T_PEOPLE_MOVER, T_ROOFS, T_TREES, T_WATER } from "../../core/tomorrow-plan";
import type { Sound } from "./sound";
import { LATER, STOPS } from "./words";

export type MapHooks = { pick: (stop: string) => void; close: () => void; sound: Sound; beam: P[] };

type Leaf = { W: number; H: number; draw: string; over: string; list: string };

type Up = "north" | "west" | "east";
const paper = (up: Up, [x0, x1, z0, z1]: number[], scale = 1, big = 1) => {
  const at = ([x, z]: P): P => {
    const [a, b] = up === "north" ? [x - x0, z - z0] : up === "west" ? [z1 - z, x - x0] : [z - z0, x1 - x];
    return [a * scale, b * scale];
  };
  const [W, H] = (up === "north" ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0]).map((v) => v * scale), spin = { north: 0, west: 90, east: -90 }[up];
  const line = (ps: P[]) => "M" + ps.map((p) => at(p).map((v) => v.toFixed(2)).join(" ")).join("L");
  const dots = (list: P[], r: number, cls: string) => list.filter(([x, z]) => z > z0 && z < z1 && x > x0 && x < x1).map((p) => at(p)).map(([x, y]) => `<circle class="${cls}" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}"/>`).join("");
  const text = (s: string, p: P, turn = 0) => { const [x, y] = at(p); return `<text transform="translate(${x} ${y}) rotate(${turn})">${s}</text>`; };
  const box = (a: P, b: P) => {
    const [p, q] = [at(a), at(b)], [l, t] = [Math.min(p[0], q[0]), Math.min(p[1], q[1])];
    return `left:${(l / W) * 100}%;top:${(t / H) * 100}%;width:${(Math.abs(p[0] - q[0]) / W) * 100}%;height:${(Math.abs(p[1] - q[1]) / H) * 100}%`;
  };
  const me = (ride: Ride) => {
    if (ride.x < x0 || ride.x > x1 || ride.z < z0 || ride.z > z1 + 4) return "";
    const [x, y] = at([ride.x, Math.min(z1 - 1, ride.z)]);
    return `<path class="me" transform="translate(${x} ${y}) rotate(${(-ride.heading * 180) / Math.PI + spin}) scale(${big})" d="M0-1.15L.72.8L0 .4L-.72.8Z"/>`;
  };
  return { W, H, line, dots, text, box, me };
};
const stop = (id: string, cls: string, style: string, seen: boolean) => `<li class="${cls}" style="${style}"><button type="button" data-stop="${id}"><b>${STOPS[id].sign}</b><span>${STOPS[id].name}</span>${seen ? `<i>Visited</i>` : ""}</button></li>`;

const street = (ride: Ride, wide: boolean): Leaf => {
  const DEEP = wide ? 6.6 : 8;
  const { W, H, line, dots, text, box, me } = paper(wide ? "west" : "north", [-8.2 - DEEP, 8.6 + DEEP, -51.5, 4.5], 1, wide ? 1 : 1.25);
  const facade = (list: P[], a: P, b: P) => [a, ...list.filter(([, z]) => z < a[1] - 0.05 && z > b[1] + 0.05), b];
  let shapes = "", hatch = "", list = "";
  for (const lot of LOTS) {
    const west = lot.a[0] < 0, back = west ? -7.7 - DEEP : 8.1 + DEEP, front = facade(west ? FACADE_WEST : FACADE_EAST, lot.a, lot.b);
    shapes += `<path d="${line([...front, [back, lot.b[1]], [back, lot.a[1]]])}Z"/>`;
    for (let z = lot.a[1] - 0.45; z > lot.b[1] + 0.2; z -= 0.45) hatch += line([[back, z], [back + (west ? 0.9 : -0.9), z]]);
    list += stop(lot.stop, west ? "west" : "east", box([west ? back + 0.9 : 7.95, lot.a[1]], [west ? -7.7 : back - 0.9, lot.b[1]]), ride.visited.includes(lot.stop));
  }
  const draw = `<g class="lots">${shapes}</g><path class="hatch" d="${hatch}"/>
    <g class="kerbs"><path d="${line(KERB_WEST)}"/><path d="${line(KERB_EAST)}"/><path d="${line(KERB_NORTH_EAST.filter(([, z]) => z > -63))}"/></g>
    <g class="tram">${[TRAM, ...TRAM_SOUTH, ...TRAM_NORTH].map((t) => `<path d="${line(t)}"/>`).join("")}</g>
    ${dots(TREES, 0.62, "tree")}${dots(LAMPS, 0.2, "lamp")}
    <g class="names">${text("Town Square", wide ? [5.7, 1.5] : [-11.6, 1.7])}${text("Centre Street", [10.7, wide ? -45.3 : -44.8], wide ? 90 : 0)}</g>`;
  return { W, H, draw, over: me(ride), list };
};

const outlines = (line: (ps: P[]) => string) => (list: Shape[], shut = "Z") => list.filter(({ p }) => p.length > 1).map(({ p }) => `<path d="${line(p)}${shut}"/>`).join("");
const RIPPLE = `<defs><pattern id="ripple" width="2.4" height="1.1" patternUnits="userSpaceOnUse"><path d="M0 .3q.3-.2.6 0t.6 0M1.2.85q.3-.2.6 0t.6 0"/></pattern></defs>`;
// Larkmere from above, after parts/castle/plan.ts: the roofs as boxes (belfry, great hall, gatehouse, stepped tower, lodging), their ridges, then everything round
const LARKMERE: { blocks: [number, number, number, number][]; ridges: P[][]; rounds: [number, number, number][] } = {
  blocks: [[-8.04, -249.24, -3.06, -244.26], [-3.45, -249.45, 7.45, -244.35], [-3.9, -243.6, 4, -240.2], [-12, -246.6, -9.7, -244.3], [8.24, -252.44, 11.92, -248.76]],
  ridges: [[[-3.06, -246.9], [7.45, -246.9]], [[-10.85, -246.6], [-10.85, -244.3]]],
  rounds: [[-5.55, -246.75, 1.6], [10.43, -245.4, 2.2], [-4.95, -242.77, 1.4], [4.84, -242.84, 1.4], [-10.88, -251.37, 1.6], [-16.25, -256.02, 1.7], [17.62, -255.87, 1.2], [-2.75, -249.55, 0.8], ...[-8.04, -3.06].flatMap((x) => [-249.24, -244.26].map((z): [number, number, number] => [x, z, 0.65]))],
};
const castle = (ride: Ride, wide: boolean): Leaf => {
  const { W, H, line, dots, text, box, me } = paper(wide ? "west" : "north", wide ? [-41, 41, -283, -129] : [-39, 39, -276, -139], 0.36, wide ? 1 : 1.25);
  const all = outlines(line);
  const beds = GARDENS.map((g) => (g.p.length > 40 && g.p.some(([, z]) => z > -130) ? { p: g.p.filter(([, z]) => z < -204) } : g));
  const roofs = `<g class="keep">${all(LARKMERE.blocks.map(([x0, z0, x1, z1]) => ({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] })))}${all(LARKMERE.ridges.map((p) => ({ p })), "")}</g>${LARKMERE.rounds.map(([x, z, r]) => dots([[x, z]], +(r * 0.36).toFixed(2), "tower")).join("")}`;
  const draw = `${RIPPLE}<g class="green">${all(FOREST)}${all(GRASS)}</g><g class="beds">${all(beds)}</g>
    <g class="pond">${all([{ p: MOAT }, ...WATER])}</g><g class="ripple">${all([{ p: MOAT }, ...WATER])}</g>
    <g class="ways">${all(BRIDGES)}${all(ROCKS)}</g><g class="lots">${all(BUILDINGS)}</g>
    <g class="kerbs">${all(KERBS, "")}${all(WALLS, "")}</g><g class="tram">${all(RAIL, "")}</g>
    ${dots(HUB_TREES, 0.62, "tree")}${dots(HUB_LAMPS, 0.16, "lamp")}
    <g class="keep">${all([{ p: CASTLE }])}</g>${roofs}
    <g class="names">${text("The Plaza", wide ? [1.5, -206.5] : [0, -205.5])}${text("The Moat", wide ? [11.6, -230] : [10.5, -230])}</g>`;
  const list = stop("castle", "castle", wide ? box([-15, -241], [15, -283]) : box([-22, -240], [10, -275]), ride.visited.includes("castle"));
  return { W, H, draw, over: me(ride), list };
};

const DOME: P = [135, -47.5], ORBIT: P = [61.3, -172.6], STAGE: P = [164.6, -172];
const tomorrow = (ride: Ride, wide: boolean, beam: P[]): Leaf => {
  const { W, H, line, dots, text, box, me } = paper(wide ? "north" : "east", wide ? [-36, 214, -254, -50] : [-30, 212, -250, -42], 0.18, wide ? 1 : 1.25);
  const all = outlines(line), near = (list: Shape[]) => list.filter(({ p }) => p.some(([x]) => x < 25)), far = (list: Shape[]) => list.filter(({ p }) => p.every(([x]) => x >= 25));
  const west = GARDENS.map((g) => (g.p.length > 40 && g.p.some(([, z]) => z > -130) ? { p: g.p.filter(([, z]) => z < -204) } : g));
  const ring = (c: P, r: number, n = 36): Shape => ({ p: Array.from({ length: n }, (_, i): P => [c[0] + Math.cos((i / n) * 6.2832) * r, c[1] + Math.sin((i / n) * 6.2832) * r]) });
  const arms = ring(ORBIT, 6.4, 12).p, peak = T_BUILDINGS[2], deck = T_ROOFS.filter((r) => r.h === 5), homes = [...far(T_BUILDINGS), ...near(BUILDINGS)].filter((b) => b !== peak && Math.min(...b.p.map(([x]) => x)) < 153);
  const rim = [ring(DOME, 15.4, 48), ring(DOME, 17.4, 48)], slit = [-3, 3].map((x) => `<path d="${line([[DOME[0] + x, DOME[1]], [DOME[0] + x + 2.6, DOME[1] - 15]])}"/>`).join("");
  const draw = `${RIPPLE}<g class="green">${all([...near(FOREST), ...near(GRASS), ...far(T_FOREST), ...far(T_GRASS)])}</g><g class="beds">${all([...near(west), ...far(T_GARDENS)])}</g>
    <g class="pond">${all([{ p: MOAT }, ...near(WATER), ...far(T_WATER)])}</g><g class="ripple">${all([{ p: MOAT }, ...near(WATER), ...far(T_WATER)])}</g>
    <g class="ways">${all(BRIDGES)}${all([T_ROOFS[5]])}</g><g class="lots">${all(homes)}</g><g class="rock">${all([peak, ...T_PARTS.slice(2, 6)])}</g><g class="keep">${all([{ p: CASTLE }])}</g>
    <g class="kerbs">${all(KERBS.filter(({ p }) => p.every(([x]) => x < AVENUE_WEST)), "")}</g><g class="tram">${all(RAIL, "")}</g>
    ${dots([...HUB_TREES.filter(([x]) => x < 25), ...T_TREES.filter(([x]) => x >= 25)], 0.5, "tree")}${dots(T_LAMPS.filter(([x, z]) => x < 170 || z > -180), 0.13, "lamp")}
    <g class="deck">${all(deck)}</g><g class="mover">${all(T_PEOPLE_MOVER.filter(({ p }) => p.every(([, z]) => z < -150)), "")}</g>
    <g class="dome">${all([T_PARTS[0], ...rim])}${slit}</g>
    <g class="wheel">${all([ring(ORBIT, 8.4), ring(STAGE, 8.4), ring(STAGE, 3)])}${arms.map((p) => `<path d="${line([ORBIT, p])}"/>`).join("")}</g>${dots(arms, 0.24, "lamp")}${dots([ORBIT], 0.5, "tower")}
    ${beam.length ? `<g class="beam"><path d="${line(beam)}Z"/><path d="${line(beam)}Z"/></g>` : ""}
    <g class="names">${text("The Plaza", wide ? [0, -199] : [-4, -172])}${text("Photon Gallery", wide ? [116, -204] : [112, -208])}${wide ? text("The Lagoon", [170, -247]) : ""}${text("The Stage", wide ? [188, -170] : [184, -150])}</g>`;
  const at: Record<string, string> = wide
    ? { peerprep: box([78, -160], [146, -122]), openjio: box([176, -218], [213, -186]), youtube: box([137, -117], [174, -84]), wadio: box([108, -74], [162, -51]) }
    : { peerprep: box([86, -166], [128, -118]), openjio: box([176, -224], [202, -178]), youtube: box([136, -122], [174, -74]), wadio: box([106, -80], [160, -42]) };
  return { W, H, draw, over: me(ride), list: LATER.map((id) => stop(id, "later", at[id], ride.visited.includes(id))).join("") };
};
type Side = "street" | "castle" | "tomorrow";
const SIDES: Record<Side, [title: string, label: string, turn: string]> = {
  street: ["Main Street", "Map of Main Street", "To the street"], castle: ["Larkmere Castle", "Map of the plaza and Larkmere Castle", "To the castle"], tomorrow: ["Meridian Park", "Map of Meridian Park", "To Meridian Park"],
};

export const makeMap = (ride: Ride, hooks: MapHooks) => {
  const wide = innerWidth > innerHeight * 1.05, { sound } = hooks;
  let side: Side = ride.z > -90 ? "street" : ride.x > 40 ? "tomorrow" : "castle";
  const el = document.createElement("section");
  el.className = `map ${wide ? "wide" : "tall"}`;
  el.setAttribute("role", "dialog");
  el.tabIndex = -1;
  el.innerHTML = `<div class="sheet"><header><h2></h2><nav></nav><button class="shut" type="button" data-shut><kbd aria-hidden="true">M</kbd>Fold away</button></header>
    <div class="plan"></div>
    <footer><p><a href="credits.txt" target="_blank" rel="noopener">© OpenStreetMap contributors, and other credits</a></p>
      <p class="caps"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><b>ride</b><kbd>Shift</kbd><b>faster</b><kbd>Space</kbd><b>brake</b><kbd>1–5</kbd><b>speed</b><kbd>H</kbd><b>horn</b><kbd>M</kbd><b>map</b></p>
      <p class="vol"><label for="vol">Sound</label><input id="vol" type="range" min="0" max="100" step="5" value="${sound.muted ? 0 : Math.round(sound.volume * 100)}"><button type="button" data-mute aria-pressed="${sound.muted}">${sound.muted ? "Unmute" : "Mute"}</button></p></footer></div>`;
  const plan = el.querySelector<HTMLElement>(".plan")!, title = el.querySelector("h2")!, nav = el.querySelector("nav")!;
  const lay = () => {
    const { W, H, draw, over, list } = side === "tomorrow" ? tomorrow(ride, wide, hooks.beam) : (side === "castle" ? castle : street)(ride, wide);
    title.textContent = SIDES[side][0];
    el.setAttribute("aria-label", SIDES[side][1]);
    el.style.setProperty("--ratio", (W / H).toFixed(3));
    nav.innerHTML = (Object.keys(SIDES) as Side[]).filter((s) => s !== side).map((s) => `<button type="button" data-turn="${s}">${SIDES[s][2]}</button>`).join("");
    plan.style.aspectRatio = `${W}/${H}`;
    plan.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${draw}</svg><ul>${list}</ul><svg class="over" viewBox="0 0 ${W} ${H}" aria-hidden="true">${over}</svg>`;
  };
  lay();
  el.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (!b) return;
    if (b.dataset.stop) hooks.pick(b.dataset.stop);
    else if ("turn" in b.dataset) {
      side = b.dataset.turn as Side;
      lay();
      sound.play("paper");
      el.classList.remove("over");
      void el.offsetWidth;
      el.classList.add("over");
      nav.querySelector<HTMLElement>("button")!.focus({ preventScroll: true });
    }
    else if ("mute" in b.dataset) sound.set(sound.volume || 0.6, !sound.muted);
    show();
  });
  const range = el.querySelector<HTMLInputElement>("#vol")!, mute = el.querySelector<HTMLButtonElement>("[data-mute]")!;
  const show = () => {
    if (document.activeElement !== range) range.value = String(sound.muted ? 0 : Math.round(sound.volume * 100));
    mute.textContent = sound.muted ? "Unmute" : "Mute";
    mute.setAttribute("aria-pressed", String(sound.muted));
  };
  range.addEventListener("input", () => {
    sound.set(Number(range.value) / 100);
    show();
  });
  return { el, show };
};
