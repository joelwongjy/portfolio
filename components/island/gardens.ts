import * as T from "three";

import { autopia, east, monorail, mover, south } from "./anaheim";
import { nearArcade, closest, Obstacle, randomSequence } from "./map";
import { Scenery } from "./scenery";
import { passage } from "./lagoon";
import { visitor } from "./visitors";
import { Batch, wood } from "./shapes";

const tau = Math.PI * 2;
export function gardens(b: Batch, obstacles: Obstacle[], models: Scenery) {
  const k = b.kit,
    rand = randomSequence(5917);
  const rail = monorail.getSpacedPoints(1070),
    tour = mover.getSpacedPoints(452),
    road = autopia.getSpacedPoints(850);
  const paths = rail.concat(tour);
  const shrub = (x: number, z: number, scale: number, flowers = false) => {
    for (let j = 0; j < 4; j++) {
      const dx = x + Math.sin(j * 2.4) * 0.58 * scale,
        dz = z + Math.cos(j * 2.4) * 0.54 * scale;
      const h = scale * (0.55 + rand() * 0.51);
      b.add(
        k.rock,
        ["#276f52", "#328347", "#74a938", "#4d9436"][j],
        dx,
        h * 0.402,
        dz,
        scale * 1.48,
        h * 1.339,
        scale * 1.461,
        j
      );
      if (flowers)
        for (let i = -1; i <= 1; i++)
          b.add(k.rock, j % 2 ? "#ff9359" : "#ffe886", dx + i * 0.212, h * 1.031, dz + 0.122, 0.187, 0.163, 0.172, j);
    }
  };
  function tree(x: number, z: number, h: number) {
    if (nearArcade(x, z)) return;
    h = Math.min(h, (closest({ x, z }, paths) - 1.62) * 2.65);
    if (h < 3.2) return;
    const r = h * 0.294;
    b.add(k.pole, wood, x, h * 0.35, z, h * 0.042, h * 0.704, h * 0.042);
    for (let j = 0; j < 5; j++) {
      const a = rand() + j * 2.4;
      const dx = x + r * 0.52 * Math.sin(a),
        dz = z + r * 0.52 * Math.cos(a);
      b.add(
        k.rock,
        ["#246b4b", "#317f49", "#408952", "#619d46", "#80a543"][j],
        dx,
        h * (0.615 + 0.069 * j),
        dz,
        1.36 * r,
        1.55 * r,
        1.35 * r,
        a
      );
      if (j < 2) b.beam(wood, [x, h * 0.339, z], [dx, h * 0.662, dz], h * 0.023);
    }
    b.shadow(x, 0.057, z, 1.16 * h);
  }
  // Framing treetops along Harbor Boulevard and behind the motor course.
  for (let j = 0; j < 405; j++) {
    const x = j < 235 ? 637 + rand() * 9 : 340 + rand() * 301,
      z = j < 235 ? -224 + rand() * 515 : -227 + rand() * 10;
    tree(x, z, 9 + rand() * 14);
    shrub(x, z, 2.733);
  }
  for (let j = 0; j < 305; j++) {
    const p = road[Math.floor((j / 305) * 850)],
      v = autopia.getTangentAt(j / 305);
    const s = (j % 2 ? 1 : -1) * (3.38 + rand() * 2.5),
      x = p.x + s * v.z,
      z = p.z - s * v.x;
    if (closest({ x, z }, road) < 3.146 || z > -9 || Math.hypot(x - east(1648), z - south(489)) < 35) continue;
    shrub(x, z, 0.78 + rand() * 0.66, j % 5 === 0);
    if (closest({ x, z }, paths) > 3.41 && j % 3) tree(x, z, 4.632 + rand() * 4.162);
  }
  // Riverside lodge over the return beam, with timber gables and a clear portal.
  for (let n = -2; n <= 2; n++) {
    const x = 507 + n * 6.5,
      h = 13 + (2 - Math.abs(n)) * 1.6;
    const deck = 11.528;
    b.box("#ab7050", x, deck + (h - deck) * 0.5, 283, 6.521, h - deck, 16.6);
    for (const s of [-1, 1]) {
      b.box("#835239", x, h + 0.887, 283 + s * 4.38, 6.517, 0.45, 9.563, 0, s * 0.285);
      b.box("#f3bd81", x, 5.823, 283 + s * 6.246, 6.421, 11.61, 3.811);
      for (let r = 0; r < 4; r++) {
        b.box(k.window, x, 2.16 + r * 2.96, 283 + s * 8.159, 4.962, 1.729, 0.055);
        b.box(wood, x, 1.239 + r * 2.96, 283 + s * 8.547, 6.396, 0.235, 1.051);
        for (let u = -4; u <= 4; u++)
          b.box(wood, x + u * 0.652, 1.762 + r * 2.96, 283 + s * 8.951, 0.081, 1.066, 0.082);
        b.box(wood, x, 2.33 + r * 2.96, 283 + s * 8.951, 6.331, 0.115, 0.112);
      }
      b.box("#543c37", x + 3.022, 5.958, 283 + s * 4.276, 0.471, 11.923, 0.392);
      b.beam(wood, [x + 3.022, 9.64, 283 + s * 4.254], [x + 3.022, 11.598, 283 + s * 1.77], 0.35);
      b.box("#94a59c", x, 7.914, 283 + s * 4.297, 4.424, 2.389, 0.102);
    }
    b.box(wood, x + 3.019, 11.36, 283, 0.399, 0.385, 8.792);
    b.cylinder("#ffda94", x, 11.26, 283, 0.658, 0.288);
  }
  for (const s of [-1, 1]) obstacles.push({ x: 507, z: 283 + s * 6.23, w: 16.342, d: 2.01 });
  // Landscaping along the outer edge of the railway. Keep the operating
  // envelope clear even on the inside of tight curves.
  for (let j = 0; j < 830; j++) {
    const f = rand(),
      p = monorail.getPointAt(f),
      v = monorail.getTangentAt(f);
    const s = (j % 2 ? 1 : -1) * (5.389 + rand() * 4),
      x = p.x + s * v.z,
      z = p.z - s * v.x;
    if (
      nearArcade(x, z) ||
      x < 350 ||
      x > 642 ||
      Math.abs(z - 36) < 9 ||
      Math.hypot(x - east(1648), z - south(489)) < 36 ||
      (x > 385 && x < 471 && z > 195 && z < 251) ||
      closest({ x, z }, paths) < 4.55 ||
      closest({ x, z }, road) < 4.1 ||
      obstacles.some((o) => Math.abs(o.x - x) < o.w + 2.6 && Math.abs(o.z - z) < o.d + 2.6)
    )
      continue;
    tree(x, z, 6.4 + rand() * 6);
    shrub(x, z, 1.738, j % 4 === 0);
    obstacles.push({ x, z, w: 0.253, d: 0.253 });
  }
  // Interchange planting and the ground-level walkway under the platform.
  b.box("#c7b39c", 331.38, 0.026, 51, 10.091, 0.082, 28);
  for (let j = 0; j < 12; j++) {
    const x = 325.84,
      z = 43 + j * 1.97;
    b.box("#c59878", x, 0.388, z, 1.754, 0.766, 1.983);
    shrub(x, z, 1.489, j % 3 === 0);
    if (j % 3 === 1) tree(x, z, 7.14 + rand() * 4);
  }
  obstacles.push({ x: 325.84, z: 54, w: 0.891, d: 11.83 });
  for (let j = 0; j < 15; j++) {
    const x = 327 + rand() * 1.2,
      z = -11 + rand() * 24;
    tree(x, z, 3 + rand() * 3);
    shrub(x, z, 1.347);
  }
  for (let j = 0; j < 13; j++) {
    const x = 337.45 + Math.sin(j * 0.247) * 2.12,
      z = j * 1.36 + 8;
    shrub(x, z, 1.635, true);
    if (j % 4 === 0 && closest({ x, z }, rail) > 4) tree(x, z, 6.72);
  }
  // Plant the east bank in clusters so the view opens up at the
  // theater bend. Leave a corridor around every elevated guideway.
  for (let i = 0; i < 240; i++) {
    const x = 513 + rand() * 104,
      z = 79 + rand() * 141;
    if (
      nearArcade(x, z) ||
      closest({ x, z }, paths) < 5 ||
      obstacles.some((o) => Math.abs(o.x - x) < o.w + 3.5 && Math.abs(o.z - z) < o.d + 3.5)
    )
      continue;
    tree(x, z, 6 + rand() * 8);
    shrub(x, z, 2.1, i % 5 === 0);
    obstacles.push({ x, z, w: 0.32, d: 0.32 });
  }
  return lagoon(b, obstacles, models);
}

