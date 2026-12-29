import * as T from "three";

import type { Build } from "../../core/types";
import { Town, type Mat } from "./kit";
import { lots } from "./lots";
import { mirror } from "../shops/mirror";
import { clock, materials, NEAR, seen } from "./mats";
import { atlas, fonts } from "./print";
import { north, plaza, square } from "./town";

const bulb = () => {
  const glass = new T.IcosahedronGeometry(0.03, 1).toNonIndexed(), cap = new T.CylinderGeometry(0.014, 0.022, 0.03, 6).toNonIndexed();
  cap.translate(0, 0.035, 0);
  const g = new T.BufferGeometry(), p: number[] = [], n: number[] = [], c: number[] = [];
  for (const [part, tone] of [[glass, [0.9, 0.84, 0.68]], [cap, [0.3, 0.22, 0.12]]] as const) {
    const a = part.getAttribute("position"), b = part.getAttribute("normal");
    for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); const l = part === glass ? Math.hypot(a.getX(i), a.getY(i), a.getZ(i)) : 1; n.push(part === glass ? a.getX(i) / l : b.getX(i), part === glass ? a.getY(i) / l : b.getY(i), part === glass ? a.getZ(i) / l : b.getZ(i)); c.push(...tone); }
  }
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  return g;
};
const SHADOW: Mat[] = ["clap", "brick", "paint", "slate", "roof", "stone", "cloth"];

export const build: Build = async (ctx) => {
  await fonts();
  const { texture, at } = atlas(), town = new Town(), group = new T.Group(), mats = materials(ctx, texture);
  town.words = at;
  lots(town); north(town); plaza(town); square(town);
  for (const [key, soup] of town.soups) {
    if (!soup.n) continue;
    const kind = key.split("/")[1] as Mat, mesh = new T.Mesh(soup.geometry(kind), mats[kind]);
    mesh.name = `upper/${key}`; mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = kind !== "print"; mesh.castShadow = SHADOW.includes(kind);
    if (kind === "grime") mesh.renderOrder = 1;
    if (kind === "print") mesh.renderOrder = 2;
    group.add(mesh);
  }
  const shape = bulb(), lit = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, emissive: "#ffb45a", emissiveIntensity: 0.22 }), m = new T.Matrix4();
  for (const [key, l] of town.bulbs) {
    const mesh = new T.InstancedMesh(shape, lit, l.length / 3);
    for (let i = 0; i < l.length; i += 3) mesh.setMatrixAt(i / 3, m.makeTranslation(l[i], l[i + 1], l[i + 2]));
    mesh.name = `upper/${key}/bulbs`; mesh.computeBoundingSphere(); mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }
  town.soups.clear(); town.bulbs.clear();
  const reflect = mirror(ctx, group, NEAR, seen, ctx.low ? 512 : 1024, T.UnsignedByteType);
  return { group, solids: town.solids, after: reflect.after, update: (dt) => { if (!ctx.calm) clock.value += dt; reflect.update(); } };
};
