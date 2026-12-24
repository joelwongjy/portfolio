import { globSync, readFileSync, writeFileSync } from "node:fs";
const seen = new Set(), out = [];
for (const f of ["CREDITS.tsv", ...globSync(["public/*/CREDITS.tsv", "public/ride/*/CREDITS.tsv"]).sort()]) for (const row of readFileSync(f, "utf8").split("\n")) {
  const c = row.split("\t").map((v) => v.trim()).filter((v) => v && v !== "-");
  if (c.length < 3 || /^(file|\(all files)/i.test(c[0])) continue;
  const line = (f.includes("/sound/") ? c.slice(2) : c.slice(1)).join(" · ");
  if (!seen.has(line)) { seen.add(line); out.push(line); }
}
const mit = readFileSync("public/people/LICENSE.txt", "utf8").trim();
writeFileSync("public/credits.txt", `CREDITS

This is a fan-made portfolio. It is not affiliated with, endorsed by or sponsored by The Walt Disney Company.
Disneyland, its attractions and its characters are trademarks and copyrights of their owners.

Map data © OpenStreetMap contributors, Open Database License, https://www.openstreetmap.org/copyright

MATERIALS, MODELS, SOUND AND LETTERING

${out.join("\n")}

Font licences are next to the fonts, for example drive/fonts/jost-OFL.txt.

MICROSOFT ROCKETBOX AVATAR LIBRARY

${mit}
`);
