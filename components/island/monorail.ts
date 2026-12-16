import * as T from "three";

import { desk } from "./desk";
import { cabinMaterials, inside } from "./interior";
import { clamp, randomSequence } from "./map";
import { platform } from "./platform";
import { length, pose, redLine, Service, stations } from "./rail";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, metal, Palette } from "./shapes";
import { block, finishes, inTunnel } from "./town";
import { sideAt, span, Walker } from "./walk";

const silver = "#d4e2e4",
  red = "#ed301d",
  blue = "#2d5467";

function car(k: Palette, unit: number, m: ReturnType<typeof cabinMaterials>, scenery: Scenery) {
  const b = new Batch(k);
  const panels = inside(b, k, unit, m);
  const fleetNumber = redLine.cars[unit + 1];
  for (const side of [-1, 1]) {
    b.sign(fleetNumber, side * 1.355, 0.368, -side * 5.785, 0.498, 0.164, "#ced9d9", "#283742", (side * Math.PI) / 2);
  }
  const shell = new Batch(k);
  shell.round(silver, 0, 0.036, 0, redLine.width, 0.391, redLine.carLength, 0.162);
  shell.round(ink, 0, -0.168, 0, 2.3, 0.277, 11.95, 0.131);
  shell.round(silver, 0, 2.768, 0, 2.648, 0.32, 12.74, 0.14);
  shell.box("#e3ddd0", 0, 2.551, 0, 2.598, 0.181, 12.49);
  for (const s of [-1, 1]) {
    shell.round(blue, 0, 3.069, (s * redLine.bogieSpacing) / 2, 1.23, 0.337, 2.326);
    shell.box(ink, 0, 3.546, (s * redLine.bogieSpacing) / 2, 0.392, 1.27, 1.028);
    shell.box(red, s * 1.325, 2.678, 0, 0.018, 0.134, 12.351);
    if (unit === s) {
      shell.box(silver, 0, 0.67, s * 6.257, 2.59, 1.02, 0.192);
      shell.box(ink, 0, 2.521, s * 6.354, 2.595, 0.442, 0.101);
      for (const side of [-1, 1]) {
        b.box(m.glass, side * 0.847, 1.669, s * 6.402, 0.857, 1.346, 0.012);
        shell.box(blue, side * 0.421, 1.542, s * 6.378, 0.056, 1.674, 0.084);
        shell.box(silver, side * 0.428, 1.632, s * 6.317, 0.039, 1.529, 0.042);
        shell.beam(ink, [side * 1.178, 1.061, s * 6.457], [side * 0.94, 2.271, s * 6.457], 0.014);
        shell.beam(ink, [side * 1.176, 1.311, s * 6.453], [side * 0.986, 2.327, s * 6.453], 0.008);
        shell.box(ink, side * 0.823, 0.425, s * 6.334, 0.688, 0.352, 0.18);
        shell.box("#fff8bc", side * 0.817, 0.445, s * 6.438, 0.514, 0.179, 0.038);
        shell.box(red, side * 1.266, 1.743, s * 6.434, 0.068, 1.846, 0.033);
      }
      b.box(m.glass, 0, 1.686, s * 6.393, 0.837, 1.375, 0.017);
      shell.box(metal, 0, 1.139, s * 6.332, 0.878, 0.188, 0.071);
      shell.box(metal, 0, 2.319, s * 6.33, 0.88, 0.167, 0.079);
      shell.beam(ink, [s * 0.361, 1.214, s * 6.442], [-s * 0.182, 2.331, s * 6.442], 0.012);
      for (let n = 0; n < 10; n++) {
        const chain = (i: number) => [(i - 5) * 0.083, 1.255 + 0.0054 * (i - 5) ** 2, s * 6.263];
        b.beam(ink, chain(n), chain(n + 1), 0.011);
      }
      for (const end of [-1, 1]) {
        b.box(metal, 0.431 * end, 1.796, s * 6.261, 0.034, 0.231, 0.029);
        shell.box(ink, end * 1.175, 1.961, s * 6.281, 0.034, 0.373, 0.173);
      }
      shell.box(blue, 0.827 * s, 2.217, s * 6.251, 0.789, 0.149, 0.033);
      shell.box(ink, 0, 2.42, s * 6.254, 2.47, 0.102, 0.116);
      b.round("#687d77", -s * 0.853, 0.812, s * 6.107, 0.756, 0.868, 0.441, 0.047);
      b.box(ink, -s * 0.845, 1.251, s * 6.105, 0.631, 0.027, 0.347);
      b.box(ink, 0.823 * s, 2.414, s * 6.085, 0.49, 0.116, 0.185);
      b.box("#153244", 0.823 * s, 2.387, s * 5.985, 0.421, 0.086, 0.042);

      shell.box(red, 0, 0.765, s * 6.406, 2.545, 0.124, 0.039);
      shell.box(red, 0, 2.699, s * 6.38, 2.534, 0.095, 0.044);
      const face = s === 1 ? 0 : Math.PI;
      b.sign(fleetNumber, -s * 0.861, 0.8, s * 6.465, 0.448, 0.164, "#dc3826", ivory, face);
      // One-sided glazing keeps the driver's view clear from the inside.
      b.add(k.plane, m.windshield, 0, 1.723, s * 6.429, 2.405, 1.485, 1, face);
      b.sign("大船 － 湘南江の島", 0, 1.324, s * 6.464, 0.588, 0.148, "#b2dfd1", "#142f38", face);
      for (const end of [-1, 1]) shell.box(red, end * 0.223, 0.484, s * 6.392, 0.107, 0.728, 0.026, 0, 0, -end * 0.639);
    }
  }
  b.group.add(scenery.site("rollingstock", "Suspended", shell.finish()));
  if (unit) {
    const cab = scenery.site("rollingstock", "DrivingEnd");
    cab.rotation.y = unit === 1 ? 0 : Math.PI;
    b.group.add(cab);
  }
  const controls = unit ? desk(k) : undefined;
  if (controls) {
    controls.root.position.set(0.637 * unit, 0, 6.093 * unit);
    controls.root.rotation.y = unit > 0 ? Math.PI : 0;
    b.group.add(controls.root);
  }
  const group = b.finish();
  return {
    group,
    controls,
    move(open: number, side: number) {
      panels.forEach(({ s, t, z, g }) => {
        const f = side === s ? open * open * (3 - 2 * open) : 0;
        g.position.set(s * (1.28 + 0.149 * Math.min(1, f * 9)), 0, z + t * (0.377 + 0.746 * f));
      });
    },
  };
}

