import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const ink = "#263541",
  ivory = "#fff1cd",
  wood = "#915039",
  glass = "#33768b",
  metal = "#97b8bd";
type Paint = string | T.Material;
const up = new T.Vector3(0, 1, 0);

export function texture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class Palette {
  cube = new T.BoxGeometry();
  ball = new T.IcosahedronGeometry(0.5, 1);
  rock = new T.DodecahedronGeometry(0.5);
  pole = new T.CylinderGeometry(0.5, 0.5, 1, 10);
  disc = new T.CylinderGeometry(0.5, 0.5, 1, 32);
  cone = new T.CylinderGeometry(0.03, 0.5, 1, 10);
  leaf = new T.ConeGeometry(0.5, 1, 4);
  plane = new T.PlaneGeometry();
  paint = new T.MeshLambertMaterial();
  bulb = new T.MeshBasicMaterial({ color: "#fff2be" });
  foliage = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  shade = new T.MeshBasicMaterial({
    map: texture(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "#281c36a6");
      g.addColorStop(0.55, "#392e435a");
      g.addColorStop(1, "#43323a00");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    }),
    transparent: true,
    depthWrite: false,
  });
  window = new T.MeshPhongMaterial({
    map: texture(16, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, "#1d4050");
      g.addColorStop(0.5, "#497b87");
      g.addColorStop(0.7, "#70b8bc");
      g.addColorStop(0.74, "#41727a");
      g.addColorStop(1, "#1e4045");
      c.fillStyle = g;
      c.fillRect(0, 0, 16, 128);
    }),
    shininess: 30,
  });
  // A static coastal panorama gives curved trim a moving horizon highlight without
  // rendering six extra views of the world every frame.
  horizon = (() => {
    const map = texture(512, 256, (ctx) => {
      const sky = ctx.createLinearGradient(0, 0, 0, 256);
      for (const [at, color] of [
        [0, "#256499"],
        [0.38, "#96d6f4"],
        [0.48, "#fff7d9"],
        [0.5, "#ffe7be"],
        [0.51, "#344a53"],
        [0.58, "#5c544b"],
        [0.72, "#cf926e"],
        [1, "#493732"],
      ] as const)
        sky.addColorStop(at, color);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#34505a";
      for (let i = 0; i < 64; i++) {
        const h = 6 + 4 * Math.sin(i * 2.7) + 3 * Math.cos(i * 0.43);
        ctx.fillRect(i * 8, 132 - h, 8, h);
      }
    });
    map.mapping = T.EquirectangularReflectionMapping;
    return map;
  })();
  enamel = new T.MeshPhongMaterial({
    color: "#12b7af",
    specular: "#ffe3ba",
    shininess: 66,
    envMap: this.horizon,
    combine: T.AddOperation,
    reflectivity: 0.16,
  });
  chrome = new T.MeshPhongMaterial({
    color: "#9bbec2",
    specular: 0xffffff,
    shininess: 64,
    envMap: this.horizon,
    combine: T.MixOperation,
    reflectivity: 0.76,
  });
  rounds = new Map<string, T.BufferGeometry>();
  signs = new Map<string, T.MeshBasicMaterial>();
  private sharedSet?: Set<unknown>;
  rounded(w: number, h: number, d: number, r: number) {
    const key = [w, h, d, r].join("/");
    if (!this.rounds.has(key)) {
      const geo = new RoundedBoxGeometry(w, h, d, 2, r);
      this.rounds.set(key, geo);
      this.sharedSet?.add(geo);
    }
    return this.rounds.get(key)!;
  }
  isShared(resource: unknown) {
    if (!this.sharedSet) {
      this.sharedSet = new Set<unknown>([
        this.cube,
        this.ball,
        this.rock,
        this.pole,
        this.disc,
        this.cone,
        this.leaf,
        this.plane,
        this.paint,
        this.bulb,
        this.foliage,
        this.shade,
        this.shade.map,
        this.window,
        this.window.map,
        this.horizon,
        this.enamel,
        this.chrome,
      ]);
      this.rounds.forEach((g) => this.sharedSet!.add(g));
      this.signs.forEach((m) => {
        this.sharedSet!.add(m);
        if (m.map) this.sharedSet!.add(m.map);
      });
    }
    return this.sharedSet.has(resource);
  }
  trackShared(resource: unknown) {
    this.sharedSet?.add(resource);
  }
}

export function freezeStatic(root: T.Object3D) {
  root.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
  return root;
}

