import * as T from "three";

import { closest, coast, curve, height, land, rail, railLength, randomSequence, roadHalfWidth, roads } from "./map";
import { bayWalk, sidewalks } from "./neighborhoods";
import { Batch, freezeStatic, ink, ivory, metal, Palette, wood } from "./shapes";

// One reusable tile of fine grit and sun-bleached patches on the dirt roads.
function roadSurface() {
  const rand = randomSequence(344);
  const pixels = new Uint8Array(512 * 512 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const x = (i / 4) % 512,
      y = Math.floor(i / 2048);
    const patch = Math.sin((x * Math.PI) / 64) * Math.cos((y * Math.PI) / 128) + Math.sin(((x + y) * Math.PI) / 32);
    const grey = 222 + patch * 7 + (rand() - 0.5) * 43 - (rand() < 0.032 ? 61 : 0);
    pixels.fill(Math.min(255, grey), i, i + 3);
    pixels[i + 3] = 255;
  }
  const map = new T.DataTexture(pixels, 512, 512);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function ground(scene: T.Scene) {
  const segX = 194,
    segZ = 218;
  const g = new T.PlaneGeometry(segX, segZ, segX, segZ).rotateX(-Math.PI / 2).translate(46, 0, 8);
  const points = g.getAttribute("position");
  const colors = new Float32Array(points.count * 3);
  // Reuse the terrain samples for water depth. Each texel is one metre.
  const depths = new Uint8Array(points.count);
  const rand = randomSequence(80);
  const grassA = new T.Color("#5f963c"),
    grassB = new T.Color("#cbce5a"),
    sand = new T.Color("#f1c67c"),
    c = new T.Color();
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i);
    const edge = land(x, z) ? 0 : closest({ x, z }, coast);
    const wave = Math.sin(x * 0.15 + z * 0.23) + 0.6 * Math.sin(z * 0.47 - x * 0.12) + 0.42 * Math.sin(z * 0.811 + x);
    c.copy(grassA).lerp(grassB, 0.47 + wave * 0.21 + rand() * 0.085);
    if (edge) c.lerp(sand, Math.min(1, edge * 0.48));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    const elevation = height(x, z) - edge * 0.61;
    points.setY(i, elevation);
    depths[i] = Math.round(T.MathUtils.clamp((-1.09 - elevation) / 8, 0, 1) * 255);
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  // Partition into a 2x2 grid after computing full-surface normals so seams
  // stay identical while off-screen quadrants frustum-cull cleanly.
  const posArr = points.array as Float32Array;
  const normArr = g.getAttribute("normal").array as Float32Array;
  const cols = segX + 1;
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const group = new T.Group();
  const tiles = 2;
  for (let tz = 0; tz < tiles; tz++) {
    const z0 = Math.floor((tz * segZ) / tiles),
      z1 = Math.floor(((tz + 1) * segZ) / tiles);
    for (let tx = 0; tx < tiles; tx++) {
      const x0 = Math.floor((tx * segX) / tiles),
        x1 = Math.floor(((tx + 1) * segX) / tiles);
      const w = x1 - x0 + 1,
        h = z1 - z0 + 1;
      const tPos = new Float32Array(w * h * 3),
        tNorm = new Float32Array(w * h * 3),
        tCol = new Float32Array(w * h * 3);
      for (let rz = 0; rz < h; rz++) {
        for (let rx = 0; rx < w; rx++) {
          const src = ((z0 + rz) * cols + (x0 + rx)) * 3;
          const dst = (rz * w + rx) * 3;
          tPos[dst] = posArr[src];
          tPos[dst + 1] = posArr[src + 1];
          tPos[dst + 2] = posArr[src + 2];
          tNorm[dst] = normArr[src];
          tNorm[dst + 1] = normArr[src + 1];
          tNorm[dst + 2] = normArr[src + 2];
          tCol[dst] = colors[src];
          tCol[dst + 1] = colors[src + 1];
          tCol[dst + 2] = colors[src + 2];
        }
      }
      const idx = new Uint16Array((w - 1) * (h - 1) * 6);
      let ptr = 0;
      for (let rz = 0; rz < h - 1; rz++) {
        for (let rx = 0; rx < w - 1; rx++) {
          const a = rz * w + rx,
            b = a + 1,
            d = a + w,
            e = d + 1;
          idx[ptr++] = a;
          idx[ptr++] = d;
          idx[ptr++] = b;
          idx[ptr++] = b;
          idx[ptr++] = d;
          idx[ptr++] = e;
        }
      }
      const tile = new T.BufferGeometry();
      tile.setAttribute("position", new T.BufferAttribute(tPos, 3));
      tile.setAttribute("normal", new T.BufferAttribute(tNorm, 3));
      tile.setAttribute("color", new T.BufferAttribute(tCol, 3));
      tile.setIndex(new T.BufferAttribute(idx, 1));
      tile.computeBoundingSphere();
      const mesh = new T.Mesh(tile, mat);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  g.dispose();
  scene.add(freezeStatic(group));
  const depth = new T.DataTexture(depths, 195, 219, T.RedFormat);
  depth.minFilter = depth.magFilter = T.LinearFilter;
  depth.needsUpdate = true;
  return depth;
}

const ribbonMaterials = new WeakMap<T.Texture, T.MeshLambertMaterial>();
let untexturedRibbonMaterial: T.MeshLambertMaterial | undefined;
function ribbonMaterial(map: T.Texture | null) {
  if (!map) return (untexturedRibbonMaterial ??= new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  let mat = ribbonMaterials.get(map);
  if (!mat) {
    mat = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide });
    ribbonMaterials.set(map, mat);
  }
  return mat;
}

export function ribbon(
  scene: T.Scene,
  c: T.CatmullRomCurve3,
  w: number,
  y: number,
  tint: string,
  offset = 0,
  rough = 0,
  map: T.Texture | null = null,
  repeat = 9
) {
  const uvs: number[] = [];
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
      if (map) uvs.push(x / repeat, z / repeat);
      verts.push(x, height(x, z) + y, z);
      colors.push(color.r, color.g, color.b);
      const j = i * (count + 1) + lane;
      if (i && lane) idx.push(j - count - 2, j - count - 1, j - 1, j - count - 1, j, j - 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  if (map) g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, ribbonMaterial(map));
  mesh.receiveShadow = true;
  scene.add(freezeStatic(mesh));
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
  scene.add(freezeStatic(b.finish(56)));
}

export function landscape(scene: T.Scene, k: Palette) {
  const rand = randomSequence(91);
  const depth = ground(scene);
  const details = new Batch(k, false);
  const grit = roadSurface();
  for (const [i, c] of Array.from(roads.entries())) {
    const y = 0.025 + i * 0.008;
    const w = roadHalfWidth(i);
    ribbon(scene, c, w, y, "#e9a16a", 0, 0.406, grit);
    for (const s of [-1, 1]) ribbon(scene, c, 0.436, y + 0.004, "#f0b47a", s * 1.16, 0.224, grit);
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
  ribbon(
    scene,
    curve([
      [54.5, 87],
      [54.7, 90],
      [54, 93],
      [53.8, 96],
      [54, 98.3],
    ]),
    0.84,
    0.06,
    "#ecd3a4",
    0,
    0.17,
    grit
  );
  for (const path of sidewalks) {
    if (path !== bayWalk) {
      ribbon(scene, path, 0.57, 0.079, "#e7c99b", 0, 0, grit);
      continue;
    }
    // The promenade curves off the road and widens onto a wooden lookout.
    ribbon(scene, path, 0.82, 0.078, "#e7c5a4", -0.19, 0, grit);
    ribbon(scene, path, 0.11, 0.098, "#ffddaf", 0.53);
    const count = Math.floor(path.getLength() / 1.36);
    for (let i = 1; i < count; i++) {
      const t = i / count,
        p = path.getPointAt(t),
        v = path.getTangentAt(t);
      const x = p.x - v.z * 0.19,
        z = p.z + v.x * 0.19;
      const slope = height(x + v.z * 0.5, z - v.x * 0.5) - height(x - v.z * 0.5, z + v.x * 0.5);
      details.box("#ac907a", x, height(x, z) + 0.079, z, 1.62, 0.03, 0.024, Math.atan2(v.x, v.z), 0, slope);
    }
  }
  ribbon(
    scene,
    curve([
      [15, 28],
      [21, 29],
      [28, 29],
      [28, 40],
      [25, 44],
      [22.5, 48],
      [22.5, 54],
    ]),
    0.81,
    0.068,
    "#deb272",
    0,
    0.14,
    grit
  );
  scene.add(freezeStatic(details.finish(48)));
  railway(scene, k);
  return depth;
}

// Tileable, filtered value noise shared by the sky and sea.
function noiseMap() {
  const rand = randomSequence(418);
  const data = Uint8Array.from({ length: 256 * 256 }, () => rand() * 256);
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.generateMipmaps = true;
  noise.minFilter = T.LinearMipmapLinearFilter;
  noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  return noise;
}

export function atmosphere(scene: T.Scene, depth: T.DataTexture) {
  const noise = noiseMap();
  const uniforms = { time: { value: 0 }, dusk: { value: 0 }, grain: { value: noise } };
  const sky = new T.Mesh(
    new T.SphereGeometry(475, 40, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;
        void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      uniforms,
      fragmentShader: `
      varying vec3 v;
      uniform float time, dusk;
      uniform sampler2D grain;
      float noiseAt(vec2 p){ return texture2D(grain,p/256.).r; }
      void main(){
        vec3 d=normalize(v);
        float h=max(0.,d.y);
        vec3 col=mix(vec3(1.,.80,.59),vec3(.28,.67,.88),smoothstep(-.035,.32,h));
        col=mix(col,vec3(.085,.41,.68),smoothstep(.22,.82,h));
        float sun=max(0.,dot(d,normalize(vec3(-.55,.158,-1.))));
        col+=vec3(1.,.49,.18)*(.18*pow(sun,9.)+.22*pow(sun,74.));
        vec2 uv=d.xz/(h+.09)*2.85+vec2(11.+time*.038,23.);
        float n=.55*noiseAt(uv)+.27*noiseAt(uv*2.23)+.13*noiseAt(uv*5.1)+.05*noiseAt(uv*12.);
        float clouds=smoothstep(.522,.623,n)*smoothstep(.012,.21,h);
        vec3 cloud=mix(vec3(1.,.955,.84),vec3(.96,.84,.81),smoothstep(.61,.78,n));
        col=mix(col,cloud,clouds*.82);
        col+=vec3(1.,.79,.49)*(.29*pow(sun,270.)+smoothstep(.99954,.99965,sun));
        vec3 evening=mix(vec3(1.,.472,.29),vec3(.27,.226,.46),smoothstep(.0,.24,h));
        evening=mix(evening,vec3(.029,.053,.20),smoothstep(.16,.54,h));
        evening=mix(evening,vec3(.93,.426,.41),clouds*(1.-smoothstep(.0,.44,h))*.73);
        evening+=vec3(1.,.52,.24)*.37*pow(sun,11.);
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
      uniforms: { ...uniforms, bathymetry: { value: depth } },
      vertexShader: `varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      varying vec3 p;
      uniform float time, dusk;
      uniform sampler2D grain, bathymetry;
      void main(){
        vec2 uv=(p.xz+vec2(51.5,101.5))/vec2(195.,219.);
        vec2 edge=min(uv,1.-uv);
        float depth=mix(8.,texture2D(bathymetry,uv).r*8.,smoothstep(0.,.024,min(edge.x,edge.y)));
        vec2 q=p.xz*vec2(.004,.014);
        float chop=texture2D(grain,q+vec2(time*.001,-time*.002)).r;
        float wave=texture2D(grain,q*2.3+vec2(-time*.002,chop*.006)).r;
        float ripple=chop*.55+wave*.45;
        vec3 view=normalize(p-cameraPosition);
        float dist=distance(cameraPosition,p);
        vec3 water=mix(vec3(.27,.84,.72),vec3(.065,.49,.63),smoothstep(.05,7.,depth+ripple));
        float reflection=pow(max(dot(view.xz,normalize(vec2(-.55,-1.))),0.),10.);
        water+=vec3(.12,.19,.17)*(ripple-.38);
        water=mix(water,vec3(.99,.83,.62),reflection*.3+smoothstep(24.,165.,dist)*.43);
        float glints=smoothstep(.79,.89,ripple+.11*reflection);
        float tide=depth+.21*sin(time*1.45+p.x*.5)+ripple*.64;
        float foam=1.-smoothstep(.49,.94,tide);
        foam+=.54*(1.-smoothstep(.015,.11,abs(tide-1.18)))*smoothstep(.34,.71,wave);
        water=mix(water,vec3(.96,1.,.88),clamp(glints+foam,0.,1.));
        water=mix(water,vec3(.99,.85,.68),smoothstep(93.,260.,dist));
        gl_FragColor=vec4(mix(water,water*vec3(.42,.35,.56),dusk),1.);
      }`,
    })
  );
  sea.position.y = -1.09;
  scene.add(sea);
  // Distant ridges stay beyond the playable coast. A low-contrast base fades
  // into the sea haze, with progressively paler layers towards the horizon.
  const rand = randomSequence(77);
  const ridges: T.MeshBasicMaterial[] = [];
  for (let layer = 0; layer < 3; layer++) {
    const ridge = new T.PlaneGeometry(1, 1, 220, 1);
    const pos = ridge.getAttribute("position");
    const colors = [];
    const base = new T.Color("#ecd5bc");
    const peak = new T.Color(["#7199a1", "#a1adba", "#cebfc3"][layer]);
    for (let i = 0; i <= 220; i++) {
      const a = 1.34 + (i / 220) * 3.65;
      const r = 191 + layer * 52;
      const x = Math.cos(a) * r + 36,
        z = Math.sin(a) * r;
      const summit = 13 + layer * 8 + 5 * Math.sin(13 * a + layer) + 2 * Math.sin(28 * a) + rand() * 1.6;
      // Ease both ends of the ridge below the sea instead of exposing a vertical seam.
      const h = T.MathUtils.lerp(-2, summit, T.MathUtils.smoothstep(Math.min(i, 220 - i), 0, 17));
      pos.setXYZ(i, x, h, z);
      pos.setXYZ(i + 221, x, -4, z);
      const tint = base.clone().lerp(peak, (h + 4) / (26 + layer * 8));
      colors.push(tint.r, tint.g, tint.b);
    }
    for (let i = 0; i <= 220; i++) colors.push(base.r, base.g, base.b);
    ridge.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false });
    ridges.push(material);
    scene.add(freezeStatic(new T.Mesh(ridge, material)));
  }
  return {
    update(time: number, camera: T.Camera, dusk = 0) {
      for (const mat of ridges) mat.color.setRGB(1 - 0.68 * dusk, 1 - 0.81 * dusk, 1 - 0.48 * dusk);
      uniforms.dusk.value = dusk;
      uniforms.time.value = time;
      sea.position.x = Math.max(0, camera.position.x - 40);
      sky.position.copy(camera.position);
    },
    dispose() {
      noise.dispose();
      depth.dispose();
    },
  };
}
