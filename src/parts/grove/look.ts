import * as T from "three";

import { way, WAY } from "../../core/way";
import type { Ctx } from "../../core/types";
import { REACH } from "./weave";

export const wind = { time: { value: 0 }, force: { value: 1 } };
export const full = { value: 1 }, want = { value: 1 };

const PARS = `#include <common>
attribute vec4 kind; attribute vec4 root; attribute vec4 paint;
varying vec4 vKind; varying vec3 vPaint; varying vec3 vAt; varying vec2 vSpot; varying float vTile;
uniform float uTime, uForce, uFull, uShade, uLeast; uniform vec2 uGrow;
`;
const MOVE = `#include <begin_vertex>
  vKind = kind; vSpot = uv; vPaint = paint.rgb * paint.rgb * 2.0;
  vec3 seat = position - root.xyz * ${REACH.toFixed(1)}, away = position - seat;
  vec3 home = batchingMatrix[3].xyz;
  #ifdef SHADE
    float keep = uShade;
    vec2 most = vec2( 7.0, 5.0 );
  #else
    vec4 own = getBatchingColor( getIndirectIndex( gl_DrawID ) );
    vPaint *= own.rgb;
    float reach = own.a / max( 0.1, distance( cameraPosition, home ) );
    float off = 80.0 / max( 80.0, distance( cameraPosition, home ) ), keep = max( min( 1.0, reach * reach ) * uFull, uLeast * off * off );     // a tree far off never goes bare: it keeps a few leaves, each standing for many
    vec2 most = uLeast > 0.0 ? max( uGrow, vec2( 5.6, 4.6 ) ) : uGrow;
  #endif
  bool wood = uv.x >= 2.0 || uv.x < 0.0, bloom = kind.w < 0.02;
  float grown = keep >= 1.0 ? 1.0 : clamp( ( keep - root.w ) / ( 0.22 * keep ), 0.0, 1.0 );
  float more = inversesqrt( keep );
  grown *= wood ? min( more, 1.35 ) : bloom ? min( more, most.y ) : min( more, most.x );
  bool part = uv.x >= 1.0 && uv.x < 1.5 && uv.y < 0.25;
  float fine = uv.x < 0.5 && uv.y > 0.5 && uv.y < 0.75 ? 2.0 : 1.0, most1 = uv.x >= 1.5 && uv.x < 2.0 && uv.y < 0.25 ? 4.0 : 5.0 * max( 1.0, fine * 0.5 );
  float wide = length( away ) * grown * 950.0 / max( 0.1, distance( cameraPosition, home ) );
  vTile = wood || part ? 1.0 : clamp( floor( min( grown * fine * ( bloom ? 1.5 : 1.3 ) + kind.z * 0.8, wide / ( fine > 1.5 ? 8.0 + 5.0 * kind.z : 10.0 + 7.0 * kind.z ) ) ), 1.0, most1 );
  #ifdef SHADE
    if ( fine > 1.5 ) grown = min( grown, 0.8 );
  #endif
  transformed = seat + away * grown;
  vec3 wAt = ( batchingMatrix * vec4( transformed, 1.0 ) ).xyz;
  float gust = 0.5 + 0.5 * sin( uTime * 0.5 + wAt.x * 0.19 + wAt.z * 0.14 ) * sin( uTime * 0.23 + wAt.z * 0.08 );
  float ph = kind.z * 6.2832;
  vec3 shove = vec3( sin( uTime * 1.05 + wAt.x * 0.5 + wAt.z * 0.4 ), 0.2 * sin( uTime * 1.7 + wAt.x ), cos( uTime * 0.85 + wAt.z * 0.6 ) ) * 0.075 * gust;
  vec3 shake = vec3( sin( uTime * 4.6 + ph ), sin( uTime * 5.7 + ph * 1.7 ), cos( uTime * 4.1 + ph * 2.3 ) ) * 0.021 * gust * gust;
  transformed += ( shove + shake ) * kind.y * uForce;
  vAt = wAt;`;
