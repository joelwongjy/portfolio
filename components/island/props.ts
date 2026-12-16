import * as T from "three";
import { Demos } from "./demos";
import { print } from "./prints";
import { Batch, ink, ivory, Palette } from "./shapes";

// A shipping label sits on the middle carton of the Blender truck.
// The live indicator lights the phone rig already on the fish counter.
export function marketProp(model: string, k: Palette, demo: Demos) {
  const group = new T.Group();
  let update = (_t: number, _near = true) => {};
  if (model === "Parcel") {
    const labels = ["TUNA", "SALMON"].map((name) => {
      const tag = new Batch(k, false);
      tag.sign(name, 0.1, 1.505, 0.659, 0.953, 0.321, ivory, ink);
      group.add(tag.finish());
      return tag.group;
    });
    update = () => {
      group.visible = demo.packed;
      labels[0].visible = demo.product === "Tuna";
      labels[1].visible = !labels[0].visible;
    };
  } else if (model === "ShopBag") {
    const light = new T.Mesh(new T.TorusGeometry(0.387, 0.034, 8, 40), new T.MeshBasicMaterial({ color: "#fffadc" }));
    light.position.set(-1.17, 2.209, 0.793);
    // The model has a painted red LIVE panel. Cover it with an unlit
    // display while the phone is off, including after the order is placed.
    const display = new Batch(k, false);
    display.box("#172630", 1.228, 1.015, 0.903, 0.904, 0.426, 0.084);
    display.ball("#71918e", 1.228, 1.015, 0.948, 0.061);
    group.add(light, display.finish());
    update = () => {
      group.visible = true;
      light.visible = demo.live;
      display.group.visible = !demo.live;
    };
  } else if (model === "Lock") {
    const signal = new T.MeshBasicMaterial();
    const led = new T.Mesh(k.disc, signal);
    led.position.set(-0.13, 1.322, 1.22);
    led.scale.set(0.171, 0.018, 0.171);
    led.rotation.x = Math.PI / 2;
    group.add(led);
    update = () => {
      signal.color.set(demo.unlocked ? "#51ffd2" : "#ff563d");
    };
  } else if (model === "Java") {
    // The A-frame doubles as the tutorial timetable.
    const menu = new Batch(k);
    for (const s of [-1, 1]) {
      menu.box(ink, 1.156 + s * 0.417, 0.587, 1.062, 0.075, 0.917, 0.078, 0, -0.23);
      menu.box(ink, 1.156 + s * 0.417, 0.587, 0.84, 0.075, 0.917, 0.078, 0, 0.23);
    }
    menu.box("#b57742", 1.156, 0.645, 1.066, 0.943, 0.827, 0.077, 0, -0.23);
    const lesson = print(512, 448, (c) => {
      c.fillStyle = "#163431";
      c.fillRect(0, 0, 512, 448);
      c.textAlign = "center";
      c.fillStyle = "#ffc460";
      c.font = "bold 149px Georgia";
      c.fillText("Java", 256, 145);
      c.fillStyle = ivory;
      c.fillRect(49, 198, 414, 5);
      c.font = "700 87px Barlow";
      c.fillText("CS2030S", 256, 307);
      c.fillText("CS2030", 256, 404);
    });
    menu.add(k.plane, lesson, 1.156, 0.657, 1.112, 0.856, 0.741, 1, 0, -0.23);
    menu.group.position.set(0.46, 0.051, 0.16);
    menu.group.scale.set(0.817, 0.767, 0.817);
    group.add(menu.finish());
    // Fine tendrils rise from the two filled cups below the espresso machine.
    const steam = new T.MeshBasicMaterial({ color: "#fff8e9", transparent: true, opacity: 0.39, depthWrite: false });
    const vapour = new T.InstancedMesh(k.ball, steam, 12);
    vapour.frustumCulled = false;
    const drop = new T.Object3D();
    const coffee = new Batch(k, false);
    for (const x of [0.955, 1.226]) coffee.cylinder("#683627", x, 1.665, 0.639, 0.194, 0.01);
    group.add(vapour, coffee.finish());
    let steamPosed = false;
    update = (t, near = true) => {
      if (steamPosed && !near) return;
      steamPosed = true;
      for (let i = 0; i < 12; i++) {
        const u = (t * 0.71 + i / 6 + (i < 6 ? 0 : 0.31)) % 1;
        drop.position.set(
          (i < 6 ? 0.955 : 1.226) + Math.sin(7 * u + t * 3) * 0.036 * u,
          1.676 + u * 0.434,
          0.639 + u * 0.047
        );
        drop.scale.set(0.038, 0.102, 0.04).multiplyScalar(Math.sin(Math.PI * u));
        drop.updateMatrix();
        vapour.setMatrixAt(i, drop.matrix);
      }
      vapour.instanceMatrix.needsUpdate = true;
    };
  }
  return { group, update };
}

