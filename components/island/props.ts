import * as T from "three";
import { Demos } from "./demos";
import { print } from "./prints";
import { Batch, ink, ivory, Palette } from "./shapes";

export function marketProp(model: string, k: Palette, demo: Demos) {
  const b = new Batch(k, false);
  const red = "#ff533c",
    gold = "#ffbd43";
  let visible = () => true;
  let move = (t: number) => {};
  if (model === "Parcel") {
    b.round("#1b6969", 0, 0, 0, 1.23, 0.694, 0.5, 0.043);
    b.box(gold, 0, 0.274, 0, 1.253, 0.081, 0.51);
    for (const x of [-0.489, 0.489]) b.box(ivory, x, 0, 0, 0.066, 0.716, 0.513);
    const tags = ["TUNA", "SALMON"].map((label) => {
      const tag = new Batch(k, false);
      tag.sign(label, 0, 0, 0.259, 0.898, 0.338, ivory, ink);
      b.group.add(tag.finish());
      return tag.group;
    });
    visible = () => demo.packed;
    move = (t) => {
      tags[0].visible = demo.product === "Tuna";
      tags[1].visible = !tags[0].visible;
      b.group.position.set(0.72, 1.755, 0.962 + 0.018 * Math.sin(t * 4));
    };
  } else if (model === "ShopBag") {
    b.sign("ON AIR", -0.02, 2.711, 0.593, 1.014, 0.321, "#fd2b57", "#ffffff");
    for (let j = 0; j < 3; j++) b.ball(j === 1 ? ivory : red, -1.46 + j * 0.151, 2.76 + j * 0.082, 0.751, 0.083);
    visible = () => demo.live;
    move = (t) => {
      b.group.position.y = 0.041 * Math.sin(t * 5);
    };
  } else if (model === "Volunteer") {
    b.add(new T.TorusGeometry(0.49, 0.111, 8, 32), red, 0, 0, 0);
    for (let i = 0; i < 4; i++)
      b.add(new T.TorusGeometry(0.49, 0.115, 8, 6, 0.319), ivory, 0, 0, 0, 1, 1, 1, 0, 0, (i * Math.PI) / 2);
    visible = () => demo.rescued;
    move = (t) => {
      b.group.position.set(0.16, 2.29 + 0.052 * Math.sin(t * 3), 0.16);
      b.group.rotation.x = -1.29;
    };
  } else if (model === "Java") {
    for (const x of [0.962, 1.221])
      for (let j = 0; j < 4; j++) b.ball(ivory, x, 1.721 + j * 0.138, 0.707, 0.061, 0.121, 0.072);
    visible = () => demo.coffee;
    move = (t) => {
      b.group.position.set(0.037 * Math.sin(t * 5), (t * 0.43) % 0.138, 0);
    };
  } else if (model === "Florist") {
    const blooms = Array.from({ length: 8 }, (_, i) => {
      const flower = new Batch(k, false),
        x = ((i % 4) - 1.5) * 0.157,
        y = 1.67 + (i % 3) * 0.137;
      flower.beam("#41804a", [0, 1.367, 0.8], [x, y, 0.84], 0.021);
      for (let j = 0; j < 5; j++)
        flower.ball(i % 2 ? red : ivory, x + 0.064 * Math.sin(j * 1.257), y + 0.064 * Math.cos(j * 1.257), 0.85, 0.097);
      flower.ball(gold, x, y, 0.892, 0.077);
      b.group.add(flower.finish());
      return flower.group;
    });
    move = () => blooms.forEach((o, i) => (o.visible = demo.flowers > i * 10));
  } else if (model === "Orchard") {
    const votes = [-1, 1].map((s, i) => {
      const stack = new Batch(k, false);
      for (let j = 0; j < 3; j++) stack.ball(i ? "#87bc37" : red, s * (0.383 + 0.171 * j), 1.47, 0.82, 0.192);
      b.group.add(stack.finish());
      return stack.group;
    });
    move = (t) =>
      votes.forEach((o, i) => {
        o.visible = demo.votes[i] > 0;
        o.position.y = 0.144 * Math.min(4, demo.votes[i]) + 0.047 * Math.sin(t * 4);
      });
  } else if (model === "Assembly") {
    b.ball("#52ccca", 0, 0, 0, 0.662, 0.264, 0.187);
    b.add(k.cone, gold, 0.325, 0, 0, 0.331, 0.27, 0.146, 0, 0, Math.PI / 2);
    b.ball(ink, -0.171, 0.033, 0.088, 0.055);
    visible = () => demo.spinning;
    move = (t) => {
      b.group.position.set(0.284 + 0.664 * Math.sin(t * 3.8), 2.12 + 0.287 * Math.cos(t * 3.8), 0.859);
      b.group.rotation.z = 0.23 * Math.sin(t * 7);
    };
  }
  const group = b.finish();
  return {
    group,
    update(t: number) {
      group.visible = visible();
      if (group.visible) move(t);
    },
  };
}
export function terminals(parent: T.Group, k: Palette, demo: Demos) {
  const editor = print(640, 390, () => {});
  for (const side of [-1, 1]) {
    const screen = new T.Mesh(k.plane, editor);
    screen.scale.set(1.099, 0.67, 1);
    screen.position.set(side * 0.635, 0.146, 0.246);
    parent.add(screen);
  }
  let last: string | undefined;
  return () => {
    if (last === demo.code) return;
    last = demo.code;
    const c = (editor.map!.image as HTMLCanvasElement).getContext("2d")!;
    c.fillStyle = "#0b2d42";
    c.fillRect(0, 0, 640, 390);
    c.fillStyle = "#6fe7be";
    c.font = "700 42px Outfit";
    c.fillText("●  PeerPrep", 32, 62);
    c.fillStyle = "#ffde83";
    c.font = "bold 54px monospace";
    const chars = Array.from(last);
    const lines = last
      ? Array.from({ length: Math.ceil(chars.length / 16) }, (_, i) => chars.slice(i * 16, i * 16 + 16).join(""))
      : ["function add(", "  a, b) {", "  return a+b }"];
    lines.forEach((line, i) => c.fillText(line, 32, 159 + i * 82, 574));
    editor.map!.needsUpdate = true;
  };
}
