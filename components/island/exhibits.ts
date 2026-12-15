import * as T from "three";

import { jobs, orgName } from "@/data/portfolio";

import { atSupper, clamp, distance, height, Obstacle, places, Point, supperTable } from "./map";
import { marketEntry, marketSign } from "./market";
import { print } from "./prints";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, Palette, wood } from "./shapes";

import { visitor } from "./visitors";
import { Demos } from "./demos";
import { marketProp, terminals, wadioMonitor } from "./props";
import { careerSites } from "./trail";

// Keep each role tied to its own counter, vendor, props and camera.
const captions = {
  ShopBag: ["tiktok", "", "I work on the frontend of TikTok Shop in Singapore.", "#1c3441"],
  Lock: ["kisi", "", "My code let other apps unlock doors through Kisi.", "#254f9a"],
  Assembly: ["propel", "", "At Propel I moved screens from React to Salesforce Lightning.", "#155c79"],
  Parcel: ["shopee", "", "I worked on Shopee’s product pages on the web.", "#be4121"],
  Florist: [
    "gdsc",
    "Lead (President)",
    "Our club at NUS had 74 members. We built apps for local charities.",
    "#31569a",
  ],
  Java: ["nus", "", "I taught Java tutorials for CS2030S and CS2030.", "#315276"],
  Orchard: ["gdsc", "Software Engineer", "Six of us built a survey tool for CampusImpact teachers.", "#235b97"],
  Volunteer: ["bantu", "", "It took me a month to redesign and rebuild bantu.life.", "#117961"],
};

const builds = [
  [
    "PeerPrep",
    "Pair",
    "CS3219",
    "We built a shared editor so two students could practise a coding interview together.",
    "#235d7c",
  ],
  [
    "Wadio",
    "Calendar",
    "My first app",
    "I wanted to know how many days of National Service I had left. That’s how I learnt to code.",
    "#b8442c",
  ],
  [
    "OpenJio",
    "Supper",
    "NUS Orbital",
    "At NUS, whoever was getting supper could open an order. The rest of us added what we wanted.",
    "#117662",
  ],
].map(([title, model, sub, detail, color]) => ({
  title,
  model,
  sub,
  detail,
  color,
  dates: "",
}));

