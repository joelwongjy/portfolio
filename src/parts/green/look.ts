import * as T from "three";

import { SUN } from "../../core/tools";
import type { Ctx } from "../../core/types";

export const wind = { time: { value: 0 }, force: { value: 1 } };
type Patch = { vertex?: [string, string][]; fragment?: [string, string][]; uniforms?: Record<string, T.IUniform> };
const patch = <M extends T.Material>(m: M, key: string, p: Patch) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: wind.time, uForce: wind.force }, p.uniforms);
    for (const [a, b] of p.vertex ?? []) s.vertexShader = s.vertexShader.replace(a, b);
    for (const [a, b] of p.fragment ?? []) s.fragmentShader = s.fragmentShader.replace(a, b);
  };
  m.customProgramCacheKey = () => `green-${key}`;
  return m;
};
const PARS = "#include <common>\nattribute vec4 kind;\nvarying vec4 vKind;\nvarying vec3 vAt;\nvarying vec2 vFlat;\nuniform float uTime;\nuniform float uForce;\n";
const AT = "#include <project_vertex>\nvKind = kind;\nvFlat = uv;\n#ifdef USE_INSTANCING\nvAt = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif\n";
const IN = "#include <common>\nvarying vec4 vKind;\nvarying vec3 vAt;\nvarying vec2 vFlat;\nuniform sampler2D uWear;\nuniform float uTime;\n";
const GUST = `
  vec3 wAt = (modelMatrix * vec4(position, 1.0)).xyz;
  #ifdef USE_INSTANCING
  wAt = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
  #endif
  float gust = 0.55 + 0.45 * sin(uTime * 0.55 + wAt.x * 0.23 + wAt.z * 0.17) * sin(uTime * 0.21 + wAt.z * 0.09);
`;

const through = (amount: string) => `#include <lights_physical_pars_fragment>
float reached = 1.0;
void RE_Direct_Thin( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  float back = saturate( -dot( geometryNormal, directLight.direction ) * 0.75 + 0.25 );
  float glow = pow( saturate( -dot( geometryViewDir, directLight.direction ) ), 3.0 );
  reflectedLight.directDiffuse += directLight.color * material.diffuseColor * RECIPROCAL_PI * back * ( 0.7 + glow ) * reached * ${amount};
}
#undef RE_Direct
#define RE_Direct RE_Direct_Thin
`;

const REACH: [string, string] = ["#include <lights_fragment_begin>", `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
  if ( receiveShadow && dot( normal, directionalLights[ 0 ].direction ) < 0.34 ) reached = streetSun( directionalLights[ 0 ].direction );
#endif
#include <lights_fragment_begin>`];

