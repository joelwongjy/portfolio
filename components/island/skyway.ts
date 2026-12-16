import * as T from "three";
import { autopia } from "./anaheim";
import { Obstacle } from "./map";
import { mover } from "./peopleMover";
import { Scenery } from "./scenery";
import { Batch, ivory, metal, ink } from "./shapes";
import { visitor } from "./visitors";

import { cable, dock, radius, skyLine, summit } from "./skyLine";
export function skyway(b: Batch, models: Scenery, obstacles: Obstacle[]) {
  const fallback = new Batch(b.kit);
  // Leave the cable corridor clear while the mountain mesh streams in.
  for (const s of [-1, 1]) {
    fallback.add(b.kit.rock, "#8c7c71", s * 5.8, 11, -s * 9, 12, 27, 10);
    fallback.add(b.kit.rock, "#e0e6e8", s * 5.8, 23, -s * 9, 11, 9, 10);
  }
  fallback.add(b.kit.rock, "#f4f1e9", 0, 30, 0, 19, 16, 16);
  const peak = models.site("tomorrowland", "AlpinePeak", fallback.finish());
  peak.position.set(summit.x, 0, summit.z);
  b.group.add(peak);
  for (let i = -5; i <= 5; i++)
    obstacles.push({ x: summit.x, z: summit.z + 4 * i, w: Math.sqrt(1 - (i / 5.5) ** 2) * 25, d: 2.05 });
  const cableMesh = new T.Mesh(
    new T.TubeGeometry(skyLine, 306, 0.042, 6, true),
    new T.MeshLambertMaterial({ color: ink })
  );
  cableMesh.updateMatrix();
  cableMesh.matrixAutoUpdate = false;
  b.group.add(cableMesh);
  const tower = cable(96, 0, 20.79);
  for (const s of [-1, 1]) {
    const foot = cable(96, s * 1.45, 0);
    b.beam("#41786d", foot.toArray(), [tower.x, 19.98, tower.z], 0.42);
    const top = cable(96, s * 2.53, 20.56);
    b.beam(metal, [tower.x, 20.56, tower.z], top.toArray(), 0.254);
    b.beam("#3f685d", [tower.x, 17.6, tower.z], top.toArray(), 0.22);
    const axle = cable(96, s * radius, 20.55);
    b.ball(ink, axle.x, axle.y, axle.z, 0.47, 0.47, 0.49);
  }
  obstacles.push({ x: tower.x, z: tower.z, w: 1.14, d: 1.52 });
  const angle = Math.atan2(dock.x - summit.x, dock.z - summit.z);
  b.box("#528eb0", dock.x, 1.64, dock.z, 6.71, 3.28, 5.53, angle);
  b.box(ivory, dock.x, 3.34, dock.z, 6.86, 0.18, 5.76, angle);
  obstacles.push({ ...dock, w: 4.03, d: 3.87, overhang: 0.25 });
  const pulley = new Batch(b.kit, false);
  pulley.add(new T.TorusGeometry(radius - 0.045, 0.064, 8, 56), ink, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2);
  pulley.add(new T.TorusGeometry(radius - 0.071, 0.052, 8, 56), metal, 0, -0.09, 0, 1, 1, 1, 0, Math.PI / 2);
  pulley.cylinder("#148486", 0, 0.019, 0, 0.89, 0.26);
  pulley.cylinder(ivory, 0, 0.151, 0, 0.55, 0.037);
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5;
    pulley.box(metal, 0.98 * Math.sin(a), -0.037, 0.98 * Math.cos(a), 0.12, 0.136, 1.52, a);
  }
  const wheel = pulley.finish();
  wheel.position.set(dock.x, 6.44, dock.z);
  b.group.add(wheel);
  b.cylinder(metal, dock.x, 4.86, dock.z, 0.39, 3.04);
  const carCount = 14;
  // Instance the 4 gondola colors and all gondola passengers into shared batches
  // instead of 14 separate bucket clones and 14 separate passenger batches.
  const bucketSlots: { mesh: T.InstancedMesh; local: T.Matrix4; indices: number[] }[] = [];
  const fallbackGroup = new T.Group();
  const bucketPalette = ["#ca3f35", "#f6b438", "#378d73", "#3388d2"];
  const fallbackSlots: { batches: { mesh: T.InstancedMesh; copies: T.InstancedMesh }[]; indices: number[] }[] = [];
  for (let c = 0; c < 4; c++) {
    const indices: number[] = [];
    for (let i = c; i < carCount; i += 4) indices.push(i);
    const fb = new Batch(b.kit, false);
    fb.round(bucketPalette[c], 0, 0.52, 0, 1.94, 0.98, 1.57, 0.21);
    fb.round(ivory, 0, 2, 0, 2.08, 0.135, 1.77, 0.068);
    for (const s of [-1, 1]) fb.cylinder(metal, 0.86 * s, 1.5, 0, 0.056, 0.94);
    fb.cylinder(ink, 0, 2.52, 0, 0.077, 1);
    const src = fb.finish();
    const batches = src.children.map((o) => {
      const mesh = o as T.InstancedMesh;
      const copies = new T.InstancedMesh(mesh.geometry, mesh.material, indices.length * mesh.count);
      const col = new T.Color();
      for (let j = 0; j < indices.length; j++)
        for (let m = 0; m < mesh.count; m++) {
          if (mesh.instanceColor) {
            mesh.getColorAt(m, col);
            copies.setColorAt(j * mesh.count + m, col);
          }
        }
      copies.frustumCulled = false;
      fallbackGroup.add(copies);
      return { mesh, copies };
    });
    const slot = { batches, indices };
    fallbackSlots.push(slot);
    models.template("tomorrowland", "Bucket" + c, (model) => {
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        const inst = new T.InstancedMesh(o.geometry, o.material, indices.length);
        inst.castShadow = inst.receiveShadow = true;
        inst.frustumCulled = false;
        b.group.add(inst);
        bucketSlots.push({ mesh: inst, local: o.matrixWorld.clone(), indices });
      });
      for (const { mesh, copies } of slot.batches) {
        copies.visible = false;
        fallbackGroup.remove(copies);
        copies.dispose();
        mesh.dispose();
      }
      slot.batches.length = 0;
    });
  }
  b.group.add(fallbackGroup);
  // Build shared instanced meshes for all gondola riders across the 14 cars.
  type RiderPart = { carIndex: number; local: T.Matrix4; color?: T.Color };
  const riderGroups = new Map<string, { shape: T.BufferGeometry; material: T.Material; parts: RiderPart[] }>();
  const tmpM = new T.Matrix4();
  for (let i = 0; i < carCount; i++) {
    const people = new Batch(b.kit, false);
    if (i % 4 !== 2) visitor(people, 0.28, 0.76, 0.33, Math.PI, i, true);
    if (i % 3 === 0) visitor(people, -0.29, 0.76, 0.34, Math.PI - 0.24, i + 3, true);
    const pg = people.finish();
    for (const child of pg.children) {
      if (!(child instanceof T.InstancedMesh)) continue;
      const key = child.geometry.id + "-" + (child.material as T.Material).id;
      let entry = riderGroups.get(key);
      if (!entry) {
        entry = { shape: child.geometry, material: child.material as T.Material, parts: [] };
        riderGroups.set(key, entry);
      }
      for (let m = 0; m < child.count; m++) {
        child.getMatrixAt(m, tmpM);
        const col = child.instanceColor ? new T.Color() : undefined;
        if (col) child.getColorAt(m, col);
        entry.parts.push({ carIndex: i, local: tmpM.clone(), color: col });
      }
      child.dispose();
    }
  }
  const riderBatches = Array.from(riderGroups.values(), ({ shape, material, parts }) => {
    const mesh = new T.InstancedMesh(shape, material, parts.length);
    for (let i = 0; i < parts.length; i++) if (parts[i].color) mesh.setColorAt(i, parts[i].color!);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    b.group.add(mesh);
    return { mesh, parts };
  });
  const carMatrices = Array.from({ length: carCount }, () => new T.Matrix4());
  const carObj = new T.Object3D();
  const lap = skyLine.getLength();
  const comb = new T.Matrix4();
  const pt = new T.Vector3(),
    tan = new T.Vector3();
  return (time: number) => {
    wheel.rotation.y = (-time * 2.72) / radius;
    for (let i = 0; i < carCount; i++) {
      const t = ((time * 2.72) / lap + i / carCount) % 1;
      skyLine.getPointAt(t, pt);
      skyLine.getTangentAt(t, tan);
      carObj.position.set(pt.x, pt.y - 3, pt.z);
      carObj.rotation.set(0, Math.atan2(tan.x, tan.z), 0.019 * Math.sin(i + time * 1.625));
      carObj.updateMatrix();
      carMatrices[i].copy(carObj.matrix);
    }
    for (const slot of bucketSlots) {
      for (let j = 0; j < slot.indices.length; j++) {
        comb.multiplyMatrices(carMatrices[slot.indices[j]], slot.local);
        slot.mesh.setMatrixAt(j, comb);
      }
      slot.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const slot of fallbackSlots) {
      for (const { mesh, copies } of slot.batches) {
        for (let j = 0; j < slot.indices.length; j++) {
          const cm = carMatrices[slot.indices[j]];
          for (let m = 0; m < mesh.count; m++) {
            mesh.getMatrixAt(m, comb);
            copies.setMatrixAt(j * mesh.count + m, comb.premultiply(cm));
          }
        }
        copies.instanceMatrix.needsUpdate = true;
      }
    }
    for (const { mesh, parts } of riderBatches) {
      for (let i = 0; i < parts.length; i++) {
        comb.multiplyMatrices(carMatrices[parts[i].carIndex], parts[i].local);
        mesh.setMatrixAt(i, comb);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

// Keep the walkway on the outside of each bend, as seen in the ride
// footage. Stop it before the station and leave the parallel lanes open.
export function catwalks(b: Batch) {
  for (const [start, end, side] of [
    [440, 505, -1],
    [610, 755, -1],
    [755, 852, 1],
    [852, 956, -1],
    [956, 1063, 1],
    [1063, 1203, 1],
    [1295, 1315, -1],
    [1396, 1421, -1],
  ]) {
    const n = Math.ceil((end - start) / 2.54);
    const anchor = (i: number, offset: number, h: number) => {
      const t = (start + ((end - start) * i) / n) / mover.getLength(),
        v = mover.getTangentAt(t),
        p = mover.getPointAt(t);
      return [p.x + v.z * offset * side, p.y + h, p.z - v.x * offset * side];
    };
    for (let i = 0; i < n; i++) {
      const a = anchor(i, 1.07, -0.15),
        c = anchor(i + 1, 1.07, -0.15);
      b.box(
        "#798b8b",
        (a[0] + c[0]) / 2,
        (a[1] + c[1]) / 2,
        (a[2] + c[2]) / 2,
        0.73,
        0.14,
        Math.hypot(c[0] - a[0], c[2] - a[2]) + 0.16,
        Math.atan2(c[0] - a[0], c[2] - a[2]),
        -Math.atan2(c[1] - a[1], Math.hypot(c[0] - a[0], c[2] - a[2]))
      );
      for (const h of [0.47, 1.02]) b.beam(ivory, anchor(i, 1.38, h), anchor(i + 1, 1.38, h), 0.053);
      b.beam(ivory, anchor(i, 1.38, -0.2), anchor(i, 1.38, 1.02), 0.072);
    }
    b.beam(ivory, anchor(n, 1.38, -0.2), anchor(n, 1.38, 1.02), 0.072);
  }
}

// Small, instanced traffic on the guided course, seen from above.
// Hide it while the player drives Autopia so a stopped car can't be hit.
export function traffic(b: Batch) {
  const shape = new Batch(b.kit, false);
  shape.round("#ffffff", 0, 0.394, 0, 1.38, 0.45, 2.4, 0.18);
  for (const s of [-1, 1]) {
    shape.round("#ffffff", s * 0.601, 0.6, 0, 0.18, 0.27, 2.17, 0.079);
    shape.box(ink, s * 0.616, 0.23, 0.74, 0.21, 0.41, 0.5);
    shape.box(ink, s * 0.616, 0.23, -0.74, 0.21, 0.41, 0.5);
  }
  shape.box(ink, 0, 0.637, 0, 0.94, 0.086, 1.06);
  shape.box(ivory, 0, 0.797, 0.61, 1.02, 0.393, 0.19);
  visitor(shape, 0, 0.64, 0.22, Math.PI, 4, true);
  const source = shape.finish(),
    count = 28;
  const batches = source.children.map((o) => {
    const mesh = o as T.InstancedMesh;
    const copies = new T.InstancedMesh(mesh.geometry, mesh.material, count * mesh.count);
    const color = new T.Color();
    for (let j = 0; j < count; j++)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getColorAt(i, color);
        if (color.getHex() === 0xffffff) color.set(["#f5b22d", "#da3b3f", "#4e9ace", "#43b884", "#ec743c"][j % 5]);
        copies.setColorAt(j * mesh.count + i, color);
      }
    copies.frustumCulled = false;
    b.group.add(copies);
    return { mesh, copies };
  });
  const m = new T.Matrix4(),
    local = new T.Matrix4();
  return (time: number, visible: boolean) => {
    for (const { copies } of batches) copies.visible = visible;
    if (!visible) return;
    for (let j = 0; j < count; j++) {
      const t = ((time * 4.15) / autopia.getLength() + (j + 0.32 * Math.sin(j * 2.27)) / count) % 1;
      const p = autopia.getPointAt(t),
        v = autopia.getTangentAt(t);
      m.makeRotationY(Math.atan2(-v.x, -v.z)).setPosition(p.x, 0.128, p.z);
      for (const { mesh, copies } of batches)
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, local);
          copies.setMatrixAt(j * mesh.count + i, local.premultiply(m));
        }
    }
    for (const { copies } of batches) copies.instanceMatrix.needsUpdate = true;
  };
}

