import { Batch, ink, ivory } from "./shapes";

// Local +Z faces the counter, vehicle front or platform edge.
export function visitor(
  b: Batch,
  x: number,
  y: number,
  z: number,
  yaw: number,
  id: number,
  seated: boolean | "bench" | "diner" | "stool" | "drummer" = false,
  crew = false
) {
  const skin = ["#e8a478", "#ad6547", "#ffd0a4", "#c07c59"][id % 4];
  const shirt = crew ? ivory : ["#ff9e33", "#d84a4f", "#28a3ac", "#7294d3", "#ef8899"][id % 5];
  const hair = ["#482e37", "#282837", "#663b2f", "#bd6635"][id % 4];
  const s = crew ? 1 : seated ? 0.91 : id % 5 === 4 ? 0.78 : 0.96;
  function part(col: string, u: number, h: number, v: number, w: number, t: number, d: number, rx = 0) {
    b.box(
      col,
      x + s * (u * Math.cos(yaw) + v * Math.sin(yaw)),
      y + s * h,
      z + s * (v * Math.cos(yaw) - u * Math.sin(yaw)),
      w * s,
      t * s,
      d * s,
      yaw,
      rx
    );
  }
  const waist = seated ? 0.09 : 0.68;
  for (const a of [-1, 1]) {
    if (seated) {
      part(ink, a * 0.113, 0, 0.15, 0.193, 0.19, 0.45);
      // Outside ride cars the knees and feet are visible below the seat.
      if (typeof seated === "string") {
        const reach = 0.378 + a * 0.024;
        part(ink, a * 0.113, -0.298, reach, 0.186, 0.594, 0.18, -0.13);
        part(ivory, a * 0.113, -0.601, reach + 0.087, 0.206, 0.135, 0.316);
      }
    } else {
      part(ink, a * 0.113, 0.389, 0, 0.19, 0.64, 0.25);
      part(ivory, a * 0.113, 0.068, 0.044, 0.204, 0.126, 0.325);
    }
    if (seated === "drummer" || (seated === "diner" && a === Math.sign(x))) continue;
    part(shirt, a * 0.277, waist + 0.38, 0.035, 0.144, 0.287, 0.201);
    part(skin, a * 0.277, waist + 0.163, 0.121, 0.122, 0.256, 0.148, -0.47);
  }
  part(shirt, 0, waist + 0.267, 0, 0.431, 0.59, 0.32);
  part(crew ? "#2460a9" : ivory, 0, waist + 0.391, 0.164, 0.408, 0.066, 0.019);
  // Only the friends at the table need a separate neck pivot.
  const head = seated === "diner" ? new Batch(b.kit) : undefined;
  function face(col: string, u: number, h: number, v: number, w: number, t: number, d: number) {
    if (head) head.box(col, u, h - 0.6, v, w, t, d);
    else part(col, u, waist + h, v, w, t, d);
  }
  for (const a of [-1, 1]) face(ink, a * 0.096, 0.802, 0.204, 0.039, 0.065, 0.021);
  face(skin, 0, 0.786, 0, 0.439, 0.439, 0.398);
  face(hair, 0, 1, -0.023, 0.477, 0.142, 0.469);
  face(hair, 0, 0.841, -0.177, 0.478, 0.279, 0.127);
  face(hair, -0.136, 0.914, 0.194, 0.193, 0.067, 0.047);
  if (crew || id % 3 === 0) {
    face(crew ? "#3d7cda" : shirt, 0, 1.093, 0, 0.503, 0.116, 0.484);
    face(crew ? ivory : shirt, 0, 1.046, 0.268, 0.492, 0.048, 0.192);
  }
  if (head) {
    const pivot = head.finish();
    b.group.add(pivot);
    pivot.position.set(x, y + s * (waist + 0.6), z);
    pivot.scale.setScalar(s);
    const side = Math.sign(x);
    // Keep the near hand wrapped around the cup as the elbow bends.
    const forearm = new Batch(b.kit);
    const elbow = [x - side * 0.139, y + 0.277, 0.369];
    b.beam(shirt, [x + side * 0.053, y + 0.476, 0.244], elbow, 0.169);
    forearm.beam(skin, [0, 0, 0], [-side * 0.291, 0.107, 0.04], 0.137);
    forearm.ball(skin, -side * 0.316, 0.116, 0.062, 0.151);
    forearm.cylinder(side > 0 ? "#20656e" : "#2c4855", -side * 0.383, 0.117, 0, 0.185, 0.231);
    forearm.cylinder(ivory, -side * 0.383, 0.23, 0, 0.191, 0.021);
    forearm.cylinder("#915334", -side * 0.383, 0.241, 0, 0.152, 0.006);
    const hand = forearm.finish();
    hand.position.fromArray(elbow);
    b.group.add(hand);
    return (time: number, atTable: boolean) => {
      // Look down at the bowl, then across to the other diner.
      const phase = time * (side > 0 ? 1.07 : 0.89) + id;
      const glance = Math.pow(Math.max(0, Math.sin(phase)), 3);
      const turn = atTable ? Math.pow(Math.max(0, Math.cos(phase * 0.71)), 4) : 0;
      const sip = Math.min(1, Math.pow(Math.max(0, -Math.sin(phase * 0.72)), 10) * 1.48);
      hand.rotation.set(0, -side * 0.8 * sip, -side * 0.65 * sip, "YXZ");
      pivot.rotation.set(
        0.068 + 0.29 * glance * (1 - sip) + 0.028 * Math.sin(phase * 4) - 0.149 * sip,
        yaw + side * (0.63 * turn - 0.23 + 0.074 * Math.sin(phase)) * (1 - sip),
        0,
        "YXZ"
      );
    };
  }
  if (!seated) b.shadow(x, y + 0.008, z, 0.98);
}
