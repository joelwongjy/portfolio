import * as T from "three";

import { wheelbase } from "./map";
import { Batch, glass, ink, ivory, metal, Palette } from "./shapes";

const half = Math.PI / 2,
  tyre = "#202632",
  leather = "#9a5936";
export function convertible(k: Palette) {
  const b = new Batch(k),
    red = k.enamel,
    chrome = k.chrome;
  const wheels: T.Group[] = [];
  b.round(tyre, 0, 0.407, 0, 1.941, 0.251, 4.658, 0.119);
  b.round(red, 0, 0.76, 0, 2.251, 0.854, 5.256, 0.284);
  b.round(red, 0, 1.076, -1.748, 2.079, 0.457, 1.77, 0.203);
  b.round(red, 0, 1.069, 1.856, 2.012, 0.423, 1.538, 0.18);
  b.round("#185962", 0, 1.18, -0.035, 1.929, 0.091, 2.368, 0.045);
  // Two-tone bench seats, folded canvas top and wraparound windshield.
  for (const z of [0.239, 0.951]) {
    b.round(ivory, 0, 1.242, z, 1.881, 0.426, 0.246, 0.12, 0, -0.129);
    for (let j = -6; j <= 6; j++) b.round("#158580", j * 0.124, 1.28, z + 0.109, 0.112, 0.249, 0.046, 0.021, 0, -0.129);
  }
  b.round("#4c3d3e", 0, 1.336, 1.215, 1.941, 0.166, 0.382, 0.08);
  b.round(ivory, 0, 1.39, 1.228, 1.922, 0.149, 0.323, 0.069);
  const windshield = new T.MeshPhongMaterial({ color: "#92ecff", transparent: true, opacity: 0.39, shininess: 80 });
  b.box(windshield, 0, 1.554, -0.966, 1.963, 0.788, 0.047, 0, 0.398);
  b.round(chrome, 0, 1.906, -0.82, 2.055, 0.076, 0.084, 0.036);
  b.round(chrome, 0, 1.227, -1.109, 2.163, 0.074, 0.086, 0.036);
  b.beam(chrome, [0, 1.925, -0.825], [0, 1.8, -0.804], 0.038);
  b.round(ink, 0, 1.789, -0.808, 0.332, 0.12, 0.061, 0.026);
  const column = new T.Group(),
    rim = new Batch(k);
  column.position.set(-0.488, 1.38, -0.667);
  column.rotation.x = 0.514;
  rim.add(new T.TorusGeometry(0.262, 0.025, 8, 32), ivory, 0, 0, 0);
  rim.cylinder(chrome, 0, 0, 0, 0.108, 0.072, half);
  for (const angle of [0, Math.PI, -half])
    rim.beam(chrome, [0, 0, 0], [0.25 * Math.cos(angle), 0.25 * Math.sin(angle), 0], 0.026);
  column.add(rim.finish());
  b.group.add(column);
  const arms: { shoulder: T.Vector3; hand: T.Vector3; palm: T.Mesh; arm: T.Mesh }[] = [];
  const skin = new T.MeshLambertMaterial({ color: "#bf7245" });
  const up = new T.Vector3(0, 1, 0),
    reach = new T.Vector3();
  const ears: T.Group[] = [];
  // Driver in shades, and the co-pilot with floppy ears.
  const seated = new Batch(k);
  seated.ball("#23877c", -0.49, 1.413, -0.064, 0.696, 0.581, 0.497);
  const driver = new Batch(k);
  driver.ball("#cd8454", 0, 0, 0, 0.48, 0.529, 0.458);
  driver.ball("#352927", 0, 0.119, 0.047, 0.548, 0.403, 0.515);
  driver.ball("#422e27", 0, 0.222, -0.057, 0.554, 0.287, 0.497);
  driver.ball("#ce8452", 0, -0.038, -0.217, 0.086, 0.093, 0.1);
  driver.box(ink, 0, 0.029, -0.243, 0.21, 0.026, 0.03);
  driver.round("#653829", 0, -0.118, -0.214, 0.109, 0.021, 0.022, 0.01);
  const seatedDog = new Batch(k);
  seatedDog.ball("#e99b45", 0.527, 1.44, -0.051, 0.528, 0.652, 0.561);
  seatedDog.cylinder("#c7432f", 0.525, 1.568, -0.05, 0.54, 0.122);
  seatedDog.ball("#ffda79", 0.525, 1.51, 0.22, 0.101);
  const puppy = new Batch(k);
  puppy.ball("#ffb44b", 0, 0, 0, 0.59, 0.54, 0.59);
  puppy.ball(ivory, 0, -0.079, -0.24, 0.376, 0.235, 0.302);
  puppy.ball(ink, 0, -0.022, -0.385, 0.123, 0.097, 0.093);
  puppy.ball("#ec7773", 0, -0.186, -0.329, 0.1, 0.139, 0.055);
  const headlights = new T.MeshPhongMaterial({ color: "#fff7ce", emissive: "#fff1c9", emissiveIntensity: 0 });
  const backup = new T.MeshPhongMaterial({ color: "#fff9da", emissive: "#ffefb0", emissiveIntensity: 0 });
  const lamps = new T.MeshPhongMaterial({ color: "#bb1e16", emissive: "#ff3219", emissiveIntensity: 0.08 });
  for (const s of [-1, 1]) {
    driver.ball("#cd8454", s * 0.232, -0.018, 0.004, 0.089, 0.147, 0.103);
    driver.round(ink, s * 0.126, 0.018, -0.219, 0.219, 0.148, 0.082, 0.039, -s * 0.26);
    driver.box(ink, s * 0.232, 0.046, -0.09, 0.032, 0.036, 0.22);
    driver.ball("#668899", s * 0.134, 0.05, -0.26, 0.082, 0.018, 0.014);
    driver.ball("#392822", s * 0.166, 0.174, -0.133, 0.238, 0.22, 0.219);
    const shoulder = new T.Vector3(-0.49 + s * 0.217, 1.445, -0.104);
    const hand = new T.Vector3(s * 0.249, 0.073, 0.016);
    const arm = new T.Mesh(k.pole, skin);
    seated.group.add(arm);
    const palm = new T.Mesh(k.ball, skin);
    palm.position.copy(hand);
    palm.scale.setScalar(0.145);
    seated.group.add(palm);
    arms.push({ shoulder, hand, palm, arm });
    const ear = new Batch(k);
    ear.ball("#9e501f", s * 0.028, -0.153, 0.018, 0.193, 0.398, 0.282);
    ear.group.position.set(s * 0.228, 0.115, 0.014);
    puppy.group.add(ear.finish());
    ears.push(ear.group);
    puppy.ball(ink, s * 0.121, 0.063, -0.259, 0.077);
    puppy.ball(ivory, s * 0.116, 0.077, -0.292, 0.024);
    b.round(leather, s * 0.487, 1.279, 0.4, 0.109, 0.043, 0.099, 0.018);
    b.round(red, s * 1.012, 0.823, 0, 0.326, 0.939, 5.185, 0.16);
    b.round(chrome, s * 0.972, 1.541, -0.97, 0.089, 0.798, 0.079, 0.039, 0, 0.398);
    b.round(chrome, s * 1.031, 1.296, -0.008, 0.193, 0.071, 2.293, 0.035);
    b.round(chrome, s * 1.156, 0.412, 0, 0.072, 0.112, 4.554, 0.036);
    b.round(chrome, s * 1.176, 1.162, 0.232, 0.063, 0.046, 0.304, 0.023);
    b.beam(chrome, [s * 1.032, 1.297, -0.821], [s * 1.302, 1.498, -0.872], 0.044);
    b.cylinder(chrome, s * 1.306, 1.532, -0.862, 0.252, 0.088, half);
    b.cylinder(glass, s * 1.306, 1.532, -0.81, 0.19, 0.018, half);
    // Swept tail fins wrap around the inset cream side panels.
    b.round(red, s * 1.023, 1.271, 1.85, 0.308, 0.383, 1.669, 0.149, 0, -0.165);
    b.round(chrome, s * 1.04, 1.47, 1.811, 0.104, 0.072, 1.718, 0.035, 0, -0.164);
    b.round(ivory, s * 1.175, 1.042, 1.729, 0.031, 0.316, 1.702, 0.014, 0, -0.109);
    b.round(chrome, s * 1.189, 1.008, 0.249, 0.038, 0.046, 4.62, 0.017, 0, 0.057);
    b.round(chrome, s * 1.189, 1.223, 1.628, 0.042, 0.046, 1.931, 0.02, 0, -0.134);
    b.round(chrome, s * 1.019, 1.144, 2.599, 0.356, 0.87, 0.174, 0.085, 0, 0.088);
    b.round(lamps, s * 1.019, 1.169, 2.69, 0.248, 0.637, 0.12, 0.056, 0, 0.088);
    b.cylinder(chrome, s * 1.013, 0.904, 2.711, 0.298, 0.169, half);
    b.cylinder(backup, s * 1.013, 0.904, 2.805, 0.221, 0.107, half);
    b.cylinder(chrome, s * 0.912, 1.022, -2.554, 0.513, 0.198, half);
    b.cylinder(headlights, s * 0.912, 1.022, -2.663, 0.391, 0.047, half);
    b.round(chrome, 0, 0.466, s * 2.553, 2.431, 0.239, 0.382, 0.119);
    b.round(ink, 0, 0.461, s * 2.746, 1.807, 0.073, 0.027, 0.013);
    b.round(chrome, s * 0.652, 0.513, 2.704, 0.133, 0.392, 0.174, 0.065);
    b.cylinder(chrome, s * 0.811, 0.306, 2.6, 0.146, 0.311, half);
    b.cylinder(ink, s * 0.811, 0.306, 2.76, 0.112, 0.01, half);
    b.beam(chrome, [0, 1.32, -2.54], [s * 0.35, 1.34, -2.35], 0.036);
    b.cylinder(chrome, s * 0.706, 0.666, -2.667, 0.19, 0.089, half);
    b.cylinder("#ffba4b", s * 0.706, 0.666, -2.718, 0.143, 0.039, half);
    for (const x of [-0.49, 0.49]) b.beam(chrome, [x, 1.282, 1.84 + s * 0.37], [x, 1.368, 1.84 + s * 0.37], 0.048);
    b.box(chrome, 0, 1.375, 1.84 + s * 0.37, 1.44, 0.046, 0.054);
    b.beam("#ffbd37", [0, 0.927, 2.646], [s * 0.578, 1.111, 2.645], 0.045);
    for (const t of [-1, 1]) {
      const z = t * 1.639;
      b.cylinder(ink, s * 1.135, 0.51, z, 0.912, 0.119, 0, half);
      const wheel = new Batch(k);
      wheel.cylinder(tyre, 0, 0, 0, 0.861, 0.343, 0, half);
      for (const [diam, offset, color] of [
        [0.717, 0.176, ivory],
        [0.51, 0.189, red],
        [0.447, 0.204, chrome],
      ] as const)
        wheel.cylinder(color, s * offset, 0, 0, diam, 0.036, 0, half);
      wheel.ball(chrome, s * 0.218, 0, 0, 0.14, 0.324, 0.324);
      const group = wheel.finish(),
        wheelTrim = new Batch(k, false);
      group.position.set(s * 1.064, 0.432, (t * wheelbase) / 2);
      // A small valve stem and five lugs make rotation visible at low speed.
      for (let i = 0; i < 5; i++) {
        const theta = (i * 2 * Math.PI) / 5;
        wheelTrim.ball(ink, s * 0.265, 0.097 * Math.sin(theta), 0.097 * Math.cos(theta), 0.029);
      }
      wheelTrim.ball(ink, s * 0.194, 0.3, 0, 0.036);
      group.add(wheelTrim.finish());
      wheels.push(group);
    }
  }
  // Carry a leather weekender on the chrome luggage rack.
  for (let j = -3; j <= 3; j++) b.box(chrome, j * 0.2, 1.378, 1.84, 0.039, 0.043, 0.77);
  b.round(leather, 0, 1.596, 1.84, 1.204, 0.402, 0.693, 0.085);
  b.round("#653c30", 0, 1.582, 1.84, 1.217, 0.04, 0.706, 0.016);
  for (const s of [-1, 1]) {
    b.round("#e3af6c", s * 0.399, 1.596, 1.84, 0.079, 0.418, 0.715, 0.033);
    b.box("#ffd788", s * 0.399, 1.623, 2.204, 0.106, 0.087, 0.029);
  }
  b.round("#532f27", 0, 1.645, 2.211, 0.273, 0.051, 0.067, 0.023);
  const head = driver.finish(),
    dog = puppy.finish();
  head.position.set(-0.49, 1.754, -0.125);
  dog.position.set(0.526, 1.772, -0.07);
  seated.group.add(head);
  const occupant = seated.finish();
  occupant.name = "Driver";
  dog.name = "Co-pilot";
  const coPilot = seatedDog.finish();
  coPilot.add(dog);
  b.group.add(occupant, coPilot);
  b.round(ink, 0, 0.803, -2.605, 1.416, 0.373, 0.117, 0.054);
  for (let i = -7; i <= 7; i++) b.box(chrome, i * 0.084, 0.795, -2.67, 0.028, 0.281, 0.031);
  b.sign("JOEL  •  57", 0, 0.675, 2.681, 0.686, 0.246, "#ffdf8a", ink);
  b.cylinder(chrome, 0, 1.066, 2.637, 0.158, 0.062, half);
  const chassis = new T.Group();
  const shell = b.finish();
  shell.name = "Convertible body";
  shell.scale.z = 1.104;
  chassis.name = "Convertible";
  chassis.add(shell, ...wheels);
  return {
    body: chassis,
    shell,
    occupant,
    coPilot,
    dog,
    head,
    wheels,
    pose(spin: number, wheelAngle: number, pitch = 0, roll = 0) {
      shell.rotation.set(pitch, 0, roll);
      // The two front wheels point at the same instantaneous turn centre.
      const curvature = Math.tan(wheelAngle) / wheelbase;
      wheels.forEach((wheel, i) => {
        const yaw = i % 2 === 0 ? Math.atan2(wheelbase * curvature, 1 - wheel.position.x * curvature) : 0;
        wheel.rotation.set(spin, -yaw, 0, "YXZ");
      });
      rim.group.rotation.z = -wheelAngle * 1.27;
      column.updateMatrix();
      for (const { arm, hand, palm, shoulder } of arms) {
        reach.copy(hand).applyQuaternion(rim.group.quaternion).applyMatrix4(column.matrix);
        palm.position.copy(reach);
        arm.position.lerpVectors(shoulder, reach, 0.5);
        reach.sub(shoulder);
        arm.scale.set(0.126, reach.length(), 0.126);
        arm.quaternion.setFromUnitVectors(up, reach.normalize());
      }
    },
    animate(time: number, speed: number, steering: number, braking: boolean, dipped = 0) {
      backup.emissiveIntensity = speed < -0.05 ? 1.75 : 0;
      const air = Math.min(1, Math.abs(speed) / 17);
      ears.forEach((ear, i) => {
        ear.rotation.x = -air * (1.14 + 0.18 * Math.sin(time * 16 + 1.8 * i) + 0.115 * Math.sin(time * 23));
        ear.rotation.z = (i ? 1 : -1) * (0.07 + air * 0.36);
      });
      head.rotation.y = -steering * 0.39;
      head.rotation.z = steering * speed * 0.004;
      dog.rotation.y =
        -steering * 0.26 + Math.sin(time * 0.85) * 0.23 + 1.15 * Math.pow(Math.max(0, Math.sin(time * 0.56)), 6);
      dog.rotation.z = 0.094 * Math.sin(time * 1.8);
      headlights.emissiveIntensity = dipped * 1.9;
      lamps.emissiveIntensity = braking ? 1.65 : 0.08 + dipped * 0.56;
    },
  };
}
export function carriage(k: Palette, lead: boolean) {
  const b = new Batch(k),
    red = "#196042",
    roof = "#405868";
  b.round(ink, 0, 0.742, 0, 2.72, 0.65, 11.32, 0.2);
  b.round(red, 0, 1.89, 0, 3, 1.86, 11.79, 0.266);
  b.round(ivory, 0, 3.267, 0, 2.992, 1.857, 11.767, 0.245);
  b.round(roof, 0, 4.233, 0, 3.115, 0.391, 11.919, 0.194);
  b.round(ivory, 0, 2.035, 0, 3.024, 0.132, 11.867, 0.06);
  b.round(red, 0, 3.985, 0, 3.051, 0.142, 11.865, 0.068);
  for (const s of [-1, 1]) {
    for (let j = -3; j <= 3; j++) {
      const z = j * 1.527;
      const door = Math.abs(j) === 3;
      if (door) b.box("#1b5842", s * 1.5, 2.45, z, 0.075, 2.955, 1.323);
      b.round(ink, s * 1.518, 3.135, z, 0.102, 1.329, 1.337, 0.047);
      b.round(k.window, s * 1.529, 3.135, z, 0.113, 1.21, 1.213, 0.053);
      b.box(door ? red : metal, s * 1.592, door ? 2.468 : 3.135, z, 0.028, door ? 2.924 : 1.207, 0.054);
      b.box(metal, s * 1.584, 3.422, z, 0.038, 0.045, 1.234);
    }
    b.round(ink, 0, 3.146, s * 5.857, 2.723, 1.46, 0.16, 0.066);
    for (const t of [-1, 1]) {
      b.round(k.window, t * 0.65, 3.139, s * 5.909, 1.209, 1.299, 0.111, 0.05);
      b.cylinder(ink, t * 1.005, 1.676, s * 5.917, 0.427, 0.141, half);
      b.cylinder("#fff2a0", t * 1.005, 1.676, s * 5.993, 0.327, 0.043, half);
    }
    b.box(ink, 0, 0.815, s * 5.883, 2.28, 0.208, 0.422);
    b.round(roof, 0, 4.493, s * 3.488, 1.76, 0.222, 1.873);
    b.sign("江ノ島", 0, 3.75, s * 5.979, 1.71, 0.446, ink, "#ffdf73", s === 1 ? 0 : Math.PI);
    b.sign(lead ? "305" : "355", 0, 1.631, s * 5.917, 1.171, 0.37, red, ivory, s === 1 ? 0 : Math.PI);
  }
  for (const s of [-1, 1]) {
    b.beam(ink, [s * 0.566, 4.39, -0.785], [s * 0.566, 5.048, 0.7], 0.093);
    b.beam(ink, [s * 0.566, 5.048, 0.7], [s * 0.566, 5.646, -0.348], 0.07);
  }
  b.box(ink, 0, 5.65, -0.348, 2.43, 0.093, 0.226);
  return b.finish();
}