// Motor Boat Cruise occupies the bend between the two elevated lines.
// Reserve the water before planting so the boats never pass through trees.
export const basin = { x: 441, z: -138, rx: 13, rz: 24 };
export function motorBoats(b: Batch, obstacles: Obstacle[]) {
  const { x, z, rx, rz } = basin;
  for (let i = -5; i <= 5; i++)
    obstacles.push({ x, z: z + (i * rz) / 5.4, w: rx * Math.sqrt(1 - (i / 5.6) ** 2) + 0.6, d: 2.34 });
  b.add(b.kit.disc, "#438e97", x, 0.06, z, rx * 2, 0.19, rz * 2);
  b.add(b.kit.disc, "#40937d", x, 0.1, z, rx * 0.82, 0.19, rz * 1.15);
  b.add(b.kit.disc, "#699546", x, 0.18, z, rx * 0.74, 0.39, rz * 0.84);
  for (let j = 0; j < 85; j++) {
    const a = (j * Math.PI * 2) / 85;
    b.add(
      b.kit.rock,
      j % 3 ? "#887869" : "#6e8750",
      x + rx * Math.cos(a),
      0.19,
      z + rz * Math.sin(a),
      1.98,
      0.59 + 0.27 * Math.cos(a * 17),
      1.92,
      j
    );
  }
  for (let j = -2; j <= 2; j++) {
    b.add(b.kit.rock, "#448045", x + 1.82 * Math.cos(j * 4), 0.8, z + 4.45 * j, 4.3, 2.5, 5.9, j);
  }
  const path = new T.CatmullRomCurve3(
    Array.from({ length: 32 }, (_, i) => {
      const a = (i * Math.PI) / 16;
      return new T.Vector3(x + 9.22 * Math.cos(a), 0.177, z + 17.34 * Math.sin(a));
    }),
    true
  );
  const boats = Array.from({ length: 6 }, (_, i) => {
    const boat = new Batch(b.kit, false);
    const color = ["#fdc352", "#438bd1", "#ba4549"][i % 3];
    boat.round(ivory, 0, 0.21, 0, 1.61, 0.53, 3.55, 0.25);
    boat.round(color, 0, 0.443, 0, 1.633, 0.21, 3.57, 0.1);
    boat.round("#433639", 0, 0.56, -0.11, 1.26, 0.157, 2.33, 0.07);
    boat.box(ivory, 0, 0.731, -0.75, 1.25, 0.38, 0.21);
    visitor(boat, 0, 0.63, -0.49, 0, 2 * i, true);
    for (let j = 0; j < 8; j++) boat.ball("#a7dbdb", 0.68 * Math.sin(j * 8), 0, -1.77 - j * 0.13, 0.39, 0.045, 0.42);
    const group = boat.finish();
    b.group.add(group);
    return group;
  });
  const boatPos = new T.Vector3(),
    boatLook = new T.Vector3();
  return (seconds: number) =>
    boats.forEach((boat, i) => {
      const t = (seconds / 52 + i / boats.length) % 1;
      path.getPointAt(t, boatPos);
      path.getPointAt((t + 0.006) % 1, boatLook);
      boat.position.copy(boatPos);
      boat.lookAt(boatLook);
    });
}
