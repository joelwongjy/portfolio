import * as T from "three";

import { jobs, orgName, projects } from "@/data/portfolio";
import { teachingExperience } from "@/data/teachingExperience";

import { clamp, distance, height, Obstacle, Point } from "./map";
import { print } from "./prints";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, Palette, wood } from "./shapes";

// One chapter per Shōnan station, in career order. The five commercial
// roles also have working miniatures along the drive into Seaside.
const roles = [
  ["gdsc", "Software Engineer", "Built a feedback tool for teachers", "#235b97"],
  ["bantu", "", "Rebuilt a volunteer platform in a month", "#117961", "Volunteer"],
  ["gdsc", "Lead (President)", "Led a club of 74 building for non-profits", "#31569a"],
  ["nus", "", "Taught object-oriented programming", "#315276"],
  ["shopee", "", "Built product page features for Orders", "#be4121", "Parcel"],
  ["propel", "", "Built tools to manage product data", "#155c79", "Assembly"],
  ["kisi", "", "Connected third-party APIs to smart locks", "#254f9a", "Lock"],
  ["tiktok", "", "Frontend engineering on TikTok Shop", "#1c3441", "ShopBag"],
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
    c.font = "700 105px Barlow, sans-serif";
    c.fillText(info.title, 34, 135, 452);
    c.textAlign = "right";
    c.font = "700 40px Barlow, sans-serif";
    c.fillText(info.dates, 854, 122, 350);
    c.fillStyle = ink;
    c.textAlign = "center";
    c.font = "700 59px Barlow, sans-serif";
    c.fillText(info.sub, 448, 266, 834);
    c.font = "600 45px Barlow, sans-serif";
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

export function exhibits(scene: T.Scene, k: Palette, scenery: Scenery, obstacles: Obstacle[], onTicket: () => void) {
  const trail = roles.filter((r) => r.model);
  function make(info: Chapter, x: number, z: number, yaw: number, project: boolean) {
    const b = new Batch(k);
    const width = project ? 3.24 : 3.82;
    const y = height(x, z);
    const mini = new T.Group();
    b.group.add(mini);
    b.group.position.set(x, y, z);
    b.group.rotation.y = yaw;
    // Painted steel posts and rounded enamel fascia, with a brass plinth.
    for (const s of [-1, 1]) {
      b.box(wood, s * width * 0.39, 0.73, 0, 0.142, 2.5, 0.176);
      b.box(info.color, s * width * 0.39, 0.23, 0, 0.251, 0.545, 0.246);
    }
    b.round(ink, 0, 1.49, 0, width + 0.18, width * 0.43 + 0.171, 0.239, 0.083);
    b.add(k.plane, enamel(info), 0, 1.49, 0.124, width, width * 0.43, 1);
    const top = 1.49 + width * 0.215 + 0.1;
    b.cylinder(info.color, 0, top + 0.087, 0, 1.538, 0.186);
    b.cylinder("#edb75a", 0, top + 0.188, 0, 1.414, 0.061);
    const model = scenery.site("exhibits", info.model);
    mini.add(model);
    const latch = info.model === "Lock" ? scenery.site("exhibits", "Shackle") : undefined;
    if (latch) model.add(latch);
    const steam = new Batch(k, false);
    if (info.model === "Supper") {
      for (let a = -1; a <= 1; a++) steam.ball(ivory, a * 0.28, 0.64 + 0.08 * a, 0, 0.099, 0.272, 0.081);
      model.add(steam.finish());
    }
    const days = info.model === "Calendar" ? print(384, 196, () => {}) : undefined;
    if (days) {
      const numbers = new T.Mesh(k.plane, days);
      numbers.scale.set(1.5, 0.792, 1);
      numbers.position.set(0, -0.224, 0.322);
      model.add(numbers);
    }
    // Tickets rise off the road and fly back to the corresponding job.
    const ticket = new Batch(k, false);
    if (!project) {
      ticket.round("#feb83d", 0, 0, 0, 1.19, 0.669, 0.099, 0.049);
      ticket.sign(info.dates.slice(4, 8), 0, 0, 0.055, 1.104, 0.544, "#ffcd59", ink);
      ticket.sign(info.dates.slice(4, 8), 0, 0, -0.055, 1.104, 0.544, "#ffcd59", ink, Math.PI);
      scene.add(ticket.finish());
    }
    let last = -1,
      activation = 0,
      collected = -1;
    scene.add(b.finish());
    obstacles.push({ x, z, yaw, w: width * 0.5 + 0.09, d: 0.14 });
    return {
      x,
      z,
      y,
      yaw,
      info,
      update(t: number, dt: number, p: Point, viewing: boolean) {
        if (!project && ticket.group.visible) {
          if (collected < 0 && Math.hypot(p.x + 0.84, p.z - z) < 2.65) {
            collected = t;
            onTicket();
          }
          const fly = collected < 0 ? 0 : clamp((t - collected) * 1.58, 0, 1);
          ticket.group.position.set(
            -0.84 + (x + 0.84) * fly,
            1.14 + 0.089 * Math.sin(3 * t + x + z) + 1.91 * Math.sin(fly * Math.PI) + 1.4 * fly,
            z
          );
          ticket.group.rotation.y = 0.46 * Math.sin(2.5 * t + z) + fly * 6.28;
          ticket.group.scale.setScalar(1 - fly * fly);
          ticket.group.visible = fly < 1;
        }
        const near = viewing || distance(p, { x, z }) < (project ? 10 : 9);
        activation = clamp(activation + (near ? 1 : -1) * dt * 2.4, 0, 1);
        const amount = activation * activation * (3 - 2 * activation);
        // Keep the view of the headland open until the player draws near.
        const size = 0.64 + 0.36 * amount;
        mini.scale.setScalar(size);
        mini.position.y = top + 0.2;
        model.position.y = 0.889 + amount * 0.129 + Math.sin(t * 2.4 + x) * 0.036;
        model.rotation.y = 0.18 * Math.sin(t * 1.6 + x) + amount * Math.PI * 2;
        if (info.model === "Assembly") model.rotation.z = -t * 0.48 - amount * 1.6;
        if (info.model === "Volunteer") model.scale.setScalar(0.95 + amount * (0.12 + 0.057 * Math.sin(t * 6)));
        if (latch) {
          latch.position.y = amount * 0.266;
          latch.rotation.y = amount * 0.52;
        }
        if (info.model === "Supper") {
          const phase = (t * 1.45) % 1;
          steam.group.position.y = phase * 0.53;
          steam.group.scale.setScalar(1 - phase * 0.38);
        }
        const remaining = near ? 10 - (Math.floor(t * 2) % 11) : 10;
        if (days && last !== remaining) {
          last = remaining;
          const c = (days.map!.image as HTMLCanvasElement).getContext("2d")!;
          c.fillStyle = "#ffefc9";
          c.fillRect(0, 0, 384, 196);
          c.font = "700 193px Barlow";
          c.textAlign = "center";
          c.fillStyle = ink;
          c.fillText(String(remaining).padStart(2, "0"), 192, 165);
          days.map!.needsUpdate = true;
        }
      },
    };
  }
  const coast = trail.map((info, i) => make(info, -6.97, 35 - i * 6, 0.936, false));
  const workshop = builds.map((info, i) =>
    make(info, [49.74, 61.29, 65.75][i], [-80.84, -79.57, -78.91][i], i === 0 ? 0.21 : -0.18, true)
  );
  let selection: ReturnType<typeof make> | undefined;
  const at = (place: number) => (place === 0 ? coast : workshop);
  return {
    clear() {
      selection = undefined;
    },
    next(place: number, p: Point) {
      const list = at(place);
      if (!selection) selection = list.reduce((best, item) => (distance(item, p) < distance(best, p) ? item : best));
      else selection = list[(list.indexOf(selection) + 1) % list.length];
    },
    get title() {
      return selection?.info.title;
    },
    update(t: number, dt: number, p: Point, camera: T.PerspectiveCamera) {
      for (const item of coast) item.update(t, dt, p, item === selection);
      for (const item of workshop) item.update(t, dt, p, item === selection);
      if (!selection) return;
      const { x, y, z, yaw } = selection;
      const d = Math.max(4.7, Math.max(3.055, 2.805 / camera.aspect) / Math.tan((camera.fov * Math.PI) / 360));
      camera.position.set(x + Math.sin(yaw) * d, y + 3.33, z + Math.cos(yaw) * d);
      camera.lookAt(x, y + 2.27, z);
    },
  };
}
