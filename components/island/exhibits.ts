import * as T from "three";

import { jobs, orgName, projects } from "@/data/portfolio";
import { teachingExperience } from "@/data/teachingExperience";

import { clamp, distance, height, Obstacle, Point } from "./map";
import { marketEntry, marketSign } from "./market";
import { print } from "./prints";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, Palette, wood } from "./shapes";

import { Demos } from "./demos";
import { marketProp, terminals } from "./props";
import { careerSites, ticketRadius, ticketX } from "./trail";

// The eight stations and market stalls tell the same story.
const roles = [
  [
    "gdsc",
    "Software Engineer",
    "I built a feedback tool for teachers with five other developers.",
    "#235b97",
    "Orchard",
  ],
  ["bantu", "", "I redesigned and rebuilt the volunteer site solo in a month.", "#117961", "Volunteer"],
  ["gdsc", "Lead (President)", "I led 74 students building software for Singapore non-profits.", "#31569a", "Florist"],
  ["nus", "", "I taught object-oriented programming in Java at NUS.", "#315276", "Java"],
  ["shopee", "", "I built product page features on the Orders team.", "#be4121", "Parcel"],
  ["propel", "", "I built tools for managing product data on Salesforce.", "#155c79", "Assembly"],
  ["kisi", "", "I connected third-party apps to physical door locks.", "#254f9a", "Lock"],
  ["tiktok", "", "I build the shopping experience on TikTok Shop.", "#1c3441", "ShopBag"],
]
  .map(([org, role, detail, color, model]) => {
    const job = [...jobs, teachingExperience].find((j) => j.organisation === org && (!role || j.title === role));
    if (!job) return undefined;
    return { title: orgName(org), sub: job.title, dates: job.start + " – " + job.end, detail, color, model };
  })
  .filter((r): r is NonNullable<typeof r> => !!r);

type Chapter = (typeof roles)[number];
function enamel(info: Chapter) {
  return print(896, 384, (c) => {
    c.fillStyle = "#fff1d2";
    c.fillRect(0, 0, 896, 384);
    c.fillStyle = info.color;
    c.fillRect(9, 9, 878, 182);
    c.textAlign = "left";
    c.fillStyle = "#fff4d8";
    c.font = "700 105px Outfit, sans-serif";
    c.fillText(info.title, 34, 135, 452);
    c.textAlign = "right";
    c.font = "700 40px Outfit, sans-serif";
    c.fillText(info.dates, 854, 122, 350);
    c.fillStyle = ink;
    c.textAlign = "center";
    c.font = "700 59px Outfit, sans-serif";
    c.fillText(info.sub, 448, 266, 834);
    c.font = "600 45px Outfit, sans-serif";
    c.fillText(info.detail, 448, 337, 830);
  });
}

export function stationChapter(b: Batch, index: number, side: number) {
  if (!roles[index]) return;
  const plaque = enamel(roles[index]);
  for (const z of [-14.25, 14.25]) {
    b.box(ink, side * 5.19, 1.745, z, 0.131, 1.72, 3.96);
    b.add(b.kit.plane, plaque, side * 5.11, 1.745, z, 3.84, 1.65, 1, (-side * Math.PI) / 2);
  }
}

const builds = [
  ["PeerPrep", "Pair", "Two people, one live editor", "Mock technical interviews", "#235d7c"],
  ["Wadio", "Calendar", "My first app • 10,000+ downloads", "A countdown to the end of National Service", "#b8442c"],
  ["OpenJio", "Supper", "A supper order friends can join", "Built for NUS Orbital", "#117662"],
].map(([title, model, sub, detail, color]) => ({
  title,
  model,
  sub,
  detail,
  color,
  dates: projects.find((p) => p.title === title)?.skills[0] ?? "",
}));

