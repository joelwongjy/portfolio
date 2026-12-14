import { MathUtils, Object3D } from "three";

import { cues, flight } from "./anaheim";

export const flightLength = flight.getLength();
const { smoothstep, clamp } = MathUtils;
export function sample(d: number) {
  return flight.getPointAt((1 + d / flightLength) % 1);
}

// Resolve the velocity in distance space. Chain speeds and transfer tyres
// set the approach. After release, integrate kinetic energy along the grade.
const count = Math.ceil(flightLength * 4),
  step = flightLength / count;
const speeds = new Float64Array(count + 1);
for (let i = 1; i < count; i++) {
  const d = i * step;
  let target: number;
  if (d < cues.release) {
    target =
      5.8 +
      1.6 * smoothstep(d, 13, 28) -
      2.1 * smoothstep(d, 31, 44) +
      4 * smoothstep(d, 58, 73) -
      3.25 * smoothstep(d, 84, 98) +
      1.85 * smoothstep(d, 133, 152) -
      3.6 * smoothstep(d, 174, 202);
  } else if (d < cues.brakes) {
    const v = speeds[i - 1];
    const fall = sample(d - step).y - sample(d).y;
    // Rolling and aerodynamic losses. A trim brake eases in before the
    // speed limit, instead of holding an entire turn at constant speed.
    const resistance = 0.062 + 0.00145 * v * v + Math.max(0, v - 13.25) ** 2 * 2.35;
    target = Math.sqrt(Math.max(9, v * v + 2 * (9.81 * fall - resistance * step)));
  } else target = 3.75;
  const v = speeds[i - 1];
  speeds[i] = clamp(
    target,
    Math.sqrt(Math.max(0, v * v - 2 * 3.4 * step)),
    Math.sqrt(v * v + 2 * (d < 20 ? 2.15 : 4.6) * step)
  );
}
// Plan the run into the dock backwards for a continuous stop.
for (let i = count - 1; i > 0 && i * step > cues.brakes; i--) {
  speeds[i] = Math.min(
    speeds[i],
    Math.sqrt(speeds[i + 1] ** 2 + 2 * (i * step > flightLength - 6 ? 1.38 : 3.4) * step)
  );
}
export function flightSpeed(d: number) {
  const u = clamp(d / step, 0, count),
    i = Math.min(count - 1, Math.floor(u));
  return Math.sqrt(MathUtils.lerp(speeds[i] ** 2, speeds[i + 1] ** 2, u - i));
}

// Local -Z is forward. The outside rail must rise on a banked turn.
export function flightFrame(d: number) {
  const pose = new Object3D();
  pose.position.copy(sample(d));
  pose.lookAt(
    sample(d - 1.42)
      .sub(sample(d + 1.42))
      .add(pose.position)
  );
  if (d > cues.release && d < cues.brakes) {
    const incoming = sample(d + 0.8)
      .sub(sample(d - 5.2))
      .normalize();
    const outgoing = sample(d + 6.8)
      .sub(sample(d + 0.8))
      .normalize();
    const curvature = (incoming.z * outgoing.x - incoming.x * outgoing.z) / 6;
    const weight = smoothstep(d, cues.release, cues.release + 9) * (1 - smoothstep(d, cues.reentry, cues.brakes));
    pose.rotateZ(weight * 0.68 * Math.tanh((curvature * flightSpeed(d) ** 2) / 10));
  }
  return pose;
}
