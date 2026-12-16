import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import type { Palette } from "./shapes";
import { parkFinish, windowLight } from "./surfaces";

type Pack = "bay" | "coast" | "streets" | "pier" | "transit" | "grove" | "exhibits" | "rollingstock" | "tomorrowland";
type Site = {
  name: string;
  parent?: T.Group;
  fallback?: T.Group;
  placements?: T.Matrix4[];
  onReady?: (model: T.Object3D) => void;
};

// Place the lightweight fallback immediately. Keep transforms, animations and
// collision volumes on the site so they don't depend on download timing.
export class Scenery {
  private finish?: T.MeshStandardMaterial;
  private lit: (T.MeshLambertMaterial | T.MeshStandardMaterial)[] = [];
  private isShared: (r: unknown) => boolean;
  private horizon: T.Texture;
  light(night: number, indoors = 0) {
    const energy = T.MathUtils.smoothstep(night, 0.22, 0.92);
    const reflection = (0.48 - 0.31 * night) * (1 - indoors * 0.975);
    if (this.finish) this.finish.envMapIntensity = reflection;
    for (const paint of this.lit) {
      paint.emissiveIntensity = energy * 0.95;
      if (paint instanceof T.MeshStandardMaterial) paint.envMapIntensity = reflection;
    }
  }
  private material(pack: Pack, geo: T.BufferGeometry) {
    const detailed = geo.hasAttribute("uv1");
    const base = detailed
      ? (this.finish ??= parkFinish(this.horizon))
      : new T.MeshLambertMaterial({ vertexColors: true });
    if (
      !(pack === "pier" || pack === "streets" || pack === "bay" || pack === "coast") ||
      !geo.hasAttribute(detailed ? "uv2" : "uv")
    )
      return base;
    const paint = detailed ? base.clone() : base;
    paint.emissiveMap = windowLight(detailed ? 2 : 0);
    paint.emissive.set(0xffffff);
    paint.emissiveIntensity = 0;
    this.lit.push(paint);
    return paint;
  }
  constructor(kit: Palette | T.Texture) {
    if ("horizon" in kit) {
      this.horizon = kit.horizon;
      this.isShared = (r) => kit.isShared(r);
    } else {
      this.horizon = kit;
      this.isShared = () => true;
    }
  }
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private pending = new Map<Pack, Site[]>();
  private templates = new Map<Pack, T.Group>();
  private requested = new Set<Pack>();
  private disposed = false;

  site(pack: Pack, name: string, fallback?: T.Group, world?: T.Group) {
    const parent = new T.Group();
    // Older batches already contain world-space coordinates.
    if (world) world.add(parent);
    if (fallback && !fallback.parent) (world ?? parent).add(fallback);
    this.register(pack, { name, parent, fallback });
    return parent;
  }

  instances(pack: Pack, name: string, parent: T.Group, placements: T.Matrix4[], fallback?: T.Group) {
    if (fallback && !fallback.parent) parent.add(fallback);
    if (placements.length) this.register(pack, { name, parent, fallback, placements });
  }

  grove(parent: T.Group, fallback: T.Group, placements: Map<string, T.Matrix4[]>) {
    parent.add(fallback);
    placements.forEach((matrices, name) => {
      this.register("grove", { name, parent, fallback, placements: matrices });
    });
  }

  template(pack: Pack, name: string, onReady: (model: T.Object3D) => void) {
    this.register(pack, { name, onReady });
  }

  private register(pack: Pack, site: Site) {
    const models = this.templates.get(pack);
    if (models) this.install(models, site);
    else {
      if (!this.pending.has(pack)) this.pending.set(pack, []);
      this.pending.get(pack)!.push(site);
    }
  }

