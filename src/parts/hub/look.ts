import * as T from "three";

import type { Ctx } from "../../core/types";

export const wind = { time: { value: 0 }, force: { value: 1 } };
type Patch = { vertex?: [string, string][]; fragment?: [string, string][]; uniforms?: Record<string, T.IUniform> };
const patch = <M extends T.Material>(m: M, key: string, p: Patch) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: wind.time, uForce: wind.force }, p.uniforms);
    for (const [a, b] of p.vertex ?? []) s.vertexShader = s.vertexShader.replace(a, b);
    for (const [a, b] of p.fragment ?? []) s.fragmentShader = s.fragmentShader.replace(a, b);
  };
  m.customProgramCacheKey = () => `hub-${key}`;
  return m;
};
const PARS = "#include <common>\nattribute vec4 kind;\nvarying vec4 vKind;\nvarying vec3 vAt;\nvarying vec2 vFlat;\nuniform float uTime;\nuniform float uForce;\n";
const AT = "#include <project_vertex>\nvKind = kind;\nvFlat = uv;\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;\n";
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
  const wear = data("wear.webp");
  const grime = { uWear: { value: wear } };
  const up = "vec3 upN = inverseTransformDirection( normal, viewMatrix );";

  const ware = patch(new T.MeshStandardMaterial({ vertexColors: true, normalMap: data("tex/PaintedMetal010_normal.webp"), normalScale: new T.Vector2(0.45, 0.45), roughness: 1, metalness: 1 }), "ware", {
    uniforms: { ...grime, uWood: { value: ctx.tex("green/tex/wood_table_001_color.webp", { srgb: true }) } },
    vertex: [["#include <common>", PARS], ["#include <project_vertex>", AT]],
    fragment: [["#include <common>", `${IN}uniform sampler2D uWood; float gLit = 0.0;\n`], ["#include <normal_fragment_maps>", `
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
      float wooden = step( 1.5, vKind.x ) * step( vKind.x, 2.5 ), lamp = step( 2.9, vKind.x ), shine = step( 0.5, vKind.x ) * step( vKind.x, 1.5 );
      vec3 grain = texture2D( uWood, vFlat ).rgb / vec3( 0.048, 0.0098, 0.003 );
      diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 1.0 ), clamp( grain, 0.25, 2.4 ), 0.7 ), wooden );
      diffuseColor.rgb *= mix( 0.86 + 0.42 * wide.g + 0.2 * ( fine.g - 0.33 ), 0.94 + 0.1 * wide.g, saturate( shine ) );
      vec3 under = wooden > 0.5 ? vec3( 0.2, 0.135, 0.085 ) * ( 0.6 + fine.g ) : mix( vec3( 0.055, 0.026, 0.015 ), vec3( 0.035, 0.032, 0.03 ), step( 0.5, fine.g * 1.6 ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, mix( under, diffuseColor.rgb * 0.4, shine ), chip );
      float run = w.b * ( 1.0 - abs( upN.y ) ) * vKind.z;
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.52, 0.42, 0.34 ) + vec3( 0.012, 0.007, 0.003 ), saturate( run * 1.1 ) );
      float dust = vKind.w * ( smoothstep( 0.35, 1.0, upN.y ) * ( 0.25 + 0.55 * wide.g ) + 0.5 * exp( -max( vAt.y - 0.13, 0.0 ) * 6.0 ) * ( 0.4 + wide.g ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.17, 0.145, 0.115 ), saturate( dust ) * 0.62 );
      roughnessFactor = saturate( mix( vKind.y + ( ( w.g - 0.33 ) * 0.5 + ( fine.g - 0.33 ) * 0.25 ) * ( 1.0 - 0.7 * saturate( shine ) ), 0.86, max( chip * ( 1.0 - shine ), dust * 0.8 ) ) );
      metalnessFactor = shine * ( 1.0 - dust * 0.6 );
      if ( lamp > 0.5 ) { float rim = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ); diffuseColor.rgb = vColor.rgb * ( 0.86 + 0.3 * w.g ) * mix( 1.0, 0.72, rim * rim ); roughnessFactor = 0.24; metalnessFactor = 0.0; gLit = ( vKind.x - 3.0 ) * ( 1.0 - 0.55 * rim ); }
    `], ["#include <emissivemap_fragment>", "totalEmissiveRadiance = vColor.rgb * vec3( 1.0, 0.72, 0.4 ) * gLit;"]],
  });
  const print = patch(new T.MeshStandardMaterial({ vertexColors: true, map: ctx.tex("hub/print.webp", { srgb: true, clamp: true }), side: T.DoubleSide, roughness: 0.85, metalness: 0 }), "print", {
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
  const sway = `#include <begin_vertex>
      ${GUST}
      float flex = kind.y * uForce;
      vec3 shove = vec3( sin( uTime * 1.1 + wAt.x * 0.6 + wAt.z * 0.4 ), 0.25 * sin( uTime * 1.9 + wAt.x ), cos( uTime * 0.9 + wAt.z * 0.7 ) ) * 0.035 * gust;
      vec3 shake = vec3( sin( uTime * 5.1 + kind.z ), sin( uTime * 6.3 + kind.z * 1.7 ), cos( uTime * 4.7 + kind.z * 2.3 ) ) * 0.012 * gust * gust;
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

  const rock = patch(new T.MeshStandardMaterial({ vertexColors: true }), "rock", {
    uniforms: { uCol: { value: ctx.tex("moat/rock_boulder_dry_color.webp", { srgb: true }) }, uNor: { value: ctx.tex("moat/rock_boulder_dry_normal.webp") } },
    vertex: [["#include <common>", "#include <common>\nattribute vec4 aKind; varying vec4 vKind; varying vec3 vWp, vWn;"], ["#include <fog_vertex>", "#include <fog_vertex>\nvKind = aKind; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);"]],
    fragment: [["#include <common>", `#include <common>
uniform sampler2D uCol, uNor; varying vec4 vKind; varying vec3 vWp, vWn;`], ["#include <color_fragment>", `#include <color_fragment>
      vec3 w3 = normalize(vWn + vec3(0.0, 1e-5, 0.0)), lat = pow(abs(w3), vec3(5.0)); lat /= lat.x + lat.y + lat.z;
      vec3 at = vWp * 0.62 + vKind.x * vec3(17.0, 9.0, 13.0);
      lat = max(lat - 0.12, 0.0); lat /= lat.x + lat.y + lat.z;
      vec3 gx = dFdx(at), gy = dFdy(at), scan = vec3(0.0), bumped = vec3(0.0);
      float kind = vKind.z * 5.1, plain = step(0.5, kind) * step(kind, 1.5), bite = mix(0.85, 0.22, plain);
      if (lat.x > 0.0) { scan += textureGrad(uCol, at.zy, gx.zy, gy.zy).rgb * lat.x; vec3 n = textureGrad(uNor, at.zy, gx.zy, gy.zy).xyz * 2.0 - 1.0; bumped += vec3(n.xy * bite + w3.zy, abs(n.z) * w3.x).zyx * lat.x; }
      if (lat.y > 0.0) { scan += textureGrad(uCol, at.xz, gx.xz, gy.xz).rgb * lat.y; vec3 n = textureGrad(uNor, at.xz, gx.xz, gy.xz).xyz * 2.0 - 1.0; bumped += vec3(n.xy * bite + w3.xz, abs(n.z) * w3.y).xzy * lat.y; }
      if (lat.z > 0.0) { scan += textureGrad(uCol, at.xy, gx.xy, gy.xy).rgb * lat.z; vec3 n = textureGrad(uNor, at.xy, gx.xy, gy.xy).xyz * 2.0 - 1.0; bumped += vec3(n.xy * bite + w3.xy, abs(n.z) * w3.z) * lat.z; }
      vec3 broad = texture2D(uCol, vWp.xz * 0.071 + vWp.y * 0.09).rgb;
      scan = mix(vec3(1.0), scan / vec3(0.392, 0.332, 0.262), mix(0.62, 0.34, plain));
      diffuseColor.rgb *= mix(scan, vec3(dot(scan, vec3(0.33))), 0.45) * mix(0.86, 1.14, broad.g * 1.4) * vKind.y;
      float streak = texture2D(uCol, vec2((vWp.x + vWp.z) * 0.55, vWp.y * 0.05)).g;
      diffuseColor.rgb *= mix(1.0, 0.82, smoothstep(0.36, 0.2, streak) * (1.0 - lat.y) * 0.8);`],
      ["#include <roughnessmap_fragment>", "float roughnessFactor = vKind.w * mix(0.9, 1.1, scan.g * 0.5);"], ["#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(bumped, 0.0)).xyz);"]],
  });
  const bronze = patch(new T.MeshStandardMaterial({ roughness: 0.4, metalness: 1 }), "bronze", {
    uniforms: grime,
    vertex: [["#include <common>", "#include <common>\nattribute vec2 tone; varying vec2 vTone; varying vec3 vAt, vUp;"], ["#include <project_vertex>", "#include <project_vertex>\nvTone = tone; vAt = (modelMatrix * vec4(transformed, 1.0)).xyz; vUp = mat3(modelMatrix) * objectNormal;"]],
    fragment: [["#include <common>", "#include <common>\nvarying vec2 vTone; varying vec3 vAt, vUp; uniform sampler2D uWear;"], ["#include <map_fragment>", `
      vec3 u3 = normalize( vUp ), f3 = abs( u3 );
      vec2 side = f3.y > 0.8 ? vAt.xz : f3.x > f3.z ? vAt.zy : vAt.xy;
      vec3 w = texture2D( uWear, side * 0.9 ).rgb, fine = texture2D( uWear, side * 3.1 + 0.3 ).rgb, run = texture2D( uWear, vec2( side.x * 1.6, side.y * 0.13 ) ).rgb;
      float fold = 1.0 - smoothstep( 0.4, 0.98, vTone.x );
      float green = fold * 0.95 + ( run.g - 0.33 ) * 0.75 * ( 1.0 - f3.y ) + smoothstep( 0.45, 1.0, u3.y ) * 0.4 + ( w.g - 0.33 ) * 0.5 + ( fine.g - 0.33 ) * 0.3;
      vec3 brown = mix( vec3( 0.075, 0.048, 0.03 ), vec3( 0.15, 0.09, 0.05 ), w.g + ( fine.g - 0.33 ) * 0.5 ), gold = vec3( 0.55, 0.35, 0.16 ), verd = mix( vec3( 0.075, 0.13, 0.1 ), vec3( 0.17, 0.27, 0.215 ), saturate( fine.g * 0.7 + fold * 0.6 - 0.1 ) );
      float crust = smoothstep( 0.05, 0.95, green ) * ( 1.0 - vTone.y );
      diffuseColor.rgb = mix( mix( brown, gold, vTone.y * 0.85 ), verd, crust * 0.8 ) * mix( 0.45, 1.0, vTone.x );`],
      ["#include <roughnessmap_fragment>", "float roughnessFactor = mix( mix( 0.42 + ( fine.g - 0.33 ) * 0.3, 0.22, vTone.y ), 0.85, crust );"], ["#include <metalnessmap_fragment>", "float metalnessFactor = 1.0 - crust * 0.9;"]],
  });
  const wall = (f: string) => ({ value: ctx.tex(`upper/tex/${f}.webp`, { srgb: f.endsWith("color") }) });
  const town = patch(new T.MeshStandardMaterial({ vertexColors: true }), "town", {
    uniforms: { ...grime, uPlaster: wall("painted_plaster_wall_color"), uBoard: wall("WoodSiding009_color"), uBoardN: wall("WoodSiding009_normal"), uBrick: wall("red_brick_03_color"), uSlate: wall("roof_slates_03_color"), uSlateN: wall("roof_slates_03_normal"), uWood: { value: ctx.tex("green/tex/wood_table_001_color.webp", { srgb: true }) } },
    vertex: [["#include <common>", PARS], ["#include <project_vertex>", AT]],
    fragment: [["#include <common>", `${IN}uniform sampler2D uPlaster, uBoard, uBoardN, uBrick, uSlate, uSlateN, uWood; float gRough; vec3 gBump;
      vec3 even( vec3 c, vec3 m, float k ) { return mix( vec3( 1.0 ), c / m, k ); }`], ["#include <color_fragment>", `#include <color_fragment>
      vec2 at = vFlat, gx = dFdx( at ), gy = dFdy( at ); gBump = vec3( 0.0, 0.0, 1.0 ); gRough = 0.85;
      float k = vKind.x;
      vec3 w = texture2D( uWear, at * 0.31 ).rgb, wide = texture2D( uWear, at * 0.07 + 0.2 ).rgb;
      if ( k < 0.5 ) diffuseColor.rgb *= even( textureGrad( uPlaster, at * 0.42, gx * 0.42, gy * 0.42 ).rgb, vec3( 0.417, 0.374, 0.358 ), 0.8 );
      else if ( k < 1.5 ) { diffuseColor.rgb *= even( textureGrad( uBoard, at * 0.5, gx * 0.5, gy * 0.5 ).rgb, vec3( 0.6, 0.545, 0.356 ), 0.75 ); gBump = textureGrad( uBoardN, at * 0.5, gx * 0.5, gy * 0.5 ).xyz * 2.0 - 1.0; gRough = 0.7; }
      else if ( k < 2.5 ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.0 ), 0.5 ) * textureGrad( uBrick, at * 0.6, gx * 0.6, gy * 0.6 ).rgb * 1.2;
      else if ( k < 3.5 ) { vec3 q = textureGrad( uSlate, at * 0.45, gx * 0.45, gy * 0.45 ).rgb; diffuseColor.rgb *= even( vec3( dot( q, vec3( 0.33 ) ) ), vec3( 0.155 ), 0.75 ); gBump = textureGrad( uSlateN, at * 0.45, gx * 0.45, gy * 0.45 ).xyz * 2.0 - 1.0; gRough = 0.75; }
      else if ( k < 4.2 ) {
        vec3 grain = texture2D( uWood, at * vec2( 1.3, 0.8 ) + wide.xy * 0.03 ).rgb / vec3( 0.048, 0.0098, 0.003 ), scar = texture2D( uWear, at * vec2( 1.9, 0.5 ) ).rgb;
        float depth = clamp( dot( grain, vec3( 0.33 ) ), 0.2, 2.6 ), bare = smoothstep( 0.95, 1.5, scar.r + wide.g * 0.7 ) * ( 0.4 + 0.6 * vKind.y );
        diffuseColor.rgb *= mix( 1.0, depth, 0.62 ) * ( 0.8 + 0.4 * w.g );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.15, 0.108, 0.075 ) * ( 0.5 + 0.5 * depth ), bare * 0.6 );
        gRough = 0.78 - 0.14 * depth + bare * 0.12;
      }
      else if ( k < 4.5 ) { diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.7 + 0.8 * w.g ), vec3( 0.12, 0.06, 0.032 ), smoothstep( 0.5, 1.4, w.r + w.b * 0.5 ) * 0.45 ); gRough = 0.46 + 0.3 * w.g; }
      else { diffuseColor.rgb *= 0.6 + 0.8 * wide.g; gRough = 0.09 + 0.12 * w.g; }
      if ( k < 4.5 ) {
        float chip = smoothstep( 0.0, 0.06, max( w.r, w.g ) * 0.9 + wide.g * 0.5 - 1.3 + vKind.y * 0.4 ) * step( k, 1.5 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.17, 0.135 ), chip * 0.7 );
        float foot = exp( -max( vAt.y - vKind.z, 0.0 ) * 1.6 ), head = saturate( w.b * 1.2 );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.52, 0.45, 0.37 ), saturate( foot * ( 0.4 + wide.g ) * 0.9 + head * 0.55 ) );
        diffuseColor.rgb *= 0.84 + 0.34 * wide.g;
      }`], ["#include <roughnessmap_fragment>", "float roughnessFactor = gRough;"], ["#include <normal_fragment_maps>", `
      { vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition ), a = cross( py, normal ), b = cross( normal, px ); vec3 tx = a * gx.x + b * gy.x, ty = a * gx.y + b * gy.y; float l = max( dot( tx, tx ), dot( ty, ty ) ); if ( l > 0.0 ) { l = inversesqrt( l ); normal = normalize( tx * l * gBump.x * 0.8 + ty * l * gBump.y * 0.8 + normal * max( gBump.z, 0.2 ) ); } }`], ["#include <emissivemap_fragment>", "if ( vKind.x > 5.5 ) { vec2 pane = fract( vFlat * 0.9 ); totalEmissiveRadiance = vColor.rgb * vec3( 1.0, 0.82, 0.55 ) * ( 0.12 + 0.6 * smoothstep( 0.1, 0.9, pane.y ) * texture2D( uWear, vFlat * 0.23 ).g ); }"]],
  });
  return { ware, print, leaf, leafDepth, rock, bronze, town };
};
export type Looks = ReturnType<typeof looks>;
