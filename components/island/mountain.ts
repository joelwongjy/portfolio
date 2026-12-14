import * as T from "three";

import { cues, flight, mountainCenter } from "./anaheim";
import { Obstacle, randomSequence } from "./map";
import { Park, rocketPitch } from "./park";
import { Scenery } from "./scenery";
import { Batch, ink, metal, Palette, texture } from "./shapes";

const half = Math.PI / 2,
  tau = Math.PI * 2;
function rocket(k: Palette, models: Scenery) {
  const b = new Batch(k, false),
    glow = new T.MeshBasicMaterial({ color: "#33e9ff" });
  b.round("#c6d8ee", 0, 0.401, 0, 1.219, 0.628, 3.487, 0.218);
  b.round(ink, 0, 0.718, 0, 1.054, 0.364, 2.823, 0.168);
  b.ball("#d2e4f3", 0, 0.654, -1.478, 1.196, 0.882, 1.576);
  for (const a of [-1, 1]) {
    b.box(glow, a * 0.613, 0.539, 0, 0.023, 0.077, 3.069);
    b.box(metal, a * 0.552, 0.918, 0, 0.089, 0.153, 3.08);
    b.beam(metal, [a * 0.434, 0.756, -0.97], [a * 0.434, 1.027, -1.166], 0.049);
    b.cylinder(glow, a * 0.319, 0.429, 1.759, 0.369, 0.121, half);
  }
  for (let j = -1; j <= 1; j++) b.round("#243348", 0, 1.088, j * 0.883 + 0.421, 0.798, 0.781, 0.159, 0.074);
  b.beam(ink, [-0.461, 1.033, -1.166], [0.461, 1.033, -1.166], 0.078);
  b.box(glow, 0, 1.078, -1.527, 0.45, 0.021, 0.037);
  const car = models.site("tomorrowland", "Orbiter", b.finish());
  return car;
}

export function mountain(scene: T.Scene, k: Palette, obstacles: Obstacle[], models: Scenery) {
  const { x, z } = mountainCenter;
  // A lightweight silhouette remains visible until the baked shell loads.
  const outline = new Batch(k);
  outline.cylinder("#a7b7c8", 0, 2.36, 0, 54, 4.78);
  outline.add(new T.CylinderGeometry(8, 27, 14, 48), "#f1f7ff", 0, 11.68, 0);
  outline.sign("SPACE MOUNTAIN", 0, 3, 27.18, 11.3, 1.7);
  const shell = models.site("tomorrowland", "Spaceport", outline.finish());
  shell.position.set(x, 0, z);
  scene.add(shell);
  obstacles.push({ x, z: z + 26.2, w: 12, d: 3.13 });
  for (const dx of [-5, -2, 2, 5]) obstacles.push({ x: x + dx, z: z + 32.3, w: 0.07, d: 2.04 });
  for (let i = -6; i <= 6; i++) {
    const w = Math.sqrt(27.9 ** 2 - (i * 4) ** 2);
    obstacles.push({ x, z: z + i * 4, w, d: 2.131 });
  }
}

const length = flight.getLength();
function sample(distance: number) {
  return flight.getPointAt((distance / length + 1) % 1);
}