export const looks = (ctx: Ctx) => {
  const data = (f: string) => ctx.tex(`green/${f}`);
  const colour = (f: string) => ctx.tex(`green/${f}`, { srgb: true });
  const wear = data("wear.webp");
  const grime = { uWear: { value: wear } };
  const up = "vec3 upN = inverseTransformDirection( normal, viewMatrix );";

  const paint = patch(new T.MeshStandardMaterial({ vertexColors: true, normalMap: data("tex/PaintedMetal010_normal.webp"), normalScale: new T.Vector2(0.45, 0.45), roughness: 1, metalness: 1 }), "paint", {
    uniforms: grime,
    vertex: [["#include <common>", PARS], ["#include <project_vertex>", AT]],
    fragment: [["#include <common>", IN], ["#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      ${up}
      vec3 w = texture2D( uWear, vFlat * 1.7 ).rgb;
      vec3 wide = texture2D( uWear, vFlat * 0.21 + 0.37 ).rgb;
      vec3 fine = texture2D( uWear, vFlat * 3.7 ).rgb;
      float bend = length( fwidth( nonPerturbedNormal ) ) / max( length( fwidth( vAt ) ), 1e-5 );
      float close = 1.0 - smoothstep( 3.0, 9.0, length( vViewPosition ) );
      float edge = smoothstep( 70.0, 260.0, bend ) * close;
      float field = max( w.r, fine.r * 0.8 ) + edge * ( 0.25 + 0.75 * fine.g ) * 0.9;
      float chip = smoothstep( 0.0, 0.05, field - 1.12 + vKind.z * ( 0.34 + wide.g * 0.6 ) ) * step( 0.02, vKind.z );
      float shine = vKind.x;
      normal = normalize( mix( normal, nonPerturbedNormal, saturate( shine ) * 0.85 ) );
      diffuseColor.rgb *= mix( 0.86 + 0.42 * wide.g + 0.2 * ( fine.g - 0.33 ), 0.94 + 0.1 * wide.g, saturate( shine ) );
      vec3 under = mix( vec3( 0.055, 0.026, 0.015 ), vec3( 0.035, 0.032, 0.03 ), step( 0.5, fine.g * 1.6 ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, mix( under, diffuseColor.rgb * 0.4, shine ), chip );
      float run = w.b * ( 1.0 - abs( upN.y ) ) * vKind.z;
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.52, 0.42, 0.34 ) + vec3( 0.012, 0.007, 0.003 ), saturate( run * 1.1 ) );
      float dust = vKind.w * ( smoothstep( 0.35, 1.0, upN.y ) * ( 0.25 + 0.55 * wide.g ) + 0.5 * exp( -max( vAt.y - 0.13, 0.0 ) * 6.0 ) * ( 0.4 + wide.g ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.17, 0.145, 0.115 ), saturate( dust ) * 0.62 );
      roughnessFactor = saturate( mix( vKind.y + ( ( w.g - 0.33 ) * 0.5 + ( fine.g - 0.33 ) * 0.25 ) * ( 1.0 - 0.7 * saturate( shine ) ), 0.86, max( chip * ( 1.0 - shine ), dust * 0.8 ) ) );
      metalnessFactor = shine * ( 1.0 - dust * 0.6 );
    `]],
  });
  const woodMap = colour("tex/wood_table_001_color.webp");
  const wood = patch(new T.MeshStandardMaterial({ vertexColors: true, map: woodMap, roughnessMap: data("tex/wood_table_001_arm.webp"), roughness: 1, metalness: 0 }), "wood", {
    uniforms: grime,
    vertex: [["#include <common>", PARS], ["#include <project_vertex>", AT]],
    fragment: [["#include <common>", IN], ["#include <map_fragment>", "vec3 grain = texture2D( map, vFlat ).rgb; diffuseColor.rgb *= mix( vec3( 1.0 ), clamp( grain / vec3( 0.048, 0.0098, 0.003 ), 0.25, 2.4 ), 0.75 );"], ["#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      ${up}
      vec3 w = texture2D( uWear, vFlat * vec2( 1.6, 0.6 ) ).rgb;
      vec3 fine = texture2D( uWear, vFlat * vec2( 5.0, 1.1 ) + 0.2 ).rgb;
      float bend = length( fwidth( nonPerturbedNormal ) ) / max( length( fwidth( vAt ) ), 1e-5 );
      float edge = smoothstep( 60.0, 240.0, bend ) * ( 1.0 - smoothstep( 3.0, 9.0, length( vViewPosition ) ) );
      float bare = smoothstep( 0.0, 0.12, max( w.r, fine.r ) * 0.8 + edge * 0.5 - 0.95 + vKind.z * 0.6 );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.135, 0.085 ) * ( 0.6 + fine.g ), bare * 0.8 );
      float dust = vKind.w * ( smoothstep( 0.5, 1.0, upN.y ) * ( 0.15 + 0.4 * w.g ) + 0.4 * exp( -max( vAt.y - 0.13, 0.0 ) * 6.0 ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.18, 0.15, 0.12 ), saturate( dust ) * 0.55 );
      roughnessFactor = saturate( vKind.y + ( w.g - 0.33 ) * 0.5 + bare * 0.35 );
    `]],
  });
  const print = patch(new T.MeshStandardMaterial({ vertexColors: true, map: ctx.tex("green/print.webp", { srgb: true, clamp: true }), side: T.DoubleSide, roughness: 0.85, metalness: 0 }), "print", {
    uniforms: grime,
    vertex: [["#include <common>", PARS], ["#include <begin_vertex>", `#include <begin_vertex>
      ${GUST}
      float f = kind.x * uForce;
      float wave = sin( uTime * 3.1 + kind.y + kind.x * 5.0 ) * 0.6 + sin( uTime * 5.3 + kind.y * 1.7 + kind.x * 9.0 ) * 0.25;
      transformed += normal * wave * f * 0.11 * ( 0.4 + gust );`], ["#include <project_vertex>", AT]],
    fragment: [["#include <common>", IN], ["#include <lights_physical_pars_fragment>", through("0.45 * vKind.w")], ["#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      vec3 w = texture2D( uWear, vAt.xy * 0.55 + vAt.zz * 0.31 ).rgb;
      diffuseColor.rgb *= 0.74 + 0.5 * w.g;
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.66, 0.58, 0.48 ), saturate( w.b * 0.7 + 0.5 * exp( -max( vAt.y - 0.13, 0.0 ) * 5.0 ) ) );
      roughnessFactor = saturate( vKind.z + ( w.g - 0.33 ) * 0.4 );
    `]],
  });
  const bark = new T.MeshStandardMaterial({ vertexColors: true, color: "#c3cbd0", map: colour("tex/japanese_zelkova_bark_color.webp"), normalMap: data("tex/japanese_zelkova_bark_normal.webp"), normalScale: new T.Vector2(1.5, 1.5), roughness: 0.95 });

  const sway = `#include <begin_vertex>
      ${GUST}
      float flex = kind.y * uForce;
      vec3 shove = vec3( sin( uTime * 1.1 + wAt.x * 0.6 + wAt.z * 0.4 ), 0.25 * sin( uTime * 1.9 + wAt.x ), cos( uTime * 0.9 + wAt.z * 0.7 ) ) * 0.06 * gust;
      vec3 shake = vec3( sin( uTime * 5.1 + kind.z ), sin( uTime * 6.3 + kind.z * 1.7 ), cos( uTime * 4.7 + kind.z * 2.3 ) ) * 0.02 * gust * gust;
      transformed += ( shove + shake ) * flex;`;
  const leafMap = ctx.tex("green/leaves.webp", { srgb: true, clamp: true });
  const cover = "#include <map_fragment>\n vec2 texel = vFlat * 2048.0; float lod = max( 0.0, 0.5 * log2( max( dot( dFdx( texel ), dFdx( texel ) ), dot( dFdy( texel ), dFdy( texel ) ) ) ) );";
  const veil = "float crisp = smoothstep( 0.42 - 0.5 * fwidth( diffuseColor.a ), 0.42 + 0.5 * fwidth( diffuseColor.a ) + 0.001, diffuseColor.a );\n diffuseColor.a = mix( crisp, saturate( diffuseColor.a * 1.55 ), smoothstep( 1.5, 4.0, lod ) );\n if ( diffuseColor.a < 0.06 ) discard;";
  const leaf = patch(new T.MeshStandardMaterial({ vertexColors: true, map: leafMap, normalMap: ctx.tex("green/leaves_n.webp", { clamp: true }), normalScale: new T.Vector2(0.9, 0.9), alphaTest: 0.42, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.5 }), "leaf", {
    uniforms: grime,
    vertex: [["#include <common>", PARS], ["#include <begin_vertex>", sway], ["#include <project_vertex>", AT]],
    fragment: [["#include <common>", IN], ["#include <map_fragment>", cover], ["#include <alphatest_fragment>", veil], ["#include <lights_physical_pars_fragment>", through("vec3( 1.0, 1.08, 0.5 ) * mix( 0.6, 1.0, vKind.x )")], REACH,
      ["#include <normal_fragment_begin>", T.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")],
      ["#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      normal = normalize( mix( normal, nonPerturbedNormal, 0.75 * smoothstep( 2.5, 5.0, lod ) ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ) * vec3( 1.03, 1.05, 0.88 ), 0.42 ) * mix( 0.72, 1.0, vKind.x );
      roughnessFactor = mix( 0.85, vKind.w, vKind.x );
    `], ["#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n material.specularColor *= 0.45; material.specularColorBlended *= 0.45; material.specularF90 = 0.35;"], ["#include <aomap_fragment>", "#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix( 1.6, 2.6, vKind.x ) * vec3( 1.05, 1.02, 1.2 ); reflectedLight.indirectSpecular *= vKind.x * vKind.x;"]],
  });
  const leafDepth = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leafMap, alphaTest: 0.42, side: T.DoubleSide }), "leaf-depth", { vertex: [["#include <common>", PARS], ["#include <begin_vertex>", sway], ["#include <project_vertex>", AT]] });
  const petal = patch(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.62 }), "petal", {
    uniforms: grime,
    vertex: [["#include <common>", PARS], ["#include <begin_vertex>", sway], ["#include <project_vertex>", AT]],
    fragment: [["#include <common>", IN], ["#include <lights_physical_pars_fragment>", through("0.8")], REACH, ["#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n diffuseColor.rgb *= vKind.x;"]],
  });
  const glass = new T.MeshPhysicalMaterial({ vertexColors: true, color: "#ffffff", roughness: 0.06, metalness: 0, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false, specularIntensity: 1, envMapIntensity: 1.4 });
  const glow = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24 }), "glow", {
    uniforms: grime,
    vertex: [["#include <common>", PARS], ["#include <project_vertex>", AT]],
    fragment: [["#include <common>", IN], ["#include <lights_physical_pars_fragment>", through("0.7")], ["#include <emissivemap_fragment>", `
      vec3 upN = inverseTransformDirection( normal, viewMatrix );
      float film = texture2D( uWear, vFlat * 2.0 ).g;
      float rim = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) );
      diffuseColor.rgb *= ( 0.9 + film * 0.25 ) * mix( 1.0, 0.72, rim * rim );
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.7, 0.66, 0.58 ), smoothstep( 0.2, 1.0, upN.y ) * 0.35 * ( 1.0 - vKind.y ) );
      totalEmissiveRadiance = vColor.rgb * vec3( 1.0, 0.72, 0.4 ) * vKind.x * ( 1.0 - 0.55 * rim );`]],
  });
  const balloon = patch(new T.MeshPhysicalMaterial({ transparent: true, opacity: 1, roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.07, specularIntensity: 0.5, side: T.FrontSide }), "balloon", {
    uniforms: { ...grime, uSun: { value: SUN } },
    vertex: [["#include <common>", PARS], ["#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 seat = instanceMatrix[3].xyz;
      float ph = seat.x * 9.0 + seat.z * 7.0 + seat.y * 3.0;
      transformed += ( vec3( sin( uTime * 0.7 ) * 0.09 + sin( uTime * 1.3 + ph ) * 0.025, sin( uTime * 1.1 + ph ) * 0.02, cos( uTime * 0.6 ) * 0.07 + cos( uTime * 1.2 + ph ) * 0.025 ) * uForce ) / length( instanceMatrix[1].xyz );
      #endif`], ["#include <project_vertex>", AT]],
    fragment: [["#include <common>", IN + "uniform vec3 uSun;\n"], ["#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      vec3 toEye = normalize( vViewPosition );
      float facing = saturate( dot( normal, toEye ) );
      vec3 upN = inverseTransformDirection( normal, viewMatrix );
      diffuseColor.a = mix( 0.985, 0.84, smoothstep( 0.1, 0.95, facing ) );
      diffuseColor.rgb *= mix( 0.45, 1.1, smoothstep( 0.0, 0.8, facing ) );`], ["#include <emissivemap_fragment>", `
      float lit = pow( saturate( -dot( inverseTransformDirection( normal, viewMatrix ), uSun ) * 0.7 + 0.3 ), 2.0 );
      totalEmissiveRadiance = diffuseColor.rgb * lit * 0.75;`]],
  });
  const ground = (id: string, tint: string, metres: number, mean: [number, number, number]) => {
    const l = new T.Color().setRGB(...(mean.map((v) => v / 255) as [number, number, number]), T.SRGBColorSpace), c = new T.Color(tint);
    const m = patch(new T.MeshStandardMaterial({ map: ctx.tex(`green/tex/${id}_color.webp`, { srgb: true, metres }), normalMap: ctx.tex(`green/tex/${id}_normal.webp`, { metres }), roughness: 0.95, color: new T.Color(c.r / l.r, c.g / l.g, c.b / l.b) }), `ground-${id}`, {
      uniforms: grime,
      vertex: [["#include <common>", PARS], ["#include <project_vertex>", AT]],
      fragment: [["#include <common>", IN], ["#include <map_fragment>", "#include <map_fragment>\n float patchy = texture2D( uWear, vAt.xz * 0.09 ).g + texture2D( uWear, vAt.zx * 0.031 ).g; diffuseColor.rgb *= 0.55 + 0.68 * patchy;"]],
    });
    return m;
  };
  return { paint, wood, print, bark, leaf, leafDepth, petal, glass, glow, balloon, ground };
};
export type Looks = ReturnType<typeof looks>;