function lagoon(b: Batch, obstacles: Obstacle[], models: Scenery) {
  const k = b.kit,
    rand = randomSequence(73),
    cx = east(1648),
    cz = south(489);
  const time = { value: 0 };
  const water = new T.Mesh(
    new T.CircleGeometry(32.8, 124),
    new T.ShaderMaterial({
      uniforms: { time },
      vertexShader: `varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;
      uniform float time;
      void main(){
        float shallows=smoothstep(12.,33.,length(p)+sin(p.x*1.5)+cos(p.y*1.7));
        vec3 c=mix(vec3(.012,.236,.358),vec3(.12,.76,.61),shallows);
        vec2 q=p+.19*vec2(sin(p.y*2.8+time),cos(p.x*3.3-time));
        float chop=sin(dot(q,vec2(3.,8.))+time*1.7)+sin(dot(q,vec2(-7.,4.))-time*.84);
        float rings=sin(length(p+vec2(30.,0.))*10.-time*3.6);
        float glint=chop+.38*rings+.41*cos(q.x*11.-time);
        c+=vec3(.012,.047,.06)*glint+.4*smoothstep(2.26,2.69,glint);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(cx, 0.132, cz);
  b.group.add(water);
  for (let j = 0; j < 220; j++) {
    const a = (j * tau) / 220,
      r = 32.469 + rand() * 0.624,
      x = cx + r * Math.sin(a),
      z = cz + r * Math.cos(a);
    if (Math.abs(x - cx) < 6 && z > cz + 25) continue;
    const h = a > 3.97 && a < 5.59 ? 2.81 + rand() * 2.2 : 0.493 + rand() * 0.687;
    b.add(
      k.rock,
      j % 2 ? "#97715c" : "#bf9167",
      x,
      h * 0.314,
      z,
      1.42 + rand() * 0.81,
      h * 1.39,
      1.29 + rand() * 1.09,
      a
    );
    if (j % 2) b.add(k.rock, "#568e38", x + Math.sin(a), h * 0.697, z + Math.cos(a), 1.623, 1.323, 1.745, j);
  }
  for (let j = 0; j < 14; j++) {
    const x = cx - 30.836 + rand() * 0.569,
      z = cz - 1.862 + 0.217 * j,
      h = 2.771 + rand() * 0.523;
    b.box(j % 3 ? "#6fddd4" : "#c1f6ec", x, h * 0.5, z, 0.193, h, 0.283, 0, 0, 0.21);
    b.ball("#c0ede6", x + 0.374, 0.26, z, 0.863, 0.487, 0.56);
  }
  // The loading apron meets the promenade on the south bank.
  for (let i = -18; i <= 18; i++)
    b.box(i % 3 ? "#ae704b" : "#bd8359", cx + i * 0.276, 0.297, cz + 20 + 10.77, 0.265, 0.269, 4.54);
  for (const side of [-1, 1]) {
    for (let n = 0; n < 3; n++) {
      b.cylinder("#364354", cx + side * 4.86, 0.606, cz + 20 + 8.66 + 2 * n, 0.234, 1.166);
      b.cylinder("#fff2c7", cx + side * 4.86, 1.15, cz + 20 + 8.66 + 2 * n, 0.248, 0.186);
    }
    b.box("#f1e5be", cx + side * 4.86, 1.01, cz + 20 + 10.66, 0.109, 0.087, 4.054);
    b.cylinder("#135975", cx + side * 2.49, 0.532, cz + 20 + 8.82, 0.19, 0.36);
    b.cylinder("#135975", cx + side * 2.49, 0.726, cz + 20 + 8.82, 0.31, 0.08);
  }
  visitor(b, cx - 1.55, 0.432, cz + 20 + 9.24, 2.83, 3, false, true);
  visitor(b, cx + 1.31, 0.432, cz + 20 + 10.1, -2.48, 5);
  visitor(b, cx + 0.55, 0.432, cz + 20 + 10.34, -2.79, 4);
  const boats = ["EXPLORER", "NAUTILUS", "VOYAGER"].map((name, index) => {
    const fallback = new Batch(k);
    fallback.round("#ffdb27", 0, 0.14, 0, 7.6, 0.77, 1.51, 0.38);
    fallback.round("#ffdb27", 0, 0.81, 0, 1.66, 1, 0.88, 0.21);
    const sub = models.site("tomorrowland", "SurveySub", fallback.finish());
    const details = new Batch(k, false);
    for (const side of [-1, 1]) {
      details.sign(
        name,
        0.198,
        1.171,
        0.466 * side,
        1.018,
        0.277,
        ["#a52123", "#134572", "#096a64"][index],
        "#ffe577",
        side > 0 ? 0 : Math.PI
      );
    }
    const shadow = new T.Mesh(k.plane, k.shade);
    shadow.scale.set(11.2, 3.57, 1);
    shadow.rotation.x = -Math.PI / 2;
    sub.add(details.finish(), shadow);
    const foam = new Batch(k, false);
    for (let i = 0; i < 42; i++) {
      const t = rand(),
        side = i % 2 ? 1 : -1;
      foam.ball(
        i % 3 ? "#b2f8e8" : "#ffffff",
        4.03 + t * 1.994,
        0,
        side * (0.24 + t * 0.71 + rand() * 0.28) - t * 0.63,
        0.12 + rand() * 0.27,
        0.057,
        rand() * 0.12 + 0.045
      );
    }
    const wake = foam.finish();
    sub.add(wake);
    b.group.add(sub);
    return { sub, wake, shadow };
  });
  for (let j = -5; j <= 5; j++)
    obstacles.push({ x: cx, z: cz + j * 5.89, w: Math.sqrt(32.76 ** 2 - (j * 5.89) ** 2), d: 3.02 });
  // Craggy alpine silhouette with a broken snow line. Keep the foot of the
  // peak away from the return bend into Tomorrowland.
  const mx = east(1512) + 2.09,
    mz = south(484) - 1;
  for (let j = 0; j < 39; j++) {
    const a = j * 2.399,
      r = 6.413 * Math.sqrt(j / 39),
      x = mx + Math.sin(a) * r,
      z = mz + Math.cos(a) * r;
    const h = 26.4 - r * 2.843 + rand() * 2.78,
      w = 3.43 + rand() * 1.753;
    b.add(k.rock, j % 3 ? "#948777" : "#796d64", x, h * 0.36, z, w, h * 1.08, w * 0.91, a, 0, (rand() - 0.5) * 0.149);
    if (h > 14) b.add(k.rock, j % 2 ? "#f7f4e9" : "#dfe7e7", x, h * 0.815, z, w * 0.792, h * 0.453, w * 0.761, a);
    if (j > 24) b.add(k.cone, "#315640", x + Math.sin(a) * 1.156, 2.776, z + Math.cos(a) * 1.156, 2.64, 6.316, 2.614);
  }
  obstacles.push({ x: mx, z: mz, w: 7.713, d: 7.711 });
  return (seconds: number) => {
    time.value = seconds;
    boats.forEach(({ sub: boat, wake, shadow }, j) => {
      const { angle: a, speed } = passage(seconds, j);
      wake.visible = speed > 0.01;
      wake.scale.set(1, speed, Math.sqrt(speed));
      wake.position.set(0.127 * Math.sin(seconds * 6), -0.018, 0.061 * Math.sin(seconds * 4));
      boat.position.set(cx - 27.42 * Math.sin(a), 0.15 + 0.014 * Math.sin(3 * seconds + j), cz + 27.42 * Math.cos(a));
      boat.rotation.y = -a;
      shadow.position.y = 0.14 - boat.position.y;
      wake.position.y = 0.14 - boat.position.y;
    });
  };
}
