import type { ShaderMaterial } from "three";

export type Hour = 0 | 1 | 2;
export const FLOODS = 6;
export const hour = {
  at: 0, goal: 0 as Hour, pace: 1 / 5,
  state: { x: 1, y: 0, z: 0, w: 0 },
  floodAt: new Float32Array(FLOODS * 4), floodHue: new Float32Array(FLOODS * 4),
  get dark() { return this.state.w; },
};
const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
export const setHour = (at: number) => {
  hour.at = at;
  const day = 1 - ease(at / 0.9), night = ease(at - 1);
  Object.assign(hour.state, { x: day, y: (1 - day) * (1 - night), z: night, w: ease((at - 0.35) / 0.6) });
};
export const HOUR = "#ifndef STREET_HOUR\n#define STREET_HOUR\nuniform vec4 streetHour;\n#endif\nvec3 hourTint() { return vec3(streetHour.x) + streetHour.y * vec3(0.32, 0.27, 0.34) + streetHour.z * vec3(0.042, 0.046, 0.07); }\n";
export const dim = <M extends ShaderMaterial>(m: M): M => {
  m.uniforms.streetHour = { value: hour.state };
  m.fragmentShader = `${HOUR}${m.fragmentShader.replace(/void\s+main\s*\(\s*\)/, "void dayMain()")}\nvoid main() { dayMain(); gl_FragColor.rgb *= hourTint(); }`;
  return m;
};
