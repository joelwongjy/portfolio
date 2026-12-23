import { JOBS, ME, SKILLS, WORKS } from "./words";
import type { Job } from "./words";
import { LATER_FORMS } from "./future";

export const go = (label: string, url: string) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`;
const shut = `<button class="shut" type="button" data-shut>Close</button>`;
const span = (j: Job) => `${j.from} – ${j.to}`.replaceAll(/(\w) (\d)/g, "$1&nbsp;$2");

const receipt = () => {
  const j = JOBS.tiktok;
  return `<p class="script">General Store</p>
    <p class="caps">Main Street</p>
    <h2 class="ink">TikTok</h2>
    <dl>
      <div><dt>Position</dt><i></i><dd>${j.role}</dd></div>
      <div><dt>From</dt><i></i><dd>${j.from}</dd></div>
      <div><dt>Until</dt><i></i><dd>${j.to}</dd></div>
      <div><dt>Made with</dt><i></i><dd>${j.tools.join(", ")}</dd></div>
    </dl>
    <p class="say">${j.did[0]}</p>
    <p class="stamped" aria-hidden="true"><span>Still here</span></p>
    <footer>${go("About TikTok", j.url)}${shut}</footer>`;
};

const tickets = () => `<h2 class="sr">Skills</h2>${SKILLS.map(([name, list], i) => `<section class="ticket t${i}">
    <p class="stub" aria-hidden="true"><b>${i + 1}</b><span>Arcade</span></p>
    <div><h3 class="ink">${name}</h3><p>${list.map((s) => `<span>${s}</span>`).join(", ")}</p></div></section>`).join("")}<footer>${shut}</footer>`;

const KEY = `<svg viewBox="0 0 230 74" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="36" cy="37" r="30"/><circle cx="36" cy="37" r="18"/><path d="M65 31h9v-5h7v22h-7v-5h-9M81 31h127q5 6 0 12H81M178 43v22h8V54h6v11h9V43"/></g><g stroke="currentColor" stroke-width="1"><path d="M84 40.500H206M84 38H206M181 46v16M184 46v16M195 46v16M198 46v16M14 48l-3-3M18 53l-6-6M23 57l-7-6M29 60l-8-6M36 62l-7-4M43 61l-6-3M50 58l-6-1M55 53l-5 0M59 47l-5 1"/></g></svg>`;
const tag = () => {
  const j = JOBS.kisi;
  return `<b class="eye" aria-hidden="true"></b>${KEY}
    <p class="caps">Locksmith</p>
    <h2 class="ink">Kisi</h2>
    <p class="role">${j.role}<br>${span(j)}</p>
    <p class="say">${j.did[0]}</p>
    <p class="with">${j.tools.join(", ")}</p>
    <footer>${go("About Kisi", j.url)}${shut}</footer>`;
};

const label = () => {
  const j = JOBS.shopee;
  return `<b class="eye" aria-hidden="true"></b><div class="form">
    <header><p class="caps">Parcel Office</p><p class="route">${j.from} <span aria-label="to">→</span> ${j.to}</p></header>
    <h2 class="ink">Shopee</h2>
    <p class="line"><em>For</em> Orders team</p>
    <p class="line"><em>As</em> ${j.role}</p>
    <p class="say"><em>Contents</em> ${j.did.join(" ")}</p>
    <p class="with">${j.tools.join(", ")}</p>
    <footer>${go("Visit Shopee", j.url)}${shut}</footer></div>`;
};

const letter = () => `<header><div><h2>${ME.name}</h2><p>${ME.role}</p></div><img src="drive/joel.webp" width="400" height="525" alt="Joel, smiling over his shoulder on a sunny day"></header>
    ${ME.about.map((p) => `<p>${p}</p>`).join("")}
    <p class="sign" aria-hidden="true">Joel</p>
    <footer>${go("GitHub", ME.github)}${shut}</footer>`;

const PIECES = `<svg class="pieces" viewBox="0 0 520 600" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"><path stroke-width="1.6" d="M18 172Q90 160 150 166T330 150Q420 146 470 164L498 178Q486 250 494 330L488 356H262L252 344L242 356H26Q34 270 18 172Z"/><path stroke-width="1" stroke-dasharray="7 5" d="M30 182Q90 171 150 177T330 161Q420 157 465 174L486 185Q475 250 482 328L478 345H37Q45 270 30 182Z"/><path stroke-width="1.6" d="M26 376H242L252 388L262 376H490Q480 450 500 540Q400 566 260 560T20 544Q34 460 26 376Z"/><path stroke-width="1" stroke-dasharray="7 5" d="M37 387H478Q470 450 487 531Q400 555 260 549T32 535Q45 460 37 387Z"/></g></svg>`;
const pattern = () => {
  const j = JOBS.propel;
  return `${PIECES}<header><p class="caps">Pattern &amp; Parts</p><h2 class="ink">Propel</h2><p>${j.role}<br>${span(j)}</p></header>
    <p class="piece"><b>1</b>${j.did[0]}</p>
    <p class="piece"><b>2</b>${j.did[1]}</p>
    <footer>${go("About Propel", j.url)}${shut}</footer>`;
};

