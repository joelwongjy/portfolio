import { JOBS, ME, SKILLS, WORKS } from "./words";
import type { Job } from "./words";
import { LATER_FORMS, shut } from "./future";

export const go = (label: string, url: string) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`;
const span = (j: Job) => `${j.from} – ${j.to}`.replaceAll(/(\w) (\d)/g, "$1&nbsp;$2");
const list = (rows: [string, string][]) => `<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;

const tiktok = () => {
  const j = JOBS.tiktok;
  return `<p class="top">General Store <span>Main Street</span></p><h2>TikTok</h2><p class="say">${j.did[0]}</p>
    ${list([["Position", j.role], ["From", j.from], ["Until", `${j.to}<em aria-hidden="true">Still here</em>`], ["Made with", j.tools.join(", ")]])}
    <footer>${go("About TikTok", j.url)}${shut}</footer>`;
};

const skills = () => `<p class="top">Arcade</p><h2>Skills</h2>${SKILLS.map(([name, all]) => `<section class="row"><h3>${name}</h3><p>${all.map((s) => `<span>${s}</span>`).join(", ")}</p></section>`).join("")}<footer>${shut}</footer>`;

const kisi = () => {
  const j = JOBS.kisi;
  return `<p class="top">Locksmith</p><h2>Kisi</h2><p class="role">${j.role}</p><p class="facts"><span>${span(j)}</span><span>${j.tools.join(", ")}</span></p>
    <p class="say">${j.did[0]}</p><footer>${go("About Kisi", j.url)}${shut}</footer>`;
};

const shopee = () => {
  const j = JOBS.shopee;
  return `<p class="top">Parcel Office <span>${j.from} <span aria-label="to">→</span> ${j.to}</span></p><h2>Shopee</h2>
    ${list([["For", "Orders team"], ["As", j.role], ["Contents", j.did.join(" ")], ["Made with", j.tools.join(", ")]])}
    <footer>${go("Visit Shopee", j.url)}${shut}</footer>`;
};

const about = () => `<img class="face" src="drive/joel.webp" width="400" height="525" alt="Joel, smiling over his shoulder on a sunny day"><h2>${ME.name}</h2><p class="role">${ME.role}</p>
    ${ME.about.map((p) => `<p class="say">${p}</p>`).join("")}
    <footer>${go("GitHub", ME.github)}${shut}</footer>`;

const propel = () => {
  const j = JOBS.propel;
  return `<p class="top">Pattern &amp; Parts</p><h2>Propel</h2><p class="role">${j.role}</p><p class="facts"><span>${span(j)}</span></p>
    ${j.did.map((d) => `<p class="say">${d}</p>`).join("")}
    <footer>${go("About Propel", j.url)}${shut}</footer>`;
};

const projects = () => `<p class="top">Picture House</p><h2>Projects</h2>
    ${WORKS.map((w) => `<section class="act"><h3>${w.name}</h3><p>${w.line}</p><p class="links">${w.links.map(([l, u]) => go(l, u)).join(" ")}</p></section>`).join("")}
    <footer>${shut}</footer>`;

const school = () => {
  const row = (j: Job, note: string) => `<tr><th scope="row">${j.from}<br>${j.to}</th><td><b>${j.role}</b> <span>${j.at}</span><p>${note}</p></td></tr>`;
  return `<p class="top">Time table</p><h2>Night School</h2>
    <table class="terms"><thead class="sr"><tr><th scope="col">Dates</th><th scope="col">Subject</th></tr></thead><tbody>
    ${row(JOBS.nus, "Java in CS2030S and CS2030. NUS Honour List of Tutors.")}
    ${row(JOBS.lead, "A club of 74 students and three projects for local non-profits.")}
    ${row(JOBS.gdsc, "Six of us built CampusImpact’s questionnaire web app.")}
    </tbody></table>
    <footer>${go("NUS", JOBS.nus.url)}${go("GDSC NUS", JOBS.lead.url)}${shut}</footer>`;
};

const resume = () => {
  const rows = ["tiktok", "kisi", "propel", "shopee", "bantu"].map((k) => JOBS[k]);
  return `<p class="top">Post Office</p><h2>Posts held</h2>
    <table class="posts"><tbody>${rows.map((j) => `<tr><th scope="row">${j.at}</th><td>${j.role}</td><td>${j.from.slice(-4)}</td></tr>`).join("")}</tbody></table>
    <footer>${go("Open the résumé", ME.resume)}${go("GitHub", ME.github)}${shut}</footer>`;
};

const castle = (whole: boolean) => `<img class="view" src="drive/castle.avif" width="1200" height="725" alt="An engraving of Larkmere Castle and its bridge"><p class="top">Larkmere Castle</p><h2>${ME.name}</h2><p class="role">${ME.role}</p>
    ${whole ? `<p class="all">You have seen the whole street.</p>` : ""}
    <footer>${go("GitHub", ME.github)}${go("YouTube", ME.youtube)}${go("Résumé", ME.resume)}${shut}</footer>`;

const FORMS: Record<string, [name: string, html: (whole: boolean) => string]> = {
  tiktok: ["TikTok", tiktok], skills: ["Skills", skills], kisi: ["Kisi", kisi], shopee: ["Shopee", shopee], about: ["About Joel", about], propel: ["Propel", propel],
  projects: ["Projects", projects], school: ["Teaching and clubs", school], resume: ["Résumé", resume], castle: ["Joel Wong and his links", castle], ...LATER_FORMS,
};

export const makePrint = (stop: string, whole = false) => {
  const [name, html] = FORMS[stop], el = document.createElement("section");
  el.className = "print";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", name);
  el.tabIndex = -1;
  el.innerHTML = `<div class="sheet">${html(whole)}</div>`;
  return el;
};
