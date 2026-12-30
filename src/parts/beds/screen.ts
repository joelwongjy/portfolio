import * as T from "three";

import type { Ctx } from "../../core/types";
import { close } from "../grove/clear";

export type Card = { x: number; y: number; z: number; cell: number; high: number; tone: number };
export const GUM = 0, SLIM = 1, OAK = 2, PEPPER = 3, SPRUCE = 4, STONE = 5, FIG = 6, THICK = 7;
const FILL = [0.97, 0.97, 0.97, 0.97, 0.97, 0.97, 0.97, 0.71];

export const screen = (ctx: Ctx, cards: Card[]) => {
  const plane = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), g = new T.InstancedBufferGeometry();
  g.index = plane.index;
  for (const n of ["position", "normal", "uv"]) g.setAttribute(n, plane.attributes[n]);
  const spot = new Float32Array(cards.length * 4), look = new Float32Array(cards.length * 3);
  cards.forEach((c, i) => { spot.set([c.x, c.y, c.z, c.high / FILL[c.cell]], i * 4); look.set([c.cell, i % 2 ? 1 : -1, c.tone], i * 3); });
  g.setAttribute("spot", new T.InstancedBufferAttribute(spot, 4));
  g.setAttribute("look", new T.InstancedBufferAttribute(look, 3));
  g.instanceCount = cards.length;
  const relief = { value: ctx.tex("beds/trees_n.webp", { clamp: true }) };
  const m = new T.MeshStandardMaterial({ map: ctx.tex("beds/trees.webp", { srgb: true, clamp: true }), roughness: 0.95, side: T.DoubleSide, alphaToCoverage: true, alphaTest: 0.4 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uRelief = relief;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 spot; attribute vec3 look; varying vec2 vCell; varying vec3 vSide, vFace, vLook, vHue;")
      .replace("#include <begin_vertex>", `
        vec2 way = normalize( cameraPosition.xz - spot.xz + 1e-4 );
        vec3 across = vec3( way.y, 0.0, - way.x );
        vec4 own = fract( sin( spot.xzxz * vec4( 12.99, 78.23, 39.35, 11.14 ) + spot.zxzx * vec4( 37.72, 4.13, 73.16, 52.24 ) ) * 4375.85 );
        // no two alike: some olive, some fresh, some blue-grey, some broad and some slight
        vHue = mix( vec3( 1.0 ), own.x < 0.36 ? vec3( 1.1, 1.06, 0.84 ) : own.x < 0.66 ? vec3( 0.98, 1.16, 0.82 ) : vec3( 0.98, 1.02, 1.14 ), 0.35 + 0.65 * own.y ) * ( 0.86 + 0.34 * own.z );
        vec3 transformed = spot.xyz + across * position.x * spot.w * ( 0.86 + 0.2 * own.w ) + vec3( 0.0, position.y * spot.w, 0.0 );
        vec2 at = clamp( vec2( look.y > 0.0 ? uv.x : 1.0 - uv.x, uv.y ), 0.004, 0.996 );
        vCell = vec2( ( mod( look.x, 4.0 ) + at.x ) * 0.25, 1.0 - ( floor( look.x * 0.25 ) + 1.0 - at.y ) * 0.5 );
        vSide = mat3( viewMatrix ) * across * look.y; vFace = mat3( viewMatrix ) * vec3( way.x, 0.0, way.y ); vLook = vec3( look.z, position.y, 0.0 );`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uRelief; varying vec2 vCell; varying vec3 vSide, vFace, vLook, vHue;")
      .replace("#include <map_fragment>", `
        vec4 leaf = texture2D( map, vCell ); vec3 relief = texture2D( uRelief, vCell ).rgb;
        float open = smoothstep( 0.08, 0.85, relief.b );
        diffuseColor.rgb = leaf.rgb * mix( vec3( 0.52, 0.6, 0.5 ), vec3( 1.02, 1.0, 0.92 ), open ) * vHue * vLook.x * mix( 0.72, 1.0, smoothstep( 0.0, 0.3, vLook.y ) );
        diffuseColor.a = leaf.a;`)
      .replace("#include <alphatest_fragment>", "diffuseColor.a = clamp( ( diffuseColor.a - 0.4 ) / max( fwidth( diffuseColor.a ), 0.001 ) + 0.5, 0.0, 1.0 ); if ( diffuseColor.a < 0.03 ) discard;")
      .replace("#include <normal_fragment_begin>", "vec2 lean = relief.rg * 2.0 - 1.0; float faceDirection = 1.0; vec3 normal = normalize( vSide * lean.x + mat3( viewMatrix ) * vec3( 0.0, lean.y, 0.0 ) + vFace * max( 0.12, sqrt( max( 0.0, 1.0 - dot( lean, lean ) ) ) ) ); vec3 nonPerturbedNormal = normal;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n material.specularColor *= 0.15; material.specularF90 = 0.1;")
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix( 0.85, 1.3, open );\n#ifdef DAYLIT\n reflectedLight.indirectDiffuse *= 1.0 + 1.8 * dayDim;     // leaves let light through to one another: deep in shade a hedge is green, not black\n#endif");
  };
  m.customProgramCacheKey = () => "beds-screen";
  const mesh = new T.Mesh(g, m);
  mesh.name = "screen"; mesh.frustumCulled = false;
  return mesh;
};
export const HALF = [0.2, 0.17, 0.5, 0.5, 0.24, 0.2, 0.48, 0.7];
export const thin = (cards: Card[]) => {
  const keep: Card[] = [], count = { shrunk: 0, cut: 0 };
  for (const c of cards) {
    for (let n = 0; n < 8; n++) {
      const bad = close(c.x, c.z, c.high * HALF[c.cell] + 0.3).filter((s) => c.y < s.y1 && c.y + c.high > s.y0);
      if (!bad.length) { if (n) count.shrunk++; keep.push(c); break; }
      const next = Math.min(c.high * 0.85, Math.max(c.high * 0.6, Math.min(...bad.map((s) => s.y0)) - c.y - 0.1));
      if (next < 2 || n === 7) { count.cut++; break; }
      if (next < 5 && c.cell !== THICK) c.cell = THICK;
      c.high = next;
    }
  }
  cards.splice(0, cards.length, ...keep);
  return count;
};
