import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { parkFinish } from "./surfaces";

type Pack = "bay" | "coast" | "streets" | "pier" | "transit" | "grove" | "exhibits" | "rollingstock" | "tomorrowland";
type Site = { name: string; parent: T.Group; fallback?: T.Group; placements?: T.Matrix4[] };

// Place the lightweight fallback immediately. Keep transforms, animations and
// collision volumes on the site so they don't depend on download timing.
export class Scenery {
  private finish?: T.MeshStandardMaterial;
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
        const paint = new T.MeshLambertMaterial({ vertexColors: true });
        scene.traverse((o) => {
          if (!(o instanceof T.Mesh)) return;
          o.material.dispose();
          if (this.disposed) o.geometry.dispose();
          else {
            o.castShadow = o.receiveShadow = true;
            o.material = o.geometry.hasAttribute("uv1") ? (this.finish ??= parkFinish(this.horizon)) : paint;
          }
        });
        if (this.disposed) {
          paint.dispose();
          return;
        }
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
    this.pending.clear();
    // Scene cleanup deduplicates the buffers shared by templates and clones.
    return Array.from(this.templates.values());
  }
}
