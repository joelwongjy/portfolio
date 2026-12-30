// The park at the last hour of sun. Turned on with <html data-look="low"> or ?gold.
const page = typeof document === "undefined" ? null : document;
export const LOW = Boolean(page && (page.documentElement?.dataset.look === "low" || new URLSearchParams(page.location?.search ?? "").has("gold")));
const rad = Math.PI / 180, TURN = 13 * rad, RISE = 9.5 * rad;
// Over the hub as seen from Tomorrowland: whoever leaves the avenue rides into it, and it lies across Main Street.
export const LOW_SUN: [number, number, number] = [-Math.cos(TURN) * Math.cos(RISE), Math.sin(RISE), -Math.sin(TURN) * Math.cos(RISE)];
export const LOW_E: [number, number, number] = [9.4, 5.35, 2.25];
// The light that was traced ahead of time: a block of points over the park, closer together near the ground.
export const GOLD_BLOCK = { x: -70, z: -430, w: 320, h: 460, step: 1, layers: 12, first: 0.25, gap: 0.65, grow: 1.3, top: 6 };
export const DAY_BLOCK = { ...GOLD_BLOCK, x: -150, w: 400 };     // the whole park, for the ordinary afternoon
export const BLOCK = LOW ? GOLD_BLOCK : DAY_BLOCK;
export const DAY_SUN: [number, number, number] = [-0.44, 0.44, 0.78];
export const layerY = (i: number) => BLOCK.first + (BLOCK.gap * (BLOCK.grow ** i - 1)) / (BLOCK.grow - 1);
const Z = [0.075, 0.15, 0.255], H = [0.27, 0.35, 0.44], G1 = [0.86, 0.62, 0.36], G2 = [1.4, 0.95, 0.5];
const v = (a: number[]) => `vec3(${a.map((n) => n.toFixed(4)).join(",")})`;
export const LOW_SKY = /* glsl */ `
vec3 lowSky(vec3 d) {
  float y = max(d.y, 0.0), a = acos(clamp(dot(d, ${v(LOW_SUN)}), -1.0, 1.0));
  return mix(${v(Z)}, ${v(H)}, exp(-y * 5.5)) + ${v(G1)} * exp(-a / 0.55) * exp(-y * 3.0) + ${v(G2)} * exp(-a / 0.10);
}`;
export const lowSky = (d: [number, number, number]) => {
  const y = Math.max(d[1], 0), a = Math.acos(Math.min(1, Math.max(-1, d[0] * LOW_SUN[0] + d[1] * LOW_SUN[1] + d[2] * LOW_SUN[2])));
  return [0, 1, 2].map((q) => Z[q] + (H[q] - Z[q]) * Math.exp(-y * 5.5) + G1[q] * Math.exp(-a / 0.55) * Math.exp(-y * 3) + G2[q] * Math.exp(-a / 0.1));
};
