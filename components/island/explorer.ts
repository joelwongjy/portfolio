import * as T from "three";

import { clamp, deckHeight, height, insideObstacle, Obstacle } from "./map";
import { Batch, ink, ivory, Palette } from "./shapes";
import { Walker } from "./walk";

// Matching shades and hair keep the same driver recognisable on foot.
export function explorer(k: Palette, head: T.Group) {
  const body = new T.Group(),
    torso = new Batch(k),
    feet = new Batch(k, false);
  body.name = "Explorer";
  feet.shadow(0, 0.053, 0, 1.42, 1.02);
  body.add(feet.finish());
  const face = head.clone();
  face.scale.setScalar(1.24);
  face.position.set(0, 1.562, -0.045);
  torso.group.add(face);
  torso.round("#158e87", 0, 1.04, 0, 0.555, 0.639, 0.361, 0.07);
  torso.round("#ffbe4d", 0, 1.311, 0, 0.482, 0.123, 0.402, 0.041);
  torso.round("#273753", 0, 0.736, 0, 0.488, 0.186, 0.332, 0.038);
  // Waxed canvas pack, rolled top, brass buckles and a small enamel patch.
  torso.round("#84462c", 0, 1.048, 0.224, 0.49, 0.525, 0.253, 0.065);
  torso.round("#d37a36", 0, 1.089, 0.244, 0.452, 0.441, 0.237, 0.055);
  torso.round("#f4a14a", 0, 1.204, 0.287, 0.504, 0.196, 0.176, 0.047);
  torso.round("#ffcc72", 0, 0.95, 0.359, 0.346, 0.157, 0.061, 0.025);
  torso.cylinder(ink, 0, 1.209, 0.382, 0.111, 0.021, Math.PI / 2);
  torso.cylinder(ivory, 0, 1.209, 0.397, 0.071, 0.014, Math.PI / 2);
  const limbs = [-1, 1].map((s) => {
    const arm = new Batch(k),
      leg = new Batch(k);
    torso.round("#805236", s * 0.18, 1.21, -0.172, 0.077, 0.293, 0.061, 0.027);
    torso.box("#724332", s * 0.185, 1.124, 0.38, 0.053, 0.207, 0.035);
    torso.box("#ffcc6a", s * 0.185, 1.096, 0.407, 0.07, 0.047, 0.023);
    arm.round("#217e79", 0, -0.125, 0, 0.204, 0.348, 0.248, 0.039);
    arm.box(ivory, 0, -0.253, 0, 0.21, 0.042, 0.25);
    arm.round("#cd8454", 0, -0.417, 0, 0.171, 0.302, 0.184, 0.032);
    arm.round("#db9862", 0, -0.559, -0.012, 0.188, 0.161, 0.204, 0.041);
    if (s < 0) arm.box(ink, 0, -0.474, 0, 0.191, 0.063, 0.206);
    leg.round("#324365", 0, -0.296, 0, 0.207, 0.565, 0.255, 0.029);
    leg.box("#8394aa", 0, -0.547, 0, 0.216, 0.09, 0.262);
    leg.round("#d4442c", 0, -0.623, -0.043, 0.234, 0.168, 0.362, 0.045);
    leg.round(ivory, 0, -0.692, -0.048, 0.248, 0.078, 0.369, 0.024);
    leg.box(ivory, 0, -0.598, -0.174, 0.159, 0.041, 0.086);
    arm.group.position.set(0.348 * s, 1.242, 0);
    leg.group.position.set(0.128 * s, 0.749, 0);
    torso.group.add(arm.finish(), leg.finish());
    return { arm: arm.group, leg: leg.group, s };
  });
  body.add(torso.finish());
  const aim = new T.Vector3(),
    offset = new T.Vector3();
  let radius = 6,
    throwAt = -5,
    waveAt = -5;
  const pin = new Batch(k);
  pin.cylinder("#ffc03b", 0, 1.21, 0.421, 0.169, 0.021, Math.PI / 2);
  pin.cylinder("#fff5cb", 0, 1.21, 0.439, 0.083, 0.017, Math.PI / 2);
  torso.group.add(pin.finish());
  return {
    body,
    pin: pin.group,
    toss(t: number) {
      throwAt = t;
    },
    wave(t: number) {
      waveAt = t;
    },
    follow(w: Walker, camera: T.PerspectiveCamera, time: number, dt: number, zoom: number, obstacles: Obstacle[]) {
      const ground = w.concourse ? deckHeight : height(w.x, w.z);
      body.position.set(w.x, ground + 0.035, w.z);
      body.rotation.y = -w.facing;
      const swing = Math.sin(w.stride) * w.pace;
      torso.group.position.y = 0.072 * Math.abs(swing) + 0.007 * Math.sin(time * 3);
      torso.group.rotation.y = 0.056 * swing;
      face.rotation.y = clamp(Math.sin(w.facing - w.yaw), -0.55, 0.55);
      for (const { arm, leg, s } of limbs) {
        arm.rotation.x = -s * swing * 0.61;
        arm.rotation.z = s * (0.082 + 0.069 * Math.abs(swing));
        const age = time - waveAt;
        if (s > 0 && age < 1.23)
          arm.rotation.z += Math.min(1, age * 5, (1.23 - age) * 5) * (2.47 + 0.28 * Math.sin(age * 16));
        if (s > 0 && time - throwAt < 0.5) {
          const u = (time - throwAt) / 0.5;
          arm.rotation.x = (1 - u) * (1.46 + 1.41 * Math.sin(Math.PI * u));
          arm.rotation.z = 0.15;
        }
        leg.rotation.x = s * swing * 0.74;
      }
      // Raise the pivot over the shoulders. Retract before walls, and ease
      // back out so the camera doesn't jump crossing the edge of a building.
      aim.set(w.x, ground + 1.46, w.z);
      const pitch = clamp(-w.pitch, 0.09, 1.24);
      offset.set(-Math.sin(w.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(w.yaw) * Math.cos(pitch));
      let target = (camera.aspect < 0.75 ? 5.12 : 5.64) * zoom;
      for (const o of obstacles) {
        if (w.concourse || Math.abs(o.x - w.x) > target + o.w + o.d || Math.abs(o.z - w.z) > target + o.w + o.d)
          continue;
        for (let d = 0.36; d < target; d += 0.19) {
          if (insideObstacle(w.x + offset.x * d, w.z + offset.z * d, o, 0.23)) {
            target = Math.max(0.22, d - 0.19);
            break;
          }
        }
      }
      radius = Math.min(target, radius + (target - radius) * (1 - Math.exp(-dt * 7)));
      camera.position.copy(aim).addScaledVector(offset, radius);
      camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + 0.6);
      // A short boom tilts up over the avatar instead of putting the lens
      // inside the backpack as the player backs into a wall.
      const lift = clamp((2.84 - radius) / 2.5, 0, 1);
      camera.position.y += lift * 2.12;
      camera.rotation.set(
        w.pitch * (1 - lift) - lift * Math.atan2(camera.position.y - aim.y, radius * Math.cos(pitch)),
        -w.yaw,
        0,
        "YXZ"
      );
    },
  };
}