const bill = () => `<p class="top"><span>Picture House</span></p>
    <h2 class="ink">Projects</h2>
    ${WORKS.map((w, i) => `<section class="act a${i}"><h3 class="ink">${w.name}</h3><p>${w.line}</p><p class="links">${w.links.map(([l, u]) => go(l, u)).join(" ")}</p></section>`).join("")}
    <footer>${shut}</footer>`;

const timetable = () => {
  const row = (j: Job, note: string) => `<tr><th scope="row">${j.from}<br>${j.to}</th><td><b>${j.role}</b><span>${j.at}</span><p>${note}</p></td></tr>`;
  return `<header><h2 class="ink">Night School</h2><p>Time table</p></header>
    <table><thead class="sr"><tr><th scope="col">Dates</th><th scope="col">Subject</th></tr></thead><tbody>
    ${row(JOBS.nus, "Java in CS2030S and CS2030. NUS Honour List of Tutors.")}
    ${row(JOBS.lead, "A club of 74 students and three projects for local non-profits.")}
    ${row(JOBS.gdsc, "Six of us built CampusImpact’s questionnaire web app.")}
    </tbody></table>
    <footer>${go("NUS", JOBS.nus.url)}${go("GDSC NUS", JOBS.lead.url)}${shut}</footer>`;
};

export const postmark = (top: string, foot: string) => `<svg class="mark" viewBox="0 0 220 130" aria-hidden="true"><defs><path id="arc-up" d="M22 65a43 43 0 0 1 86 0"/><path id="arc-dn" d="M16 65a49 49 0 0 0 98 0"/></defs><g fill="none" stroke="currentColor" stroke-width="2.400"><circle cx="65" cy="65" r="58"/><circle cx="65" cy="65" r="35" stroke-width="1.4"/><path stroke-width="2" d="M126 38q14-7 28 0t28 0t28 0M128 52q14-7 28 0t28 0t28 0M129 66q14-7 28 0t28 0t28 0M128 80q14-7 28 0t28 0t28 0M126 94q14-7 28 0t28 0t28 0"/></g><g fill="currentColor" font-family="League Gothic" font-size="16" letter-spacing="1.6" text-anchor="middle"><text><textPath href="#arc-up" startOffset="50%">${top}</textPath></text><text><textPath href="#arc-dn" startOffset="50%">${foot}</textPath></text></g></svg>`;
const post = () => {
  const rows = ["tiktok", "kisi", "propel", "shopee", "bantu"].map((k) => JOBS[k]);
  return `${postmark("MAIN STREET", "POST OFFICE")}<p class="caps">Post Office</p><h2 class="ink">Posts held</h2>
    <table><tbody>${rows.map((j) => `<tr><th scope="row">${j.at}</th><td>${j.role}</td><td>${j.from.slice(-4)}</td></tr>`).join("")}</tbody></table>
    <p class="big">${go("Open the résumé", ME.resume)}</p>
    <footer>${go("GitHub", ME.github)}${shut}</footer>`;
};

const card = (whole: boolean) => `<img src="drive/castle.avif" width="1200" height="725" alt="An engraving of the castle and its bridge">
    <div class="face${whole ? " gilt" : ""}"><p class="caps">The Castle</p><h2>${ME.name}</h2><p class="role">${ME.role}</p>
    <p class="ways">${go("GitHub", ME.github)}${go("YouTube", ME.youtube)}${go("Résumé", ME.resume)}</p>
    ${whole ? `<p class="all">You have seen the whole street.</p>` : ""}<footer>${shut}</footer></div>`;

const FORMS: Record<string, [kind: string, name: string, html: (whole: boolean) => string]> = {
  tiktok: ["receipt", "TikTok, a shop receipt", receipt], skills: ["tickets", "Skills, a strip of arcade tickets", tickets], kisi: ["tag", "Kisi, a key tag", tag],
  shopee: ["label", "Shopee, a parcel label", label], about: ["letter", "About Joel, a letter", letter], propel: ["pattern", "Propel, a sewing pattern", pattern],
  projects: ["bill", "Projects, a playbill", bill], school: ["timetable", "Teaching and clubs, a school timetable", timetable], resume: ["post", "Résumé, a post office form", post],
  castle: ["card", "Joel Wong, a calling card with his links", card], ...LATER_FORMS,
};

export const makePrint = (stop: string, whole = false) => {
  const [kind, name, html] = FORMS[stop], el = document.createElement("section");
  el.className = `print ${kind}`;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", name);
  el.tabIndex = -1;
  el.innerHTML = `<div class="sheet">${html(whole)}</div>`;
  return el;
};