const IN = `#include <common>
varying vec4 vKind; varying vec3 vPaint; varying vec3 vAt; varying vec2 vSpot; varying float vTile;
uniform sampler2D uGreen, uGreenN, uGrove, uGroveN, uBark, uBarkN;
#ifdef PALM
uniform sampler2D uPalm;
vec4 leafy( vec2 p, vec2 px, vec2 py, bool fir, out vec2 at, out vec2 ax, out vec2 ay ) {
  p += 0.22 * vec2( sin( p.y * 1.7 + p.x * 0.6 ), sin( p.x * 1.9 - p.y * 0.5 ) ); p.x += fract( sin( floor( p.y ) * 91.7 ) * 437.5 ); vec2 id = floor( p ), l = p - id;
  float h = fract( sin( dot( id, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
  if ( h > 0.5 ) l.x = 1.0 - l.x;
  if ( fract( h * 3.7 ) > 0.6 ) l.y = 1.0 - l.y;
  vec2 cell = fir ? vec2( 2.0 + step( 0.5, fract( h * 7.3 ) ), 3.0 ) : vec2( step( 0.5, fract( h * 7.3 ) ), 2.0 ), room = fir ? vec2( 0.7, 0.66 ) : vec2( 0.9, 0.62 ), low = fir ? vec2( 0.15, 0.2 ) : vec2( 0.05, 0.08 );
  at = ( cell + low + l * room ) * 0.25; ax = px * room * 0.25; ay = py * room * 0.25;
  return fir ? textureGrad( uGrove, at, ax, ay ) : textureGrad( uGreen, at, ax, ay );
}
#endif
float reached = 1.0, lod = 0.0;
`;
const SAMPLE = `
  vec2 gx = dFdx( vSpot ), gy = dFdy( vSpot );
  bool wood = vSpot.x >= 2.0, own = !wood && vSpot.x >= 1.0, bloom = vKind.w < 0.02;
  vec2 spot = own ? vSpot - vec2( 1.0, 0.0 ) : vSpot;
  float tile = floor( vTile + 0.5 );
  if ( tile > 1.0 ) {
    vec2 cell = floor( spot * 4.0 ), local = ( spot * 4.0 - cell ) * tile, id;
    local.x += floor( local.y ) * 0.43; id = floor( local );
    local -= id;
    if ( mod( id.x + id.y, 2.0 ) > 0.5 ) { local.x = 1.0 - local.x; }
    spot = ( cell + clamp( local, 0.012, 0.988 ) ) * 0.25; gx *= tile; gy *= tile;
  }
  lod = max( 0.0, 0.5 * log2( max( dot( gx, gx ), dot( gy, gy ) ) * 4194304.0 ) );
  vec4 leaf = wood ? vec4( textureGrad( uBark, spot, gx, gy ).rgb, 1.0 ) : own ? textureGrad( uGrove, spot, gx * 0.95, gy * 0.95 ) : textureGrad( uGreen, spot, gx * 0.95, gy * 0.95 );
  #ifdef PALM
    bool palm = vSpot.x < 0.0;
    bool skin = vSpot.x > 80.0;
    if ( skin ) {
      bool fir = vSpot.x > 92.0; wood = false; own = fir;
      vec3 px = dFdx( vAt ), py = dFdy( vAt ), way = abs( cross( px, py ) );
      vec2 p = way.y > max( way.x, way.z ) ? vAt.xz : way.x > way.z ? vAt.zy : vAt.xy, gu = way.y > max( way.x, way.z ) ? px.xz : way.x > way.z ? px.zy : px.xy, gv = way.y > max( way.x, way.z ) ? py.xz : way.x > way.z ? py.zy : py.xy, spare, sx, sy;
      float s = vSpot.y;
      vec4 under = leafy( vec2( -p.y, p.x ) * s * 0.83 + 0.41, vec2( -gu.y, gu.x ) * s * 0.83, vec2( -gv.y, gv.x ) * s * 0.83, fir, spare, sx, sy );
      vec3 q = vAt * 1.45; float side = sin( q.x + 1.7 * sin( q.z * 0.8 ) ) + sin( q.y * 1.3 + 1.4 * sin( q.x * 0.9 ) ) + sin( q.z * 1.1 + 1.6 * sin( q.y * 0.7 ) );
      float t = side > 0.55 ? 0.7 : side > -0.55 ? -0.35 : 2.3; mat2 turn = mat2( cos( t ), sin( t ), -sin( t ), cos( t ) ) * s;
      vec4 over = leafy( turn * p + t, turn * gu, turn * gv, fir, spot, gx, gy );
      lod = max( 0.0, 0.5 * log2( max( dot( gx, gx ), dot( gy, gy ) ) * 4194304.0 ) );
      leaf = vec4( mix( mix( vec3( 0.03, 0.042, 0.014 ), under.rgb * 0.68, under.a ), over.rgb, over.a ), 1.0 );
    }
    if ( palm ) { leaf = textureGrad( uPalm, vSpot + vec2( 1.0, 0.0 ), gx * 0.8, gy * 0.8 ); lod = max( 0.0, lod - 1.6 ); }
  #endif
  diffuseColor *= leaf;
`;
const VEIL = `
  if ( !wood ) {
    float soft = fwidth( diffuseColor.a );
    float crisp = smoothstep( 0.42 - 0.5 * soft, 0.42 + 0.5 * soft + 0.001, diffuseColor.a );
    diffuseColor.a = mix( crisp, smoothstep( 0.1, 0.62, diffuseColor.a ), smoothstep( 1.5, 4.0, lod ) );
    if ( diffuseColor.a < 0.16 ) discard;
  }
  float open_ = inTheWay( -vViewPosition );
  if ( open_ < 0.99 ) { diffuseColor.a *= open_; if ( diffuseColor.a < 0.05 ) discard; }
`;
const THROUGH = `#include <lights_physical_pars_fragment>
void RE_Direct_Leaf( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  if ( vSpot.x >= 2.0 || ( vSpot.x < 0.0 && vSpot.x >= -0.5 && vSpot.y < 0.5 ) ) return;
  float back = saturate( -dot( geometryNormal, directLight.direction ) * 0.75 + 0.25 );
  float glow = pow( saturate( -dot( geometryViewDir, directLight.direction ) ), 3.0 );
  vec3 pass = vKind.w < 0.02 ? vec3( 1.0, 0.9, 0.95 ) : mix( vec3( 0.82, 0.92, 0.48 ), vec3( 0.95, 0.98, 0.4 ), glow );     // against the sun a leaf is a small yellow-green lamp
  reflectedLight.directDiffuse += directLight.color * material.diffuseColor * RECIPROCAL_PI * back * ( 0.75 + 0.75 * glow ) * reached * pass * mix( 0.5, 1.0, vKind.x );
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
`;
const SUNLIT = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
  if ( receiveShadow && vSpot.x < 2.0 && dot( normal, directionalLights[ 0 ].direction ) < 0.34 ) reached = streetSun( directionalLights[ 0 ].direction );
