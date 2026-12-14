import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { bayLots } from "./neighborhoods";

export function loadBay(scene: T.Scene, fallback: T.Group) {
  let disposed = false;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader
    .loadAsync("/models/bay.glb")
    .then(({ scene: block }) => {
      const lots = bayLots();
      const models = lots.map(({ name }) => block.getObjectByName(name));
      if (disposed || models.some((model) => !model)) {
        block.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.geometry.dispose();
            o.material.dispose();
          }
        });
        return;
      }
      const paint = new T.MeshLambertMaterial({ vertexColors: true });
      block.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.castShadow = o.receiveShadow = true;
          o.material.dispose();
          o.material = paint;
        }
      });
      lots.forEach(({ x, y, z, yaw }, i) => {
        const model = models[i]!;
        model.position.set(x, y, z);
        model.rotation.y = yaw;
      });
      scene.add(block);
      fallback.visible = false;
    })
    .catch((error) => {
      if (!disposed) console.warn("Using the built-in waterfront buildings", error);
    });
  return () => {
    disposed = true;
  };
}