// Use the same chord and bank for both bogies, the ties and the rider's eye.
function frame(d: number) {
  const ahead = sample(d + 1.42),
    behind = sample(d - 1.42);
  const pose = new T.Object3D();
  pose.position.copy(sample(d));
  pose.lookAt(behind.sub(ahead).add(pose.position));
  if (d > cues.release && d < cues.brakes) {
    const from = sample(d)
        .sub(sample(d - 5))
        .normalize(),
      to = sample(d + 5)
        .sub(sample(d))
        .normalize();
    const weight =
      T.MathUtils.smoothstep(d, cues.release, cues.release + 10) *
      (1 - T.MathUtils.smoothstep(d, cues.reentry, cues.brakes));
    pose.rotateZ(weight * T.MathUtils.clamp((from.x * to.z - from.z * to.x) * 1.23, -0.61, 0.61));
  }
  return pose;
}
const lit = (color: string) => new T.MeshBasicMaterial({ color });
function hangar(k: Palette, models: Scenery) {
  const b = new Batch(k, false);
  const ice = lit("#a5e7ff"),
    amber = lit("#ff6935"),
    blue = lit("#397cff");
  const vessel = models.site("tomorrowland", "ResearchVessel");
  vessel.position.set(0, 5.61, -9.93);
  vessel.rotation.x = 0.19;
  b.group.add(vessel);
  const light = new T.PointLight("#ff5a19", 7, 5);
  light.position.set(0.4, 5.1, -7.06);
  b.group.add(light);
  b.box("#182345", 0, 9, 0, 19, 0.31, 30);
  b.box("#1c293b", 0, -1, 0, 19, 0.3, 30);
  for (const s of [-1, 1]) {
    b.box("#384371", s * 9, 4, 0, 0.2, 10, 30);
    b.box("#6a7598", s * 5, -0.24, 0, 8.28, 0.82, 30);
    b.box("#222e54", s * 6.7, 4, 0, 4.39, 0.26, 30, 0, 0, 0);
    b.box(blue, s * 1.03, 0.16, 0, 0.066, 0.02, 30);
    b.box(ice, s * 0.925, 0.02, 0, 0.02, 0.056, 30);
    for (let j = -7; j <= 7; j++) {
      const z = j * 1.91;
      b.box("#243452", s * 1.56, 0.82, z, 0.274, 1.33, 0.298);
      b.box("#8b9bbc", s * 1.55, 1.438, z, 0.32, 0.132, 0.32);
      b.box(amber, s * 1.407, 1.096, z, 0.036, 0.45, 0.081);
      b.box("#97afd7", s * 1.56, 1.233, z + 0.946, 0.084, 0.102, 1.77);
      for (let n = 1; n < 9; n++) b.box("#637399", s * 1.56, 0.736, z + n * 0.21, 0.042, 0.916, 0.035);
      for (let n = 0; n < 7; n++) b.box(amber, s * 1.22, 0.181, z + n * 0.26, 0.104, 0.014, 0.166);
      b.box("#141639", s * 7.43, 2.19, z, 0.48, 2.05, 1.81);
      b.box(blue, s * 7.12, 2.85, z, 0.105, 0.056, 1.487);
      if (j % 2 === 0) {
        b.box("#46517b", s * 7, 4.536, z, 0.47, 8.79, 0.46);
        b.beam("#7882a1", [s * 7, 5.5, z], [s * 4.18, 8.69, z], 0.3);
        b.box(ice, s * 5.31, 7.982, z, 2.43, 0.107, 0.218);
        b.box(blue, s * 3.91, 3.776, z, 3.72, 0.13, 0.31);
        b.box(ice, s * 4.14, 3.69, z, 2.22, 0.086, 0.16);
        b.box("#243153", s * 5, 6.45, z, 2.58, 0.31, 0.54);
        b.box(amber, s * 5, 6.444, z + 0.296, 1.59, 0.071, 0.06);
      }
    }
    if (s === 1)
      for (let j = -4; j < 5; j++) {
        const z = j * 3.3;
        b.box("#586086", 0, 8.52, z, 18, 0.452, 0.291);
        b.box(blue, 0, 8.273, z, 5.11, 0.052, 0.115);
      }
    for (const end of [-1, 1]) {
      b.box("#313455", s * 5.72, 4.07, end * 14.85, 6.53, 9.91, 0.33);
      if (s === 1) b.box("#283858", 0, 6.72, end * 14.85, 5.2, 4.59, 0.36);
      b.box(amber, s * 2.341, 1.932, end * 14.75, 0.133, 4.44, 0.22);
      b.box(ice, s * 2.124, 1.932, end * 14.75, 0.037, 4.44, 0.22);
    }
    b.beam("#b4c9f8", [s * 3.83, 6.12, -10], [s * 3.83, 9, -10], 0.066);
  }
  b.sign("SPACE MOUNTAIN", 0, 3.526, -11.92, 4.38, 0.631, "#152865", "#b8efff");
  return b.finish();
}