#endif
#include <lights_fragment_begin>`;
const BUMP = `
  vec3 rough = ( wood ? textureGrad( uBarkN, spot, gx, gy ) : own ? textureGrad( uGroveN, spot, gx, gy ) : textureGrad( uGreenN, spot, gx, gy ) ).xyz * 2.0 - 1.0;
  #ifdef PALM
    if ( palm ) rough = vec3( 0.0, 0.0, 1.0 );
  #endif
  rough.xy *= wood ? 1.4 : ( bloom ? 0.4 : 0.6 ) * ( 1.0 - 0.9 * smoothstep( 1.0, 3.5, lod ) );
  vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ), side = cross( q1, normal ) * gx.x + cross( normal, q0 ) * gy.x, rise = cross( q1, normal ) * gx.y + cross( normal, q0 ) * gy.y;
  float det = max( dot( side, side ), dot( rise, rise ) ), fit = det == 0.0 ? 0.0 : inversesqrt( det );
  normal = normalize( side * rough.x * fit + rise * rough.y * fit + normal * rough.z );
  if ( wood ) { diffuseColor.rgb = diffuseColor.rgb / vec3( 0.331, 0.237, 0.16 ) * vPaint * mix( 0.55, 1.0, vKind.x ); roughnessFactor = 0.92;
    float blot = textureGrad( uBark, spot * vec2( 1.0, 0.23 ) + 0.37, gx * vec2( 1.0, 0.23 ), gy * vec2( 1.0, 0.23 ) ).g / 0.237, patchy = sin( vAt.x * 3.1 + 2.0 * sin( vAt.y * 1.9 ) ) * sin( vAt.z * 3.4 + 1.7 * sin( vAt.y * 2.3 + vAt.x ) );
    diffuseColor.rgb *= mix( 1.0, clamp( blot, 0.55, 1.5 ), 0.5 ) * mix( vec3( 0.86, 0.9, 0.88 ), vec3( 1.08, 1.04, 0.98 ), 0.5 + 0.5 * patchy ); }
  else {
    if ( !bloom ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ) * GREY, DULL );
    float stalk = bloom ? saturate( ( diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) * 1.12 ) * 14.0 ) : 0.0;
    if ( bloom ) diffuseColor.rgb = mix( pow( diffuseColor.rgb, vec3( 1.35 ) ) * 1.35, diffuseColor.rgb * vec3( 1.5, 1.35, 1.0 ), stalk );
    diffuseColor.rgb *= mix( vPaint, vec3( 1.0 ), stalk ) * mix( bloom ? 0.8 : 0.78, 1.0, vKind.x );
    if ( !bloom ) diffuseColor.rgb *= vec3( 1.42, 1.38, 1.2 );
    roughnessFactor = bloom ? 0.75 : mix( 0.9, max( 0.66, vKind.w ), vKind.x );
  }
`;

