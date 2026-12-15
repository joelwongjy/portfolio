import * as T from "three";
export const summit = { x: 418, z: -72 };

// Two opposing runs, with a turnaround under the guideway.
// The hidden return is inside the cut through the mountain.
const span = Math.hypot(132, 84.5),
  dx = 132 / span,
  dz = 84.5 / span;
const length = span - 4.4;
export const dock = { x: summit.x + dx * length, z: summit.z + dz * length };
export const radius = 1.81;
export const cable = (s: number, t: number, h: number) =>
  new T.Vector3(summit.x + s * dx - t * dz, h, summit.z + s * dz + t * dx);

export const skyLine = new T.CatmullRomCurve3(
  [-1, 1].flatMap((side) => {
    const run = [
      [0, 21.2],
      [20, 21.2],
      [54, 20.36],
      [96, 20.79],
      [117, 16.63],
      [141, 10.32],
      [length - 2, 6.44],
      [length, 6.44],
    ];
    if (side === 1) run.reverse();
    return [
      ...run.map(([s, h]) => cable(s, side * radius, h)),
      ...Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 1) * Math.PI) / 9;
        return cable(
          (side < 0 ? length : 0) - side * radius * Math.sin(a),
          side * radius * Math.cos(a),
          side < 0 ? 6.44 : 21.2
        );
      }),
    ];
  }),
  true
);
skyLine.arcLengthDivisions = 2048;
