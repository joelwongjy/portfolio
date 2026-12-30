// Which light the page is drawn in. The park sets nothing and keeps its own; ride.html asks for "ride" on <html data-look>.
type V3 = [number, number, number];
export type Look = {
  sun: V3; sunColour: V3; sunPower: number; sky: { gain: number; cloud: V3; cloudShade: V3; glow: number; zenith: V3; horizon: V3; clear: number };
  haze: { density: number; cool: V3; warm: V3; far: number };
  ambient: Record<"skyWest" | "skyEast" | "wallEast" | "wallWest" | "groundSun" | "groundShade" | "court", V3>;
  grade: { cool: V3; warm: V3; low: V3; dark: V3; vignette: number; ev: number; ao: number; bloom: number; shutter: number };
  penumbra: number;
  quiet: number;                                   // how much colour the background gives up to the rider
  pools: [x: number, z: number, wide: number, long: number][];
};
const RIDE: Look = {
  sun: [-0.36, 0.76, 0.54], sunColour: [1.05, 1, 0.93], sunPower: 10,
  sky: { gain: 0.8, cloud: [2.0, 2.02, 2.06], cloudShade: [0.6, 0.68, 0.8], glow: 0.25, zenith: [0.055, 0.19, 0.56], horizon: [0.42, 0.62, 0.92], clear: 0.9 },
  haze: { density: 0.0011, cool: [0.46, 0.6, 0.82], warm: [0.62, 0.72, 0.86], far: 0.0008 },
  ambient: { skyWest: [0.42, 0.49, 0.62], skyEast: [0.27, 0.315, 0.4], wallEast: [0.62, 0.58, 0.52], wallWest: [0.11, 0.113, 0.12], groundSun: [0.36, 0.345, 0.32], groundShade: [0.075, 0.077, 0.082], court: [0.2, 0.34, 0.57] },
  grade: { cool: [0.99, 1, 1.015], warm: [1.01, 1, 0.985], low: [1, 1, 1], dark: [0.99, 1, 1.02], vignette: 0.24, ev: -0.02, ao: 1, bloom: 0.08, shutter: 0.85 },
  penumbra: 1.5, quiet: 0.2,
  pools: [[3.2, -15.5, 0.95, 1.9], [-2.75, -30.5, 0.85, 2.3], [2.7, -49.5, 1.1, 1.7], [-2.9, -68, 0.8, 2.4], [3, -79, 0.8, 2.1]],
};
const asked = typeof document === "undefined" ? undefined : document.documentElement?.dataset.look;
export const LOOK: Look | null = asked === "ride" ? RIDE : null;
if (LOOK && import.meta.env?.DEV) {
  const q = new URLSearchParams(location.search).get("sun");
  if (q) LOOK.sun = q.split(",").map(Number) as V3;
}