const PILE = { high: 0.05, near: 9, far: 17, plies: 11 };
/** the blades of a mown lawn, over the ground they stand on */
export const pile = (ground: T.BufferGeometry, material: T.Material) => {
  const g = new T.InstancedBufferGeometry(), n = PILE.plies; g.index = ground.index; for (const [k, a] of Object.entries(ground.attributes)) g.setAttribute(k, a);
  g.setAttribute("ply", new T.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (n - i) / n), 1)); g.instanceCount = n;
  if (!ground.boundingSphere) ground.computeBoundingSphere(); g.boundingSphere = ground.boundingSphere;
  const m = new T.Mesh(g, material); m.name = "pile"; m.receiveShadow = true; return m;
};

export const looks = (ctx: Ctx, o: { full: { value: number }; palm?: string } = { full }) => {
  const leaves = ctx.tex("grove/leaves.webp", { srgb: true, clamp: true }), green = ctx.tex("green/leaves.webp", { srgb: true, clamp: true });
  const uniforms = {
    uTime: wind.time, uForce: wind.force, uFull: o.full, uPalm: { value: o.palm ? ctx.tex(o.palm, { srgb: true, clamp: true }) : leaves }, uShade: { value: 0.3 }, uGrove: { value: leaves }, uGreen: { value: green }, uGroveN: { value: ctx.tex("grove/leaves_n.webp", { clamp: true }) }, uGreenN: { value: ctx.tex("green/leaves_n.webp", { clamp: true }) },
    uBark: { value: ctx.tex("green/tex/japanese_zelkova_bark_color.webp", { srgb: true }) }, uBarkN: { value: ctx.tex("green/tex/japanese_zelkova_bark_normal.webp") },
  };
  const define = o.palm ? "#define PALM\n#define DULL 0.72\n#define GREY vec3( 0.98, 1.07, 1.1 )\n" : "#define PALM\n#define DULL 0.4\n#define GREY vec3( 1.02, 1.05, 0.9 )\n", key = o.palm ? "palm" : "";
  const plant = (shade: number, grow: [number, number]) => {
    const u = { ...uniforms, uShade: { value: shade }, uGrow: { value: new T.Vector2(...grow) }, uLeast: { value: 0, full: grow[1] > 3 ? (ctx.low ? 0.014 : 0.03) : 0 } }; u.uLeast.value = u.uLeast.full;
    const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.6, alphaTest: 0.4, alphaToCoverage: true });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, { uWay: way });
      s.vertexShader = s.vertexShader.replace("#include <common>", PARS).replace("#include <begin_vertex>", MOVE);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", define + IN + WAY).replace("#include <map_fragment>", SAMPLE).replace("#include <color_fragment>", "").replace("#include <alphatest_fragment>", VEIL)
        .replace("#include <lights_physical_pars_fragment>", THROUGH).replace("#include <normal_fragment_begin>", T.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"))
        .replace("#include <normal_fragment_maps>", BUMP).replace("#include <lights_fragment_begin>", SUNLIT)
        .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n if ( !wood ) { float calmed = mix( 0.3, 0.07, smoothstep( 0.5, 3.0, lod ) ); material.specularColor *= calmed; material.specularColorBlended *= calmed; material.specularF90 = 0.6 * calmed; material.roughness = max( material.roughness, mix( 0.55, 0.8, smoothstep( 0.5, 3.0, lod ) ) ); }")
        .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= bloom ? mix( vec3( 1.0, 0.72, 0.78 ), vec3( 1.7, 1.5, 1.45 ), vKind.x ) : mix( vec3( 0.92, 1.04, 0.72 ), vec3( 1.32 ), vKind.x );\n#ifdef DAYLIT\n reflectedLight.indirectDiffuse *= 1.0 + ( wood ? 0.3 : 1.5 ) * dayDim;     // leaves let light through to one another: deep in shade a hedge is green, not black\n#endif\n reflectedLight.indirectSpecular *= wood ? 0.4 : vKind.x * vKind.x * 0.7;");
    };
    m.userData.least = u.uLeast;
    m.customProgramCacheKey = () => `grove-plant${key}`;
    const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide, alphaTest: 0.4 });
    d.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#define SHADE\n${PARS}`).replace("#include <begin_vertex>", MOVE);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", define + IN).replace("#include <map_fragment>", SAMPLE).replace("#include <alphatest_fragment>", "if ( !wood && diffuseColor.a < 0.4 ) discard;");
    };
    d.customProgramCacheKey = () => `grove-shade${key}`;
    return { body: m, depth: d, shade: u.uShade };
  };
  const wear = ctx.tex("green/wear.webp");
  const ground = (colour: string, normal: string, metres: number, mean: [number, number, number], tint: string, mown: boolean, pile = false) => {
    const was = new T.Color().setRGB(mean[0] / 255, mean[1] / 255, mean[2] / 255, T.SRGBColorSpace), to = new T.Color(tint);
    // mown grass is a thin stack of slices through the blades: each keeps only the blades that are still standing at its height
    const ply = pile ? /* glsl */ `
        float off = length( vViewPosition ), gone = smoothstep( ${PILE.near.toFixed(1)}, ${PILE.far.toFixed(1)}, off );
        vec2 g = vAt.xz * 92.0, c = floor( g ), h2 = fract( sin( vec2( dot( c, vec2( 127.1, 311.7 ) ), dot( c, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 );
        float tall = ( 0.42 + 0.58 * h2.x ) * mix( 0.55, 1.0, smoothstep( 0.25, 0.75, texture2D( uWear, vAt.xz * 0.37 ).g ) ) * ( 1.0 - 0.35 * worn ), left = 1.0 - vPly / tall;
        if ( left <= 0.0 || length( fract( g ) - 0.5 - ( h2 - 0.5 ) * 0.5 ) > 0.52 * sqrt( left ) + 0.12 || fract( h2.y * 7.31 + 0.13 ) < gone ) discard;
        vec3 fresh = mix( vec3( 0.86, 1.0, 0.7 ), vec3( 1.32, 1.16, 0.9 ), h2.y ); fresh = mix( fresh, vec3( 1.75, 1.35, 1.1 ), step( 0.93, h2.x ) );
        diffuseColor.rgb *= mix( vec3( 1.0 ), fresh, 0.9 - 0.5 * gone ) * mix( mix( 0.42, 1.0, gone ), 1.5, vPly );` : mown ? "diffuseColor.rgb *= mix( 0.5, 1.0, smoothstep( 6.0, 15.0, length( vViewPosition ) ) );" : "";
    const m = new T.MeshStandardMaterial({ map: ctx.tex(colour, { srgb: true, metres }), normalMap: ctx.tex(normal, { metres }), normalScale: new T.Vector2(1.2, 1.2), roughness: 0.95, color: new T.Color(to.r / was.r, to.g / was.g, to.b / was.b), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uWear = { value: wear };
      if (pile) { s.uniforms.uTime = wind.time; s.uniforms.uForce = wind.force; }
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; attribute float edge; varying float vEdge; attribute vec4 crop; varying vec4 vCrop;").replace("#include <project_vertex>", "#include <project_vertex>\nvAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vEdge = edge; vCrop = crop;");
      if (pile) s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float ply; varying float vPly; uniform float uTime, uForce;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          { vec3 at = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; float gone = smoothstep( ${PILE.near.toFixed(1)}, ${PILE.far.toFixed(1)}, distance( at, cameraPosition ) );
            vPly = ply; transformed.y += ply * ${PILE.high.toFixed(3)} * ( 1.0 - 0.6 * gone ) * smoothstep( 0.02, 0.16, edge );
            vec2 lean = vec2( sin( at.x * 1.7 + at.z * 0.6 ), cos( at.z * 1.9 - at.x * 0.7 ) ) * 0.012 + uForce * vec2( 0.8, 0.5 ) * 0.008 * sin( uTime * 2.1 + at.x * 0.9 + at.z * 1.3 );
            transformed.xz += lean * ply * ply; if ( gone >= 1.0 ) transformed.x = uintBitsToFloat( 0x7fc00000u ); }`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying float vEdge; varying vec4 vCrop; uniform sampler2D uWear;" + (pile ? " varying float vPly;" : "")).replace("#include <map_fragment>", `
        vec3 near = texture2D( map, vMapUv ).rgb, wide = texture2D( map, mat2( 0.8, 0.6, -0.6, 0.8 ) * vMapUv * 0.31 + 0.37 ).rgb;
        diffuseColor.rgb *= mix( near, wide, 0.4 );
        float patchy = texture2D( uWear, vAt.xz * 0.083 ).g + texture2D( uWear, vAt.zx * 0.029 ).g;
        diffuseColor.rgb *= 0.62 + 0.56 * patchy;
        ${mown ? `float band = sin( ( vAt.x * 0.86 + vAt.z * 0.5 ) * 5.7 ) ; diffuseColor.rgb *= 1.0 + 0.055 * smoothstep( -0.5, 0.5, band );
        float worn = smoothstep( 0.62, 0.95, texture2D( uWear, vAt.xz * 0.19 + 0.3 ).g + 0.25 * ( 1.0 - smoothstep( 0.0, 0.3, vEdge ) ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.5, 1.14, 0.95 ), worn * 0.55 );
        ${ply}` : "diffuseColor.rgb *= mix( 0.72, 1.0, smoothstep( 0.0, 0.35, vEdge ) );"}
        float leafy = texture2D( uWear, vAt.xz * 0.61 + 0.2 ).g + texture2D( uWear, vAt.zx * 0.233 + 0.7 ).g, clump = texture2D( uWear, vAt.xz * 0.071 + 0.5 ).g;
        // far off the plants stand for themselves as a colour: in clumps with dark between them, not as a carpet with a straight edge
        diffuseColor.rgb = mix( diffuseColor.rgb, vCrop.rgb * mix( vec3( 0.42, 0.5, 0.4 ), vec3( 1.32, 1.2, 1.05 ), smoothstep( 0.55, 1.35, leafy ) ) * mix( 0.72, 1.2, smoothstep( 0.25, 0.75, clump ) ), vCrop.a * smoothstep( 7.0, 24.0, length( vViewPosition ) ) * smoothstep( 0.05, 0.5, vEdge + leafy * 0.5 - 0.42 ) );`);
    };
    m.customProgramCacheKey = () => `grove-ground-${mown}-${pile}`;
    return m;
  };
  return { plant, ground };
};
