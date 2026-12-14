import * as T from "three";

import { closest, coast, height, land, rail, railLength, randomSequence, roads } from "./map";
import { Batch, ink, ivory, metal, Palette, wood } from "./shapes";

const tau = Math.PI * 2;
function ground(scene: T.Scene) {
  const g = new T.PlaneGeometry(194, 218, 194, 218).rotateX(-Math.PI / 2).translate(46, 0, 8);
  const points = g.getAttribute("position");
  const colors: number[] = [];
  const rand = randomSequence(80);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i);
    const edge = land(x, z) ? 0 : closest({ x, z }, coast);
    const wave = Math.sin(x * 0.15 + z * 0.23) + 0.6 * Math.sin(z * 0.47 - x * 0.12) + 0.42 * Math.sin(z * 0.811 + x);
    const c = new T.Color("#8ca637").lerp(new T.Color("#dfc348"), 0.47 + wave * 0.21 + rand() * 0.085);
    if (edge) c.lerp(new T.Color("#f1c67c"), Math.min(1, edge * 0.48));
    colors.push(c.r, c.g, c.b);
    points.setY(i, height(x, z) - edge * 0.61);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const turf = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
  turf.receiveShadow = true;
  scene.add(turf);
}

export function ribbon(
  scene: T.Scene,
  c: T.CatmullRomCurve3,
  w: number,
  y: number,
  tint: string,
  offset = 0,
  rough = 0
) {
  const verts: number[] = [],
    idx: number[] = [],
    colors: number[] = [];
  const rand = randomSequence(18);
  const n = Math.ceil(c.getLength() * 2);
  for (let i = 0; i <= n; i++) {
    const point = c.getPointAt(i / n),
      dir = c.getTangentAt(i / n);
    const count = Math.ceil(w * 2);
    for (let lane = 0; lane <= count; lane++) {
      const side = (2 * lane) / count - 1;
      const s = offset + side * (w + rough * (rand() - 0.5));
      const x = point.x + dir.z * s,
        z = point.z - dir.x * s;
      const color = new T.Color(tint).multiplyScalar(0.98 + rand() * 0.04);
      verts.push(x, height(x, z) + y, z);
      colors.push(color.r, color.g, color.b);
      const j = i * (count + 1) + lane;
      if (i && lane) idx.push(j - count - 2, j - count - 1, j - 1, j - count - 1, j, j - 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function wire(b: Batch, a: number[], end: number[], sag: number, r: number) {
  let p = a;
  for (let i = 1; i <= 10; i++) {
    const f = i / 10;
    const q = a.map((v, j) => v + (end[j] - v) * f - (j === 1 ? Math.sin(f * Math.PI) * sag : 0));
    b.beam(ink, p, q, r);
    p = q;
  }
}

function railway(scene: T.Scene, k: Palette) {
  const b = new Batch(k);
  ribbon(scene, rail, 1.95, 0.071, "#9b8170", 0, 0.21);
  for (let i = 0; i < railLength; i += 0.797) {
    const t = i / railLength;
    const p = rail.getPointAt(t),
      tangent = rail.getTangentAt(t);
    const y = height(p.x, p.z);
    const yaw = Math.atan2(tangent.x, tangent.z);
    b.box("#694335", p.x, y + 0.098, p.z, 3.14, 0.114, 0.323, yaw, 0, height(p.x + tangent.z, p.z - tangent.x) - y);
  }
  for (const s of [-1, 1]) {
    ribbon(scene, rail, 0.104, 0.165, ink, s * 1.02);
    ribbon(scene, rail, 0.062, 0.193, metal, s * 1.02);
  }
  let last: number[][] = [];
  const count = Math.ceil(railLength / 18);
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      p = rail.getPointAt(t),
      dir = rail.getTangentAt(t);
    const y = height(p.x, p.z);
    const x = p.x + dir.z * 3.37,
      z = p.z - dir.x * 3.37;
    const yaw = Math.atan2(dir.x, dir.z);
    if (i < count) {
      b.add(k.pole, wood, x, y + 3.792, z, 0.219, 7.72, 0.219);
      b.add(k.pole, ink, x, y + 0.689, z, 0.303, 1.644, 0.303);
      b.box(wood, x, y + 7.287, z, 2.11, 0.161, 0.176, yaw);
      b.beam(ink, [x, y + 6.472, z], [p.x, y + 6.472, p.z], 0.119);
      b.beam(ink, [x, y + 5.26, z], [p.x, y + 6.472, p.z], 0.078);
      b.beam(ink, [p.x, y + 6.472, p.z], [p.x, y + 5.832, p.z], 0.074);
    }
    const wires = [-1, 1].map((s) => [x + dir.z * s * 0.827, y + 7.561, z - dir.x * s * 0.827]);
    for (const v of wires) b.add(k.pole, ivory, v[0], v[1] - 0.134, v[2], 0.168, 0.289, 0.168);
    wires.push([p.x, y + 5.832, p.z]);
    if (i) wires.forEach((v, j) => wire(b, last[j], v, j === 2 ? 0.122 : 0.859, 0.035));
    last = wires;
  }
  scene.add(b.finish());
}

export function landscape(scene: T.Scene, k: Palette) {
  const rand = randomSequence(91);
  ground(scene);
  const details = new Batch(k, false);
  for (const [i, c] of Array.from(roads.entries())) {
    const y = 0.025 + i * 0.008;
    const w = i === 0 ? 4.54 : 3.61;
    ribbon(scene, c, w, y, "#de9048", 0, 0.406);
    for (const s of [-1, 1]) ribbon(scene, c, 0.436, y + 0.004, "#e2a15b", s * 1.16, 0.224);
    for (let j = 0; j < c.getLength() * 8; j++) {
      const t = rand(),
        p = c.getPointAt(t),
        dir = c.getTangentAt(t);
      const side = (rand() > 0.5 ? 1 : -1) * (1 - rand() ** 3) * w;
      const x = p.x + dir.z * side,
        z = p.z - dir.x * side,
        r = 0.038 + rand() ** 3 * 0.257;
      const color = ["#f9bf76", "#c17b45", "#ffcb88", "#a9653e", "#e7ac67"][j % 5];
      details.add(
        k.rock,
        color,
        x,
        height(x, z) + y + 0.004,
        z,
        r * 1.3,
        r * (Math.abs(side) > w - 0.94 ? 0.61 : 0.11),
        r,
        rand() * 6
      );
    }
  }
  scene.add(details.finish());
  railway(scene, k);
}

// The water is one surface. Small moving bands and a sun trail break up the horizon.
export function atmosphere(scene: T.Scene, k: Palette) {
  const sky = new T.Mesh(
    new T.SphereGeometry(475, 40, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      uniforms: { dusk: { value: 0 } },
      fragmentShader: `varying vec3 v;uniform float dusk;
    void main(){
      vec3 d=normalize(v);
      float h=max(0.,d.y);
      vec3 col=mix(vec3(1.,.86,.64),vec3(.34,.79,.94),smoothstep(-.055,.19,h));
      col=mix(col,vec3(.025,.46,.79),smoothstep(.1,.64,h));
      float sun=max(0.,dot(d,normalize(vec3(-.8,.41,-.49))));
      col+=vec3(1.,.72,.38)*(.52*pow(sun,12.)+.7*pow(sun,110.));
      vec3 evening=mix(vec3(.94,.32,.19),vec3(.066,.037,.18),smoothstep(-.03,.25,h));
      vec2 star=floor(d.xz/(.1+h)*480.);
      evening+=step(.9988,fract(sin(dot(star,vec2(19.21,41.74)))*21354.))*smoothstep(.14,.44,h);
      gl_FragColor=vec4(mix(col,evening,dusk),1.);
    }`,
    })
  );
  scene.add(sky);
  const sea = new T.Mesh(
    new T.PlaneGeometry(780, 780).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `varying vec3 p;
    void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p; uniform float time;
    float hash(vec2 f){return fract(sin(dot(f,vec2(117.1,313.2)))*4325.46);}
    void main(){
      float t=time*.39;
      vec2 u=p.xz*vec2(.38,2.1);
      u.x+=sin(u.y*.31+t)*.75;
      float a=hash(floor(u));
      float dist=distance(cameraPosition.xz,p.xz);
      vec3 water=mix(vec3(.14,.79,.78),vec3(.035,.52,.76),smoothstep(4.,86.,dist));
      water+=.061*cos(a*6.+t)+.027*sin(u.y*.51+t);
      float shine=smoothstep(.9,1.,sin(a*41.+t*2.))*smoothstep(.6,.94,a);
      water+=shine*.68*(1.-smoothstep(28.,155.,dist));
      gl_FragColor=vec4(mix(water,vec3(.99,.89,.72),smoothstep(65.,260.,dist)),1.);
    }`,
    })
  );
  sea.position.y = -1.09;
  scene.add(sea);
  const rand = randomSequence(77);
  const clouds = new Batch(k, false),
    mountains = new Batch(k, false);
  for (let i = 0; i < 39; i++) {
    const a = i * 2.4;
    const x = Math.cos(a) * 181 + 40,
      z = Math.sin(a) * 181;
    const y = 24 + rand() * 62;
    for (let j = 0; j < 9; j++) {
      const s = rand() * 13 + 5;
      clouds.ball("#fffae3", x + rand() * 38, y + s * 0.13, z + rand() * 19, s * 1.5, s * 0.65, s * 1.26);
    }
    const r = (Math.cos(a) > 0.25 ? 680 : 213) + rand() * 81;
    const h = 14 + rand() ** 1.4 * 39;
    mountains.add(
      k.rock,
      i % 2 ? "#427689" : "#508884",
      Math.cos(a) * r + 40,
      -7,
      Math.sin(a) * r,
      71 + rand() * 67,
      h * 1.64,
      75 + rand() * 58,
      a,
      0.07,
      0.12
    );
  }
  const bank = clouds.finish();
  scene.add(bank, mountains.finish());
  return (time: number, camera: T.Camera, dusk = 0) => {
    sky.material.uniforms.dusk.value = dusk;
    bank.visible = dusk < 0.62;
    sea.material.uniforms.time.value = time;
    sea.position.x = Math.max(0, camera.position.x - 40);
    bank.position.x = Math.sin(time * 0.014) * 14;
    sky.position.copy(camera.position);
  };
}
