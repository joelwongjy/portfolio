import { BUILDINGS, CASTLE, FOREST, GARDENS, GRASS, HUB_TREES, MOAT, RAIL, ROCKS, WATER } from "../../core/castle-plan";
import { F_BUILDINGS, F_FOREST, F_GARDENS, F_GRASS, F_MONORAIL, F_ROCKS, F_TREES, F_WATER } from "../../core/fantasy-plan";
import type { Hour } from "../../core/hour";
import { hour } from "../../core/hour";
import { FACADE_EAST, FACADE_WEST, type P, TREES } from "../../core/plan";
import { T_BUILDINGS, T_FOREST, T_GARDENS, T_GRASS, T_MONORAIL, T_PEOPLE_MOVER, T_TREES, T_WATER } from "../../core/tomorrow-plan";
import type { Ctx } from "../../core/types";
import { W_BUILDINGS, W_FOREST, W_GARDENS, W_GRASS, W_ROCKS, W_TREES, W_WATER } from "../../core/west-plan";

const CSS = `
#ui .phone{position:absolute;right:calc(34px + env(safe-area-inset-right));bottom:calc(-22px + env(safe-area-inset-bottom));--w:min(262px,34vh);width:var(--w);aspect-ratio:9/19.2;border-radius:calc(var(--w)*.165);background:linear-gradient(135deg,#4b4c50,#1b1c1f 22%,#0d0e10 70%,#38393d);box-shadow:0 30px 70px #000a,inset 0 0 0 1.5px #ffffff26;padding:calc(var(--w)*.036);box-sizing:border-box;transform:translateY(112%) rotate(4deg);transition:transform .42s cubic-bezier(.2,.85,.25,1),visibility 0s .42s;visibility:hidden;color:#fff;font:500 calc(var(--w)*.05)/1.2 -apple-system,"SF Pro Text","Avenir Next",Arial,sans-serif;user-select:none;-webkit-user-select:none}
#ui .phone.on{transform:rotate(.6deg);visibility:visible;transition:transform .42s cubic-bezier(.2,.85,.25,1)}
#ui .phone .glass{position:relative;width:100%;height:100%;border-radius:calc(var(--w)*.135);overflow:hidden;background:#0c1020 url(guest/wall.webp) center/cover}
#ui .phone .bar{position:absolute;inset:0 0 auto;height:calc(var(--w)*.15);display:flex;align-items:center;justify-content:space-between;padding:0 calc(var(--w)*.095);font-weight:600;z-index:3;text-shadow:0 0 6px #0008}
#ui .phone .bar::before{content:"";position:absolute;left:50%;top:calc(var(--w)*.038);width:29%;height:calc(var(--w)*.076);border-radius:99px;background:#000;transform:translateX(-50%)}
#ui .phone .bar i{width:calc(var(--w)*.082);height:calc(var(--w)*.04);border:1px solid #fffc;border-radius:3px;box-sizing:border-box;background:linear-gradient(90deg,#fff 72%,#0000 0) content-box;padding:1px}
#ui .phone.pale .bar{color:#111;text-shadow:none}#ui .phone.pale .bar i{border-color:#111a;background-image:linear-gradient(90deg,#111 72%,#0000 0)}
#ui .phone .home{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;padding:calc(var(--w)*.27) calc(var(--w)*.075) calc(var(--w)*.11)}
#ui .phone .now{font:600 calc(var(--w)*.265)/1 -apple-system,"SF Pro Display","Avenir Next",Arial,sans-serif;letter-spacing:-.035em;text-align:center;text-shadow:0 2px 16px #0005;font-variant-numeric:tabular-nums}
#ui .phone .row{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--w)*.045)}
#ui .phone button{all:unset;box-sizing:border-box;cursor:pointer;display:grid;justify-items:center;gap:calc(var(--w)*.022);position:relative;-webkit-tap-highlight-color:transparent}
#ui .phone .row.sky{margin-top:calc(var(--w)*.05);background:#0a0d1859;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-radius:99px;padding:calc(var(--w)*.018);gap:0}
#ui .phone .sky button{height:calc(var(--w)*.135);place-items:center;border-radius:99px;opacity:.75}
#ui .phone .sky button[aria-pressed=true]{background:#ffffff38;opacity:1}
#ui .phone svg{width:58%;height:auto;display:block}
#ui .phone .sky svg{width:calc(var(--w)*.082)}
#ui .phone .apps button>i{display:grid;place-items:center;width:calc(var(--w)*.225);aspect-ratio:1;border-radius:27%;box-shadow:0 3px 10px #0005}
#ui .phone .apps button>span{font-size:calc(var(--w)*.044);text-shadow:0 1px 4px #000a}
#ui .phone.keys .pick::after{content:"";position:absolute;inset:calc(var(--w)*-.016);border-radius:calc(var(--w)*.07);box-shadow:0 0 0 2px #fff}
#ui .phone.keys .sky .pick::after{border-radius:99px;inset:0}
#ui .phone button[disabled]{opacity:.38;cursor:default}
#ui .phone .app{position:absolute;inset:0;background:#0b0c0f;transform:scale(.86);opacity:0;visibility:hidden;border-radius:inherit;transition:transform .24s cubic-bezier(.2,.8,.3,1),opacity .18s ease,visibility 0s .24s;overflow:hidden}
#ui .phone .app.on{transform:none;opacity:1;visibility:visible;transition-delay:0s}
#ui .phone canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
#ui .phone .lip{position:absolute;left:0;right:0;bottom:0;height:calc(var(--w)*.11);z-index:4;place-items:center}
#ui .phone .lip::before{content:"";width:36%;height:4px;border-radius:9px;background:currentColor;opacity:.9;align-self:center}
#ui .phone.pale .app.on~.lip{color:#111}
#ui .phone .roll{padding:calc(var(--w)*.17) 0 0}
#ui .phone .roll .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;max-height:100%;overflow:auto;scrollbar-width:none;padding-bottom:calc(var(--w)*.14);box-sizing:border-box}
#ui .phone .roll .grid button{aspect-ratio:1;background:#1a1c20 center/cover}
#ui .phone.keys .roll .grid .pick::after{inset:0;border-radius:0;box-shadow:inset 0 0 0 2.5px #fff}
#ui .phone .roll svg.none{position:absolute;left:50%;top:50%;width:26%;transform:translate(-50%,-50%);opacity:.22}
#ui .phone .big{position:absolute;inset:0;background:#000;display:none;place-items:center;z-index:2}
#ui .phone .big.on{display:grid}#ui .phone .big img{width:100%;max-height:100%;object-fit:contain}
#ui .phone .big a{position:absolute;bottom:calc(var(--w)*.14);left:50%;transform:translateX(-50%);width:calc(var(--w)*.15);aspect-ratio:1;border-radius:99px;background:#ffffff26;display:grid;place-items:center;color:#fff}
@media (pointer:coarse){#ui .phone{--w:min(300px,40vh,78vw);bottom:calc(8px + env(safe-area-inset-bottom));right:calc(14px + env(safe-area-inset-right))}}
@media (prefers-reduced-motion:reduce){#ui .phone,#ui .phone.on,#ui .phone .app{transition:none}}
`;
const line = (d: string, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const RAYS = (from: number, n: number, y = 12) => Array.from({ length: n }, (_, i) => { const a = from + (i * Math.PI) / 4, [c, s] = [Math.cos(a), Math.sin(a)]; return `M${(12 + c * 7.4).toFixed(1)} ${(y - s * 7.4).toFixed(1)}L${(12 + c * 9.8).toFixed(1)} ${(y - s * 9.8).toFixed(1)}`; }).join("");
const GLYPH = [line(`<circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="${RAYS(0, 8)}"/>`), line(`<path d="M7.2 16.5a4.8 4.8 0 0 1 9.600 0z" fill="currentColor"/><path d="M2.500 20h19${RAYS(0.4, 1, 16.5)}${RAYS(1.571, 1, 16.5)}${RAYS(2.74, 1, 16.5)}"/>`), line(`<path d="M19.500 14.600A8 8 0 0 1 9.400 4.500a8 8 0 1 0 10.100 10.100z" fill="currentColor"/>`)];
const APPS: [string, string, string][] = [
  ["Map", "linear-gradient(150deg,#e9f0dd,#bcd9a4)", `<svg viewBox="0 0 24 24"><path d="M-2 17L26 7v7L-2 24z" fill="#fff"/><path d="M8-2l5 28h4L12-2z" fill="#f6c544"/><path d="M12 3.500a5 5 0 0 1 5 5c0 3.600-5 9-5 9s-5-5.400-5-9a5 5 0 0 1 5-5z" fill="#e4483c"/><circle cx="12" cy="8.500" r="1.900" fill="#fff"/></svg>`],
  ["Camera", "linear-gradient(#e6e7ea,#b9bbc1)", `<svg viewBox="0 0 24 24" fill="#1c1d20"><path d="M3 8.500A1.500 1.500 0 0 1 4.500 7h2.700l1.300-2h7l1.300 2h2.700A1.500 1.500 0 0 1 21 8.500v9a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500z"/><circle cx="12" cy="12.800" r="4.300" fill="#c9cbd0"/><circle cx="12" cy="12.800" r="3.100"/></svg>`],
  ["Photos", "#fff", `<svg viewBox="0 0 24 24">${["#f8b32b", "#f2762e", "#e4413b", "#a94fa0", "#4b78c8", "#3aa3b8", "#59b050", "#b9cc3a"].map((c, i) => `<ellipse cx="12" cy="6.200" rx="2.700" ry="4.600" fill="${c}" fill-opacity=".86" transform="rotate(${i * 45} 12 12)"/>`).join("")}</svg>`],
];
const PINS: [string, P, string][] = [
  ["Main Street Station", [0, 62], "#8a5a34"], ["Sleeping Beauty Castle", [0, -246], "#c45c8f"], ["Space Mountain", [148, -88], "#5a66d6"], ["Astro Orbitor", [61, -172], "#c58a2a"], ["PeopleMover", [158, -166], "#4b8ed0"], ["Star Tours", [92, -152], "#3a57b5"], ["Monorail", [173, -239], "#4b8ed0"],
  ["Submarine Voyage", [190, -252], "#d1a11b"], ["Autopia", [195, -315], "#3f9a5b"], ["Matterhorn Bobsleds", [86, -300], "#5c8fb0"], ["King Arthur Carrousel", [0, -315], "#c45c8f"], ["Dumbo", [4, -346], "#7a7ccf"], ["Mad Tea Party", [63, -325], "#a968c4"],
  ["Big Thunder Mountain", [-132, -240], "#b8572f"], ["Mark Twain Riverboat", [-140, -186], "#3f7fa8"], ["Jungle Cruise", [-100, -87], "#3f8a4a"],
];
const X0 = -236, Z0 = -476, SPAN = 570, PX = 4;
type Look = Record<"land" | "wood" | "lawn" | "water" | "rock" | "house" | "edge" | "rail" | "text" | "halo", string>;
const DAY: Look = { land: "#f3efe6", wood: "#b7d3a0", lawn: "#cfe3b8", water: "#a5cfe6", rock: "#d8cdbd", house: "#e2dace", edge: "#cbbfae", rail: "#9aa3ad", text: "#33363b", halo: "#fffd" };
const NIGHT: Look = { land: "#262a33", wood: "#1f3530", lawn: "#264036", water: "#16344f", rock: "#3a3a42", house: "#3b404c", edge: "#515767", rail: "#6b7686", text: "#e8eaf0", halo: "#14161ce0" };

const chart = (c: Look, k: number) => {
  const el = document.createElement("canvas"), g = el.getContext("2d")!;
  el.width = el.height = SPAN * k;
  g.scale(k, k);
  g.translate(-X0, -Z0);
  g.fillStyle = c.land;
  g.fillRect(X0, Z0, SPAN, SPAN);
  g.lineJoin = g.lineCap = "round";
  const trace = (p: P[], shut: boolean) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); if (shut) g.closePath(); };
  const fill = (lists: { p: P[] }[][], colour: string, edge?: string) => { g.fillStyle = colour; for (const { p } of lists.flat()) { trace(p, true); g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 0.5; g.stroke(); } } };
  const stroke = (lists: { p: P[] }[][], colour: string, wide: number, dash: number[] = []) => { g.strokeStyle = colour; g.lineWidth = wide; g.setLineDash(dash); for (const { p } of lists.flat()) { trace(p, false); g.stroke(); } g.setLineDash([]); };
  fill([FOREST, T_FOREST, F_FOREST, W_FOREST], c.wood);
  fill([GRASS, T_GRASS, F_GRASS, W_GRASS, GARDENS, T_GARDENS, F_GARDENS, W_GARDENS], c.lawn);
  g.fillStyle = c.wood;
  for (const [x, z] of [...TREES, ...HUB_TREES, ...T_TREES, ...F_TREES, ...W_TREES]) { g.beginPath(); g.arc(x, z, 2.1, 0, 7); g.fill(); }
  fill([ROCKS, F_ROCKS, W_ROCKS], c.rock);
  fill([WATER, T_WATER, F_WATER, W_WATER, [{ p: MOAT }]], c.water);
  stroke([RAIL], c.rail, 0.6);
  fill([BUILDINGS, T_BUILDINGS, F_BUILDINGS, W_BUILDINGS], c.house, c.edge);
  g.fillStyle = c.house; g.strokeStyle = c.edge; g.lineWidth = 0.5;
  for (const [line, out] of [[FACADE_WEST, -26], [FACADE_EAST, 26]] as const) { const on = line.filter(([, z]) => z < 0); trace([...on, [out, on.at(-1)![1]], [out, on[0][1]]], true); g.fill(); g.stroke(); }
  fill([[{ p: CASTLE }]], c === DAY ? "#edbfd0" : "#7a4a68", c.edge);
  stroke([T_PEOPLE_MOVER], c.rail, 1.6);
  stroke([T_MONORAIL, F_MONORAIL], "#5f9fd6", 1.1);
  return el;
};