export function terminals(parent: T.Group, k: Palette, demo: Demos) {
  const editor = print(640, 390, () => {});
  for (const side of [-1, 1]) {
    const screen = new T.Mesh(k.plane, editor);
    screen.scale.set(1.099, 0.67, 1);
    screen.position.set(side * 0.635, 0.146, 0.246);
    parent.add(screen);
  }
  const art = new Image();
  let last: string | undefined;
  art.onload = () => {
    last = undefined;
  };
  art.src = "/projects/peerprep.jpg";
  return () => {
    if (last === demo.code) return;
    last = demo.code;
    const c = (editor.map!.image as HTMLCanvasElement).getContext("2d")!;
    c.fillStyle = "#19191c";
    c.fillRect(0, 0, 640, 390);
    if (art.naturalWidth) c.drawImage(art, 184, 339, 490, 105, 20, 1, 385, 82.5);
    else {
      c.fillStyle = "#fff";
      c.font = "700 48px Outfit";
      c.fillText("PeerPrep", 32, 60);
    }
    c.fillStyle = "#282a34";
    c.fillRect(0, 89, 640, 301);
    c.fillStyle = "#ffde83";
    c.font = "bold 54px monospace";
    const chars = Array.from(last);
    const columns = chars.length <= 20 ? 20 : 16;
    const lines = last
      ? Array.from({ length: Math.ceil(chars.length / columns) }, (_, i) =>
          chars.slice(i * columns, (i + 1) * columns).join("")
        )
      : ["int[] a = {1,2};", "int[] b = a;", "b[0] = 42;"];
    lines.forEach((line, i) => c.fillText(line, 32, 159 + i * 82, 574));
    editor.map!.needsUpdate = true;
  };
}

// Use the app icon from Joel's original artwork. The date belongs on the
// monitor and the remaining days are on the paper calendar next to it.
export function wadioMonitor() {
  const material = print(864, 488, () => {});
  const art = new Image();
  let date = "";
  const draw = () => {
    const c = (material.map!.image as HTMLCanvasElement).getContext("2d")!;
    c.fillStyle = "#182435";
    c.fillRect(0, 0, 864, 488);
    if (art.naturalWidth) {
      c.save();
      c.beginPath();
      c.roundRect(58, 84, 221, 221, 43);
      c.clip();
      c.drawImage(art, 326, 129, 210, 210, 58, 84, 221, 221);
      c.restore();
    }
    c.fillStyle = "#fff8e9";
    c.font = "700 99px Outfit";
    c.fillText("Wadio", 318, 186);
    c.fillStyle = "#ffae84";
    c.font = "500 45px Outfit";
    c.fillText("ORD countdown", 320, 257);
    if (date) {
      const day = new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
      c.font = "500 58px Outfit";
      c.fillStyle = "#f2eedf";
      c.fillText(day, 62, 407, 737);
    }
    material.map!.needsUpdate = true;
  };
  art.onload = draw;
  art.src = "/projects/wadio.jpg";
  draw();
  return {
    material,
    setDate(value: string) {
      if (value === date) return;
      date = value;
      draw();
    },
  };
}
