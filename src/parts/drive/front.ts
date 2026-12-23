import { ME } from "./words";
import css from "./style.css?raw";

const find = <E extends Element>(q: string) => document.querySelector<E>(q)!;
const [ui, plate, start, track] = [find<HTMLElement>("#ui"), find<HTMLElement>("#plate"), find<HTMLElement>(".start"), find<HTMLElement>(".track")];
const prompt = find<HTMLElement>(".prompt");
const INK = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><clipPath id="tube" clipPathUnits="objectBoundingBox"><path d="M1.000 0.500L0.998 0.706L0.993 0.778L0.983 0.829L0.970 0.870L0.952 0.903L0.930 0.930L0.903 0.952L0.870 0.970L0.829 0.983L0.778 0.993L0.706 0.998L0.500 1.000L0.294 0.998L0.222 0.993L0.171 0.983L0.130 0.970L0.097 0.952L0.070 0.930L0.048 0.903L0.030 0.870L0.017 0.829L0.007 0.778L0.002 0.706L0.000 0.500L0.002 0.294L0.007 0.222L0.017 0.171L0.030 0.130L0.048 0.097L0.070 0.070L0.097 0.048L0.130 0.030L0.171 0.017L0.222 0.007L0.294 0.002L0.500 0.000L0.706 0.002L0.778 0.007L0.829 0.017L0.870 0.030L0.903 0.048L0.930 0.070L0.952 0.097L0.970 0.130L0.983 0.171L0.993 0.222L0.998 0.294Z"/></clipPath><filter id="ink" x="-2%" y="-4%" width="104%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="8" result="grain"/><feDisplacementMap in="SourceGraphic" in2="grain" scale="1.3" result="rough"/><feColorMatrix in="grain" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -9 0 0 7.2" result="holes"/><feComposite in="rough" in2="holes" operator="in"/></filter></svg>`;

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
  ui.insertAdjacentHTML("afterbegin", INK);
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
      if (even >= 12 || now - from > 1800) reveal();
      else requestAnimationFrame(settle);
    };
    requestAnimationFrame(settle);
  });
  import("../../main").catch((e) => {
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
