import * as T from "three";

import type { Spot, V3 } from "../../core/rides";
import type { Ctx } from "../../core/types";

const CSS = `
#ui .cue,#ui .deck,#ui .note{position:absolute;color:#fff;font:500 14px/1 "Avenir Next",Avenir,"Helvetica Neue",Arial,sans-serif;letter-spacing:.01em;text-shadow:0 1px 3px #0009;opacity:0;transition:opacity .22s ease;pointer-events:none}
#ui .cue{left:0;top:0;display:flex;align-items:center;gap:8px;padding:0;border:0;background:none;white-space:nowrap;will-change:transform}
#ui kbd{display:inline-grid;place-items:center;box-sizing:border-box;min-width:24px;height:24px;padding:0 6px;border-radius:5px;background:#15161acc;box-shadow:0 0 0 1px #ffffff2e,0 2px 8px #0005;color:#fff;font:600 13px/1 "Avenir Next",Avenir,"Helvetica Neue",Arial,sans-serif;text-shadow:none}
#ui .cue.on,#ui .deck.on,#ui .note.on{opacity:1}
#ui .cue.down kbd{transform:scale(.88);background:#fffffff0;color:#15161a}
#ui .cue span{opacity:.94}
#ui .cue.touch{left:auto;top:auto;right:calc(22px + env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom));transform:none!important;min-height:52px;padding:0 20px;border-radius:26px;background:#15161a8c;box-shadow:0 0 0 1px #ffffff2e;font-size:16px}
#ui .cue.touch.on{pointer-events:auto}
#ui .cue.touch kbd{display:none}
#ui .deck{right:calc(26px + env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom));display:grid;grid-template-columns:auto auto;gap:8px 12px;align-items:center;transition-duration:.5s}
#ui .deck i{display:flex;gap:4px;justify-content:flex-end;font-style:normal}
#ui .note{left:calc(26px + env(safe-area-inset-left));bottom:calc(26px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:6px;transition-duration:.6s}
#ui .note b{font-weight:500;margin:0 10px 0 4px}
#ui .shade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .5s ease}
#ui .shade.on{opacity:1}
#ui .shade{display:grid;place-items:center;color:#fff;font:600 clamp(26px,4.4vw,58px)/1 "Avenir Next",Avenir,"Helvetica Neue",Arial,sans-serif;letter-spacing:-.01em}
#ui .hint{display:none!important}
@media (prefers-reduced-motion:reduce){#ui .cue,#ui .deck,#ui .note,#ui .shade{transition:none}}
`;
const NAMES: Record<string, string> = { lever: "Speed", telegraph: "Engine", wheel: "Steer", pedal: "Go", lift: "Up and down", key: "Power", stop: "Stop", start: "Start", gate: "Gate", power: "Power", brake: "Brake", throttle: "Speed" };
const title = (id: string) => { const k = id.split(".").at(-1)!; return NAMES[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()); };
const caps = (list: string[]) => `<i>${list.map((k) => `<kbd>${k === " " ? "Space" : k.toUpperCase()}</kbd>`).join("")}</i>`;

export const makeCue = (ctx: Ctx, press: () => void) => {
  const { ui } = ctx, style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);
  ui.insertAdjacentHTML("beforeend", `<button class="cue" type="button" tabindex="-1"><kbd>E</kbd><span></span></button><div class="deck"></div><div class="note"></div><div class="shade"></div>`);
  const find = <E extends HTMLElement>(q: string) => ui.querySelector<E>(q)!, [cue, deck, note, shade] = [find<HTMLButtonElement>(".cue"), find(".deck"), find(".note"), find(".shade")], word = cue.querySelector("span")!, letter = cue.querySelector("kbd")!;
  cue.addEventListener("click", press);
  const at = new T.Vector3(), seen = new Map<string, number>();
  let shown = "", deckTill = 0, noteTill = 0, spot: V3 | null = null, since = 0;
  return {
    set(words: string, point: V3 | null, touch: boolean, dt: number, cap = "E") {
      if (letter.textContent !== cap) letter.textContent = cap;
      if (point) spot = point;
      since += dt;
      if (words !== shown) {
        if (words) { seen.set(words, (seen.get(words) ?? 0) + 1); word.textContent = words; since = 0; }
        shown = words;
        cue.classList.toggle("on", Boolean(words));
      }
      cue.classList.toggle("touch", touch);
      word.style.display = touch || (seen.get(words || word.textContent!) ?? 0) < 4 ? "" : "none";
      if (touch) return;
      const { camera } = ctx;
      let [x, y] = [innerWidth / 2, innerHeight * 0.8];
      if (spot && (point || !words)) {
        at.set(...spot).project(camera);
        if (at.z < 1) [x, y] = [((at.x + 1) / 2) * innerWidth, ((1 - at.y) / 2) * innerHeight];
      }
      x = Math.min(innerWidth - 150, Math.max(40, x + 14));
      y = Math.min(innerHeight - 60, Math.max(60, y));
      cue.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    },
    flash() { cue.classList.add("down"); setTimeout(() => cue.classList.remove("down"), 130); },
    controls(s: Spot | null, touch: boolean, seconds = 7) {
      deckTill = s ? ctx.time + seconds : 0;
      if (!s) return;
      const rows: string[] = [], name = (id?: string) => s.controls.find((c) => c.id === id);
      if (!touch) {
        if (name(s.axis)) rows.push(caps(["W", "S"]) + `<span>${title(s.axis!)}</span>`);
        if (name(s.turn)) rows.push(caps(["A", "D"]) + `<span>${title(s.turn!)}</span>`);
        const done = new Set<string>();
        for (const [k, id] of Object.entries(s.keys ?? {})) if (name(id) && !done.has(id)) { done.add(id); rows.push(caps([k]) + `<span>${title(id)}</span>`); }
      }
      if (s.rush) rows.push(touch ? `<span>Push up: ${s.rush.words}</span>` : caps(["Shift"]) + `<span>${s.rush.words}</span>`);
      if (s.lift) rows.push(touch ? `<span>Second finger: ${s.lift.words}</span>` : caps([" "]) + `<span>${s.lift.words}</span>`);
      deck.innerHTML = rows.slice(0, 6).join("");
      if (!rows.length) deckTill = 0;
    },
    note(html: string, seconds: number) { note.innerHTML = html; noteTill = ctx.time + seconds; },
    quiet() { noteTill = 0; },
    dark(on: boolean, word = "") { if (on) shade.textContent = word; shade.classList.toggle("on", on); },
    tick() {
      deck.classList.toggle("on", ctx.time < deckTill);
      note.classList.toggle("on", ctx.time < noteTill);
    },
  };
};
