import * as T from "three";

import { autopia, monorail, mover } from "./anaheim";
import { nearArcade, closest, Obstacle, randomSequence } from "./map";
import { Scenery } from "./scenery";
import { lagoonCenter, passage } from "./lagoon";

import { visitor } from "./visitors";
import { Batch, ivory, metal, wood } from "./shapes";

const tau = Math.PI * 2;
export function gardens(b: Batch, obstacles: Obstacle[], models: Scenery, palms: T.Matrix4[]) {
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
    if (closest({ x, z }, road) < 3.146 || z > -9 || Math.hypot(x - lagoonCenter.x, z - lagoonCenter.z) < 35) continue;
    shrub(x, z, 0.78 + rand() * 0.66, j % 5 === 0);
    if (closest({ x, z }, paths) > 3.41 && j % 3) tree(x, z, 4.632 + rand() * 4.162);
  }
  // The dining terraces are seen first through the glass
  // bridge. Leave the centre of the promenade clear all the way north.
  for (const [x, z] of [
    [464, 101],
    [464, 112],
    [482, 95],
    [482, 105],
    [484, 115],
    [465, 124],
    [469, 135],
  ]) {
    b.box("#d0ad83", x, 0.121, z, 6.44, 0.2, 9.73);
    obstacles.push({ x, z, w: 2.97, d: 4.77 });
    for (const side of [-1, 1]) {
      const zz = z + side * 2.29;
      b.cylinder(ivory, x, 0.668, zz, 0.14, 0.94);
      b.cylinder(ivory, x, 1.068, zz, 2.09, 0.113);
      b.cylinder(metal, x, 1.985, zz, 0.083, 1.83);
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6;
        b.box(
          j % 2 ? "#d74749" : "#fff1d4",
          x + Math.sin(a) * 0.99,
          2.763,
          zz + Math.cos(a) * 0.99,
          1.02,
          0.069,
          1.86,
          a,
          0.242
        );
      }
      b.cylinder("#ee5154", x, 2.971, zz, 0.319, 0.167);
      for (let j = 0; j < 4; j++) {
        const a = j * Math.PI * 0.5,
          xx = x + Math.sin(a) * 1.41,
          zt = zz + Math.cos(a) * 1.41;
        b.cylinder("#e0524e", xx, 0.475, zt, 0.574, 0.52);
        if (rand() < 0.56) visitor(b, xx, 0.744, zt, a + Math.PI, Math.floor(rand() * 17), true);
      }
    }
  }
  for (const [x, z] of [
    [463, 95],
    [463, 108],
    [464, 120],
    [483, 89],
    [483, 100],
    [486, 121],
    [464, 132],
    [473, 143],
    [480, 83],
    [492, 75],
    [489, 68],
    [504, 8],
    [522, -4],
    [535, -17],
    [548, -13],
    [554, -17],
  ]) {
    const sc = 0.95 + rand() * 0.54;
    palms.push(new T.Matrix4().makeScale(sc, sc, sc).setPosition(x, 0, z));
    shrub(x, z, 1.65, true);
    obstacles.push({ x, z, w: 0.52, d: 0.52 });
  }
  // Pink flowering crowns and trimmed beds line the Autopia approach.
  for (let j = 0; j < 46; j++) {
    const x = 504 + rand() * 59,
      z = -30 + rand() * 53;
    if (
      nearArcade(x, z) ||
      closest({ x, z }, paths) < 4.35 ||
      closest({ x, z }, road) < 4.38 ||
      obstacles.some((o) => Math.abs(o.x - x) < o.w + 2.1 && Math.abs(o.z - z) < o.d + 2.1)
    )
      continue;
    shrub(x, z, 1.9, true);
    if (j % 3) {
      b.cylinder(wood, x, 1.86, z, 0.29, 3.75);
      for (let i = 0; i < 10; i++) {
        const a = i * 2.34;
        b.add(
          k.rock,
          ["#9d4369", "#d56483", "#ab4679", "#d997b4"][i % 4],
          x + 1.24 * Math.cos(a),
          3.83 + 0.69 * Math.sin(i * 4),
          z + 1.24 * Math.sin(a),
          2.42,
          2.46,
          2.21,
          i
        );
      }
    }
    obstacles.push({ x, z, w: 0.52, d: 0.52 });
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
      (x > 432 && x < 461 && z > -151 && z < -105) ||
      (x > 465 && x < 544 && z > -42 && z < -30) ||
      x < 350 ||
      x > 642 ||
      Math.abs(z - 36) < 9 ||
      Math.hypot(x - lagoonCenter.x, z - lagoonCenter.z) < 36 ||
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
    cx = lagoonCenter.x,
    cz = lagoonCenter.z;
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
        float r=length(p);
        vec3 c=mix(vec3(.009,.154,.174),vec3(.061,.49,.394),shallows);
        float reef=sin(p.x*.65+sin(p.y))+cos(p.y*.89+sin(p.x*1.3))+.46*sin(p.x*3.+p.y);
        c+=vec3(.062,.152,.079)*smoothstep(.12,1.68,reef);
        float rail=abs(r-27.42+.058*sin(p.y*3.+time));
        c*=1.-.48*(1.-smoothstep(.28,.53,rail));
        c+=vec3(.037,.086,.067)*(1.-smoothstep(.0,.079,abs(rail-.29)));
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
  water.updateMatrix();
  water.matrixAutoUpdate = false;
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
  // The high crossing has its own pilings inside the submarine loop.
  const line = monorail.getSpacedPoints(Math.ceil(monorail.getLength() / 1.8));
  line.forEach((p, i) => {
    if (i % 6 || p.y < 10 || Math.hypot(p.x - cx, p.z - cz) > 24.2) return;
    b.cylinder("#e3dbbd", p.x, (p.y - 0.83) / 2, p.z, 0.76, p.y - 0.83);
    b.cylinder("#596467", p.x, 0.44, p.z, 1.91, 0.71);
    b.cylinder(ivory, p.x, 0.83, p.z, 1.98, 0.1);
    b.shadow(p.x, 0.147, p.z, 3.9);
    for (const s of [-1, 1]) b.beam(ivory, [p.x, p.y - 2.7, p.z], [p.x + s * 1.02, p.y - 0.833, p.z], 0.31);
  });
  // The scalloped sunshades stand behind the loading edge, outside
  // the sweep of the bow. The keel follows the dark rail in the shader.
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.102,
      x = cx + 31.31 * Math.sin(a),
      z = cz + 31.31 * Math.cos(a);
    b.box("#90a7a2", x, 0.284, z, 3.39, 0.31, 3.91, a);
    b.cylinder(ivory, x, 1.79, z, 0.127, 3.02);
    for (const side of [-1, 1]) {
      b.box(
        ivory,
        x + side * 0.77 * Math.cos(a),
        3.18,
        z - side * 0.77 * Math.sin(a),
        1.74,
        0.131,
        4.11,
        a,
        0,
        -side * 0.253
      );
      b.box(
        "#42988f",
        x + side * 0.77 * Math.cos(a) - 1.99 * Math.sin(a),
        2.976,
        z - side * 0.77 * Math.sin(a) - 1.99 * Math.cos(a),
        1.78,
        0.301,
        0.15,
        a,
        0,
        -side * 0.253
      );
      if (Math.abs(i) > 1) visitor(b, x + side * 0.7, 0.44, z - 0.35, 0.41 * i + Math.PI, Math.floor(rand() * 32));
    }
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
