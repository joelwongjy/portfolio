import { Vector4 } from "three";

export const LAMPS = 8;
export const cave = {
  at: Array.from({ length: LAMPS }, () => new Vector4(0, 0, 0, 1)),
  hue: Array.from({ length: LAMPS }, () => new Vector4()),
  state: { x: 0, y: 0, z: 0, w: 0 },
  deep: false,
  hush: 0,
  flat: { at: new Float32Array(LAMPS * 4), hue: new Float32Array(LAMPS * 4) },
  settle() { for (let i = 0; i < LAMPS; i++) { cave.at[i].toArray(cave.flat.at, i * 4); const { x, y, z } = cave.hue[i]; cave.flat.hue.set([x * Math.PI, y * Math.PI, z * Math.PI, 0], i * 4); } },
};
