import * as T from "three";
import { Obstacle } from "./map";
import { Batch, ink, ivory, Palette, texture, wood } from "./shapes";

// The drying line is the album. Three reusable canvases keep memory bounded,
// including after long sessions. Only the WebGL canvas is exposed to film.
export function filmLine(scene: T.Scene, k: Palette, obstacles: Obstacle[]) {
  const b = new Batch(k);
  // Share the latest exposure with the leather case. Its right strap
  // holds one corner of the print against the lid.
  const keepsake = new T.Mesh(k.plane, new T.MeshBasicMaterial());
  keepsake.name = "Travel photo";
  keepsake.visible = false;
  keepsake.position.set(0, 1.802, 1.855);
  keepsake.rotation.set(-Math.PI / 2, 0, -0.107);
  const z = 52.28;
  const sag = (t: number) => 3.09 - 0.23 * Math.sin(Math.PI * t);
  for (const x of [235, 242]) {
    b.cylinder(ink, x, 1.56, z, 0.115, 3.12);
    b.ball(ivory, x, 3.15, z, 0.178);
    b.cylinder(ink, x, 0.113, z, 0.77, 0.196);
    b.cylinder(ivory, x, 2.957, z, 0.127, 0.157);
  }
  for (let j = 0; j < 12; j++)
    b.beam(ink, [235 + (7 * j) / 12, sag(j / 12), z], [235 + (7 * (j + 1)) / 12, sag((j + 1) / 12), z], 0.028);
  obstacles.push({ x: 238.5, z, w: 3.83, d: 0.37 });
  const slots = [0, 1, 2].map((i) => {
    const x = 238.5 + (1 - i) * 2.19;
    const y = sag((x - 235) / 7);
    for (const side of [-1, 1]) {
      b.box(wood, x + side * 0.32, y - 0.018, z - 0.062, 0.077, 0.269, 0.096, 0, 0.16, 0.12 * side);
      b.box(ink, x + side * 0.32, y - 0.053, z - 0.116, 0.082, 0.029, 0.012);
    }
    const map = texture(2, 2, () => {});
    const photo = new T.Mesh(k.plane, new T.MeshBasicMaterial({ map, side: T.DoubleSide }));
    photo.name = "Film print " + (i + 1);
    const clip = new T.Group();
    clip.position.set(x, y, z - 0.025);
    clip.add(photo);
    photo.rotation.y = Math.PI;
    photo.visible = false;
    scene.add(clip);
    return photo;
  });
  scene.add(b.finish());
  let next = 0;
  return {
    keepsake,
    sway(t: number) {
      slots.forEach((photo, i) => {
        if (photo.visible)
          photo.parent!.rotation.x = 0.047 * Math.sin(t * 2.7 + i * 0.57) + 0.035 * Math.sin(t * 4.9 + i * 0.8);
      });
    },
    expose(canvas: HTMLCanvasElement) {
      const photo = slots[next++ % slots.length],
        map = photo.material.map!;
      const paper = map.image as HTMLCanvasElement;
      const scale = Math.min(780 / canvas.width, 720 / canvas.height);
      const width = Math.round(canvas.width * scale),
        h = Math.round(canvas.height * scale);
      // WebGL textures can't change dimensions once uploaded. Reuse a
      // square sheet and crop its UVs to the exposed paper.
      paper.width = paper.height = 864;
      const c = paper.getContext("2d")!;
      c.fillStyle = "#fff9e7";
      c.fillRect(0, 0, 864, 864);
      c.drawImage(canvas, 20, 20, width, h);
      const w = width + 40,
        height = h + 76;
      map.repeat.set(w / 864, height / 864);
      map.offset.set(0, 1 - height / 864);
      map.needsUpdate = true;
      const size = 1.94 / Math.max(w, height);
      photo.scale.set(size * w, size * height, 1);
      photo.position.y = -(size * height) / 2 + 0.038;
      const ratio = 0.48 / Math.max(w, height);
      keepsake.scale.set(w * ratio, height * ratio, 1);
      keepsake.position.x = 0.407 - keepsake.scale.x / 2;
      keepsake.material.map = map;
      keepsake.material.needsUpdate = true;
      keepsake.visible = true;
      photo.visible = true;
      // Show the same exposure in the finder for a moment. Nothing leaves
      // the tab and no source photos are overwritten.
      const thumb = document.createElement("canvas");
      thumb.width = Math.round(w / 3);
      thumb.height = Math.round(height / 3);
      thumb.getContext("2d")!.drawImage(paper, 0, 0, w, height, 0, 0, thumb.width, thumb.height);
      return thumb.toDataURL("image/jpeg", 0.86);
    },
  };
}
