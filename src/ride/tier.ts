export type Tier = {
  phone: boolean;
  shadow: number; near: number; far: number;      // shadow map widths
  probe: number;                                   // reflection cube
  pixels: number;                                  // the most pixels the page is shown at
  scales: number[];                                // drawn pixels per shown pixel, best first
  start: number;
  aniso: number;
  crowd: number;
  leaves: number;
};
export const tier = (): Tier => {
  const q = new URLSearchParams(location.search), phone = q.has("phone") || (matchMedia("(pointer: coarse)").matches && !q.has("desk"));
  const cap = Number(q.get("px")) || 0;
  return phone
    ? { phone, shadow: 6144, near: 1024, far: 1024, probe: 128, pixels: 2.4e6, scales: [0.92, 0.82, 0.72, 0.62, 0.52, 0.44], start: 1, aniso: 8, crowd: 15, leaves: 160 }
    : { phone, shadow: 8192, near: 2048, far: 2048, probe: 256, pixels: cap || 2.9e6, scales: [1, 0.9, 0.8, 0.72, 0.64, 0.56, 0.5], start: 4, aniso: 16, crowd: 15, leaves: 320 };
};