function fare(k: Palette, year: string, index: number) {
  const b = new Batch(k, false);
  const face = print(512, 256, (c) => {
    c.fillStyle = "#ffce54";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.lineWidth = 6;
    c.strokeRect(12, 12, 488, 232);
    c.font = "700 34px Outfit";
    c.textAlign = "center";
    c.fillText("RAILWAY   /   ONE WAY", 204, 66);
    c.font = "700 152px Outfit";
    c.fillText(year, 204, 207);
    for (let j = 0; j < 8; j++) c.fillRect(389, 22 + j * 28, 5, 15);
    c.translate(431, 128);
    c.rotate(Math.PI / 2);
    c.font = "700 58px Outfit";
    c.fillText("0" + (index + 1), 0, 0);
  });
  b.round("#df8932", 0, 0, 0, 1.04, 0.53, 0.063, 0.03);
  for (const side of [-1, 1]) b.add(k.plane, face, 0, 0, 0.034 * side, 1.018, 0.51, 1, side === 1 ? 0 : Math.PI);
  return b.finish();
}

export function exhibits(scene: T.Scene, k: Palette, scenery: Scenery, obstacles: Obstacle[], onTicket: () => void) {
  const demo = new Demos();
  const entry = new Batch(k);
  marketEntry(entry, scenery, obstacles);
  scene.add(entry.finish());
  const coast = roles.map((info, i) => {
    const site = careerSites[i];
    const { x, z, yaw, w, d, perch, scale } = site;
    const y = height(x, z);
    const b = new Batch(k);
    b.group.position.set(x, y, z);
    b.group.rotation.y = yaw;
    b.shadow(0, 0.066, 0, w * 2.67, d * 2.68);
    const backup = new Batch(k);
    backup.box(wood, 0, 0.54, 0, w * 1.83, 1.13, d * 1.7);
    backup.sign(info.title, 0, 0.66, d * 0.85 + 0.013, w * 1.76, 0.86, info.color);
    const set = scenery.site("exhibits", info.model, backup.finish());
    const bird = scenery.site("exhibits", site.bird);
    bird.position.fromArray(perch);
    bird.scale.setScalar(scale);
    const prop = marketProp(info.model, k, demo);
    b.group.add(set, bird, prop.group);
    marketSign(b, info.model, info.title);
    if (["ShopBag", "Assembly", "Lock", "Java"].includes(info.model)) {
      for (const side of [-1, 1]) {
        const crate = scenery.site("exhibits", side < 0 ? "Lemons" : "Tomatoes");
        crate.position.set(side * 1.31, 0.183, 0.936);
        crate.rotation.y = side * 0.066;
        b.group.add(crate);
      }
    }
    const cargo = info.model === "Parcel" ? scenery.site("exhibits", "Cargo") : undefined;
    const fan = info.model === "Assembly" ? scenery.site("exhibits", "Fan") : undefined;
    const gate = info.model === "Lock" ? scenery.site("exhibits", "Barrier") : undefined;
    if (cargo) {
      cargo.position.set(0.779, 0.892, 0);
      set.add(cargo);
    }
    if (fan) {
      fan.position.set(-1.326, 2.131, 0.571);
      set.add(fan);
    }
    if (gate) {
      gate.position.set(-0.13, 1.54, 0.944);
      set.add(gate);
    }
    scene.add(b.finish());
    const ticket = fare(k, info.dates.slice(4, 8), i);
    scene.add(ticket);
    obstacles.push({ x, z, w, d, yaw });
    let collected = -1,
      surprise = -10,
      attention = 0;
    return {
      x,
      z,
      y,
      yaw: yaw + site.view,
      info,
      center: site.height,
      width: 2.64,
      honk(t: number) {
        surprise = t;
      },
      update(t: number, dt: number, p: Point, viewing: boolean) {
        prop.update(t);
        if (ticket.visible) {
          if (collected < 0 && Math.hypot(p.x - ticketX, p.z - z) < ticketRadius) {
            collected = t;
            surprise = t;
            onTicket();
          }
          const fly = collected < 0 ? 0 : clamp((t - collected) * 1.76, 0, 1);
          ticket.position.set(
            ticketX + (x - ticketX) * fly,
            1.06 + 0.06 * Math.sin(3 * t + i) + 2 * Math.sin(fly * Math.PI) + 1.4 * fly,
            z
          );
          ticket.rotation.set(0.04, 0.23 * Math.sin(2 * t + z) + fly * 6.28, -0.094);
          ticket.scale.setScalar(1 - fly * fly);
          ticket.visible = fly < 1;
        }
        const near = viewing || distance(p, site) < 9.6;
        attention = clamp(attention + (near ? 1 : -1) * dt * 1.8, 0, 1);
        const open = attention * attention * (3 - 2 * attention);
        const elapsed = t - surprise;
        const hop = Math.sin(clamp(elapsed / 0.48, 0, 1) * Math.PI);
        const rock = Math.sin(17 * elapsed) * Math.exp(-elapsed * 3);
        bird.rotation.y =
          0.17 * Math.sin(t * 1.54 + i) +
          open * (viewing ? site.view : clamp(Math.atan2(p.x - x, p.z - z) - yaw, -0.64, 0.64));
        bird.rotation.z = (cargo ? 0.1 : 0.26) * rock;
        bird.position.y = perch[1] + hop * (cargo ? 0.05 : gate ? 0.11 : 0.23);
        bird.scale.y = scale * (1 + 0.018 * Math.sin(3 * t + i));
        if (cargo) cargo.rotation.z = 0.044 * Math.sin(t * 2.6) + 0.237 * rock;
        if (fan) fan.rotation.z -= dt * (demo.spinning ? 25 : 0.38 + hop * 8);
        if (gate) gate.rotation.z = T.MathUtils.damp(gate.rotation.z, demo.unlocked ? 1.33 : 0, 6, dt);
      },
    };
  });
  const workshop = builds.map((info, i) => {
    const x = [49.74, 61.29, 65.75][i],
      z = [-80.84, -79.57, -78.91][i],
      yaw = [0.21, -0.18, -0.18][i],
      y = height(x, z);
    const b = new Batch(k);
    b.group.position.set(x, y, z);
    b.group.rotation.y = yaw;
    // Place the builds on workshop furniture, at a scale a visitor can use.
    const width = [3.31, 2.48, 3.08][i];
    for (const side of [-1, 1]) {
      for (const dz of [-0.48, 0.48]) b.box(wood, side * (width / 2 - 0.21), 0.433, dz, 0.142, 1.2, 0.144);
      b.box(ink, side * (width / 2 - 0.21), 0.336, 0, 0.149, 0.118, 1.12);
    }
    b.box(wood, 0, 0.98, 0, width, 0.185, 1.34);
    b.box("#d7955c", 0, 1.094, 0, width + 0.08, 0.081, 1.43);
    b.box(info.color, 0, 0.667, 0.56, width - 0.22, 0.624, 0.092);
    b.sign(info.title, 0, 0.686, 0.611, width - 0.32, 0.516, info.color);
    b.shadow(0, 0.081, 0, width * 1.53, 2.7);
    if (i === 2) {
      for (const side of [-1, 1]) b.cylinder(wood, side * 1.44, 1.737, -0.38, 0.113, 3.55);
      for (let j = -4; j <= 4; j++)
        b.box(j % 2 ? ivory : "#d45239", j * 0.39, 3.501, -0.11, 0.394, 0.11, 2.03, 0, 0.24);
    }
    if (i === 0) {
      for (const side of [-1, 1]) {
        b.box(ink, side * 0.68, 1.177, 0.43, 1.03, 0.067, 0.332);
        for (let n = -4; n <= 4; n++)
          for (let row = -1; row <= 1; row++)
            b.box(ivory, side * 0.68 + n * 0.1, 1.222, 0.43 + 0.084 * row, 0.088, 0.041, 0.066);
      }
    }
    const model = scenery.site("exhibits", info.model);
    model.position.set(0, [1.672, 2.007, 1.627][i], -0.117);
    b.group.add(model);
    const steam = new Batch(k, false);
    if (i === 2) {
      for (let a = -1; a <= 1; a++) steam.ball(ivory, a * 0.28, 0.64 + 0.08 * a, 0, 0.099, 0.272, 0.081);
      model.add(steam.finish());
    }
    const sync = i === 0 ? terminals(model, k, demo) : undefined;
    const bowls =
      i === 2
        ? [-1, 1].map((sign) => {
            const bowl = scenery.site("exhibits", "Supper");
            bowl.scale.setScalar(0.458);
            bowl.position.set(sign * 1.157, 1.366, 0.224);
            bowl.rotation.y = sign * 0.7;
            b.group.add(bowl);
            return bowl;
          })
        : [];
    const days = i === 1 ? print(512, 256, () => {}) : undefined;
    if (days) {
      const numbers = new T.Mesh(k.plane, days);
      numbers.scale.set(1.5, 0.792, 1);
      numbers.position.set(0, -0.224, 0.322);
      model.add(numbers);
    }
    scene.add(b.finish());
    obstacles.push({ x, z, w: width * 0.5, d: 0.68, yaw });
    let last = -1;
    return {
      x,
      z,
      y,
      yaw: yaw + 0.13,
      info,
      center: [1.43, 1.62, 1.75][i],
      width: 2.19,
      update(t: number, dt: number, p: Point, viewing: boolean) {
        if (i === 2) {
          const phase = (t * 1.45) % 1;
          steam.group.position.y = phase * 0.53;
          steam.group.scale.setScalar(1 - phase * 0.38);
        }
        bowls.forEach((bowl, n) => (bowl.visible = n + 1 < demo.diners));
        sync?.();
        if (!days || (!viewing && distance(p, { x, z }) > 12)) return;
        const remaining = demo.days();
        if (days && last !== remaining) {
          last = remaining;
          const c = (days.map!.image as HTMLCanvasElement).getContext("2d")!;
          c.fillStyle = "#ffefc9";
          c.fillRect(0, 0, 512, 256);
          c.font = "700 244px Outfit";
          c.textAlign = "center";
          c.fillStyle = ink;
          c.fillText(String(remaining).padStart(2, "0"), 256, 217, 486);
          days.map!.needsUpdate = true;
        }
      },
    };
  });
  let selection: (typeof coast)[number] | (typeof workshop)[number] | undefined;
  return {
    get controls() {
      return selection ? demo.status(selection.info.model) : undefined;
    },
    perform(choice: number | string, t: number) {
      if (!selection) return;
      const target = demo.act(selection.info.model, choice);
      if (target) selection = coast.find((item) => item.info.model === target) ?? selection;
      if ("honk" in selection) selection.honk(t);
    },
    clear() {
      selection = undefined;
    },
    next(place: number, p: Point) {
      const list = place === 0 ? coast : workshop;
      if (!selection) selection = list.reduce((best, item) => (distance(item, p) < distance(best, p) ? item : best));
      else selection = list[(list.findIndex((item) => item === selection) + 1) % list.length];
    },
    honk(t: number, p: Point) {
      for (const item of coast) if (selection === item || distance(item, p) < 12) item.honk(t);
    },
    vendor(p: Point) {
      if (p.z < 5 || p.z > 60 || p.x < -11 || p.x > 7) return;
      const stand = coast.reduce((best, item) => (distance(item, p) < distance(best, p) ? item : best));
      if (distance(stand, p) < 9.25) return stand.info.title;
    },
    get title() {
      return selection?.info.title;
    },
    get caption() {
      return selection?.info;
    },
    update(t: number, dt: number, p: Point, camera: T.PerspectiveCamera) {
      for (const item of coast) item.update(t, dt, p, item === selection);
      for (const item of workshop) item.update(t, dt, p, item === selection);
      if (!selection) return;
      const { x, y, z, yaw, width, center } = selection;
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      const project = workshop.some((item) => selection === item);
      const d = Math.max(
        project ? 3.29 : 4.25,
        Math.max(width * (project ? 1.04 : 1.25), (width * (project ? 0.91 : 1.035)) / camera.aspect) / tan
      );
      camera.position.set(x + Math.sin(yaw) * d, y + center + d * 0.159, z + Math.cos(yaw) * d);
      camera.lookAt(x, y + center - d * tan * (camera.aspect < 0.8 ? 0.198 : 0.174), z);
    },
  };
}
