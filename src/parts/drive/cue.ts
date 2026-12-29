import * as T from "three";

import type { Spot, V3 } from "../../core/rides";
import type { Ctx } from "../../core/types";

const NAMES: Record<string, string> = { lever: "Speed", telegraph: "Engine", wheel: "Steer", pedal: "Go", lift: "Up and down", key: "Power", stop: "Stop", start: "Start", gate: "Gate", power: "Power", brake: "Brake", horn: "Horn", whistle: "Whistle", throttle: "Speed" };
const title = (id: string) => { const k = id.split(".").at(-1)!; return NAMES[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()); };
const caps = (list: string[]) => `<i>${list.map((k) => `<kbd>${k === " " ? "Space" : k.toUpperCase()}</kbd>`).join("")}</i>`;

export const makeCue = (ctx: Ctx, press: () => void) => {
  const { ui } = ctx;
  ui.insertAdjacentHTML("beforeend", `<button class="cue" type="button" tabindex="-1"><kbd>E</kbd><span></span></button><div class="tips"><div class="note"></div><div class="deck"></div></div><p class="pace" aria-hidden="true"><b>0</b> mph</p><div class="gauge" aria-hidden="true"><svg viewBox="-60 -56 120 66"><path d="M-46 0A46 46 0 0 1 0 -46"/><path class="red" d="M0 -46A46 46 0 0 1 46 0"/><path class="pin" d="M0 6V-38"/></svg><span></span></div><div class="shade"></div>`);
  const find = <E extends HTMLElement>(q: string) => ui.querySelector<E>(q)!, [cue, deck, note, shade, dial] = [find<HTMLButtonElement>(".cue"), find(".deck"), find(".note"), find(".shade"), find(".pace")], digits = dial.querySelector("b")!, meter = find(".gauge"), pin = find<HTMLElement>(".pin"), read = meter.querySelector("span")!, word = cue.querySelector("span")!, letter = cue.querySelector("kbd")!;
  cue.addEventListener("click", press);
  // on a phone, where there are no keys: throw something, and change the camera
  const tools = document.createElement("div"); tools.className = "tools"; ui.append(tools);
  for (const [key, word] of [["r", "Throw"], ["v", "Camera"]]) { const b = document.createElement("button"); b.type = "button"; b.tabIndex = -1; b.textContent = word; b.addEventListener("click", () => { for (const t of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(t, { key, code: `Key${key.toUpperCase()}`, bubbles: true, cancelable: true })); }); tools.append(b); }
  const at = new T.Vector3(), seen = new Map<string, number>();
  let angle = 999, shown = "", deckTill = 0, noteTill = 0, spot: V3 | null = null, since = 0;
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
      cue.classList.toggle("touch", touch); tools.classList.toggle("on", touch);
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
        const done = new Set<string>(), first = [" ", "h"];     // the brake and the horn come first
        for (const [k, id] of Object.entries(s.keys ?? {}).sort((a, b) => (first.indexOf(b[0]) + 1 ? 2 - first.indexOf(b[0]) : 0) - (first.indexOf(a[0]) + 1 ? 2 - first.indexOf(a[0]) : 0))) if (name(id) && !done.has(id)) { done.add(id); rows.push(caps([k]) + `<span>${title(id)}</span>`); }
      }
      if (s.rush) rows.push(touch ? `<span>Push up: ${s.rush.words}</span>` : caps(["Shift"]) + `<span>${s.rush.words}</span>`);
      if (s.lift) rows.push(touch ? `<span>Second finger: ${s.lift.words}</span>` : caps([" "]) + `<span>${s.lift.words}</span>`);
      if (!touch) rows.push(caps(["R"]) + "<span>Throw something</span>", caps(["V"]) + "<span>Camera</span>");
      deck.innerHTML = rows.slice(0, 8).join("");
      if (!rows.length) deckTill = 0;
    },
    note(html: string, seconds: number) { note.innerHTML = html; noteTill = ctx.time + seconds; },
    pace(v: number | null) {
      dial.classList.toggle("on", v !== null);
      const said = v === null ? "" : String(Math.round(Math.abs(v) * 2.237));
      if (said && digits.textContent !== said) digits.textContent = said;
    },
    /** the speed of a ride against what is safe: past the top of the dial is the red half */
    gauge(g: { pace: number; word: string } | null) {
      meter.classList.toggle("on", g !== null); if (!g) return;
      const a = Math.round((Math.min(2, Math.max(0, g.pace)) - 1) * 90), w = g.word || "Speed"; if (a !== angle) pin.style.transform = `rotate(${(angle = a)}deg)`; if (read.textContent !== w) read.textContent = w; meter.classList.toggle("hot", g.pace > 1);
    },
    quiet() { noteTill = 0; },
    dark(on: boolean, word = "") { if (on) shade.textContent = word; shade.classList.toggle("on", on); },
    tick() {
      deck.classList.toggle("on", ctx.time < deckTill);
      note.classList.toggle("on", ctx.time < noteTill);
    },
  };
};