// A moving field of illumination on the inner skin follows the actual rails.
// UNorm texture coordinates run once around the circumference and once per lap.
function corridor(scene: T.Scene, clock: { value: number }, along: { value: number }) {
  const tube = new T.TubeGeometry(flight, 1450, 2.59, 32, true);
  const position = tube.getAttribute("position");
  for (let i = 0; i < position.count; i++) position.setY(i, position.getY(i) + 1.236);
  const shell = new T.ShaderMaterial({
    uniforms: {
      clock,
      along,
      lengthM: { value: length },
      outbound: { value: new T.Vector4(cues.depart, cues.lift, cues.transfer, cues.climb) },
      inbound: { value: new T.Vector3(cues.crest, cues.reentry, cues.dock) },
    },
    side: T.BackSide,
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;
      uniform float clock,lengthM,along;
      uniform vec4 outbound;
      uniform vec3 inbound;
      float beam(float p,float width){return 1.-smoothstep(0.,width+fwidth(p),abs(fract(p+.5)-.5));}
      void main(){
        float d=st.x*lengthM, a=st.y;
        if(d<outbound.x || d>inbound.z || (d>inbound.x && d<inbound.y)) discard;
        float gap=abs(along-d);
        if(min(gap,lengthM-gap)>56.) discard;
        vec3 c=vec3(.002,.003,.012);
        float rib=beam(d*.61,.039);
        float rail=beam(a*12.,.013);
        c+=vec3(.013,.012,.023)*(rib+rail);
        if(d<outbound.z){
          float lights=beam(a*8.+.5,.22)*beam(d*.63,.108);
          float wave=.58+.42*sin(d*.93-clock*3.);
          c+=vec3(1.,.066,.006)*(lights+beam(a*8.+.5,.46)*beam(d*.63,.37)*.24)*wave;
          c+=vec3(.04,.117,.23)*rail;
        }else if(d<outbound.w){
          float sweep=a*4.+d*.164-clock*.82;
          float flow=beam(sweep,.066)+.34*beam(sweep,.37);
          c+=vec3(.03,.34,1.)*(flow+.55*rib)+vec3(.25,.79,1.)*beam(sweep,.018);
        }else if(d<inbound.x){
          float line=a*6.-clock*.562+d*.044;
          c+=vec3(.11,.112,.76)*(.26*rib+.08*rail+.21*beam(line+.5,.49));
          c+=vec3(1.,.023,.08)*(beam(line,.017)+.34*beam(line,.096))+.12*beam(line,.012);
        }else{
          float lane=floor(a*104.);
          float seed=fract(sin(lane*123.)*435.24);
          vec3 tint=.58+.42*cos(seed*13.+vec3(0.,2.,4.));
          float streak=beam(d*.105+seed+clock*.69,.177)*beam(a*104.+.5,.31);
          c+=tint*streak+vec3(.183,.063,.116)*rib;
          c*=1.-smoothstep(inbound.z-34.,inbound.z-12.,d);
        }
        gl_FragColor=vec4(c*(1.-smoothstep(25.,54.,min(gap,lengthM-gap))),1.);
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new T.Mesh(tube, shell));
}

// A seeded spiral of dust, hot stars and a soft core for the lift projection.
function galaxy() {
  const rand = randomSequence(144);
  const map = texture(1024, 1024, (c) => {
    c.translate(512, 512);
    c.globalCompositeOperation = "lighter";
    for (const [r, col] of [
      [488, "#35188790"],
      [252, "#3a65cdd6"],
      [97, "#fc9c61"],
      [42, "#fffbe0"],
    ] as const) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(-r, -r, r * 2, r * 2);
    }
    for (let j = 0; j < 23000; j++) {
      const r = rand() ** 1.5 * 472;
      const a = ((j % 3) * tau) / 3 + r * 0.012 + (rand() - 0.5) * (rand() * 2 + 0.35);
      const size = rand() ** 5 * 3 + 0.75;
      c.fillStyle = j % 3 ? "#5585ff73" : "#ffbb9664";
      c.fillRect(Math.cos(a) * r, Math.sin(a) * r, size, size);
    }
  });
  return new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
}
function sky(scene: T.Scene) {
  const rand = randomSequence(146);
  const positions: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < 15062; i++) {
    const az = rand() * tau,
      h = rand() * 2 - 1,
      w = Math.sqrt(1 - h * h),
      r = 85 + rand() * 84;
    positions.push(64 + r * w * Math.sin(az), 15 + r * h, r * w * Math.cos(az));
    const c = new T.Color(["#abc8ff", "#ffc5ae", "#eeecff", "#829cff"][i % 4]).multiplyScalar(0.12 + rand() ** 3);
    colors.push(c.r, c.g, c.b);
  }
  function stars(size: number) {
    const dust = new T.BufferGeometry();
    dust.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    dust.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    scene.add(new T.Points(dust, new T.PointsMaterial({ size, vertexColors: true, fog: false })));
    positions.length = colors.length = 0;
  }
  stars(0.438);
  // Close particles have parallax even when the stars on the dome appear still.
  for (let j = 0; j < 1750; j++) {
    positions.push(rand() * 134, rand() * 54 - 14, rand() * 105 - 48);
    const v = 0.34 + 0.66 * rand();
    colors.push(v * 0.43, v * 0.67, v);
  }
  stars(0.073);
  const spiral = galaxy();
  const nebula = spiral.clone();
  nebula.material = spiral.material.clone();
  nebula.material.opacity = 0.67;
  nebula.position.set(-47, 32, -45);
  nebula.scale.set(84, 46, 1);
  nebula.material.rotation = -0.46;
  const sun = spiral.clone();
  sun.material = spiral.material.clone();
  sun.position.set(149, 12, 115);
  sun.scale.set(90, 70, 1);
  sun.material.color.set("#f24b46");
  const planet = new T.Mesh(
    new T.SphereGeometry(27, 64, 40),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 n;
      void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 n;
      void main(){
        vec3 N=normalize(n);
        float lit=max(0.,dot(N,normalize(vec3(-1.,.6,.57))));
        float cloud=.52+.19*sin(31.*N.y+sin(N.x*6.))+.25*sin(123.*N.y+sin(13.*N.z));
        vec3 c=mix(vec3(.015,.031,.18),vec3(.184,.35,.75),cloud)*lit;
        c+=vec3(.13,.53,.82)*pow(1.-abs(dot(N,normalize(cameraPosition-vec3(179.,35.,-56.)))),4.)*lit;
        gl_FragColor=vec4(c+vec3(.003,.004,.016),1.);
        #include <colorspace_fragment>
      }`,
    })
  );
  planet.position.set(179, 35, -56);
  scene.add(planet, spiral, nebula, sun);
  return spiral;
}

export function darkRide(scene: T.Scene, k: Palette, models: Scenery) {
  scene.name = "Space Station 77";
  scene.background = new T.Color("#020311");
  scene.fog = new T.FogExp2("#030416", 0.064);
  const clock = { value: 0 };
  const spiral = sky(scene);
  const bay = hangar(k, models);
  const light = new T.HemisphereLight("#b4caff", "#50588f", 1.66);
  const fill = new T.DirectionalLight("#83b4ff", 1.92);
  fill.position.set(-4, 4, 6);
  scene.add(light, fill, bay);
  const along = { value: 0 };
  corridor(scene, clock, along);
  const b = new Batch(k, false);
  const railPaint = lit("#4c6291");
  const n = Math.ceil(length / 0.77);
  let previous = frame(0);
  for (let j = 1; j <= n; j++) {
    const d = (length * j) / n;
    const current = frame(d);
    for (const side of [-1, 1]) {
      const rail = (pose: T.Object3D) =>
        new T.Vector3(side * 0.47, -0.092, 0).applyQuaternion(pose.quaternion).add(pose.position);
      b.beam(railPaint, rail(previous).toArray(), rail(current).toArray(), 0.091);
    }
    const p = current.position;
    b.add(k.cube, "#344468", p.x, p.y - 0.19, p.z, 1.236, 0.131, 0.135, 0, 0, 0, current.quaternion);
    if (d < cues.crest || d > cues.brakes)
      b.add(k.cube, "#40537e", p.x, p.y - 0.123, p.z, 0.145, 0.151, 0.754, 0, 0, 0, current.quaternion);
    previous = current;
  }
  scene.add(b.finish());
  const train = [rocket(k, models), rocket(k, models)];
  scene.add(...train);
  return (state: Park, camera: T.PerspectiveCamera, orbit: number, tilt: number) => {
    const d = state.travel;
    clock.value = state.elapsed;
    along.value = d;
    const inBay = Math.min(d, length - d);
    const inFlight =
      T.MathUtils.smoothstep(d, cues.crest - 7, cues.crest + 8) *
      (1 - T.MathUtils.smoothstep(d, cues.reentry - 6, cues.reentry + 8));
    const bright = 1 - T.MathUtils.smoothstep(inBay, 10, 21);
    bay.visible = inBay < 32;
    light.intensity = 1.343 + bright * 1.68 - inFlight * 1.129;
    fill.intensity = 0.86 + bright * 1.42 - inFlight * 0.78;
    spiral.visible = d > cues.climb - 4 && d < cues.crest - 2;
    spiral.material.opacity =
      T.MathUtils.smoothstep(d, cues.climb - 4, cues.climb + 7) *
      (1 - T.MathUtils.smoothstep(d, cues.crest - 10, cues.crest - 2));
    spiral.position.copy(sample(Math.min(cues.crest - 1, d + 9.2)));
    spiral.position.y += 1.31;
    const size = Math.min(5.03, (cues.crest - d) * 0.59);
    spiral.scale.set(size, size, 1);
    spiral.material.rotation = state.elapsed * 0.59;
    train.forEach((car, i) => {
      const pose = frame(d - i * rocketPitch);
      car.position.copy(pose.position);
      car.quaternion.copy(pose.quaternion);
    });
    camera.position.set(0, 1.561, -0.852).applyQuaternion(train[0].quaternion).add(train[0].position);
    camera.quaternion.copy(train[0].quaternion);
    camera.rotateY(orbit);
    camera.rotateX(tilt + 0.083 + bright * 0.124);
  };
}