export type Shot = { url: string; name: string };
export const makePhone = (ctx: Ctx, hooks: { camera: () => boolean; tick: () => void; note: () => void; shift: (on: boolean) => void }) => {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);
  const el = document.createElement("div");
  el.className = "phone";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Phone");
  el.innerHTML = `<div class="glass"><div class="bar"><time></time><i></i></div>
    <div class="home"><div><div class="now"></div><div class="row sky">${["Day", "Sunset", "Night"].map((n, i) => `<button type="button" tabindex="-1" data-hour="${i}" aria-label="${n}">${GLYPH[i]}</button>`).join("")}</div></div>
      <div class="row apps">${APPS.map(([n, bg, svg]) => `<button type="button" tabindex="-1" data-app="${n}"><i style="background:${bg}">${svg}</i><span>${n}</span></button>`).join("")}</div></div>
    <div class="app chart"><canvas></canvas></div>
    <div class="app roll"><div class="grid"></div><svg class="none" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.300"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 17l5-5 4 4 3-3 4 4"/><circle cx="15.500" cy="9" r="1.400"/></svg><div class="big"><img alt=""><a aria-label="Save this photo">${line(`<path d="M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14"/>`)}</a></div></div>
    <button class="lip" type="button" tabindex="-1" aria-label="Back"></button></div>`;
  ctx.ui.append(el);
  const find = <E extends HTMLElement>(q: string) => el.querySelector<E>(q)!, home = [...el.querySelectorAll<HTMLButtonElement>(".home button")], [time, now, plan, roll, grid, big] = ["time", ".now", ".chart", ".roll", ".grid", ".big"].map((q) => find(q)), canvas = find<HTMLCanvasElement>("canvas");
  const shots: Shot[] = [], sheets = new Map<Look, HTMLCanvasElement>();
  let on = false, app: "home" | "Map" | "Photos" = "home", at = 3, cell = 0, zoom = 1.5, want = 1.5, pan: P = [0, 0], drawn = "", said = "", told = false;
  const tiles = () => [...grid.children] as HTMLButtonElement[];
  const mark = () => {
    home.forEach((b, i) => b.classList.toggle("pick", app === "home" && i === at));
    tiles().forEach((b, i) => { b.classList.toggle("pick", i === cell); if (i === cell && el.classList.contains("keys")) b.scrollIntoView({ block: "nearest" }); });
  };
  const show = (to: typeof app) => {
    app = to;
    drawn = "";
    plan.classList.toggle("on", to === "Map");
    roll.classList.toggle("on", to === "Photos");
    big.classList.remove("on");
    if (to === "Map") pan = [0, 0];
    mark();
  };
  const view = (i: number) => {
    const s = shots[i];
    if (!s) return;
    cell = i;
    big.querySelector("img")!.src = s.url;
    Object.assign(big.querySelector("a")!, { href: s.url, download: s.name });
    big.classList.add("on");
    mark();
  };
  const set = (to: boolean) => {
    if (to === on) return;
    on = to;
    el.classList.toggle("on", on);
    if (on) { show("home"); if (!told && !ctx.low) { told = true; hooks.note(); } }
    hooks.shift(on);
    hooks.tick();
  };
  const back = () => {
    if (big.classList.contains("on")) { big.classList.remove("on"); mark(); return; }
    if (app !== "home") show("home"); else set(false);
  };
  const use = (b: HTMLButtonElement) => {
    if (b.disabled) return;
    hooks.tick();
    if (b.dataset.hour) return void (ctx.parts.light?.hour as ((h: Hour) => void) | undefined)?.(Number(b.dataset.hour) as Hour);
    if (b.dataset.app === "Camera") { set(false); hooks.camera(); return; }
    if (b.dataset.app) return show(b.dataset.app as typeof app);
    if (b.dataset.shot) return view(Number(b.dataset.shot));
    if (b.classList.contains("lip")) back();
  };
  el.addEventListener("click", (e) => { el.classList.remove("keys"); const b = (e.target as HTMLElement).closest("button"); if (b) { b.blur(); const i = home.indexOf(b); if (i >= 0) at = i; use(b); } });
  for (const n of ["pointerdown", "pointerup", "wheel"] as const) el.addEventListener(n, (e) => e.stopPropagation(), { passive: true });
  canvas.addEventListener("wheel", (e) => { want = Math.min(5, Math.max(0.45, want * Math.exp(-e.deltaY * 0.0022))); }, { passive: true });
  const fingers = new Map<number, P>();
  canvas.addEventListener("pointerdown", (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const next: P = [e.clientX, e.clientY];
    if (fingers.size === 1) { pan[0] -= (next[0] - was[0]) / zoom; pan[1] -= (next[1] - was[1]) / zoom; }
    else { const other = [...fingers].find(([id]) => id !== e.pointerId)![1], d = (p: P) => Math.hypot(p[0] - other[0], p[1] - other[1]); want = zoom = Math.min(5, Math.max(0.45, (zoom * d(next)) / Math.max(20, d(was)))); }
    fingers.set(e.pointerId, next);
  });
  for (const n of ["pointerup", "pointercancel"] as const) canvas.addEventListener(n, (e) => { fingers.delete(e.pointerId); });
  addEventListener("keydown", (e) => {
    if (!on || e.metaKey || e.ctrlKey || e.altKey) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (!step && !["Enter", "NumpadEnter", "Escape", "Backspace"].includes(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    el.classList.add("keys");
    if (e.code === "Escape" || e.code === "Backspace") return back();
    if (app === "Map") { if (step) want = Math.min(5, Math.max(0.45, want * (step[1] || -step[0] ? (step[1] < 0 || step[0] > 0 ? 1.5 : 1 / 1.5) : 1))); return; }
    if (app === "Photos") {
      if (!step) return void (big.classList.contains("on") ? back() : view(cell));
      cell = Math.min(shots.length - 1, Math.max(0, cell + step[0] + step[1] * (big.classList.contains("on") ? 1 : 3)));
      if (big.classList.contains("on")) view(cell); else mark();
      return;
    }
    if (!step) return use(home[at]);
    at = Math.min(2, Math.max(0, (at % 3) + step[0])) + 3 * Math.min(1, Math.max(0, Math.floor(at / 3) + step[1]));
    mark();
  }, { capture: true });

  const draw = (x: number, z: number, heading: number) => {
    const ratio = Math.min(2, devicePixelRatio), w = canvas.clientWidth, h = canvas.clientHeight, look = hour.dark > 0.5 ? NIGHT : DAY;
    if (!w) return;
    zoom += (want - zoom) * 0.25;
    const key = [x.toFixed(1), z.toFixed(1), heading.toFixed(2), zoom.toFixed(3), pan[0].toFixed(1), pan[1].toFixed(1), look === DAY].join();
    if (key === drawn) return;
    drawn = key;
    if (canvas.width !== Math.round(w * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
    if (!sheets.has(look)) sheets.set(look, chart(look, ctx.low ? 2 : PX));
    const g = canvas.getContext("2d")!, k = ctx.low ? 2 : PX, cx = x + pan[0], cz = z + pan[1], to = (px: number, pz: number): P => [w / 2 + (px - cx) * zoom, h * 0.6 + (pz - cz) * zoom];
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = look.land;
    g.fillRect(0, 0, w, h);
    const [ox, oz] = to(X0, Z0);
    g.imageSmoothingQuality = "high";
    g.drawImage(sheets.get(look)!, 0, 0, SPAN * k, SPAN * k, ox, oz, SPAN * zoom, SPAN * zoom);
    g.textAlign = "center"; g.lineJoin = "round";
    const placed: number[][] = [];
    for (const [name, p, colour] of PINS) {
      const [u, v] = to(...p);
      if (u < -60 || v < -20 || u > w + 60 || v > h + 20) continue;
      g.beginPath(); g.arc(u, v, 5.2, 0, 7); g.fillStyle = "#fff"; g.fill(); g.beginPath(); g.arc(u, v, 3.7, 0, 7); g.fillStyle = colour; g.fill();
      if (zoom < 0.9) continue;
      g.font = '600 10.500px -apple-system,"SF Pro Text","Avenir Next",Arial,sans-serif';
      const half = g.measureText(name).width / 2 + 3, box = [u - half, v + 6, u + half, v + 20];
      if (placed.some((q) => q[0] < box[2] && q[2] > box[0] && q[1] < box[3] && q[3] > box[1])) continue;
      placed.push(box);
      g.strokeStyle = look.halo; g.lineWidth = 3; g.strokeText(name, u, v + 16); g.fillStyle = look.text; g.fillText(name, u, v + 16);
    }
    const [mx, my] = to(x, z);
    g.save(); g.translate(mx, my); g.rotate(-heading);
    const beam = g.createRadialGradient(0, 0, 3, 0, 0, 34); beam.addColorStop(0, "#2f7cf680"); beam.addColorStop(1, "#2f7cf600");
    g.fillStyle = beam; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 34, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); g.fill();
    g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fillStyle = "#fff"; g.shadowColor = "#0006"; g.shadowBlur = 5; g.fill(); g.shadowBlur = 0;
    g.beginPath(); g.arc(0, 0, 5.6, 0, 7); g.fillStyle = "#2f7cf6"; g.fill();
    g.restore();
  };
  return {
    get on() { return on; }, shots, set, show, el,
    add(blob: Blob, name: string) {
      shots.unshift({ url: URL.createObjectURL(blob), name });
      for (const s of shots.splice(48)) URL.revokeObjectURL(s.url);
      grid.innerHTML = shots.map((s, i) => `<button type="button" tabindex="-1" data-shot="${i}" aria-label="Photo ${i + 1}" style="background-image:url(${s.url})"></button>`).join("");
      find(".none").style.display = "none";
      cell = 0;
      mark();
    },
    update(x: number, z: number, heading: number, afoot: boolean) {
      if (!on) return;
      const spent = ctx.time / 60, t = Math.floor((hour.at < 1 ? 14.35 + hour.at * 4.35 : 18.7 + (hour.at - 1) * 2.6) * 60 + spent), text = `${((Math.floor(t / 60) + 11) % 12) + 1}:${String(t % 60).padStart(2, "0")}`;
      if (text !== said) { said = text; now.textContent = time.textContent = text; }
      time.style.visibility = app === "home" ? "hidden" : "";
      el.classList.toggle("pale", app === "Map" && hour.dark <= 0.5);
      home.forEach((b, i) => { if (i < 3) b.setAttribute("aria-pressed", String(hour.goal === i)); });
      home[4].disabled = !afoot;
      if (app === "Map") draw(x, z, heading);
    },
  };
};
