import * as T from "three";
import { CARRY, motion } from "./motion";

type Kept = { mesh: T.Mesh; was: T.Matrix4; base: number; keep: (() => void) | null };
type Spots = { model: WebGLUniformLocation | null; seen: WebGLUniformLocation | null; base: WebGLUniformLocation | null; size: WebGLUniformLocation | null };
type Batch = T.BatchedMesh & { _matricesTexture: T.DataTexture };

const C = T.ShaderChunk as unknown as Record<string, string>;
let taught = false;
const teach = () => {
  if (taught) return;
  taught = true;
  C.batching_pars_vertex += /* glsl */ `
#ifdef TRAIL
uniform mat4 trailModel, trailSeen; uniform vec2 trailBase; varying vec3 trailNow, trailWas;
#ifdef USE_INSTANCING
attribute mat4 trailInstance;
#endif
#endif
`;
  C.project_vertex += /* glsl */ `
#ifdef TRAIL
  {
    vec4 now = vec4( transformed, 1.0 ), old = now;
    #ifdef USE_SKINNING
      old = bindMatrixInverse * ( getBoneMatrix( skinIndex.x + trailBase.x ) * skinVertex * skinWeight.x + getBoneMatrix( skinIndex.y + trailBase.x ) * skinVertex * skinWeight.y + getBoneMatrix( skinIndex.z + trailBase.x ) * skinVertex * skinWeight.z + getBoneMatrix( skinIndex.w + trailBase.x ) * skinVertex * skinWeight.w );
    #endif
    #ifdef USE_BATCHING
      now = batchingMatrix * now;
      old = getBatchingMatrix( getIndirectIndex( gl_DrawID ) + trailBase.x ) * old;
    #endif
    #ifdef USE_INSTANCING
      now = instanceMatrix * now;
      old = trailInstance * old;
    #endif
    trailNow = ( trailSeen * modelMatrix * now ).xyw;
    trailWas = trailBase.y > 0.5 ? ( trailModel * old ).xyw : trailNow;
  }
#endif
`;
  C.dithering_pars_fragment += `\n#if defined( TRAIL ) && defined( OPAQUE )\nvarying vec3 trailNow, trailWas; uniform vec2 trailSize;${CARRY.replace("float carry(", "float trailCarry(")}\n#endif\n`;
  C.dithering_fragment += "\n#if defined( TRAIL ) && defined( OPAQUE )\ngl_FragColor.a = trailCarry( vec4( trailNow.xy, 0.0, trailNow.z ), vec4( trailWas.xy, 0.0, trailWas.z ), trailSize );\n#endif\n";
};

const wide = (n: number, from: Float32Array) => {
  const size = Math.max(4, Math.ceil(Math.sqrt(n * 8) / 4) * 4), data = new Float32Array(size * size * 4);
  data.set(from.subarray(0, n * 16));
  data.copyWithin(n * 16, 0, n * 16);
  const map = new T.DataTexture(data, size, size, T.RGBAFormat, T.FloatType);
  map.needsUpdate = true;
  return { map, data };
};
const shift = (map: T.DataTexture, data: Float32Array, n: number) => {
  let last = map.version;
  return () => {
    if (map.version === last) return;
    data.copyWithin(n * 16, 0, n * 16);
    map.needsUpdate = true;
    last = map.version;
  };
};

