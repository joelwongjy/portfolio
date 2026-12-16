import * as T from "three";
import { clamp, distance, height, Obstacle, Point } from "./map";
import { Errand, Resident } from "./routines";
import { Batch, ink, ivory, Palette } from "./shapes";

function figure(k: Palette, job: Errand) {
  const gardener = job === "gardener",
    camera = job === "photographer";
  const shirt = gardener ? "#49826e" : camera ? "#e6962e" : "#c64c36";
  const skin = gardener ? "#b97850" : camera ? "#dc956b" : "#f0b485";
  const body = new T.Group(),
    torso = new Batch(k),
    head = new Batch(k);
  body.name = job;
  const shadow = new Batch(k, false);
  shadow.shadow(0, 0.012, 0, 1.1, 0.81);
  body.add(shadow.finish());
  torso.box(shirt, 0, 0.976, 0, 0.452, 0.58, 0.341);
  torso.box(ivory, 0, 1.163, 0.174, 0.43, 0.052, 0.021);
  torso.box(ink, 0, 0.711, 0, 0.435, 0.118, 0.31);
  if (gardener) {
    torso.box("#365067", 0, 0.888, 0.173, 0.4, 0.415, 0.032);
    for (const side of [-1, 1]) torso.box("#365067", side * 0.139, 1.168, 0.192, 0.063, 0.218, 0.031);
  }
  head.box(skin, 0, 0.172, 0, 0.451, 0.437, 0.42);
  head.box("#392c36", 0, 0.38, -0.025, 0.478, 0.147, 0.468);
  head.box("#392c36", 0, 0.209, -0.172, 0.483, 0.296, 0.136);
  for (const s of [-1, 1]) head.box(ink, s * 0.096, 0.193, 0.212, 0.043, 0.069, 0.017);
  if (gardener || camera) {
    head.box(
      gardener ? "#dbab51" : ink,
      0,
      0.414,
      gardener ? 0 : 0.09,
      gardener ? 0.669 : 0.51,
      0.055,
      gardener ? 0.638 : 0.557
    );
    head.box(gardener ? "#e4bc72" : ink, 0, 0.502, 0, 0.499, 0.147, 0.492);
  } else head.box("#392c36", 0, 0.37, -0.315, 0.214, 0.235, 0.212);
  head.group.position.y = 1.269;
  torso.group.add(head.finish());
  const limbs = [-1, 1].map((side) => {
    const leg = new Batch(k),
      arm = new Batch(k);
    leg.box(ink, 0, -0.288, 0, 0.195, 0.591, 0.229);
    leg.box(ivory, 0, -0.602, 0.043, 0.209, 0.132, 0.307);
    leg.group.position.set(side * 0.112, 0.685, 0);
    arm.box(shirt, 0, -0.099, 0, 0.164, 0.283, 0.246);
    arm.box(skin, 0, -0.361, 0.029, 0.14, 0.296, 0.169, 0, -0.16);
    arm.group.position.set(side * 0.303, 1.182, 0);
    if (gardener || camera) arm.box(skin, -side * 0.047, -0.466, 0.069, 0.183, 0.121, 0.141);
    if (side === 1 && !gardener && !camera) {
      for (const a of [-1, 1]) arm.box("#805433", a * 0.098, -0.603, 0.073, 0.029, 0.297, 0.033);
      arm.box("#e5b475", 0.089, -0.872, 0.068, 0.365, 0.385, 0.38);
      arm.box("#387b4c", 0.113, -0.635, 0.042, 0.134, 0.237, 0.203, 0, -0.49);
      arm.box("#d49544", 0.055, -0.541, 0.159, 0.103, 0.442, 0.106, 0, 0.28);
    }
    torso.group.add(arm.finish());
    body.add(leg.finish());
    return { leg: leg.group, arm: arm.group, side };
  });
  const tool = new Batch(k);
  if (camera) {
    tool.box(ink, 0, 0, 0, 0.49, 0.253, 0.17);
    tool.box("#bbc5bb", 0, 0.096, 0, 0.5, 0.062, 0.175);
    tool.cylinder(ink, 0, 0, 0.127, 0.221, 0.15, Math.PI / 2);
    tool.cylinder("#5690a2", 0, 0, 0.207, 0.141, 0.015, Math.PI / 2);
  } else if (gardener) {
    tool.cylinder("#458ba2", 0, -0.105, 0, 0.337, 0.298);
    tool.cylinder("#31677a", 0, 0.043, 0, 0.345, 0.025);
    tool.beam("#458ba2", [0, -0.184, 0.127], [0, 0.05, 0.434], 0.064);
    tool.ball("#edb955", 0, 0.055, 0.445, 0.116);
    for (const s of [-1, 1]) tool.box(ink, 0.166 * s, 0.13, 0, 0.024, 0.213, 0.03);
    tool.box(ink, 0, 0.216, 0, 0.634, 0.034, 0.048);
  }
  torso.group.add(tool.finish());
  body.add(torso.finish());
  const drops = new Batch(k, false);
  if (gardener)
    for (let i = 0; i < 9; i++)
      drops.ball("#b1e6ee", 0.037 * Math.sin(i * 7), 0.826 - 0.053 * i, 0.826 + 0.024 * i, 0.035, 0.069, 0.035);
  body.add(drops.finish());
  return {
    body,
    animate(t: number, dt: number, r: Resident, focus: Point, wave: number) {
      const { x, z } = r.body;
      const swing = Math.sin(r.stride) * r.pace;
      body.position.set(x, height(x, z) + (job === "shopper" ? 0.093 : gardener ? 0.031 : 0.015), z);
      body.rotation.y = r.yaw;
      torso.group.position.y = 0.034 * Math.abs(swing) + 0.007 * Math.sin(2.8 * t);
      const work = r.work;
      const near = distance(focus, r.body) < 4.5;
      const look = Math.atan2(focus.x - x, focus.z - z) - r.yaw;
      const glance =
        near || (job === "shopper" && wave > 0)
          ? clamp(Math.atan2(Math.sin(look), Math.cos(look)), -0.73, 0.73)
          : 0.18 * Math.sin(t * 1.3);
      head.group.rotation.y = T.MathUtils.damp(head.group.rotation.y, (1 - work) * glance, 7, dt);
      head.group.rotation.x = gardener ? 0.39 * work : 0.041 * Math.sin(t * 2);
      for (const { leg, arm, side } of limbs) {
        leg.rotation.x = side * swing * 0.43;
        leg.position.y = 0.685 - 0.056 * swing * swing + 0.056 * Math.max(0, side * Math.cos(r.stride)) * r.pace;
        arm.rotation.x = camera
          ? -1.01 - 1.15 * work
          : gardener
          ? -1.16 - 0.27 * work
          : side === 1
          ? -0.03
          : -0.33 * swing;
        if (job === "shopper" && side === -1) arm.rotation.z = -wave * (2.52 + 0.26 * Math.sin(t * 14));
      }
      if (camera)
        tool.group.position.set(
          0,
          1.182 - 0.457 * Math.cos(limbs[0].arm.rotation.x),
          0.447 * Math.sin(-limbs[0].arm.rotation.x)
        );
      if (gardener) {
        tool.group.position.set(0, 0.808 + 0.169 * work, 0.381);
        tool.group.rotation.x = 0.44 * work;
        drops.group.visible = work > 0.97;
        drops.group.position.y = -((t * 1.65) % 0.046);
      }
    },
  };
}

export function residents(scene: T.Scene, k: Palette, obstacles: Obstacle[]) {
  const locals = (["gardener", "photographer", "shopper"] as const).map((job) => {
    const r = new Resident(job),
      mesh = figure(k, job);
    scene.add(mesh.body);
    obstacles.push(r.body);
    return { r, mesh };
  });
  let greeting = -10;
  return {
    greet(t: number, p: Point) {
      if (t - greeting > 3 && locals.some(({ r }) => r.job === "shopper" && distance(p, r.body) < 11)) greeting = t;
    },
    update(t: number, dt: number, car: Point & { yaw: number }, walker?: Point, dog?: Point) {
      const age = t - greeting;
      for (const { r, mesh } of locals) {
        r.step(dt, car, walker, dog);
        mesh.animate(t, dt, r, walker ?? car, clamp(Math.min((age - 0.18) * 4, (1.68 - age) * 4), 0, 1));
      }
    },
  };
}
