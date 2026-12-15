import * as T from "three";
import { randomSequence } from "./map";

// Only two small shared tiles. The same finish stays registered on moving
// parts because their UVs are projected in the Blender model's local frame.
function tile(size: number, pixel: (x: number, y: number) => number) {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const value = Math.max(0, Math.min(255, Math.round(pixel(i % size, Math.floor(i / size)))));
    data.set([value, value, value, 255], 4 * i);
  }
  const map = new T.DataTexture(data, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

// A per-face coordinate selects a warm light level. Zero stays black
// for trim, unlit rooms and everything outside the glass.
export function windowLight(channel: number) {
  const data = new Uint8Array(128 * 4);
  for (let i = 0; i < 128; i++) {
    const t = i / 127;
    data.set([Math.round(255 * t), Math.round(124 * t ** 1.18), Math.round(39 * t), 255], 4 * i);
  }
  const light = new T.DataTexture(data, 128, 1);
  light.channel = channel;
  light.needsUpdate = true;
  return light;
}

export function parkFinish(horizon: T.Texture) {
  const rand = randomSequence(299);
  const grain = tile(
    256,
    (x, y) => 244 + (rand() - 0.5) * 19 + 3 * Math.sin(((x + y) * Math.PI) / 32) * Math.sin((y * Math.PI) / 8)
  );
  // The second UV channel selects a finish per face without splitting
  // each Blender model into dozens of separate draw calls.
  const swatches = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++)
    swatches.set([255, Math.round(((i % 64) * 255) / 63), Math.round((Math.floor(i / 64) * 255) / 63), 255], 4 * i);
  const finish = new T.DataTexture(swatches, 64, 64);
  finish.channel = 1;
  finish.needsUpdate = true;
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map: grain,
    bumpMap: grain,
    bumpScale: 0.0009,
    metalnessMap: finish,
    roughnessMap: finish,
    metalness: 1,
    roughness: 1,
    envMap: horizon,
    envMapIntensity: 0.48,
  });
}

// Running bond on the park walks, expansion joints in the causeway.
export function paving(brick: boolean) {
  const rand = randomSequence(721);
  const tones = Array.from({ length: 128 }, () => 14 * rand());
  return tile(512, (x, y) => {
    const h = brick ? 32 : 128,
      w = brick ? 64 : 256;
    const row = Math.floor(y / h);
    x = (x + (brick && row % 2 ? w / 2 : 0)) % 512;
    const edge = Math.min(x % w, y % h);
    const fleck = (rand() - 0.5) * 22;
    const tone = tones[row * 8 + Math.floor(x / w)];
    return (
      243 +
      fleck -
      tone +
      4 * Math.sin((x * Math.PI) / 32) * Math.cos((y * Math.PI) / 16) -
      (edge < 2 ? (brick ? 58 : 34) : edge === 2 ? -10 : 0)
    );
  });
}