export function railwayWorld(scene: T.Scene, k: Palette, scenery: Scenery) {
  const root = new T.Group();
  scene.add(root);
  const m = cabinMaterials();
  const cars = [-1, 0, 1].map((unit) => car(k, unit, m, scenery));
  cars.forEach((c) => root.add(c.group));
  const platforms = stations.map((_, i) => platform(k, i, m));
  root.add(...platforms.map((p) => p.group));
  let lastMinute = -1;
  const paints = finishes();
  const chunks = new Map<number, T.Group>();
  let key = -1;
  const hills = new Batch(k, false),
    rand = randomSequence(812);
  for (let j = 0; j < 34; j++) {
    const x = Math.sin(j * 2.4) * 207,
      z = Math.cos(j * 2.4) * 207;
    hills.add(k.rock, j % 2 ? "#558f68" : "#4f828e", x, -17, z, 116, 46 + rand() * 74, 107, j);
    for (let n = 0; n < 7; n++)
      hills.ball("#fff3d7", x + rand() * 46, 27 + j * 1.481, z + rand() * 24, 19 + rand() * 24, 14 + rand() * 16, 28);
  }
  const backdrop = hills.finish(250);
  scene.add(backdrop);
  const driver = (sim: Service) => (sim.direction === 1 ? cars[2] : cars[0]);
  const fill = new T.PointLight("#fff3ce", 2.68, 2.855, 1.21);
  scene.add(fill);
  return {
    driver,
    render(
      sim: Service,
      camera: T.PerspectiveCamera,
      cab: boolean,
      orbit: number,
      pitch: number,
      walker?: Walker,
      coast = false
    ) {
      m.update(sim);
      const cell = coast ? 0 : Math.floor(sim.d / 120);
      if (key !== cell) {
        key = cell;
        chunks.forEach((g, j) => {
          g.visible = Math.abs(cell - j) <= 2;
        });
        for (let j = cell - 2; j <= cell + 2; j++)
          if (j >= -1 && j <= Math.ceil(length / 120) && !chunks.has(j)) {
            const g = block(k, j, paints, scenery);
            chunks.set(j, g);
            root.add(g);
          }
      }
      const minute = Math.floor(Date.now() / 60000);
      if (minute !== lastMinute) {
        lastMinute = minute;
        const tokyoMinutes = (minute + 9 * 60) % 720;
        platforms.forEach(({ clocks }) => clocks.forEach((update) => update(tokyoMinutes)));
      }
      platforms.forEach(({ group: g }, i) => (g.visible = Math.abs(stations[i].at - (coast ? 0 : sim.d)) < 270));
      cars.forEach(({ group, move }, i) => {
        // With the windscreen in front, the two trailing cars cannot contribute to the view.
        group.visible = coast ? sim.d < 300 : !!walker || !cab || Math.abs(orbit) > 0.22 || i === sim.direction + 1;
        if (!group.visible) return;
        const p = pose(sim.d + (i - 1) * span);
        group.position.set(p.x, p.y, p.z);
        group.rotation.set(p.pitch, p.yaw, sim.sway, "YXZ");
        group.translateX(sim.sway * 3.8);
        move(sim.doors, sideAt(sim.index));
      });
      const p = pose(sim.d),
        dir = sim.direction;
      driver(sim).controls!.update(sim);
      backdrop.visible = !coast && sim.d > 350;
      if (coast) {
        fill.intensity = 0;
        return p;
      }
      if (walker) {
        const onCar = walker.kind === "aisle";
        const c = Math.max(-1, Math.min(1, Math.round(walker.z / span)));
        const ref = onCar ? cars[c + 1].group : platforms[sim.index].group;
        const localZ = onCar ? walker.z - c * span : walker.z - sim.remaining * sim.direction;
        camera.position
          .set(walker.x, 1.794 + Math.sin(walker.stride) * 0.021, localZ)
          .applyQuaternion(ref.quaternion)
          .add(ref.position);
        camera.rotation.set(walker.pitch, ref.rotation.y - walker.yaw, 0, "YXZ");
      } else if (cab) {
        const lead = driver(sim).group;
        camera.position
          .set(dir * 0.621, 1.823, dir * 4.879)
          .applyQuaternion(lead.quaternion)
          .add(lead.position);
        camera.quaternion.copy(lead.quaternion);
        camera.rotateY((dir === 1 ? Math.PI : 0) + orbit - 0.096);
        camera.rotateX(pitch);
      } else if (sim.locked) {
        const rear = pose(sim.d - 29 * dir);
        const near = stations.findIndex((st) => Math.abs(sim.d - 29 * dir - st.at) < 33);
        const offset = (near >= 0 ? -sideAt(near) : 1) * (inTunnel(sim.d - 29 * dir) ? 2.83 : 3.893);
        camera.position.set(
          rear.x + offset * Math.cos(rear.yaw),
          rear.y - (inTunnel(sim.d - 29 * dir) ? 0.597 : 1.168),
          rear.z - offset * Math.sin(rear.yaw)
        );
        const target = pose(sim.d - 14 * dir);
        camera.lookAt(target.x, target.y + 1.217, target.z);
        camera.rotateY(orbit);
        camera.rotateX(pitch + 0.306);
      } else {
        const side = sideAt(sim.index);
        const r = 3.686;
        camera.position.set(
          p.x + side * Math.cos(p.yaw) * r + Math.sin(p.yaw) * 7.791,
          p.y + 1.724,
          p.z - side * Math.sin(p.yaw) * r + Math.cos(p.yaw) * 7.791
        );
        camera.lookAt(
          p.x + Math.cos(p.yaw) * side * 0.878 + Math.sin(p.yaw) * 2.1,
          p.y + 1.201,
          p.z - Math.sin(p.yaw) * side * 0.878 + Math.cos(p.yaw) * 2.1
        );
        camera.rotateY(orbit);
        camera.rotateX(pitch + 0.306);
      }
      fill.position.copy(camera.position);
      fill.position.y += 0.251;
      fill.intensity = walker ? 1.96 : cab ? 1.44 : 0;
      backdrop.position.copy(camera.position);

      return p;
    },
  };
}
