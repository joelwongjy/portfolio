import * as T from "three";
import { height, places } from "./map";
import { print } from "./prints";
import { Batch, ink, ivory, Palette } from "./shapes";

// On the lighthouse gallery, looking back along the market.
export function lookout(scene: T.Scene, k: Palette) {
  const { x, z } = places[1];
  const yaw = -2.21;
  const rail = new Batch(k);
  const shelf = rail.group;
  shelf.name = "Lighthouse photo ledge";
  shelf.rotation.y = yaw;
  shelf.position.set(x - 2.026 * Math.sin(yaw), height(x, z) + 13.06, z - 2.026 * Math.cos(yaw));
  for (let i = 0; i < 3; i++)
    rail.round(i === 1 ? "#9e5032" : "#b86a43", 0, 0.043, (i - 1) * 0.079, 0.89, 0.036, 0.077, 0.006);
  for (const side of [-1, 1]) {
    rail.box(ink, side * 0.327, 0.022, 0, 0.028, 0.018, 0.231);
    rail.beam(ink, [side * 0.327, 0.014, 0.096], [side * 0.327, -0.18, -0.03], 0.018);
    for (const dz of [-0.08, 0.08]) rail.cylinder("#daa059", side * 0.328, 0.061, dz, 0.015, 0.003);
  }

  // Keep the full composition of Joel’s riverboat photograph.
  const mount = new Batch(k);
  const photo = print(1152, 648, (c) => {
    c.fillStyle = "#27596a";
    c.fillRect(0, 0, 1152, 648);
  });
  const image = new Image();
  image.onload = () => {
    const c = (photo.map!.image as HTMLCanvasElement).getContext("2d")!;
    c.drawImage(image, 0, 0, 1152, 648);
    photo.map!.needsUpdate = true;
  };
  image.src = "/hero.jpg";
  mount.round("#603f2b", 0, 0.138, 0, 0.413, 0.278, 0.028, 0.005);
  mount.box(ivory, 0, 0.138, 0.015, 0.391, 0.258, 0.004);
  mount.add(k.plane, photo, 0, 0.149, 0.0174, 0.367, 0.206);
  const imprint = print(1024, 88, (c) => {
    c.fillStyle = ivory;
    c.fillRect(0, 0, 1024, 88);
    c.fillStyle = ink;
    c.font = "700 52px Barlow";
    c.fillText("DISNEYLAND", 14, 60);
    c.textAlign = "right";
    c.fillText("ANAHEIM, CA", 1010, 60);
  });
  mount.add(k.plane, imprint, 0, 0.028, 0.0176, 0.363, 0.031);
  mount.beam("#835339", [0, 0.18, -0.011], [0, 0, -0.079], 0.023);
  mount.group.position.set(-0.089, 0.063, 0.031);
  mount.group.rotation.set(-0.12, 0.081, 0);
  shelf.add(mount.finish());

  // A rangefinder, with a knurled dial, a winding lever and nested glass.
  const camera = new Batch(k);
  const black = "#17232a",
    silver = "#d6c7aa";
  camera.round(black, 0, 0.066, 0, 0.205, 0.126, 0.073, 0.012);
  camera.round(silver, 0, 0.121, 0, 0.208, 0.036, 0.076, 0.006);
  camera.round(silver, 0, 0.008, 0, 0.208, 0.014, 0.074, 0.006);
  camera.round(ink, 0.066, 0.121, 0.038, 0.046, 0.026, 0.006, 0.003);
  camera.box("#739b99", 0.066, 0.121, 0.042, 0.033, 0.018, 0.003);
  camera.box("#ec5b31", -0.067, 0.12, 0.039, 0.023, 0.016, 0.004);
  camera.cylinder(black, -0.069, 0.145, 0, 0.043, 0.014);
  camera.cylinder(silver, -0.069, 0.155, 0, 0.026, 0.008);
  camera.cylinder(ink, 0.068, 0.145, 0, 0.042, 0.014);
  camera.box(silver, 0.051, 0.155, 0, 0.054, 0.006, 0.01);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    camera.box(silver, -0.069 + 0.021 * Math.cos(a), 0.145, 0.021 * Math.sin(a), 0.002, 0.012, 0.002);
  }
  [silver, black, silver, black, "#285367", "#0c2032"].forEach((color, i) =>
    camera.cylinder(
      color,
      -0.004,
      0.066,
      0.041 + i * 0.011,
      [0.111, 0.107, 0.104, 0.099, 0.082, 0.058][i],
      0.012,
      Math.PI / 2
    )
  );
  camera.ball("#7cacbc", -0.019, 0.081, 0.102, 0.013);
  camera.group.position.set(0.244, 0.062, -0.013);
  camera.group.rotation.y = -0.33;
  shelf.add(camera.finish());
  scene.add(rail.finish());

  const eye = new T.Vector3(),
    target = new T.Vector3();
  return {
    x,
    z,
    y: shelf.position.y,
    yaw,
    center: 0,
    width: 0.72,
    info: {
      title: "Joel Wong",
      sub: "Singapore",
      dates: "",
      model: "Lookout",
      color: "#14857d",
      detail: "I work on TikTok Shop. I also play drums and dance hip-hop.",
    },
    view(lens: T.PerspectiveCamera) {
      const tan = Math.tan(T.MathUtils.degToRad(lens.fov / 2));
      const d = Math.max(0.554, 0.405 / (tan * lens.aspect));
      lens.position.copy(shelf.localToWorld(eye.set(0, 0.305, d)));
      lens.lookAt(shelf.localToWorld(target.set(0, 0.186, 0)));
    },
  };
}
