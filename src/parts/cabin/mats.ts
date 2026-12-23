import * as T from "three";

import type { Ctx } from "../../core/types";
import { grained } from "../scooter/mats";

export const glow = { value: 1 };

export const baked = (ctx: Ctx, name: string, gain: number, o: { metal?: boolean; grain?: [number, number]; blue?: number; tint?: string } = {}) => {
  const map = ctx.tex(`cabin/${name}_c.webp`, { srgb: true }), orm = ctx.tex(`cabin/${name}_o.webp`);
  for (const t of [map, orm]) t.flipY = false;
  const m = new T.MeshStandardMaterial({ map, aoMap: orm, roughnessMap: orm, roughness: 1, metalness: 0, color: o.tint ?? "#ffffff" });
  if (o.metal) { m.metalnessMap = orm; m.metalness = 1; }
  const [metres, amount] = o.grain ?? [0.034, 0.5];
  grained(ctx, m, metres, amount);
  const inner = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    inner.call(m, s, r);
    s.uniforms.uGlow = glow;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uGlow;").replace("#include <aomap_fragment>", /* glsl */ `
      vec3 baked1 = texture2D(aoMap, vAoMapUv).rgb;
      float room = max(baked1.r * ${gain.toFixed(2)}, 0.42);
      reflectedLight.indirectDiffuse *= room;
      reflectedLight.indirectSpecular *= mix(clamp(room * 1.5, 0.0, 1.0), 1.6, metalnessFactor * 0.9);
      ${o.blue ? `reflectedLight.indirectDiffuse += vec3(0.03, 0.12, 1.0) * (baked1.b * baked1.b * smoothstep(0.1, 0.55, baked1.b) * ${o.blue.toFixed(2)} * uGlow) * diffuseColor.rgb;` : ""}`);
  };
  m.customProgramCacheKey = () => `cabin-${name}-${key}`;
  return m;
};

export const pane = () => {
  const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.04, metalness: 0, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace("#include <color_fragment>", "diffuseColor = gl_FrontFacing ? vec4(0.10, 0.07, 0.20, 0.13) : vec4(0.010, 0.007, 0.030, 0.84);")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nif (!gl_FrontFacing) { material.specularColor = vec3(0.17, 0.16, 0.24); material.specularColorBlended = material.specularColor; }");
  };
  m.customProgramCacheKey = () => "cabin-pane";
  m.name = "cabin-pane";
  return m;
};
