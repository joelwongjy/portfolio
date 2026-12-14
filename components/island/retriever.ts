import * as T from "three";
import { Companion } from "./companion";
import { height } from "./map";
import { Batch, ivory, Palette } from "./shapes";

export function retriever(scene: T.Scene, k: Palette, face: T.Group) {
  const coat = "#ffad43",
    body = new Batch(k),
    tail = new Batch(k),
    contact = new Batch(k, false);
  const root = new T.Group(),
    head = face.clone();
  root.name = "Retriever";
  head.position.set(0, 0.75, -0.339);
  body.ball(coat, 0, 0.46, 0, 0.488, 0.526, 0.966);
  body.ball(ivory, 0, 0.429, -0.252, 0.408, 0.444, 0.496);
  body.cylinder("#c7432f", 0, 0.61, -0.296, 0.492, 0.087, -0.21);
  body.ball("#ffd251", 0, 0.539, -0.547, 0.102, 0.108, 0.04);
  tail.beam(coat, [0, 0, 0], [0, 0.16, 0.25], 0.133);
  tail.beam(ivory, [0, 0.16, 0.25], [0, 0.32, 0.37], 0.109);
  tail.ball(ivory, 0, 0.32, 0.37, 0.109);
  tail.group.position.set(0, 0.481, 0.382);
  body.group.add(tail.finish(), head);
  const legs: { part: T.Group; phase: number }[] = [];
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      const leg = new Batch(k);
      leg.round(coat, 0, -0.163, 0, 0.142, 0.353, 0.156, 0.064);
      leg.round(ivory, 0, -0.325, -0.026, 0.152, 0.139, 0.211, 0.065);
      leg.group.position.set(s * 0.144, 0.383, 0.267 * f);
      body.group.add(leg.finish());
      legs.push({ part: leg.group, phase: s * f });
    }
  contact.shadow(0, 0.012, 0, 1.32, 1.93);
  root.add(body.finish(), contact.finish());
  const ball = new Batch(k);
  ball.ball("#ddf838", 0, 0, 0, 0.257);
  for (const side of [-1, 1]) ball.add(new T.TorusGeometry(0.103, 0.009, 5, 24), ivory, 0, 0, side * 0.073, 1, 1, 1);
  ball.group.name = "Tennis ball";
  scene.add(root, ball.finish());
  root.visible = ball.group.visible = false;
  const muzzle = new T.Vector3();
  return (dog: Companion, t: number, visible: boolean) => {
    root.visible = visible && !!dog.pos;
    ball.group.visible = false;
    if (!root.visible || !dog.pos) return;
    const { x, z } = dog.pos;
    root.position.set(x, height(x, z) + 0.035, z);
    root.rotation.y = -dog.yaw;
    const swing = Math.sin(dog.stride) * dog.pace;
    body.group.position.y = 0.063 * Math.abs(swing) + 0.009 * Math.sin(4 * t);
    for (const { part, phase } of legs) part.rotation.x = swing * phase * 0.758;
    tail.group.rotation.y = Math.sin(t * 13.5) * (0.7 + 0.24 * dog.pace);
    const tossed = dog.ball;
    const sniff = tossed ? Math.max(0, 1 - Math.hypot(x - tossed.x, z - tossed.z) / 2) : 0;
    head.rotation.set(-0.65 * sniff + 0.1 + 0.06 * swing, 0, 0.17 * Math.sin(t * 2) * (1 - dog.pace));
    head.position.y = 0.75 - 0.26 * sniff;
    if (tossed) {
      ball.group.visible = true;
      ball.group.position.set(tossed.x, height(tossed.x, tossed.z) + tossed.lift + 0.035, tossed.z);
      ball.group.rotation.x = t * 9;
    } else if (dog.carrying) {
      ball.group.visible = true;
      ball.group.position.copy(head.localToWorld(muzzle.set(0, -0.159, -0.362)));
    }
  };
}
