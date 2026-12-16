import * as T from "three";

import { jobs, orgName } from "@/data/portfolio";

import { atSupper, clamp, distance, height, Obstacle, places, Point, supperTable } from "./map";
import { marketEntry, marketSign } from "./market";
import { print } from "./prints";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, Palette, wood } from "./shapes";

import { lookout } from "./lookout";
import { visitor } from "./visitors";
import { Demos } from "./demos";
import { marketProp, terminals, wadioMonitor } from "./props";
import { careerSites } from "./trail";

// Keep each role tied to its own counter, vendor, props and camera.
const captions = {
  ShopBag: ["tiktok", "", "I build TikTok Shop’s web pages in Singapore.", "#1c3441"],
  Lock: ["kisi", "", "I connected other apps to Kisi so they could unlock real doors.", "#254f9a"],
  Assembly: ["propel", "", "I moved React screens to Salesforce Lightning and sped up page loads.", "#155c79"],
  Parcel: ["shopee", "", "I worked on product pages for Shopee’s Orders team.", "#be4121"],
  Florist: [
    "gdsc",
    "Lead (President)",
    "I led a club of 74 students. We started three projects for local charities.",
    "#31569a",
  ],
  Java: ["nus", "", "I taught Java and made the NUS Honour List of Tutors.", "#315276"],
  Orchard: [
    "gdsc",
    "Software Engineer",
    "Six of us spent a year building a survey tool for CampusImpact teachers.",
    "#235b97",
  ],
  Volunteer: ["bantu", "", "I rebuilt bantu.life in a month so charities could manage their volunteers.", "#117961"],
};

