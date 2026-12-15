import * as T from "three";

import { Park } from "./park";
import { Batch, ink, metal, Palette, texture } from "./shapes";

// Layout based on James Horecka and Kim Pedersen's Mark VII pilot photographs.
// The simulator combines the door controls and labels the horn for touch use.
export function pilot(k: Palette) {
  const b = new Batch(k, false),
    white = "#d9e1ed",
    navy = "#1a283e",
    half = Math.PI / 2;
  const targets: T.Mesh[] = [];
  function hit(parent: T.Object3D, name: string, x: number, y: number, z: number, w: number, h: number) {
    const mesh = new T.Mesh(k.plane, new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 1);
    mesh.name = name;
    targets.push(mesh);
    parent.add(mesh);
  }
  const panel = (x: number, y: number, z: number, pitch: number, yaw: number) => {
    const face = new Batch(k, false);
    face.group.position.set(x, y, z);
    face.group.rotation.set(pitch, yaw, 0, "YXZ");
    b.group.add(face.group);
    return face;
  };
  const bezel = (face: Batch, w: number, h: number) => {
    face.round(white, 0, 0, -0.024, w, h, 0.082, 0.025);
    face.round(navy, 0, 0.012, 0.019, w - 0.056, h - 0.082, 0.01, 0.005);
    for (const s of [-1, 1])
      for (const r of [-1, 1])
        face.cylinder(k.chrome, s * (w / 2 - 0.015), r * (h / 2 - 0.043), 0.018, 0.009, 0.005, half);
    for (let j = -4; j <= 4; j++) {
      face.box(navy, j * 0.031, -h / 2 + 0.024, 0.019, 0.031, 0.022, 0.008);
      face.box(j % 2 ? "#58bcff" : "#bcfaff", j * 0.031, -h / 2 + 0.024, 0.024, 0.026, 0.017, 0.004);
    }
  };
  b.round(white, 0.172, 0.674, -2.435, 1.266, 0.291, 0.646, 0.069);
  b.round(white, 0.655, 0.725, -2.047, 0.521, 0.279, 0.967, 0.079);
  b.round("#9aaec5", 0.691, 0.896, -2.011, 0.417, 0.096, 0.846, 0.045);
  b.round(navy, 0.643, 0.951, -1.837, 0.15, 0.034, 0.241, 0.016);
  b.round(ink, 0.643, 0.988, -1.837, 0.083, 0.066, 0.304, 0.029);
  for (const s of [-1, 1]) b.round(navy, 0.643, 0.99, -1.837 + s * 0.132, 0.124, 0.073, 0.093, 0.034);
  b.round("#909eaf", -0.077, 0.851, -2.389, 0.47, 0.108, 0.246, 0.048);
  b.round("#b6c6da", 0, 0.715, -2.799, 1.081, 0.322, 0.405, 0.061);
  const main = panel(-0.077, 1.044, -2.321, -0.605, 0.104);
  bezel(main, 0.557, 0.392);
  const screen = texture(768, 456, () => {});
  const ctx = (screen.image as HTMLCanvasElement).getContext("2d")!;
  main.add(k.plane, new T.MeshBasicMaterial({ map: screen }), 0, 0.012, 0.026, 0.468, 0.277);
  main.finish();
  const bank = panel(0.511, 1.025, -2.36, -0.62, -0.526);
  bank.round(white, 0, 0, 0, 0.552, 0.278, 0.097, 0.027);
  bank.box(navy, 0.126, -0.012, 0.051, 0.175, 0.159, 0.01);
  bank.box("#86a97a", 0.112, -0.014, 0.057, 0.115, 0.131, 0.006);
  for (let j = 0; j < 4; j++) {
    bank.cylinder(ink, 0.193, 0.039 - j * 0.035, 0.058, 0.024, 0.023, half);
    bank.box("#475b48", 0.113, 0.022 - j * 0.025, 0.061, 0.081 - j * 0.011, 0.004, 0.002);
  }
  for (let j = -4; j <= 4; j++) {
    bank.box(ink, j * 0.043, 0.099, 0.052, 0.041, 0.027, 0.009);
    bank.box(j < 0 ? "#e1edf4" : "#bf2928", j * 0.043, 0.099, 0.059, 0.034, 0.02, 0.007);
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      bank.box(ink, -0.094 + i * 0.043, 0.049 - j * 0.035, 0.055, 0.041, 0.032, 0.013);
      bank.box(
        j === 2 ? "#ca382b" : (i + j) % 2 ? "#a7e4f9" : "#287bdb",
        -0.094 + i * 0.043,
        0.049 - j * 0.035,
        0.064,
        0.035,
        0.024,
        0.01
      );
    }
  const doors = new T.MeshBasicMaterial({ color: "#ffbc18" }),
    horn = new T.MeshBasicMaterial({ color: "#5be7ab" });
  for (const [name, x, mat] of [
    ["DOORS", -0.201, doors],
    ["HORN", -0.046, horn],
  ] as const) {
    const y = name === "DOORS" ? 0.008 : -0.086;
    bank.cylinder(navy, x, y, 0.066, 0.084, 0.024, half);
    bank.cylinder(k.chrome, x, y, 0.081, 0.074, 0.013, half);
    bank.cylinder(mat, x, y, 0.092, 0.06, 0.014, half);
    bank.sign(name, x, y - 0.059, 0.058, 0.103, 0.035, navy);
    hit(bank.group, name.toLowerCase(), x, y, 0.096, 0.15, 0.138);
  }
  bank.finish();
  const monitor = panel(0.567, 1.312, -2.451, -0.095, -0.543);
  bezel(monitor, 0.422, 0.325);
  const feed = new T.WebGLRenderTarget(256, 160);
  const sideCam = new T.PerspectiveCamera(61, 0.8, 0.07, 75);
  monitor.add(
    k.plane,
    new T.MeshBasicMaterial({ map: feed.texture, toneMapped: false, fog: false }),
    0,
    0.013,
    0.026,
    0.328,
    0.206
  );
  monitor.box(navy, 0, 0.013, 0.028, 0.005, 0.207, 0.001);
  monitor.finish();
  const pedestal = new Batch(k, false);
  pedestal.group.position.set(0.363, 0.807, -1.995);
  b.group.add(pedestal.group);
  pedestal.round(white, 0, -0.097, 0, 0.258, 0.182, 0.325, 0.039);
  for (let i = 0; i < 4; i++) pedestal.round(navy, 0, i * 0.017, 0, 0.193 - i * 0.026, 0.023, 0.204 - i * 0.028, 0.011);
  pedestal.finish();
  const stick = new Batch(k, false);
  stick.beam(k.chrome, [0, 0, 0], [0, 0.111, 0.028], 0.036);
  stick.beam(ink, [0, 0.088, 0.023], [0, 0.176, -0.005], 0.048);
  stick.round(navy, 0, 0.197, -0.008, 0.092, 0.072, 0.088, 0.025, 0, -0.31);
  stick.box("#ffae26", 0, 0.211, 0.039, 0.045, 0.017, 0.012);
  stick.cylinder("#ff433c", -0.046, 0.187, -0.014, 0.035, 0.013, 0, half);
  pedestal.group.add(stick.finish());
  hit(pedestal.group, "lever", 0, 0.152, 0.052, 0.23, 0.345);
  b.finish();
  const ray = new T.Raycaster();
  let last = "",
    lastFrame = -1;
  return {
    group: b.group,
    dispose: () => feed.dispose(),
    pick(camera: T.Camera, x: number, y: number) {
      ray.setFromCamera(new T.Vector2(x, y), camera);
      return ray.intersectObjects(targets, false)[0]?.object.name;
    },
    // Render the two side cameras at surveillance cadence. Keep the main
    // frame's shadow map and exclude the monitor from its own video feed.
    rearview(renderer: T.WebGLRenderer, scene: T.Scene, now: number) {
      if (now - lastFrame < 0.24) return;
      lastFrame = now;
      const old = renderer.getRenderTarget(),
        auto = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      monitor.group.visible = false;
      b.group.updateWorldMatrix(true, false);
      feed.scissorTest = true;
      for (const side of [-1, 1]) {
        const left = side < 0 ? 0 : 128;
        feed.viewport.set(left, 0, 128, 160);
        feed.scissor.copy(feed.viewport);
        renderer.setRenderTarget(feed);
        sideCam.position.set(side * 1.144, 1.641, -1.49).applyMatrix4(b.group.matrixWorld);
        sideCam.lookAt(new T.Vector3(side * 1.65, 0.95, 1.816).applyMatrix4(b.group.matrixWorld));
        renderer.render(scene, sideCam);
      }
      renderer.setRenderTarget(old);
      renderer.shadowMap.autoUpdate = auto;
      monitor.group.visible = true;
    },
    update(p: Park) {
      stick.group.rotation.x = -p.handle * 0.133;
      const speed = Math.round(p.speed * 3.6),
        distance = Math.round(p.remaining);
      const status = p.active
        ? p.handle > 0
          ? "POWER " + p.handle
          : p.handle < 0
          ? "BRAKE " + -p.handle
          : "COAST"
        : p.locked
        ? "PUSH TO START"
        : p.restraint
        ? "CLOSING"
        : "CLOSE DOORS";
      const key = [speed, distance, status, p.dock].join();
      if (key === last) return;
      last = key;
      doors.color.set(p.locked ? "#83eac7" : "#ffb020");
      ctx.fillStyle = "#d4d9ca";
      ctx.fillRect(0, 0, 768, 456);
      ctx.fillStyle = p.locked ? "#167d71" : "#ac363a";
      ctx.fillRect(0, 0, 768, 92);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "400 60px Audiowide";
      ctx.fillText(p.dock ? "INTERCHANGE" : "TOMORROWLAND", 382, 67);
      for (let j = 0; j < 5; j++) {
        ctx.fillStyle = p.locked ? "#478556" : "#b94f3f";
        ctx.fillRect(16, 113 + j * 44, 128, 36);
        ctx.fillStyle = "#ecf7de";
        ctx.font = "700 29px Outfit";
        ctx.fillText("CAR 0" + (j + 1), 80, 142 + j * 44);
      }
      ctx.fillStyle = "#132533";
      ctx.font = "700 175px Outfit";
      ctx.fillText(String(speed), 336, 263);
      ctx.font = "700 42px Outfit";
      ctx.fillText("KM/H", 336, 318);
      ctx.font = "700 64px Outfit";
      ctx.fillText(distance + " m", 594, 293);
      ctx.fillStyle = "#1a2831";
      ctx.fillRect(488, 124, 209, 82);
      for (let i = -1; i < 2; i++) {
        ctx.fillStyle = i === (p.locked ? 1 : -1) ? (p.locked ? "#80fc9e" : "#ff5e4b") : "#48525a";
        ctx.beginPath();
        ctx.arc(592 + i * 63, 165, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#162735";
      ctx.fillRect(0, 352, 768, 104);
      ctx.font = "700 66px Outfit";
      ctx.fillStyle = p.locked ? "#8df6cf" : "#ffcf78";
      ctx.fillText(status, 384, 429);
      screen.needsUpdate = true;
    },
  };
}
