import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { parkFinish, windowLight } from "./surfaces";

type Pack = "bay" | "coast" | "streets" | "pier" | "transit" | "grove" | "exhibits" | "rollingstock" | "tomorrowland";
type Site = { name: string; parent: T.Group; fallback?: T.Group; placements?: T.Matrix4[] };

// Place the lightweight fallback immediately. Keep transforms, animations and
// collision volumes on the site so they don't depend on download timing.
export class Scenery {
  private finish?: T.MeshStandardMaterial;
  private lit: (T.MeshLambertMaterial | T.MeshStandardMaterial)[] = [];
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
  constructor(private horizon: T.Texture) {}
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

  grove(parent: T.Group, fallback: T.Group, placements: Map<string, T.Matrix4[]>) {
    parent.add(fallback);
    placements.forEach((matrices, name) => {
      this.register("grove", { name, parent, fallback, placements: matrices });
    });
  }

  private register(pack: Pack, site: Site) {
    const models = this.templates.get(pack);
    if (models) this.install(models, site);
    else {
      if (!this.pending.has(pack)) this.pending.set(pack, []);
      this.pending.get(pack)!.push(site);
    }
  }

  private install(models: T.Group, { name, parent, fallback, placements }: Site) {
    const model = models.getObjectByName(name);
    if (!model) return;
    if (placements) {
      // Keep the quantization transform exported by gltfpack. All trees
      // of a species share a draw call, as do all rocks of a given type.
      model.updateWorldMatrix(true, true);
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        const batch = new T.InstancedMesh(o.geometry, o.material, placements.length);
        placements.forEach((m, i) => batch.setMatrixAt(i, m.clone().multiply(o.matrixWorld)));
        batch.castShadow = batch.receiveShadow = true;
        batch.name = name;
        parent.add(batch);
      });
    } else parent.add(model.clone());
    if (fallback) fallback.visible = false;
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
    this.finish?.roughnessMap?.dispose();
    for (const paint of this.lit) paint.emissiveMap?.dispose();
    this.lit.length = 0;
    this.pending.clear();
    // Scene cleanup deduplicates the buffers shared by templates and clones.
    return Array.from(this.templates.values());
  }
}
