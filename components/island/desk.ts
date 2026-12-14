import * as T from "three";

import { clamp } from "./map";
import { notchName, Service, stations } from "./rail";
import { Batch, ink, ivory, metal, Palette, texture } from "./shapes";

const half = Math.PI / 2,
  casework = "#243136",
  rubber = "#10181e",
  rim = "#849393";
type Action = "lever" | "door" | "bell" | "brake" | "coast" | "emergency";
const faces = [
  { unit: "A", max: 800, r: 0.064, x: -0.242 },
  { unit: "km/h", max: 120, r: 0.077, x: -0.077 },
  { unit: "kPa", max: 1000, r: 0.067, x: 0.087 },
  { unit: "V", max: 2000, r: 0.064, x: 0.244 },
];

function dial(i: number) {
  const { unit, max } = faces[i];
  return texture(320, 320, (c) => {
    c.translate(160, 160);
    const shade = c.createRadialGradient(0, 14, 47, 0, 0, 154);
    shade.addColorStop(0, "#fffbe2");
    shade.addColorStop(0.89, "#ecebd6");
    shade.addColorStop(1, "#b6bbaa");
    c.fillStyle = shade;
    c.fillRect(-160, -160, 320, 320);
    c.font = "700 26px Barlow";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const n = i === 1 ? 60 : 50;
    for (let j = 0; j <= n; j++) {
      const a = (((j / n) * 260 - 130) * Math.PI) / 180;
      c.fillStyle = i === 1 && j > 37 ? "#d23f29" : rubber;
      c.save();
      c.rotate(a);
      c.fillRect(-1.5, -144, j % 5 ? 2 : 5, j % 5 ? 10 : 19);
      c.restore();
      if (j % 10 === 0) c.fillText(String((j * max) / n), Math.sin(a) * 105, -Math.cos(a) * 105);
    }
    c.fillStyle = casework;
    c.font = "700 27px Barlow";
    c.fillText(unit, 0, 64);
    c.font = "700 11px Barlow";
    c.fillText("SMR", 0, 100);
  });
}

function timetable(c: CanvasRenderingContext2D, s: Service) {
  const st = stations[s.index],
    distance = s.remaining,
    speed = s.speed * 3.6;
  const stop = s.stoppingDistance,
    limit = s.limit;
  c.fillStyle = "#e2edcf";
  c.fillRect(0, 0, 384, 480);
  c.fillStyle = casework;
  c.textAlign = "center";
  c.font = "bold 33px sans-serif";
  c.fillText("湘 南 モ ノ レ ー ル", 192, 45);
  c.fillRect(12, 60, 360, 4);
  c.font = "700 40px Barlow";
  c.fillText("SM0" + (s.index + 1) + "   " + st.name, 192, 115, 352);
  c.font = "700 54px Barlow";
  c.fillText(
    s.locked ? (Math.abs(distance) < 15 ? distance.toFixed(1) : Math.round(distance)) + " m" : "AT PLATFORM",
    192,
    185,
    343
  );
  c.font = "700 38px Barlow";
  c.fillStyle = speed > limit ? "#cb301b" : casework;
  c.fillText(speed.toFixed(1) + " km/h     |     " + limit, 192, 241);
  c.fillStyle = "#325e55";
  c.fillRect(15, 265, 354, 77);
  c.fillStyle = ivory;
  c.font = "700 41px Barlow";
  const cue = s.locked
    ? distance < -2.5
      ? "RETRY STOP"
      : s.aligned
      ? s.notch >= 0
        ? "APPLY BRAKE"
        : "OPEN DOORS"
      : speed < 0.1
      ? "POWER"
      : distance < stop + speed * 0.45
      ? "BRAKE"
      : "RUN"
    : s.opening
    ? s.doors === 1
      ? "CLOSE DOORS"
      : "OPENING"
    : "CLOSING";
  c.fillText(notchName(s.notch) + "   " + cue, 192, 319, 333);
  c.fillStyle = casework;
  c.font = "700 36px Barlow";
  c.fillText(
    s.locked
      ? "B7   Stop in " + Math.ceil(stop) + " m"
      : s.lastError
      ? "Stop error " + Math.abs(s.lastError).toFixed(2) + " m"
      : "Ōfuna  •  Enoshima",
    192,
    401,
    340
  );
  c.fillRect(15, 424, 354, 3);
}

