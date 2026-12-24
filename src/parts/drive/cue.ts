import * as T from "three";

import type { Spot, V3 } from "../../core/rides";
import type { Ctx } from "../../core/types";

const NAMES: Record<string, string> = { lever: "Speed", telegraph: "Engine", wheel: "Steer", pedal: "Go", lift: "Up and down", key: "Power", stop: "Stop", start: "Start", gate: "Gate", power: "Power", brake: "Brake", throttle: "Speed" };
const title = (id: string) => { const k = id.split(".").at(-1)!; return NAMES[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()); };
const caps = (list: string[]) => `<i>${list.map((k) => `<kbd>${k === " " ? "Space" : k.toUpperCase()}</kbd>`).join("")}</i>`;

export const makeCue = (ctx: Ctx, press: () => void) => {
  const { ui } = ctx;
  ui.insertAdjacentHTML("beforeend", `<button class="cue" type="button" tabindex="-1"><kbd>E</kbd><span></span></button><div class="tips"><div class="note"></div><div class="deck"></div></div><p class="pace" aria-hidden="true"><b>0</b> mph</p><div class="shade"></div>`);
  const find = <E extends HTMLElement>(q: string) => ui.querySelector<E>(q)!, [cue, deck, note, shade, dial] = [find<HTMLButtonElement>(".cue"), find(".deck"), find(".note"), find(".shade"), find(".pace")], digits = dial.querySelector("b")!, word = cue.querySelector("span")!, letter = cue.querySelector("kbd")!;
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
    pace(v: number | null) {
      dial.classList.toggle("on", v !== null);
      const said = v === null ? "" : String(Math.round(Math.abs(v) * 2.237));
      if (said && digits.textContent !== said) digits.textContent = said;
    },
    quiet() { noteTill = 0; },
    dark(on: boolean, word = "") { if (on) shade.textContent = word; shade.classList.toggle("on", on); },
    tick() {
      deck.classList.toggle("on", ctx.time < deckTill);
      note.classList.toggle("on", ctx.time < noteTill);
    },
  };
};
