import { Batch, ink, ivory } from "./shapes";

// Local +Z faces the counter, vehicle front or platform edge.
export function visitor(
  b: Batch,
  x: number,
  y: number,
  z: number,
  yaw: number,
  id: number,
  seated = false,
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
    if (seated) part(ink, a * 0.113, 0, 0.15, 0.193, 0.19, 0.45);
    else {
      part(ink, a * 0.113, 0.389, 0, 0.19, 0.64, 0.25);
      part(ivory, a * 0.113, 0.068, 0.044, 0.204, 0.126, 0.325);
    }
    part(shirt, a * 0.277, waist + 0.38, 0.035, 0.144, 0.287, 0.201);
    part(skin, a * 0.277, waist + 0.163, 0.121, 0.122, 0.256, 0.148, -0.47);
    part(ink, a * 0.096, waist + 0.802, 0.204, 0.039, 0.065, 0.021);
  }
  part(shirt, 0, waist + 0.267, 0, 0.431, 0.59, 0.32);
  part(crew ? "#2460a9" : ivory, 0, waist + 0.391, 0.164, 0.408, 0.066, 0.019);
  part(skin, 0, waist + 0.786, 0, 0.439, 0.439, 0.398);
  part(hair, 0, waist + 1, -0.023, 0.477, 0.142, 0.469);
  part(hair, 0, waist + 0.841, -0.177, 0.478, 0.279, 0.127);
  part(hair, -0.136, waist + 0.914, 0.194, 0.193, 0.067, 0.047);
  if (crew || id % 3 === 0) {
    part(crew ? "#3d7cda" : shirt, 0, waist + 1.093, 0, 0.503, 0.116, 0.484);
    part(crew ? ivory : shirt, 0, waist + 1.046, 0.268, 0.492, 0.048, 0.192);
  }
  if (!seated) b.shadow(x, y + 0.008, z, 0.98);
}