export function desk(k: Palette) {
  const base = new Batch(k, false),
    panel = new Batch(k, false),
    table = new Batch(k, false);
  const root = base.group;
  const hits = new Map<T.Mesh, Action>();
  function target(parent: T.Object3D, action: Action, x: number, y: number, w: number, h: number, z: number) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ visible: false }));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    hits.set(mesh, action);
    return mesh;
  }
  function print(group: T.Object3D, map: T.Texture, x: number, y: number, w: number, h: number, z: number) {
    const o = new T.Mesh(k.plane, new T.MeshBasicMaterial({ map }));
    o.position.set(x, y, z);
    o.scale.set(w, h, 1);
    group.add(o);
  }
  function label(b: Batch, title: string, x: number, y: number, w: number, h: number, z: number) {
    print(
      b.group,
      texture(224, 58, (c) => {
        c.fillStyle = rubber;
        c.fillRect(0, 0, 224, 58);
        c.fillStyle = ivory;
        c.font = "700 51px Barlow";
        c.textAlign = "center";
        c.fillText(title, 112, 47, 207);
      }),
      x,
      y,
      w,
      h,
      z
    );
  }
  // Angled bank of instruments above a separate shelf for the master controller.
  base.round(casework, 0, 0.623, 0.125, 1.056, 0.927, 0.583, 0.026);
  base.box(casework, 0, 1.231, -0.087, 1.017, 0.362, 0.197);
  base.box(rubber, 0, 1.516, -0.083, 1.053, 0.036, 0.218);
  panel.group.position.set(0, 1.321, 0.011);
  panel.group.rotation.x = -0.42;
  table.group.position.set(0, 1.083, 0.308);
  table.group.rotation.x = -1.393;
  root.add(panel.group, table.group);
  panel.round("#334248", 0, 0, 0, 1.048, 0.424, 0.122, 0.018);
  table.round("#27373d", 0, 0, 0, 1.088, 0.46, 0.119, 0.024);
  for (const side of [-1, 1]) {
    panel.box(rubber, side * 0.499, 0, 0.081, 0.023, 0.421, 0.088);
    for (const t of [-1, 1]) {
      panel.cylinder(metal, side * 0.47, t * 0.184, 0.062, 0.008, 0.005, half);
      table.cylinder(metal, side * 0.505, t * 0.192, 0.061, 0.012, 0.006, half);
    }
  }

  const hands = faces.map(({ r, x }, i) => {
    if (i < 2) panel.round(rubber, x, 0.104, 0.065, r * 2.23, r * 2.23, 0.021, 0.007);
    panel.cylinder(k.chrome, x, 0.104, 0.079, r * 2.115, 0.022, half);
    const clock = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ map: dial(i) }));
    clock.position.set(x, 0.104, 0.092);
    panel.group.add(clock);
    const hand = new Batch(k, false);
    hand.box(rubber, 0, r * 0.325, 0, 0.003, r * 1.078, 0.003);
    hand.cylinder(ink, 0, 0, 0.003, 0.014, 0.005, half);
    hand.group.position.set(x, 0.104, 0.096);
    panel.group.add(hand.finish());
    return hand.group;
  });
  const red = new Batch(k, false);
  red.box("#d93220", 0, 0.023, 0, 0.003, 0.067, 0.003);
  red.group.position.set(0.087, 0.104, 0.101);
  panel.group.add(red.finish());

  // Handset, cradle and wound cable on the left.
  panel.box(ink, -0.432, 0.011, 0.091, 0.089, 0.324, 0.057);
  panel.round(ivory, -0.436, 0.023, 0.146, 0.051, 0.273, 0.034, 0.015);
  for (const y of [-0.097, 0.143]) panel.round("#fff5cd", -0.436, y, 0.124, 0.072, 0.069, 0.076, 0.021);
  for (let n = 0; n < 17; n++)
    panel.add(new T.TorusGeometry(0.014, 0.003, 5, 10), ink, -0.436, -0.139 - n * 0.006, 0.145, 1, 1, 1, 0, half);
  target(panel.group, "bell", -0.431, 0.031, 0.104, 0.314, 0.161);

  const switches = new Map<Action, T.Mesh>();
  function toggle(action: Action, title: string, x: number, color: string) {
    panel.box(rim, x, -0.081, 0.069, 0.082, 0.113, 0.019);
    panel.box(rubber, x, -0.081, 0.08, 0.074, 0.108, 0.011);
    panel.box("#101519", x, -0.081, 0.092, 0.022, 0.087, 0.012);
    const lever = new T.Mesh(k.pole, new T.MeshPhongMaterial({ color }));
    lever.scale.set(0.031, 0.054, 0.031);
    lever.rotation.x = half;
    lever.position.set(x, -0.078, 0.115);
    switches.set(action, lever);
    panel.group.add(lever);
    label(panel, title, x, -0.161, 0.088, 0.031, 0.068);
    target(panel.group, action, x, -0.094, 0.09, 0.17, 0.129);
  }
  toggle("door", "DOORS", -0.193, "#ffc849");
  toggle("bell", "BELL", -0.093, ivory);
  toggle("coast", "COAST", 0.007, "#50c2ae");
  toggle("brake", "B7", 0.107, ivory);
  toggle("emergency", "EB", 0.207, "#db4435");
  const lamps = [-0.272, 0.285].map((x) => {
    panel.cylinder(rubber, x, -0.091, 0.077, 0.055, 0.032, half);
    const lamp = new T.Mesh(k.disc, new T.MeshBasicMaterial());
    lamp.rotation.x = half;
    lamp.scale.set(0.043, 0.024, 0.043);
    lamp.position.set(x, -0.091, 0.087);
    panel.group.add(lamp);
    return lamp;
  });
  label(panel, "LOCK", 0.285, -0.028, 0.067, 0.024, 0.066);
  label(panel, "OPEN", -0.272, -0.028, 0.067, 0.024, 0.066);
  for (const x of [-0.349, 0.386]) {
    panel.box(rim, x, -0.092, 0.082, 0.067, 0.116, 0.029);
    panel.box(ink, x, -0.092, 0.097, 0.041, 0.082, 0.014);
    panel.box(ivory, x, -0.083, 0.119, 0.015, 0.046, 0.026);
  }

  const tokyo = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit" });
  // A small clock on the binnacle and a route card held under a metal clip.
  let ctx: CanvasRenderingContext2D, clockCtx: CanvasRenderingContext2D;
  const card = texture(384, 480, (c) => (ctx = c)),
    clock = texture(192, 80, (c) => (clockCtx = c));
  for (const t of [card, clock]) {
    t.generateMipmaps = false;
    t.minFilter = T.LinearFilter;
  }
  table.box(ink, 0, 0.003, 0.065, 0.265, 0.396, 0.011);
  print(table.group, card, 0, 0.004, 0.257, 0.377, 0.074);
  table.box(k.chrome, 0, -0.171, 0.077, 0.253, 0.024, 0.014);
  base.round(ivory, 0.331, 1.577, -0.06, 0.159, 0.086, 0.061, 0.009);
  print(root, clock, 0.331, 1.577, 0.141, 0.062, -0.027);
  table.box(ink, -0.368, 0.053, 0.067, 0.044, 0.197, 0.021);
  table.cylinder(metal, -0.368, 0.037, 0.139, 0.014, 0.125, half);
  table.ball(rubber, -0.368, 0.037, 0.221, 0.053);
  label(table, "FWD", -0.368, -0.098, 0.089, 0.034, 0.073);
  // The 5000 uses a single right-hand controller. Pull for power, push to brake.
  const slot = target(table.group, "lever", 0.347, 0, 0.301, 0.444, 0.133);
  table.round(rubber, 0.368, 0, 0.063, 0.075, 0.417, 0.027, 0.013);
  for (let i = 0; i < 13; i++) {
    const y = (6 - i) * 0.03;
    table.box(i < 8 ? "#ffb694" : ivory, 0.294, y, 0.069, 0.051, 0.004, 0.006);
    if ([0, 1, 8, 12].includes(i)) label(table, notchName(i - 8), 0.208, y, 0.075, 0.036, 0.075);
  }
  const controller = new Batch(k, false);
  controller.box("#101c21", 0, 0, 0.078, 0.026, 0.034, 0.149);
  controller.cylinder(rubber, 0, 0, 0.145, 0.051, 0.227, 0, half);
  for (const side of [-1, 1]) controller.cylinder(k.chrome, side * 0.103, 0, 0.145, 0.055, 0.012, 0, half);
  controller.group.position.set(0.362, 0, 0.056);
  table.group.add(controller.finish());
  // Picking the grip itself uses its elevated plane, preventing a jump on press.
  const grip = target(controller.group, "lever", 0, 0, 0.267, 0.086, 0.151);
  base.finish();
  panel.finish();
  table.finish();
  const ray = new T.Raycaster(),
    plane = new T.Plane(),
    normal = new T.Vector3(),
    point = new T.Vector3();
  const targets = Array.from(hits.keys());
  let down: Action | undefined,
    pressed: Action | undefined,
    until = 0,
    last = -1,
    dragOffset = 0;
  return {
    root,
    pick(camera: T.Camera, x: number, y: number, press = false) {
      ray.setFromCamera(new T.Vector2(x, y), camera);
      const hit = ray.intersectObjects(targets, false)[0];
      const action = down ?? (hit ? hits.get(hit.object as T.Mesh) : undefined);
      if (press && action) {
        pressed = down = action;
        until = performance.now() + 183;
      }
      if (down === "lever") {
        slot.getWorldDirection(normal);
        slot.getWorldPosition(point);
        plane.setFromNormalAndCoplanarPoint(normal, point);
        if (ray.ray.intersectPlane(plane, point)) {
          const local = slot.worldToLocal(point).y;
          if (press) dragOffset = hit?.object === grip ? controller.group.position.y - local : 0;
          const notch = clamp(Math.round(-(local + dragOffset) / 0.03) - 2, -8, 4);
          return { action, notch };
        }
      }
      return { action };
    },
    release() {
      down = undefined;
    },
    update(s: Service) {
      const now = performance.now();
      if (now - last > 95 || last < 0) {
        timetable(ctx!, s);
        card.needsUpdate = true;
        const c = clockCtx!;
        c.fillStyle = rubber;
        c.fillRect(0, 0, 192, 80);
        c.fillStyle = "#cff4ce";
        c.font = "700 61px Barlow";
        c.textAlign = "center";
        c.fillText(tokyo.format(new Date()), 96, 63);
        clock.needsUpdate = true;
        last = now;
      }
      const pressure = Math.max(0, -s.notch) / 8;
      const values = [
        (Math.max(s.notch, 0) / 4) * 0.84,
        (s.speed * 3.6) / 120,
        0.82,
        0.75 - 0.023 * Math.max(s.notch, 0),
      ];
      hands.forEach((h, i) => (h.rotation.z = ((130 - values[i] * 260) * Math.PI) / 180));
      red.group.rotation.z = ((130 - pressure * 136) * Math.PI) / 180;
      lamps[0].material.color.set(s.locked ? "#535953" : "#fff0ab");
      lamps[1].material.color.set(s.locked ? "#7cffa3" : "#515450");
      controller.group.position.y = -(s.notch + 2) * 0.03;
      switches.forEach((o, id) => {
        o.position.y = pressed === id && now < until ? -0.109 : -0.066;
      });
    },
  };
}
