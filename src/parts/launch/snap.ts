import * as T from "three";

import { cave, LAMPS } from "../../core/cave";
import type { Ctx } from "../../core/types";
import { word } from "../dome/signs";

const QUAD = "precision highp float; in vec3 position; out vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const DEVELOP = /* glsl */ `precision highp float; precision highp sampler2D; in vec2 v; out vec4 o; uniform sampler2D map; uniform vec2 size;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 curve(vec3 x) {
  const float a = 1.08, m = 0.22, l = 0.22, c = 1.75, l0 = (1.0 - m) * l / a, S1 = m + a * l0, C2 = a / (1.0 - S1);
  vec3 w0 = 1.0 - smoothstep(0.0, m, x), w2 = step(m + l0, x), w1 = 1.0 - w0 - w2;
  return m * pow(x / m, vec3(c)) * w0 + (m + a * (x - m)) * w1 + (1.0 - (1.0 - S1) * exp(-C2 * (x - (m + l0)))) * w2;
}
vec3 near(vec2 at) { vec3 c = texture(map, at).rgb; return any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : clamp(c, 0.0, 24.0); }
void main() {
  vec2 e = v - 0.5; float r = dot(e, e); vec3 c = vec3(near(v + e * r * 0.006).r, near(v).g, near(v - e * r * 0.006).b), soft = vec3(0.0);
  for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, d = sqrt(float(i) + 0.5) * 0.006; soft += max(near(v + vec2(cos(a), sin(a) * 1.333) * d) - 0.9, 0.0); }
  c = (c + soft / 12.0 * 0.22) * 1.06 * (1.0 - 0.75 * r); c = clamp(curve(max(c, 0.0)), 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  float g = hash(floor(v * size)) + hash(floor(v * size) + 71.7) - 1.0; o = vec4(c + g * 0.035 * (1.0 - 0.6 * dot(c, vec3(0.33))), 1.0);
}`;

type Shot = { car: T.Matrix4; lead: boolean; mine: boolean; dress: () => () => void };
type Folk = { portrait?: (own: boolean, draw: () => void) => void };
const SMALL = 4;

export const makeSnap = (ctx: Ctx) => {
  const { renderer, scene, low } = ctx, [W, H] = low ? [800, 600] : [1200, 900], eye = new T.PerspectiveCamera(43, W / H, 0.05, 60), at = new T.Vector3(), aim = new T.Vector3(), up = new T.Vector3();
  const raw = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: low ? 2 : 4, generateMipmaps: false });
  const slots = Array.from({ length: SMALL + 1 }, () => new T.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 8 }));
  const develop = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: QUAD, fragmentShader: DEVELOP, uniforms: { map: { value: raw.texture }, size: { value: new T.Vector2(W, H) } }, depthTest: false, depthWrite: false }), flat = new T.Camera();
  const quad = new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), develop), stage = new T.Scene().add(quad);
  quad.frustumCulled = false;
  let best = 0, others: number[] = [], own = false, ready = false, number = 0;
  const expose = ({ car, lead, mine, dress }: Shot) => {
    const was = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, lamps = cave.at.map((v, i) => [v.clone(), cave.hue[i].clone()] as const), state = { ...cave.state };
    at.set(0.4, lead ? 1.62 : 1.92, -4.35).applyMatrix4(car); aim.set(-0.03, lead ? 1.04 : 0.98, 0.1).applyMatrix4(car); up.set(0, 1, 0).transformDirection(car);
    eye.position.copy(at); eye.up.copy(up); eye.lookAt(aim); eye.updateMatrixWorld(true);
    const undress = dress();
    at.addScaledVector(up, 0.22);
    for (let i = 0; i < LAMPS; i++) cave.hue[i].multiplyScalar(0.4);
    cave.at[0].set(at.x, at.y, at.z, 5); cave.hue[0].set(1.75, 1.68, 1.6, 0);
    Object.assign(cave.state, { x: 2, y: 0.03, z: 0.032, w: 0.05 });
    renderer.shadowMap.autoUpdate = false; cave.settle();
    const slot = [...slots.keys()].find((i) => i !== best && !others.includes(i)) ?? others[others.length - 1];
    try {
      const draw = () => { renderer.setRenderTarget(raw); renderer.render(scene, eye); };
      const folk = ctx.parts.people as unknown as Folk | undefined;
      if (folk?.portrait) folk.portrait(mine, draw); else draw();
      renderer.setRenderTarget(slots[slot]); renderer.render(stage, flat);
    } finally {
      lamps.forEach(([a, h], i) => { cave.at[i].copy(a); cave.hue[i].copy(h); }); Object.assign(cave.state, state); cave.settle();
      renderer.shadowMap.autoUpdate = auto; undress(); renderer.setRenderTarget(was);
    }
    others = others.filter((i) => i !== slot);
    if (mine) { if (own) others.unshift(best); best = slot; own = true; number++; } else others.unshift(slot);
    others = others.slice(0, SMALL);
  };
  const sheet = (pixels: Uint8Array) => {
    const c = document.createElement("canvas"), g = c.getContext("2d")!, foot = Math.round(H * 0.105), rim = Math.round(H * 0.022);
    c.width = W + rim * 2; c.height = H + rim + foot;
    const photo = new ImageData(W, H);
    for (let y = 0; y < H; y++) photo.data.set(pixels.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    for (let i = 3; i < photo.data.length; i += 4) photo.data[i] = 255;
    g.fillStyle = "#0b1230"; g.fillRect(0, 0, c.width, c.height); g.putImageData(photo, rim, rim);
    word(g, "SPACE MOUNTAIN", c.width / 2, H + rim + foot * 0.2, foot * 0.56, foot * 0.44, foot * 0.17, foot * 0.14, () => { g.fillStyle = "#ff6a24"; g.strokeStyle = "#ff6a24"; g.stroke(); });
    return c;
  };
  return {
    expose, slots,
    warm() { if (ready) return; ready = true; for (const t of [raw, ...slots]) renderer.initRenderTarget(t); },
    get own() { return own; }, get number() { return number; },
    look: (i: number): T.Texture | null => (i === 0 ? (own ? slots[best].texture : null) : others[i - 1] === undefined ? null : slots[others[i - 1]].texture),
    async print() {
      if (!own) return null;
      const pixels = new Uint8Array(W * H * 4);
      await renderer.readRenderTargetPixelsAsync(slots[best], 0, 0, W, H, pixels);
      return new Promise<Blob | null>((done) => sheet(pixels).toBlob(done, "image/jpeg", 0.93));
    },
  };
};

export const pane = (blank: T.Texture, box: readonly number[], hour: { value: number }) => new T.ShaderMaterial({
  uniforms: { map: { value: blank }, uTime: hour, area: { value: new T.Vector4(box[0] / 1024, 1 - (box[1] + box[3]) / 1024, box[2] / 1024, box[3] / 1024) }, live: { value: 0 } },
  vertexShader: "varying vec2 v; varying vec3 p; void main() { v = uv; vec4 w = modelMatrix * vec4(position, 1.0); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: /* glsl */ `varying vec2 v; varying vec3 p; uniform sampler2D map; uniform vec4 area; uniform float uTime, live;
    void main() {
      vec2 at = live > 0.5 ? v : area.xy + v * area.zw; vec3 c = texture2D(map, at).rgb; if (live > 0.5) c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
      vec2 e = abs(v - 0.5) * 2.0; float edge = smoothstep(1.0, 0.985, max(e.x, e.y)), sweep = 0.97 + 0.03 * sin(v.y * 900.0) + 0.02 * sin(v.y * 9.0 - uTime * 3.0);
      gl_FragColor = vec4((c * 1.05 + vec3(0.004, 0.006, 0.012)) * sweep * edge, 1.0);
    }`,
});
export { SMALL };