  private retireFallback(fallback: T.Group) {
    fallback.visible = false;
    if (!fallback.children.length) return;
    const disposable = new Set<{ dispose(): void }>();
    fallback.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
        if (o instanceof T.InstancedMesh) disposable.add(o);
        if (o.geometry && !this.isShared(o.geometry)) disposable.add(o.geometry);
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m || this.isShared(m)) continue;
          disposable.add(m);
          if (m.map && !this.isShared(m.map)) disposable.add(m.map);
        }
      }
    });
    fallback.clear();
    disposable.forEach((r) => r.dispose());
  }

  private install(models: T.Group, { name, parent, fallback, placements, onReady }: Site) {
    const model = models.getObjectByName(name);
    if (!model) return;
    if (onReady) {
      model.updateWorldMatrix(true, true);
      onReady(model);
      if (fallback) this.retireFallback(fallback);
      return;
    }
    if (!parent) return;
    if (placements) {
      // Keep the quantization transform exported by gltfpack. Partition large
      // high-triangle spans into spatial cells so frustum and shadow culling skip distant trees.
      model.updateWorldMatrix(true, true);
      const cell = 64;
      let minX = Infinity,
        maxX = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;
      for (let i = 0; i < placements.length; i++) {
        const e = placements[i].elements;
        if (e[12] < minX) minX = e[12];
        if (e[12] > maxX) maxX = e[12];
        if (e[14] < minZ) minZ = e[14];
        if (e[14] > maxZ) maxZ = e[14];
      }
      const wideSpan = placements.length > 24 && (maxX - minX > 72 || maxZ - minZ > 72);
      let chunkedGroups: T.Matrix4[][] | undefined;
      const combined = new T.Matrix4();
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        const g = o.geometry;
        const baseTris = g.index ? g.index.count / 3 : (g.attributes.position?.count ?? 0) / 3;
        let groups: T.Matrix4[][];
        if (wideSpan && baseTris * placements.length >= 24000) {
          if (!chunkedGroups) {
            const cells = new Map<string, T.Matrix4[]>();
            for (let i = 0; i < placements.length; i++) {
              const m = placements[i];
              const key = Math.floor(m.elements[12] / cell) + "," + Math.floor(m.elements[14] / cell);
              let list = cells.get(key);
              if (!list) {
                list = [];
                cells.set(key, list);
              }
              list.push(m);
            }
            chunkedGroups = Array.from(cells.values());
          }
          groups = chunkedGroups;
        } else {
          groups = [placements];
        }
        for (const list of groups) {
          const batch = new T.InstancedMesh(o.geometry, o.material, list.length);
          for (let i = 0; i < list.length; i++) {
            combined.multiplyMatrices(list[i], o.matrixWorld);
            batch.setMatrixAt(i, combined);
          }
          batch.computeBoundingSphere();
          batch.castShadow = batch.receiveShadow = true;
          batch.name = name;
          batch.updateMatrix();
          batch.matrixAutoUpdate = false;
          parent.add(batch);
        }
      });
    } else {
      const clone = model.clone();
      clone.traverse((o) => {
        o.updateMatrix();
        o.matrixAutoUpdate = false;
      });
      parent.add(clone);
    }
    if (fallback) this.retireFallback(fallback);
  }

  private load(pack: Pack) {
    if (this.requested.has(pack)) return;
    this.requested.add(pack);
    this.loader
      .loadAsync("/models/" + pack + ".glb")
      .then(({ scene }) => {
        let paint: T.MeshLambertMaterial | T.MeshStandardMaterial | undefined;
        scene.traverse((o) => {
          if (!(o instanceof T.Mesh)) return;
          o.material.dispose();
          if (this.disposed) o.geometry.dispose();
          else {
            o.castShadow = o.receiveShadow = true;
            o.material = paint ??= this.material(pack, o.geometry);
          }
        });
        if (this.disposed) return;
        this.templates.set(pack, scene);
        this.pending.get(pack)?.forEach((site) => this.install(scene, site));
        this.pending.delete(pack);
      })
      .catch((error) => {
        if (!this.disposed) console.warn("Using built-in scenery for " + pack, error);
      });
  }

  update(x: number, z: number, riding: boolean) {
    this.load("coast");
    this.load("exhibits");
    this.load("grove");
    this.load("streets");
    if (z > 15 && x < 155) this.load("bay");
    if (riding || x > 75) this.load("pier");
    if (riding || x > 110) {
      this.load("transit");
      this.load("rollingstock");
      this.load("tomorrowland");
    }
  }

  dispose() {
    this.disposed = true;
    this.finish?.map?.dispose();
    this.finish?.roughnessMap?.dispose();
    for (const paint of this.lit) paint.emissiveMap?.dispose();
    this.lit.length = 0;
    this.pending.clear();
    // Scene cleanup deduplicates the buffers shared by templates and clones.
    return Array.from(this.templates.values());
  }
}
