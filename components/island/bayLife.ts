import * as T from "three";

import { distance, Point, randomSequence } from "./map";
import { bayRail } from "./neighborhoods";
import { Batch, Palette } from "./shapes";

const sea = -1.09;
const slate = "#376282";

// Cross sections from the tail stock to the rostrum. The pale belly
// sweeps up towards the jaw, leaving the back and dorsal fin dark.
function dolphin(k: Palette) {
  const sections = [
    [-1.41, -0.143, 0.072, 0.077],
    [-1, -0.1, 0.124, 0.157],
    [-0.55, -0.021, 0.242, 0.243],
    [-0.17, 0, 0.323, 0.313],
    [0.34, 0, 0.362, 0.338],
    [0.68, 0.014, 0.331, 0.315],
    [0.92, 0.038, 0.26, 0.246],
    [1.06, 0.015, 0.189, 0.186],
    [1.14, -0.053, 0.122, 0.101],
    [1.453, -0.063, 0.068, 0.065],
    [1.49, -0.064, 0.012, 0.012],
  ];
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const n = 16;
  sections.forEach(([x, y, w, h], i) => {
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * Math.PI) / n;
      const u = Math.cos(a);
      positions.push(x, y + u * h, w * Math.sin(a));
      new T.Color(u < -0.38 ? "#e2eeed" : u < 0.4 ? "#759cb0" : slate).toArray(colors, colors.length);
      if (!i) continue;
      const a0 = (i - 1) * n + j,
        b0 = (i - 1) * n + ((j + 1) % n);
      indices.push(a0, b0, a0 + n, b0, b0 + n, a0 + n);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const b = new Batch(k, false);
  b.group.add(new T.Mesh(geometry, new T.MeshPhongMaterial({ vertexColors: true, shininess: 44, side: T.DoubleSide })));
  const fin = new T.Shape();
  fin.moveTo(0.22, 0);
  fin.quadraticCurveTo(0.11, 0.39, -0.3, 0.494);
  fin.quadraticCurveTo(-0.12, 0.22, -0.37, 0);
  fin.closePath();
  const blade = new T.ExtrudeGeometry(fin, {
    depth: 0.042,
    bevelSize: 0.017,
    bevelThickness: 0.012,
    bevelSegments: 2,
    curveSegments: 7,
  });
  b.add(blade, slate, -0.09, 0.23, -0.021);
  const tail = new Batch(k, false);
  for (const s of [-1, 1]) {
    b.ball("#162635", 0.932, 0.01, 0.241 * s, 0.072);
    b.ball("#ffffff", 0.946, 0.024, 0.267 * s, 0.022);
    b.add(blade, slate, 0.48, -0.112, 0.273 * s, 0.75, 1.04, 0.95, 0, s * 2.26, 0.29);
    tail.ball(slate, -0.11, 0, 0.286 * s, 0.407, 0.093, 0.687);
    tail.add(blade, slate, -0.15, 0, 0.308 * s, 0.44, 0.85, 0.76, 0, (s * Math.PI) / 2);
  }
  tail.group.position.set(-1.38, -0.142, 0);
  b.group.add(tail.finish());
  return { body: b.finish(), tail: tail.group };
}

// Position and attitude share one ballistic arc. Before takeoff and after
// entry the opaque water hides the submerged part of the body.
export function breach(t: number, peak: number, direction: number) {
  const speed = 6.36;
  return { x: direction * speed * t, y: sea + peak - 4.905 * t * t, pitch: Math.atan2(-9.81 * t, speed) };
}
export function bayLife(scene: T.Scene, k: Palette) {
  const pod = new T.Group();
  pod.name = "Bay dolphins";
  scene.add(pod);
  const random = randomSequence(853);
  const foam = new T.MeshBasicMaterial({
    color: "#e3ffff",
    transparent: true,
    opacity: 0.79,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const ring = new T.RingGeometry(0.89, 1, 36).rotateX(-Math.PI / 2);
  const spray = new T.InstancedMesh(k.ball, foam, 6 * 22);
  spray.frustumCulled = false;
  const drop = new T.Object3D();
  pod.add(spray);
  const group = [0, 1, 2].map((i) => {
    const { body, tail } = dolphin(k);
    body.name = "Dolphin " + i;
    body.scale.setScalar(i === 2 ? 0.77 : 1.075);
    pod.add(body);
    const splashes = [-1, 1].map((side) => {
      const ripple = new T.Mesh(ring, foam);
      pod.add(ripple);
      const droplets = Array.from({ length: 22 }, () => ({
        a: random() * Math.PI * 2,
        v: 0.42 + 2.1 * random(),
        rise: 1.57 + 2.7 * random(),
      }));
      return { side, ripple, droplets };
    });
    return { body, tail, splashes };
  });
  let start = -50,
    direction = 1,
    next = 0,
    high = false,
    returning = false;
  pod.visible = false;
  function pass(t: number, called: boolean) {
    start = t;
    next = t + 24;
    high = called;
    direction = -direction;
  }
  return {
    call(t: number, p: Point) {
      if (distance(p, bayRail) > 8 || returning || (high && t - start < 5.6)) return false;
      if (t - start < 5.6) returning = true;
      else pass(t, true);
      return true;
    },
    update(t: number, p: Point) {
      const near = distance(p, bayRail);
      if (returning && t - start >= 5.6) {
        returning = false;
        if (near < 12) pass(t, true);
      }
      if (near < 6 && t >= next) pass(t, false);
      const age = t - start;
      pod.visible = age < 5.6 && near < 55;
      if (!pod.visible) return;
      let count = 0;
      group.forEach(({ body, tail, splashes }, i) => {
        const u = age - 1.46 - i * 0.99,
          peak = (high ? 2.77 : 1.74) - i * 0.216;
        const pos = breach(u, peak, direction);
        const x = bayRail.x + direction * (i - 1) * 2.55,
          z = bayRail.z + (high ? 10.5 : 14.3) + i * 2.43;
        body.visible = pos.y > sea - 2;
        body.position.set(x + pos.x, pos.y, z);
        body.rotation.set(0, direction < 0 ? Math.PI : 0, pos.pitch, "YXZ");
        tail.rotation.z = 0.28 * Math.sin(u * 7);
        for (const { side, ripple, droplets } of splashes) {
          const crossing = side * Math.sqrt(peak / 4.905);
          const a = u - crossing;
          ripple.visible = a >= 0 && a < 1.22;
          if (!ripple.visible) continue;
          const centre = x + breach(crossing, peak, direction).x;
          ripple.position.set(centre, sea + 0.029, z);
          const radius = 0.26 + a * 1.49;
          ripple.scale.set(radius * 1.14, 1, radius);
          if (a > 0.9) continue;
          for (const { v, rise, a: angle } of droplets) {
            const y = a * (rise - 4.905 * a);
            if (y < 0) continue;
            drop.position.set(
              centre + a * (Math.cos(angle) * v + direction * 0.62),
              sea + y,
              z + a * v * Math.sin(angle)
            );
            drop.scale.set(0.082, 0.14, 0.082).multiplyScalar(1.3 - a);
            drop.updateMatrix();
            spray.setMatrixAt(count++, drop.matrix);
          }
        }
      });
      spray.count = count;
      spray.instanceMatrix.needsUpdate = true;
    },
  };
}
