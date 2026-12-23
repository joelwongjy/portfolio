import { WORKS } from "./words";
import type { Work } from "./words";

const work = (name: string) => WORKS.find((w) => w.name === name) as Work;
const links = (w: Work) => w.links.map(([label, url]) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`).join("");
const shut = `<button class="shut" type="button" data-shut>Close</button>`;
const WIDE = 16;

const wrap = (text: string) => text.split(" ").reduce<string[]>((rows, word) => {
  const last = rows[rows.length - 1];
  if (last && last.length + word.length < WIDE) rows[rows.length - 1] = `${last} ${word}`;
  else rows.push(word);
  return rows;
}, []);
const board = () => {
  const w = work("Wadio"), row = (text: string, wide: number, cls: string) => `<div class="${cls}">${text.padEnd(wide).split("").map((c) => `<i data-to="${c}">${c}</i>`).join("")}</div>`;
  return `<b class="bolt"></b><b class="bolt"></b><b class="bolt"></b><b class="bolt"></b><h2 class="sr">${w.name}</h2><p class="sr">${w.line}</p>
    <div class="flaps" aria-hidden="true">${row(w.name, 5, "big")}${wrap(w.line).map((t) => row(t, WIDE, "small")).join("")}</div>
    <footer>${links(w)}${shut}</footer>`;
};

const ROCKET = `<path class="r" d="M0 0q34-15 96-15 22 0 44 15-22 15-44 15Q34 15 0 0Z"/><path class="f" d="M12-6-16-25 2-1.500V1.500L-16 25 12 6ZM58-14.500 40-30 78-15ZM58 14.500 40 30 78 15Z"/><path class="w" d="M108-6.500q12 1.500 20 6.500-8 5-20 6.500 4-6.500 0-13Z"/><path class="j" d="M-10 0h-64M-18-7h-34M-18 7h-34"/>`;
const pass = () => {
  const w = work("PeerPrep"), art = `<svg viewBox="0 0 300 120" aria-hidden="true"><circle class="s" cx="246" cy="34" r="19"/><path class="o" d="M214 42q32 8 64-16"/><g transform="translate(92 74) rotate(-14)">${ROCKET}</g></svg>`;
  const seat = (n: string) => `<p class="seat"><span>Seat</span> <b>${n}</b></p>`;
  return `<section class="half">${art}<p class="caps">Star Tours</p><h2>${w.name}</h2>${seat("A")}</section>
    <section class="half">${art}<p class="say">${w.line}</p><footer>${links(w)}${shut}</footer>${seat("B")}</section>`;
};

const FOOD = [
  `<path d="M6 25q1 17 18 17t18-17ZM10 25q-1-7 5-8t8 3q2-6 9-4t6 9M33 18 46 3M36 20 50 7M16 31q4 3 8 0t9 0"/>`,
  `<path d="M7 20Q8 6 24 6t18 14ZM5 25q5 5 9 0t10 0 9 0 10 0M7 31h35q0 10-8 10H15q-8 0-8-10ZM16 13l2-1M25 11l2 1M32 15l2-1"/>`,
  `<path d="M3 43 48 4M13 27q-5 4-1 9t9 1l3-3q4-5 0-9t-9-1ZM25 17q-5 4-1 9t9 1l3-3q4-5 0-9t-9-1Z"/>`,
  `<path d="M12 12h24l-4 32H16ZM10 12q14-6 28 0M24 9l4-9h7M14 24h20M19 30l3 2M27 36l2-2"/>`,
];
const check = () => {
  const w = work("OpenJio");
  return `<div class="rail" aria-hidden="true"></div><div class="slip"><header><p class="caps">Tomorrowland Terrace</p></header><h2>${w.name}</h2><p class="say">${w.line}</p>
    <ol aria-hidden="true">${FOOD.map((d, i) => `<li><svg class="h${i}" viewBox="0 0 52 48">${d}</svg></li>`).join("")}</ol><footer>${links(w)}${shut}</footer></div>`;
};

const set = () => {
  const w = work("YouTube Channel");
  return `<div class="tube"><div class="show"><h2>${w.name.replace(" ", "<br>")}</h2><p>${w.line}</p></div><canvas width="116" height="88" aria-hidden="true"></canvas></div><footer>${links(w)}${shut}</footer>`;
};

export const LATER_FORMS: Record<string, [kind: string, name: string, html: () => string]> = {
  wadio: ["board", "Wadio, a countdown board", board], peerprep: ["pass", "PeerPrep, a boarding pass for two", pass], openjio: ["check", "OpenJio, a supper order ticket", check], youtube: ["set", "YouTube Channel, a television", set],
};

export const run = (el: HTMLElement, id: string, calm: boolean, click: () => void) => {
  if (calm) return;
  const alive = () => el.isConnected && !el.classList.contains("away");
  if (id === "wadio") {
    const cells = [...el.querySelectorAll<HTMLElement>(".flaps i")].map((i, n) => {
      const big = n < 5, to = i.dataset.to!, x = big ? n : (n - 5) % WIDE, y = big ? 0 : 1 + Math.floor((n - 5) / WIDE);
      return { i, big, to, ends: big ? 12 + n * 2 : 3 + y * 3 + Math.floor(x * 0.6) + (n % 3) };
    });
    let k = 0;
    const turn = () => {
      if (!alive()) return;
      let moved = false;
      for (const c of cells) {
        if (k > c.ends) continue;
        const next = k === c.ends ? c.to : c.big ? String(Math.max(0, 9 - Math.floor(k * 0.75))) : c.to === " " ? " " : String.fromCharCode(97 + ((c.to.charCodeAt(0) + k * 5) % 26));
        if (c.i.textContent !== next) {
          c.i.textContent = next;
          c.i.classList.remove("flip");
          void c.i.offsetWidth;
          c.i.classList.add("flip");
          moved = true;
        }
      }
      if (moved) click();
      if (k++ < 24) setTimeout(turn, k < 14 ? 95 : 120);
    };
    turn();
  } else if (id === "youtube") {
    const snow = el.querySelector("canvas")!, g = snow.getContext("2d")!, d = g.createImageData(116, 88), began = performance.now();
    const draw = () => {
      const t = (performance.now() - began) / 1100;
      if (!alive() || t > 1) return void (snow.style.opacity = "0");
      for (let y = 0; y < 88; y++) {
        const band = Math.abs(((y / 88 + t * 2.4) % 1) - 0.5) < 0.07 ? 70 : 0;
        for (let x = 0; x < 116; x++) {
          const v = 40 + Math.random() * 170 + band;
          d.data.set([v * 0.9, v * 0.97, v, 255], (y * 116 + x) * 4);
        }
      }
      g.putImageData(d, 0, 0);
      snow.style.opacity = String(t < 0.55 ? 1 : (1 - t) / 0.45);
      requestAnimationFrame(draw);
    };
    draw();
  }
};
