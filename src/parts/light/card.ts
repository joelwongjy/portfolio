import * as T from "three";

import { KERB_HEIGHT, LAMPS, LOTS } from "../../core/plan";

export const buildCard = () => {
  const g = new T.Group();
  const add = (geo: T.BufferGeometry, colour: string, x: number, y: number, z: number, o: T.MeshStandardMaterialParameters = {}) => {
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: colour, roughness: 0.85, ...o }));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const flat = (w: number, d: number, colour: string, x: number, y: number, z: number, r = 0.85) => add(new T.BoxGeometry(w, 0.1, d), colour, x, y - 0.05, z, { roughness: r });
  flat(11, 120, "#6f6e6d", 0.5, 0, -40);
  flat(3, 47, "#9a8f86", -6.6, KERB_HEIGHT, -22);
  flat(3, 47, "#9a8f86", 7.4, KERB_HEIGHT, -20);
  for (const l of LOTS) {
    const west = l.a[0] < 0, depth = 9, len = Math.abs(l.b[1] - l.a[1]);
    const cx = (l.a[0] + l.b[0]) / 2 + (west ? -depth / 2 : depth / 2), cz = (l.a[1] + l.b[1]) / 2;
    add(new T.BoxGeometry(depth, l.height - 3.3, len), l.colour, cx, 3.3 + (l.height - 3.3) / 2, cz);
    add(new T.BoxGeometry(depth - 1.4, 3.3, len), l.accent, cx + (west ? -0.7 : 0.7), 1.65, cz);
    add(new T.BoxGeometry(0.5, 0.35, len), l.trim, (l.a[0] + l.b[0]) / 2, l.height, cz);
    if (l.awning) { const a = add(new T.BoxGeometry(1.7, 0.05, len * 0.8), l.awning[0], (l.a[0] + l.b[0]) / 2 + (west ? 0.75 : -0.75), 3, cz); a.rotation.z = west ? -0.4 : 0.4; }
    for (let i = 0; i < 4; i++) add(new T.BoxGeometry(0.1, 1.7, 1), "#1c2226", (l.a[0] + l.b[0]) / 2, 5.8, l.a[1] + (l.b[1] - l.a[1]) * (i + 0.5) / 4, { roughness: 0.05 });
  }
  for (const [x, z] of LAMPS) add(new T.CylinderGeometry(0.05, 0.09, 3.6, 10), "#26332c", x, 1.8, z);
  const ball = new T.SphereGeometry(0.35, 48, 24);
  for (const [z, x] of [[-4, -1.2], [-4, 3.4], [-21, -1.4], [-21, 3.6], [-34, -2.6]]) {
    add(ball, "#7a7a7a", x, 0.35, z); add(ball, "#ffffff", x + 0.9, 0.35, z, { metalness: 1, roughness: 0.06 }); add(ball, "#c58f74", x + 1.8, 0.35, z, { roughness: 0.5 });
    add(ball, "#d8d4cc", x + 2.7, 0.35, z);
  }
  for (const [x, z] of [[2.9, -7], [-2.4, -9], [3.2, -15], [-3, -24], [1, -30]]) { add(new T.CapsuleGeometry(0.2, 1, 8, 16), "#3d5a86", x, 0.75, z); add(new T.SphereGeometry(0.13), "#c58f74", x, 1.6, z); }
  return g;
};
