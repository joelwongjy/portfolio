import * as T from "three";

import { jobs, orgName, projects } from "@/data/portfolio";
import { teachingExperience } from "@/data/teachingExperience";

import { atSupper, clamp, distance, height, Obstacle, places, Point, supperTable } from "./map";
import { marketEntry, marketSign } from "./market";
import { print } from "./prints";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, Palette, wood } from "./shapes";

import { visitor } from "./visitors";
import { Demos } from "./demos";
import { marketProp, terminals } from "./props";
import { careerSites, ticketRadius, ticketX } from "./trail";

// The eight stations and market stalls tell the same story.
const roles = [
  [
    "gdsc",
    "Software Engineer",
    "Six of us spent a year building a survey tool for teachers at CampusImpact.",
    "#235b97",
    "Orchard",
  ],
  ["bantu", "", "I spent a month redesigning and coding the volunteer site bantu.life.", "#117961", "Volunteer"],
  ["gdsc", "Lead (President)", "One flower for each of the 74 people in our club at NUS.", "#31569a", "Florist"],
  ["nus", "", "I taught Java at NUS. I put a CS2030S classroom on the pier.", "#315276", "Java"],
  ["shopee", "", "I worked on the product page you see when you open a Shopee listing.", "#be4121", "Parcel"],
  ["propel", "", "At Propel I moved screens from React to Salesforce Lightning.", "#155c79", "Assembly"],
  ["kisi", "", "My code let other apps unlock doors through Kisi.", "#254f9a", "Lock"],
  ["tiktok", "", "I work on TikTok Shop. Here you can order a fish and follow the parcel.", "#1c3441", "ShopBag"],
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
    c.font = "700 98px Barlow, sans-serif";
    c.fillText(info.title, 34, 135, 452);
    c.textAlign = "right";
    c.font = "700 40px Outfit, sans-serif";
    c.fillText(info.dates, 854, 122, 350);
    c.fillStyle = ink;
    c.textAlign = "center";
    c.font = "700 48px Barlow, sans-serif";
    c.fillText(info.sub, 448, 250);
    c.font = "500 33px Outfit, sans-serif";
    const lines = [""];
    for (const word of info.detail.split(" ")) {
      const last = lines.length - 1;
      const line = (lines[last] + " " + word).trim();
      if (c.measureText(line).width <= 820) lines[last] = line;
      else lines.push(word);
    }
    lines.forEach((line, i) => c.fillText(line, 448, 333 + (i - (lines.length - 1) / 2) * 40));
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
  ["PeerPrep", "Pair", "CS3219", "We paired students up to practise interviews in a shared editor.", "#235d7c"],
  ["Wadio", "Calendar", "My first app", "Four months of coding to answer “How many days till ORD?”", "#b8442c"],
  ["OpenJio", "Supper", "NUS Orbital", "I made OpenJio at NUS so friends could join a supper order.", "#117662"],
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
  // The two computers share the desk in the cutaway bedroom. Supper is
  // served in front of the shophouse on the other side of the causeway.
  const home = places[2];
  const deskY = height(home.x, home.z + 4) + 0.21;
  const projectsInTown = builds.map((info, i) => {
    const supper = i === 2;
    const x = supper ? supperTable.x : home.x + (i === 0 ? -2.163 : 1.371);
    const z = supper ? supperTable.z : home.z + 1.765;
    const y = supper ? 0.08 : deskY;
    const b = new Batch(k);
    b.group.position.set(x, y, z);
    if (supper) {
      b.cylinder(ink, 0, 0.433, 0, 0.207, 0.879);
      b.cylinder(ink, 0, 0.087, 0, 0.786, 0.124);
      b.cylinder("#b73423", 0, 0.896, 0, 2.338, 0.152);
      b.cylinder("#fff0ce", 0, 0.978, 0, 2.297, 0.05);
      for (const side of [-1, 1]) {
        const dx = 1.46 * side;
        b.cylinder("#c9422b", dx, 0.304, 0, 0.563, 0.582);
        b.cylinder("#de4936", dx, 0.599, 0, 0.659, 0.092);
        for (let j = 0; j < 2; j++) {
          b.cylinder(j ? "#dfad65" : "#914b32", 0.476 * side + j * 0.214, 1.141, -0.697, 0.163, 0.274);
          b.cylinder(ivory, 0.476 * side + j * 0.214, 1.287, -0.697, 0.171, 0.036);
        }
      }
      obstacles.push({ x, z, w: 1.823, d: 1.17 });
    }
    if (i === 0) {
      for (const side of [-1, 1]) {
        b.box(ink, side * 0.68, 1.25, 0.43, 1.03, 0.067, 0.332);
        for (let n = -4; n <= 4; n++)
          for (let row = -1; row <= 1; row++)
            b.box(ivory, side * 0.68 + n * 0.1, 1.296, 0.43 + 0.084 * row, 0.088, 0.041, 0.066);
      }
    }
    const model = scenery.site("exhibits", info.model);
    model.scale.setScalar([0.932, 0.676, 0.541][i]);
    model.position.set(0, [1.72, 1.802, 1.267][i], supper ? 0.124 : -0.101);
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
            bowl.scale.setScalar(0.344);
            bowl.position.set(sign * 0.814, 1.171, 0.108);
            bowl.rotation.y = sign * 0.7;
            b.group.add(bowl);
            const friend = new Batch(k);
            visitor(friend, sign * 1.46, 0.695, 0, (-sign * Math.PI) / 2, sign + 2, true);
            b.group.add(friend.finish());
            return { bowl, friend: friend.group };
          })
        : [];
    const days = i === 1 ? print(512, 256, () => {}) : undefined;
    // A live preview of Wadio on the desktop beside the paper countdown.
    const desktop = i === 1 ? print(864, 488, () => {}) : undefined;
    if (days && desktop) {
      const numbers = new T.Mesh(k.plane, days);
      numbers.scale.set(1.5, 0.792, 1);
      numbers.position.set(0, -0.224, 0.322);
      model.add(numbers);
      b.add(k.plane, desktop, -1.305, 2.081, -0.021, 1.568, 0.894);
    }
    scene.add(b.finish());

    let last = -1;
    return {
      x,
      z,
      y,
      yaw: [0.084, 0.128, 0.061][i],
      info,
      center: [1.75, 1.87, 1.57][i],
      width: [1.641, 1.322, 2.556][i],
      update(t: number, dt: number, p: Point, viewing: boolean) {
        if (i === 2) {
          const phase = (t * 1.45) % 1;
          steam.group.position.y = phase * 0.53;
          steam.group.scale.setScalar(1 - phase * 0.38);
        }
        bowls.forEach(({ bowl, friend }, n) => (friend.visible = bowl.visible = n + 1 < demo.diners));
        sync?.();
        if (!days || (!viewing && distance(p, { x, z }) > 12)) return;
        const remaining = demo.days();
        if (desktop && last !== remaining) {
          last = remaining;
          const c = (days.map!.image as HTMLCanvasElement).getContext("2d")!;
          c.fillStyle = "#ffefc9";
          c.fillRect(0, 0, 512, 256);
          c.font = "700 244px Outfit";
          c.textAlign = "center";
          c.fillStyle = ink;
          c.fillText(String(remaining).padStart(2, "0"), 256, 217, 486);
          days.map!.needsUpdate = true;
          const ui = (desktop.map!.image as HTMLCanvasElement).getContext("2d")!;
          ui.fillStyle = "#162636";
          ui.fillRect(0, 0, 864, 488);
          ui.fillStyle = "#eef5f2";
          ui.textAlign = "left";
          ui.font = "700 68px Outfit";
          ui.fillText("Wadio", 62, 128);
          ui.font = "500 36px Outfit";
          ui.fillStyle = "#ff956e";
          ui.fillText("Days to ORD", 64, 194);
          ui.font = "bold 24px monospace";
          for (let row = 0; row < 5; row++) {
            ui.fillStyle = ["#83debb", "#adc6ed", "#ffd58b"][row % 3];
            ui.fillRect(66 + (row % 3) * 28, 274 + row * 29, [185, 249, 131, 218, 97][row], 10);
          }
          ui.fillStyle = "#fffafa";
          ui.beginPath();
          ui.roundRect(513, 18, 246, 452, 34);
          ui.fill();
          ui.fillStyle = "#142535";
          ui.beginPath();
          ui.roundRect(586, 27, 100, 19, 12);
          ui.fill();
          ui.strokeStyle = "#e13f52";
          ui.lineWidth = 15;
          ui.beginPath();
          ui.arc(636, 210, 95, -Math.PI / 2, Math.PI * 1.34);
          ui.stroke();
          ui.font = "700 74px Outfit";
          ui.textAlign = "center";
          ui.fillText(String(remaining), 636, 233, 148);
          ui.fillStyle = "#cfdae3";
          for (let i = 0; i < 3; i++) ui.fillRect(536, 353 + i * 31, 200, 13);
          desktop.map!.needsUpdate = true;
        }
      },
    };
  });
  let selection: (typeof coast)[number] | (typeof projectsInTown)[number] | undefined;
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
      if (place === 2 && atSupper(p)) {
        selection = projectsInTown[2];
        return;
      }
      const list = place === 0 ? coast : [projectsInTown[1], projectsInTown[0]];
      if (place === 2 && !selection) {
        selection = list[0];
        return;
      }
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
      for (const item of projectsInTown) item.update(t, dt, p, item === selection);
      if (!selection) return;
      const { x, y, z, yaw, center } = selection;
      const portrait = camera.aspect < 0.8;
      const wadio = selection === projectsInTown[1];
      // Keep the monitor and the calendar in frame together.
      const width = wadio && portrait ? 1.67 : selection.width;
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      const project = projectsInTown.some((item) => selection === item);
      const d = Math.max(
        project ? 2.19 : 4.25,
        Math.max(width * (project ? 1.04 : 1.25), (width * (project ? 0.91 : 1.035)) / camera.aspect) / tan
      );
      camera.position.set(x + Math.sin(yaw) * d, y + center + d * 0.159, z + Math.cos(yaw) * d);
      camera.lookAt(x - (wadio ? (portrait ? 0.7 : 0.628) : 0), y + center - d * tan * (portrait ? 0.198 : 0.174), z);
    },
  };
}