export const makeTrail = (renderer: T.WebGLRenderer) => {
  const gl = renderer.getContext() as WebGL2RenderingContext, kept: Kept[] = [], done = new Set<T.Object3D>(), bones = new Map<T.Skeleton, { n: number }>(), extra: (() => void)[] = [], shapes = new Set<T.BufferGeometry>(), spots = new WeakMap<WebGLProgram, Spots>(), m = new T.Matrix4();
  const find = (p: WebGLProgram) => {
    let s = spots.get(p);
    if (!s) spots.set(p, (s = { model: gl.getUniformLocation(p, "trailModel"), seen: gl.getUniformLocation(p, "trailSeen"), base: gl.getUniformLocation(p, "trailBase"), size: gl.getUniformLocation(p, "trailSize") }));
    return s;
  };
  const tell = (material: T.Material, k: Kept | null) => {
    const p = (renderer.properties.get(material) as { currentProgram?: { program: WebGLProgram } }).currentProgram?.program;
    if (!p) return;
    const s = find(p);
    if (!s.base) return;
    const was = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram | null;
    if (was !== p) gl.useProgram(p);
    if (k) {
      const seen = motion.seen.value, tied = (k.mesh as T.SkinnedMesh).isSkinnedMesh && (k.mesh as T.SkinnedMesh).bindMode === T.AttachedBindMode;
      gl.uniformMatrix4fv(s.model, false, m.multiplyMatrices(seen, tied ? k.mesh.matrixWorld : k.was).elements);
      gl.uniformMatrix4fv(s.seen, false, seen.elements);
      if (s.size) gl.uniform2f(s.size, motion.size.value.x, motion.size.value.y);
    }
    gl.uniform2f(s.base, k ? k.base : 0, k ? 1 : 0);
    if (was !== p) gl.useProgram(was);
  };
  const add = (mesh: T.Mesh) => {
    const skins = [mesh.material].flat() as T.Material[];
    if (done.has(mesh) || !skins.length) return;
    done.add(mesh);
    if (!skins.every((s) => { const q = s as T.MeshStandardMaterial & T.MeshLambertMaterial & T.MeshBasicMaterial; return (q.isMeshStandardMaterial || q.isMeshLambertMaterial || q.isMeshBasicMaterial) && !s.transparent && !s.alphaToCoverage; })) return;
    let base = 0, keep: (() => void) | null = null;
    const batch = mesh as unknown as Batch, many = mesh as T.InstancedMesh, skin = mesh as T.SkinnedMesh;
    if (batch.isBatchedMesh) {
      const old = batch._matricesTexture, { map, data } = wide((base = batch.maxInstanceCount), old.image.data as Float32Array);
      batch._matricesTexture = map;
      old.dispose();
      keep = shift(map, data, base);
    } else if (many.isInstancedMesh) {
      if (Object.keys(mesh.geometry.attributes).length + 8 + (many.instanceColor ? 1 : 0) > 16) return;
      if (shapes.has(mesh.geometry)) {
        const from = mesh.geometry, g = new T.BufferGeometry();
        for (const [n, a] of Object.entries(from.attributes)) if (n !== "trailInstance") g.setAttribute(n, a);
        g.setIndex(from.index); g.groups = from.groups; g.drawRange = from.drawRange; g.boundingSphere = from.boundingSphere; g.boundingBox = from.boundingBox;
        mesh.geometry = g;
      }
      shapes.add(mesh.geometry);
      const from = many.instanceMatrix, to = new T.InstancedBufferAttribute(new Float32Array(from.array), 16).setUsage(T.DynamicDrawUsage);
      mesh.geometry.setAttribute("trailInstance", to);
      let last = -1;
      keep = () => { if (from.version === last) return; last = from.version; (to.array as Float32Array).set(from.array); to.needsUpdate = true; };
    } else if (skin.isSkinnedMesh) {
      const s = skin.skeleton;
      let own = bones.get(s);
      if (!own) {
        const n = s.bones.length, { map, data } = wide(n, s.boneMatrices as Float32Array);
        s.boneTexture?.dispose();
        s.boneMatrices = data;
        s.boneTexture = map;
        bones.set(s, (own = { n }));
        extra.push(() => data.copyWithin(n * 16, 0, n * 16));
      }
      base = own.n;
    }
    const k: Kept = { mesh, was: mesh.matrixWorld.clone(), base, keep }, before = mesh.onBeforeRender, after = mesh.onAfterRender;
    for (const s of skins) if (!s.defines || !("TRAIL" in s.defines)) { s.defines = { ...s.defines, TRAIL: "" }; s.needsUpdate = true; }
    mesh.onBeforeRender = function (this: T.Mesh, ...a) { before.apply(this, a); tell(a[4], k); };
    mesh.onAfterRender = function (this: T.Mesh, ...a) { after.apply(this, a); tell(a[4], null); };
    kept.push(k);
  };
  return {
    watch(root: T.Object3D) {
      if (!motion.on.value) return;
      teach();
      const walk = (o: T.Object3D, moves: boolean) => { const on = moves || Boolean(o.userData.moves); if (on && (o as T.Mesh).isMesh) add(o as T.Mesh); for (const c of o.children) walk(c, on); };
      walk(root, false);
    },
    keep() { for (const k of kept) { k.was.copy(k.mesh.matrixWorld); k.keep?.(); } for (const f of extra) f(); },
    get count() { return kept.length; },
  };
};
