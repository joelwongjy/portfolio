import { STOPS, WORKS } from "./words";
import type { Work } from "./words";

const work = (name: string) => WORKS.find((w) => w.name === name) as Work;
const links = (w: Work) => w.links.map(([label, url]) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`).join("");
export const shut = `<button class="shut" type="button" data-shut><kbd aria-hidden="true">Esc</kbd>Close</button>`;
const project = (name: string, sign: string) => () => {
  const w = work(name);
  return `<p class="top">${sign}</p><h2>${w.name}</h2><p class="role">${w.line}</p><footer>${links(w)}${shut}</footer>`;
};

export const LATER_FORMS: Record<string, [name: string, html: () => string]> = {
  wadio: ["Wadio", project("Wadio", STOPS.wadio.sign)], peerprep: ["PeerPrep", project("PeerPrep", STOPS.peerprep.sign)], openjio: ["OpenJio", project("OpenJio", STOPS.openjio.sign)], youtube: ["YouTube Channel", project("YouTube Channel", STOPS.youtube.sign)],
};