const builds = [
  [
    "PeerPrep",
    "Pair",
    "CS3219",
    "We paired students for mock interviews. Both could type in the same editor.",
    "#235d7c",
  ],
  [
    "Wadio",
    "Calendar",
    "My first app",
    "I spent four months building a countdown to the end of National Service. It’s had over 10,000 downloads.",
    "#b8442c",
  ],
  [
    "OpenJio",
    "Supper",
    "NUS Orbital",
    "I built OpenJio at NUS so we could put all our supper orders in one place.",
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

// A duplicate of the group order left in the clip at the kitchen pass.
function supperOrder(b: Batch, demo: Demos) {
  const paper = print(512, 684, (c) => {
    c.fillStyle = "#fff5db";
    c.fillRect(0, 0, 512, 684);
    c.fillStyle = "#862f27";
    c.font = "bold 94px Georgia, serif";
    c.fillText("OpenJio", 43, 151);
    c.fillStyle = "#243637";
    c.font = "700 53px Barlow";
    c.fillText("NUS   /   ORBITAL", 46, 227);
    for (const y of [265, 506]) for (let x = 44; x < 464; x += 22) c.fillRect(x, y, 14, 4);
    c.font = "700 70px Barlow";
    c.fillText("3 × Ramen", 45, 366);
    c.font = "700 48px Barlow";
    c.fillText("Extra egg", 46, 447);
    c.save();
    c.translate(255, 595);
    c.rotate(-0.09);
    c.lineWidth = 6;
    c.strokeStyle = c.fillStyle = "#117064";
    c.strokeRect(-160, -52, 320, 90);
    c.textAlign = "center";
    c.font = "700 62px Barlow";
    c.fillText("PICKED UP", 0, 13);
    c.restore();
  });
  b.add(b.kit.plane, paper, 0, 1.86, -1.32, 0.52, 0.69, 1, 0, 0, -0.04);
  b.cylinder(ink, 0, 1.18, -1.403, 0.045, 2.096);
  b.box(ink, 0, 2.187, -1.372, 0.07, 0.07, 0.147);
  b.box(ink, 0.014, 2.197, -1.308, 0.192, 0.072, 0.042);
  b.box("#d5ba77", 0.014, 2.224, -1.305, 0.083, 0.081, 0.044);

  // The kitchen keeps the last delivery on the table until its replacement
  // arrives. A new livestream or a package still on the truck leaves it alone.
  const board = new Batch(b.kit);
  const fish = new T.MeshPhongMaterial({ shininess: 42 });
  for (const side of [-1, 1]) board.box(wood, side * 0.263, 1.057, -0.263, 0.067, 0.113, 0.337);
  board.round("#e8ad65", 0, 1.148, -0.263, 0.749, 0.083, 0.413, 0.027);
  for (const i of [-1, 0, 1]) {
    const x = i * 0.217;
    board.round(ivory, x, 1.25, -0.263, 0.161, 0.119, 0.264, 0.051);
    board.round(fish, x, 1.329, -0.263, 0.179, 0.073, 0.333, 0.035);
    for (const j of [-1, 0, 1]) board.box("#ffddbf", x, 1.366, -0.263 + 0.082 * j, 0.128, 0.005, 0.012, 0.43);
  }
  board.group.name = "Market delivery";
  board.group.visible = false;
  b.group.add(board.finish());
  let served = "";
  return () => {
    if (served === demo.deliveredFish) return;
    served = demo.deliveredFish;
    board.group.visible = true;
    fish.color.set(served === "Salmon" ? "#ff713f" : "#b92e45");
    const c = (paper.map!.image as HTMLCanvasElement).getContext("2d")!;
    c.fillStyle = "#fff5db";
    c.fillRect(40, 390, 454, 97);
    c.fillStyle = "#243637";
    c.fillText("3 × " + served + " nigiri", 46, 447, 427);
    paper.map!.needsUpdate = true;
  };
}

function hotBowls(b: Batch) {
  const clock = { value: 0 };
  const vapor = new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;
      void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st; uniform float clock;
      void main(){
        float a=0.;
        for(int i=0;i<3;i++){
          float p=float(i)*2.09, h=st.y;
          float curl=sin(p+6.*h-clock*1.93)+.4*sin(11.*h-clock*2.85-p);
          float dx=(st.x-.30-.20*float(i)-(.028+.055*h)*curl)/(.052+.09*h);
          a+=exp(-dx*dx)*(.52+.36*cos(p+h*9.-clock*3.));
        }
        gl_FragColor=vec4(1.,.94,.83,.29*a*smoothstep(0.,.16,st.y)*(1.-smoothstep(.2,1.,st.y)));
      }`,
  });
  for (const side of [-1, 0, 1])
    b.add(b.kit.plane, vapor, side * 0.754, 1.72, side ? -0.077 : 0.482, 0.61, 0.78, 1, side * 0.38);
  return (time: number) => (clock.value = time);
}

export function exhibits(scene: T.Scene, k: Palette, scenery: Scenery, obstacles: Obstacle[]) {
  const demo = new Demos();
  const tower = lookout(scene, k);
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
    if (info.model !== "Parcel") set.add(prop.group);
    const fascia = new Batch(k);
    marketSign(fascia, info.model, info.title);
    b.group.add(fascia.finish());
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
      attention = 0,
      fanSpeed = 0;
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
        if (!backup.group.visible) prop.update(t);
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
        if (fan) {
          fanSpeed = T.MathUtils.damp(fanSpeed, demo.spinning ? 1 : 0, demo.spinning ? 3.6 : 1.8, dt);
          fan.rotation.z -= dt * fanSpeed * 23;
          bird.rotation.z -= (0.18 + 0.046 * Math.sin(t * 22)) * fanSpeed;
        }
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
    const stool = supper ? new Batch(k) : undefined;
    if (stool) {
      b.group.rotation.y = supperTable.yaw;
      b.group.scale.setScalar(0.8);
      b.cylinder(ink, 0, 0.433, 0, 0.207, 0.879);
      b.cylinder(ink, 0, 0.087, 0, 0.786, 0.124);
      b.cylinder("#643526", 0, 0.896, 0, 2.338, 0.152);
      b.cylinder("#df9759", 0, 0.978, 0, 2.297, 0.05);
      for (const side of [-1, 0, 1]) {
        b.shadow(side * 0.754, 1.006, side ? -0.077 : 0.482, side ? 0.71 : 0.83);
        const dx = 1.46 * side;
        const dz = side ? 0 : 1.46;
        const seat = side ? b : stool;
        seat.cylinder("#5d2722", dx, 0.304, dz, 0.563, 0.582);
        seat.cylinder("#983621", dx, 0.599, dz, 0.659, 0.092);
        if (!side) continue;
        for (let j = 0; j < 2; j++) {
          b.cylinder(j ? "#dfad65" : "#914b32", 0.476 * side + j * 0.214, 1.141, -0.697, 0.163, 0.274);
          b.cylinder(ivory, 0.476 * side + j * 0.214, 1.287, -0.697, 0.171, 0.036);
        }
      }
      b.group.add(stool.finish());
      obstacles.push({
        x: x + 1.17 * Math.sin(supperTable.yaw),
        z: z + 1.17 * Math.cos(supperTable.yaw),
        w: 0.33,
        d: 0.33,
      });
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
    model.scale.setScalar([0.932, 0.676, 0.457][i]);
    model.position.set(0, [1.72, 1.802, 1.225][i], supper ? 0.482 : -0.101);
    b.group.add(model);
    const sync = i === 0 ? terminals(model, k, demo) : undefined;
    const steam = supper ? hotBowls(b) : undefined;
    const diners: ((t: number, viewing: boolean) => void)[] = [];
    const serve = supper ? supperOrder(b, demo) : undefined;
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
        if (stool) stool.group.position.z = viewing ? -0.84 * seated : 0;
        serve?.();
        steam?.(t);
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
  let seatedAt = 0;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let seated = 0;
  // Slide between neighbouring counters on the same side of the aisle.
  // Cut on reversals so the camera never swings across the road or the tram.
  const lastEye = new T.Vector3(),
    lastLook = new T.Quaternion();
  let selection: typeof tower | (typeof coast)[number] | (typeof projectsInTown)[number] | undefined;
  let previous: typeof selection;
  const from = new T.Vector3(),
    rotation = new T.Quaternion();
  let slide = 1;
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
      if (place === 1) {
        selection = selection === tower ? undefined : tower;
        return;
      }
      if (place === 2 && atSupper(p)) {
        seatedAt = 0;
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
      if (selection === projectsInTown[2]) {
        seatedAt += dt;
        seated = still.matches ? 1 : T.MathUtils.smoothstep(seatedAt, 0.15, 1.3);
      }
      for (const item of coast) item.update(t, dt, p, item === selection);
      for (const item of projectsInTown) item.update(t, dt, p, item === selection);
      if (previous !== selection) {
        const adjacent =
          previous && selection && distance(previous, selection) < 8 && Math.abs(previous.yaw - selection.yaw) < 0.45;
        slide = adjacent && !still.matches ? 0 : 1;
        from.copy(lastEye);
        rotation.copy(lastLook);
        previous = selection;
      }
      if (!selection) return;
      if (selection === tower) return tower.view(camera);
      const { x, y, z, yaw, center } = selection;
      const portrait = camera.aspect < 0.8;
      const wadio = selection === projectsInTown[1];
      // Keep the monitor and the calendar in frame together.
      const width = wadio && portrait ? 1.67 : selection.width;
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      if (selection === projectsInTown[2]) {
        // The third stool faces the counter. Clear the chopsticks and
        // keep both friends in shot on tall phones.
        const seat = Math.max(2.08, 1.49 / (tan * camera.aspect));
        const entrance = Math.max(5.6, 3.45 / (tan * camera.aspect));
        const reach = T.MathUtils.lerp(entrance, seat, seated);
        const eye = T.MathUtils.lerp(3.31, 1.8 + 0.22 * (seat - 2.08), seated);
        camera.position.set(x + reach * Math.sin(yaw), y + eye, z + reach * Math.cos(yaw));
        camera.lookAt(x, y + T.MathUtils.lerp(1.85, 0.88, seated), z);
        return;
      }
      const project = projectsInTown.some((item) => selection === item);
      const d = Math.max(
        project ? 2.19 : 4.25,
        Math.max(width * (project ? 1.04 : 1.34), (width * (project ? 0.91 : 1.088)) / camera.aspect) / tan
      );
      const elevation = project ? 0.159 : 0.119;
      camera.position.set(x + Math.sin(yaw) * d, y + center + d * elevation, z + Math.cos(yaw) * d);
      camera.lookAt(
        x - (wadio ? (portrait ? 0.7 : 0.628) : 0),
        y + center - d * tan * (portrait ? 0.173 : project ? 0.174 : 0.226),
        z
      );
      if (slide < 1) {
        slide = Math.min(1, slide + dt / 0.48);
        const blend = T.MathUtils.smoothstep(slide, 0, 1);
        camera.position.lerp(from, 1 - blend);
        camera.quaternion.slerp(rotation, 1 - blend);
      }
      lastEye.copy(camera.position);
      lastLook.copy(camera.quaternion);
    },
  };
}
