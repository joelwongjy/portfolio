import * as T from "three";

export type Hull = [[number, number, number], [number, number, number]];
export const motion = {
  body: null as { frame: T.Object3D; hull: Hull } | null,
  on: { value: 0 }, seen: { value: new T.Matrix4() }, size: { value: new T.Vector2(1, 1) },
  mirror: { on: { x: 0, y: 0, z: 0, w: 0 }, seen: new Float32Array(16), map: Object.create(new T.Texture(), { isTexture: { value: false } }) as T.Texture },
};

export const CARRY = /* glsl */ `
float carry(vec4 now, vec4 was, vec2 size) {
  if (was.w <= 0.01 || now.w <= 0.01) return 1.0;
  vec2 m = (was.xy / was.w - now.xy / now.w) * 0.5 * size;
  uvec2 c = uvec2(clamp(sign(m) * sqrt(min(abs(m) / 64.0, 1.0)) * 123.0, -123.0, 123.0) + 123.5);
  uint i = c.x + c.y * 247u, h = 0x0400u + i % 30720u + (i >= 30720u ? 0x8000u : 0u);
  return unpackHalf2x16(h).x;
}`;
export const FOLLOW = /* glsl */ `
vec2 follow(float a) {
  uint h = packHalf2x16(vec2(a, 0.0)) & 0xffffu;
  if (h == 0x3c00u || (h & 0x7c00u) == 0u) return vec2(0.0);
  uint i = (h & 0x7fffu) - 0x0400u + ((h & 0x8000u) != 0u ? 30720u : 0u);
  vec2 e = (vec2(float(i % 247u), float(i / 247u)) - 123.0) / 123.0;
  return sign(e) * e * e * 64.0;
}`;
