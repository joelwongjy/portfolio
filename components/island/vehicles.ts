import * as T from "three";

import { Batch, glass, ink, ivory, metal, Palette } from "./shapes";

const half = Math.PI / 2,
  tyre = "#202632",
  rubber = "#56352b";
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
  b.add(new T.TorusGeometry(0.262, 0.028, 8, 29), ivory, -0.488, 1.38, -0.667, 1, 1, 1, 0, 0.514);
  // Driver in shades, and the co-pilot with floppy ears.
  b.ball("#23877c", -0.49, 1.413, -0.064, 0.696, 0.581, 0.497);
  b.ball("#c17a4b", -0.49, 1.746, -0.125, 0.461, 0.519, 0.447);
  b.ball("#352927", -0.486, 1.851, -0.087, 0.519, 0.428, 0.499);
  b.ball("#402d25", -0.485, 1.957, -0.173, 0.562, 0.294, 0.481);
  b.round(ink, -0.486, 1.759, -0.326, 0.525, 0.111, 0.145, 0.055);
  b.ball("#df8e37", 0.527, 1.432, -0.051, 0.528, 0.652, 0.561);
  b.cylinder("#1b7d78", 0.525, 1.561, -0.05, 0.52, 0.083);
  b.ball("#ffb44b", 0.526, 1.716, -0.07, 0.566, 0.51, 0.591);
  b.ball(ivory, 0.526, 1.632, -0.308, 0.37, 0.232, 0.302);
  b.ball(ink, 0.526, 1.689, -0.443, 0.131);
  for (const s of [-1, 1]) {
    b.beam("#bf7245", [-0.49 + s * 0.217, 1.421, -0.104], [-0.49 + s * 0.213, 1.44, -0.611], 0.131);
    b.ball("#9e501f", 0.525 + s * 0.237, 1.703, -0.045, 0.174, 0.387, 0.32);
    b.ball(ink, 0.525 + s * 0.114, 1.774, -0.319, 0.064);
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
    b.round("#931115", s * 1.019, 1.169, 2.69, 0.248, 0.637, 0.12, 0.056, 0, 0.088);
    b.cylinder(chrome, s * 1.013, 0.904, 2.711, 0.298, 0.169, half);
    b.cylinder("#ff4521", s * 1.013, 0.904, 2.805, 0.221, 0.107, half);
    b.cylinder(chrome, s * 0.912, 1.022, -2.554, 0.513, 0.198, half);
    b.cylinder("#fff7ce", s * 0.912, 1.022, -2.663, 0.391, 0.047, half);
    b.round(chrome, 0, 0.466, s * 2.553, 2.431, 0.239, 0.382, 0.119);
    b.round(ink, 0, 0.461, s * 2.746, 1.807, 0.073, 0.027, 0.013);
    b.round(chrome, s * 0.652, 0.513, 2.704, 0.133, 0.392, 0.174, 0.065);
    b.cylinder(ink, s * 0.811, 0.281, 2.61, 0.149, 0.372, half);
    b.beam("#ffbd37", [0, 0.927, 2.646], [s * 0.578, 1.111, 2.645], 0.045);
    for (const t of [-1, 1]) {
      const z = t * 1.639;
      b.cylinder(tyre, s * 1.135, 0.471, z, 0.948, 0.119, 0, half);
      const wheel = new Batch(k);
      wheel.cylinder(tyre, 0, 0, 0, 0.861, 0.343, 0, half);
      for (const [diam, offset, color] of [
        [0.717, 0.176, ivory],
        [0.51, 0.189, red],
        [0.447, 0.204, chrome],
      ] as const)
        wheel.cylinder(color, s * offset, 0, 0, diam, 0.036, 0, half);
      wheel.ball(chrome, s * 0.218, 0, 0, 0.14, 0.324, 0.324);
      const group = wheel.finish();
      group.position.set(s * 1.064, 0.432, z);
      b.group.add(group);
      wheels.push(group);
    }
  }
  b.round(ink, 0, 0.803, -2.605, 1.416, 0.373, 0.117, 0.054);
  for (let i = -7; i <= 7; i++) b.box(chrome, i * 0.084, 0.795, -2.67, 0.028, 0.281, 0.031);
  b.sign("JOEL  •  57", 0, 0.675, 2.681, 0.686, 0.246, "#ffdf8a", ink);
  b.cylinder(chrome, 0, 1.066, 2.637, 0.158, 0.062, half);
  return { body: b.finish(), wheels };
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
    for (const z of [-4, -2.7, 2.7, 4]) b.cylinder(ink, s * 0.997, 0.61, z, 1.09, 0.25, 0, half);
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
