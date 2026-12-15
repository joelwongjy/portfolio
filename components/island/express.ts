import * as T from "three";
import { monorail } from "./anaheim";
import { carPitch } from "./park";

const end = 3.164;
const axis = new T.Vector3(),
  offset = new T.Vector3(),
  inverse = new T.Quaternion();
const front = new T.Vector3(),
  back = new T.Vector3();
const length = monorail.getLength();
const point = (distance: number, target: T.Vector3) =>
  monorail.getPointAt((((distance % length) + length) % length) / length, target);

// Local +Z points back down the beam. Measure the nearest corner of the
// neighbouring car against this end wall, including track gradients.
function gap(car: T.Object3D, next: T.Object3D, sign: number) {
  axis.set(0, 0, sign).applyQuaternion(car.quaternion);
  const along = offset.subVectors(next.position, car.position).dot(axis);
  const q = next.quaternion;
  axis.applyQuaternion(inverse.copy(q).invert());
  return along - end - end * Math.abs(axis.z) - 1.05 * Math.abs(axis.x) + Math.min(-0.43 * axis.y, 2.08 * axis.y);
}

export function alignExpress(cars: T.Object3D[], distance: number) {
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    if (i) distance -= carPitch;
    // Keep normal platform spacing. On tight bends allow the joint to
    // extend just enough that the inside corners never cross.
    for (let pass = 0; pass < 5; pass++) {
      point(distance, car.position);
      car.lookAt(
        point(distance - 2.9, back)
          .sub(point(distance + 2.9, front))
          .add(car.position)
      );
      if (!i) break;
      const space = Math.min(gap(cars[i - 1], car, 1), gap(car, cars[i - 1], -1));
      if (space >= 0.085) break;
      distance -= 0.09 - space;
    }
  }
}

// A pleated sleeve spans the two end frames. Its two edges follow their
// own car so it can compress on one side while opening on the other.
export function gangways(cars: T.Object3D[]) {
  const profile = [
    [-0.8, -0.38],
    [0.8, -0.38],
    [0.96, -0.22],
    [0.96, 1.06],
    [0.85, 1.77],
    [0.68, 1.95],
    [-0.68, 1.95],
    [-0.85, 1.77],
    [-0.96, 1.06],
    [-0.96, -0.22],
  ];
  const folds = 12,
    stride = profile.length,
    count = (folds + 1) * stride;
  const geometry = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(3 * count * (cars.length - 1)), 3).setUsage(T.DynamicDrawUsage);
  const indices: number[] = [];
  const colors: number[] = [];
  for (let car = 0; car < cars.length - 1; car++) {
    for (let row = 0; row <= folds; row++) {
      const base = car * count + row * stride;
      for (let j = 0; j < stride; j++) {
        const shade = row % 2 ? 0.044 : 0.009;
        colors.push(shade, shade * 1.17, shade * 1.42);
        if (!row) continue;
        const a = base + j,
          b = base + ((j + 1) % stride);
        indices.push(a - stride, a, b, b, b - stride, a - stride);
      }
    }
  }
  geometry.setAttribute("position", points);
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  mesh.name = "Monorail bellows";
  mesh.frustumCulled = false;
  const a = new T.Vector3(),
    b = new T.Vector3();
  let previous = NaN;
  function update(distance: number) {
    if (distance === previous) return;
    previous = distance;
    alignExpress(cars, distance);
    for (let i = 0; i < cars.length - 1; i++) {
      const lead = cars[i],
        trailing = cars[i + 1];
      for (let row = 0; row <= folds; row++) {
        const scale = row % 2 ? 1 : 0.96;
        profile.forEach(([x, y], j) => {
          a.set(x * scale, 0.8 + (y - 0.8) * scale, end - 0.02)
            .applyQuaternion(lead.quaternion)
            .add(lead.position);
          b.set(x * scale, 0.8 + (y - 0.8) * scale, -end + 0.02)
            .applyQuaternion(trailing.quaternion)
            .add(trailing.position);
          a.lerp(b, row / folds);
          points.setXYZ(i * count + row * stride + j, a.x, a.y, a.z);
        });
      }
    }
    points.needsUpdate = true;
  }
  return { mesh, update };
}