export function exhibits(scene: T.Scene, k: Palette, scenery: Scenery, obstacles: Obstacle[]) {
  const demo = new Demos();
  const entry = new Batch(k);
  marketEntry(entry, scenery, obstacles);
  scene.add(entry.finish());
  const coast = careerSites.flatMap((site, i) => {
    const { model } = site;
    const [org, role, detail, color] = captions[model];
    const job = jobs.find((j) => j.organisation === org && (!role || j.title === role));
    if (!job) return [];
    const info = { title: orgName(org), sub: job.title, dates: job.start + " – " + job.end, detail, color, model };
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
    b.group.add(set, bird);
    if (info.model !== "Parcel") b.group.add(prop.group);
    const fascia = new Batch(k);
    marketSign(fascia, info.model, info.title);
    b.group.add(fascia.finish());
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
      cargo.add(prop.group);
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
    obstacles.push({ x, z, w, d, yaw, overhang: 0.32 });
    let surprise = -10,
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
        fascia.group.visible = !backup.group.visible;
        if (backup.group.visible) prop.group.visible = false;
        else prop.update(t);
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
        if (fan && demo.spinning) fan.rotation.z -= dt * 25;
        if (gate) gate.rotation.z = T.MathUtils.damp(gate.rotation.z, demo.unlocked ? 1.33 : 0, 6, dt);
      },
    };
  });
  // The two computers share the desk in the cutaway bedroom. Supper is
  // served inside the izakaya on Station Road.
  const home = places[2];
  const deskY = height(home.x, home.z + 4) + 0.21;
  const projectsInTown = builds.map((info, i) => {
    const supper = i === 2;
    const x = supper ? supperTable.x : home.x + (i === 0 ? -2.163 : 1.371);
    const z = supper ? supperTable.z : home.z + 1.765;
    const y = supper
      ? height(x + 0.98 * Math.sin(supperTable.yaw), z + 0.98 * Math.cos(supperTable.yaw)) + 0.285
      : deskY;
    const b = new Batch(k);
    b.group.position.set(x, y, z);
    if (supper) {
      b.group.rotation.y = supperTable.yaw;
      b.group.scale.setScalar(0.8);
      b.cylinder(ink, 0, 0.433, 0, 0.207, 0.879);
      b.cylinder(ink, 0, 0.087, 0, 0.786, 0.124);
      b.cylinder("#643526", 0, 0.896, 0, 2.338, 0.152);
      b.cylinder("#df9759", 0, 0.978, 0, 2.297, 0.05);
      for (const side of [-1, 0, 1]) {
        const dx = 1.46 * side;
        const dz = side ? 0 : 1.46;
        b.cylinder("#5d2722", dx, 0.304, dz, 0.563, 0.582);
        b.cylinder("#983621", dx, 0.599, dz, 0.659, 0.092);
        if (!side) continue;
        for (let j = 0; j < 2; j++) {
          b.cylinder(j ? "#dfad65" : "#914b32", 0.476 * side + j * 0.214, 1.141, -0.697, 0.163, 0.274);
          b.cylinder(ivory, 0.476 * side + j * 0.214, 1.287, -0.697, 0.171, 0.036);
        }
      }
      obstacles.push({ x, z: z + 1.17, w: 0.33, d: 0.33 });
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
    model.position.set(0, [1.72, 1.802, 1.267][i], supper ? 0.482 : -0.101);
    b.group.add(model);
    const sync = i === 0 ? terminals(model, k, demo) : undefined;
    const diners: ((t: number, viewing: boolean) => void)[] = [];
    if (supper) {
      for (const side of [-1, 1]) {
        const bowl = scenery.site("exhibits", "Supper");
        bowl.scale.setScalar(0.398);
        bowl.position.set(side * 0.754, 1.197, -0.077);
        bowl.rotation.y = side < 0 ? Math.PI - 0.51 : 0.42;
        b.group.add(bowl);
        const look = visitor(b, side * 1.46, 0.731, 0, -side * 1.25, side + 2, "diner");
        if (look) diners.push(look);
      }
    }
    const days = i === 1 ? print(512, 256, () => {}) : undefined;
    const desktop = i === 1 ? wadioMonitor() : undefined;
    if (days && desktop) {
      const numbers = new T.Mesh(k.plane, days);
      numbers.scale.set(1.5, 0.792, 1);
      numbers.position.set(0, -0.224, 0.322);
      model.add(numbers);
      b.add(k.plane, desktop.material, -1.305, 2.081, -0.021, 1.568, 0.894);
    }
    scene.add(b.finish());

    let last = -1;
    return {
      x,
      z,
      y,
      yaw: [0.084, 0.128, supperTable.yaw][i],
      info,
      center: [1.75, 1.87, 2.47][i],
      width: [1.641, 1.322, 3.61][i],
      update(t: number, dt: number, p: Point, viewing: boolean) {
        for (const look of diners) look(t, viewing);
        sync?.();
        if (!days || (!viewing && distance(p, { x, z }) > 12)) return;
        desktop?.setDate(demo.date);
        const remaining = demo.days();
        if (last !== remaining) {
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
  let selection: (typeof coast)[number] | (typeof projectsInTown)[number] | undefined;
  return {
    get controls() {
      if (!selection) return;
      const controls = demo.status(selection.info.model);
      if (controls.buttons.length || controls.input || controls.message) return controls;
    },
    perform(choice: number | string) {
      if (!selection) return;
      const target = demo.act(selection.info.model, choice);
      if (target) selection = coast.find((item) => item.info.model === target) ?? selection;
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
    get stall() {
      return selection && coast.find((item) => item === selection);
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