// A batch collects transforms so hundreds of small painted parts share a draw call.
export class Batch {
  group = new T.Group();
  private parts = new Map<
    string,
    { shape: T.BufferGeometry; material: T.Material; matrices: T.Matrix4[]; colors: T.Color[]; cast: boolean }
  >();
  private temp = new T.Object3D();
  constructor(public kit: Palette, public casts = true) {}
  add(
    shape: T.BufferGeometry,
    paint: Paint,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    ry = 0,
    rx = 0,
    rz = 0,
    rotation?: T.Quaternion
  ) {
    const material =
      typeof paint === "string" ? (shape.hasAttribute("color") ? this.kit.foliage : this.kit.paint) : paint;
    const cast = this.casts && shape !== this.kit.plane;
    const key = shape.id + "-" + material.id + "-" + cast;
    if (!this.parts.has(key)) this.parts.set(key, { shape, material, matrices: [], colors: [], cast });
    const p = this.parts.get(key)!;
    const o = this.temp;
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    if (rotation) o.quaternion.copy(rotation);
    else o.rotation.set(rx, ry, rz, "YXZ");
    o.updateMatrix();
    p.matrices.push(o.matrix.clone());
    if (typeof paint === "string") p.colors.push(new T.Color(paint));
  }
  box(p: Paint, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, rx = 0, rz = 0) {
    this.add(this.kit.cube, p, x, y, z, w, h, d, ry, rx, rz);
  }
  round(p: Paint, x: number, y: number, z: number, w: number, h: number, d: number, r = 0.08, ry = 0, rx = 0, rz = 0) {
    this.add(this.kit.rounded(w, h, d, r), p, x, y, z, 1, 1, 1, ry, rx, rz);
  }
  ball(p: Paint, x: number, y: number, z: number, w: number, h = w, d = w) {
    this.add(this.kit.ball, p, x, y, z, w, h, d);
  }
  cylinder(p: Paint, x: number, y: number, z: number, diam: number, h: number, rx = 0, rz = 0) {
    this.add(this.kit.disc, p, x, y, z, diam, h, diam, 0, rx, rz);
  }
  beam(p: Paint, a: number[], b: number[], size: number) {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = dir.length();
    this.add(
      this.kit.pole,
      p,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      size,
      len,
      size,
      0,
      0,
      0,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize())
    );
  }
  shadow(x: number, y: number, z: number, w: number, d = w) {
    this.add(this.kit.plane, this.kit.shade, x, y, z, w, d, 1, 0, -Math.PI / 2);
  }
  sign(text: string, x: number, y: number, z: number, w: number, h: number, bg = ink, fg = ivory, yaw = 0) {
    // Draw in the panel’s actual proportions. Using one 4:1 texture made
    // narrow labels look pinched and stretched the station names sideways.
    const W = w >= 4 ? 1536 : w >= 1.65 ? 1024 : 512;
    const H = Math.round((W * h) / w);
    const cacheKey = `${text}\0${W}x${H}\0${bg}\0${fg}`;
    let mat = this.kit.signs.get(cacheKey);
    if (!mat) {
      const map = texture(W, H, (c) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.fillStyle = fg;
        const transit = /ŌFUNA|SHŌNAN|EXIT|STATION|PARK|MARKET/i.test(text);
        const park =
          /MONORAIL|TOMORROWLAND|INTERCHANGE|CAROUSEL THEATER|MISSION TO MARS|AUTOPIA|PEOPLEMOVER|SPACE MOUNTAIN/.test(
            text
          );
        const face = transit
          ? "700 100px Barlow, sans-serif"
          : park
          ? "400 100px Audiowide, sans-serif"
          : "700 100px Outfit, sans-serif";
        c.font = face;
        const label = transit ? text : text.replace(/ +/g, " ");
        const m = c.measureText(label);
        const scale = Math.min(
          (W * 0.91) / m.width,
          (H * (transit ? 0.62 : 0.55)) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)
        );
        c.translate(W / 2, H / 2);
        c.scale(scale, scale);
        c.textAlign = "center";
        c.fillText(label, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      });
      mat = new T.MeshBasicMaterial({ map });
      this.kit.signs.set(cacheKey, mat);
      this.kit.trackShared(mat);
      this.kit.trackShared(map);
    }
    this.add(this.kit.plane, mat, x, y, z, w, h, 1, yaw);
  }
  finish(chunkSize = 0) {
    this.parts.forEach(({ shape, material, matrices, colors, cast }) => {
      const baseTris = shape.index ? shape.index.count / 3 : (shape.attributes.position?.count ?? 0) / 3;
      if (chunkSize > 0 && matrices.length > 24 && baseTris * matrices.length >= 24000) {
        let minX = Infinity,
          maxX = -Infinity,
          minZ = Infinity,
          maxZ = -Infinity;
        for (let i = 0; i < matrices.length; i++) {
          const e = matrices[i].elements;
          if (e[12] < minX) minX = e[12];
          if (e[12] > maxX) maxX = e[12];
          if (e[14] < minZ) minZ = e[14];
          if (e[14] > maxZ) maxZ = e[14];
        }
        if (maxX - minX > chunkSize * 1.15 || maxZ - minZ > chunkSize * 1.15) {
          const cells = new Map<string, number[]>();
          for (let i = 0; i < matrices.length; i++) {
            const e = matrices[i].elements;
            const key = Math.floor(e[12] / chunkSize) + "," + Math.floor(e[14] / chunkSize);
            let list = cells.get(key);
            if (!list) {
              list = [];
              cells.set(key, list);
            }
            list.push(i);
          }
          cells.forEach((indices) => {
            const mesh = new T.InstancedMesh(shape, material, indices.length);
            for (let j = 0; j < indices.length; j++) {
              const idx = indices[j];
              mesh.setMatrixAt(j, matrices[idx]);
              if (colors.length) mesh.setColorAt(j, colors[idx]);
            }
            mesh.computeBoundingSphere();
            mesh.receiveShadow = true;
            mesh.castShadow = cast;
            mesh.updateMatrix();
            mesh.matrixAutoUpdate = false;
            this.group.add(mesh);
          });
          return;
        }
      }
      const mesh = new T.InstancedMesh(shape, material, matrices.length);
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      colors.forEach((c, i) => mesh.setColorAt(i, c));
      mesh.computeBoundingSphere();
      mesh.receiveShadow = true;
      mesh.castShadow = cast;
      if (chunkSize > 0) {
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
      }
      this.group.add(mesh);
    });
    this.parts.clear();
    return this.group;
  }
}
