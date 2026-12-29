import { recover } from "../../core/files";
import { ME } from "./words";
import css from "./style.css?raw";

const find = <E extends Element>(q: string) => document.querySelector<E>(q)!;
const [plate, start, track] = [find<HTMLElement>("#plate"), find<HTMLElement>(".start"), find<HTMLElement>(".track")];
const prompt = find<HTMLElement>(".prompt");

let taken = false, done = 0;
const began = performance.now();
let unlock = () => {};
const opened = new Promise<void>((done) => (unlock = done));

const lay = (v: number) => {
  done = Math.max(done, v);
  track.style.setProperty("--done", done.toFixed(3));
  track.setAttribute("aria-valuenow", String(Math.round(done * 100)));
};

const boot = () => {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  lay(0.06);
  addEventListener("load-progress", (e) => {
    const cap = 1 - Math.exp(-(performance.now() - began) / 2200);
    lay(Math.min(0.96, cap, (e as CustomEvent<number>).detail));
  });
  addEventListener("game-ready", () => {
    const still = new URLSearchParams(location.search).has("still"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveal = () => {
      lay(1);
      unlock();
      if (!taken) start.remove();
      if (!taken || still || calm) return plate.remove();
      plate.classList.add("gone");
      setTimeout(() => plate.remove(), 1700);
    };
    if (still) return reveal();
    const from = performance.now();
    let even = 0, last = from;
    const settle = (now: number) => {
      even = now - last < 30 ? even + 1 : 0;
      last = now;
      if (even >= 12 || now - from > 900) reveal();
      else requestAnimationFrame(settle);
    };
    requestAnimationFrame(settle);
  });
  import("../../main").catch(async (e) => {
    if (await recover()) return;
    console.error(e);
    prompt.innerHTML = `The street cannot open here<br><a href="${ME.github}">GitHub</a> <a href="${ME.resume}">Résumé</a>`;
    track.remove();
  });
};

export const adopt = () => {
  taken = true;
  return { start, prompt, track, opened };
};
boot();
