import { height, Obstacle } from "./map";
import { print } from "./prints";
import { Scenery } from "./scenery";
import { Batch, ivory } from "./shapes";

// Artwork is applied to the painted fascia after the model loads. Width and
// height are in metres, with the logo fitted inside its own clear space.
const signs: Record<string, [string, number, number, number, number, number, number]> = {
  Orchard: ["gdsc.png", 0, 0.818, 0.819, 3.36, 0.566, 7.38],
  Volunteer: ["bantu.png", 0, 1.767, 0.705, 1.864, 0.474, 3.33],
  Florist: ["gdsc.png", 0, 0.818, 0.819, 3.36, 0.566, 7.38],
  Java: ["nus.png", 0.088, 0.854, 0.819, 1.906, 0.417, 5.6],
  Parcel: ["shopee.png", -1.23, 0.996, 0.839, 1.206, 0.425, 2.84],
  Assembly: ["propel.svg", -0.49, 0.996, 0.684, 1.97, 0.531, 2.76],
  Lock: ["kisi.png", -1.029, 2.987, 0.908, 1.94, 0.469, 3.76],
  ShopBag: ["tiktok-white.svg", -0.498, 1.034, 0.872, 2.42, 0.72, 3.72],
};
export function marketSign(b: Batch, model: string, title: string) {
  const [file, x, y, z, w, h, ratio] = signs[model];
  const dark = model === "ShopBag";
  const width = 1024,
    rows = Math.round((width * h) / w);
  const paint = print(width, rows, (c) => {
    c.fillStyle = dark ? "#172630" : "#fff8e7";
    c.fillRect(0, 0, width, rows);
    c.fillStyle = dark ? ivory : "#16463c";
    c.textAlign = "center";
    c.font = "700 " + Math.floor(rows * 0.78) + "px Outfit";
    c.fillText(title, 512, rows * 0.78, 920);
  });
  const logo = new Image();
  logo.onload = () => {
    const c = (paint.map!.image as HTMLCanvasElement).getContext("2d")!;
    c.fillStyle = dark ? "#172630" : "#fff8e7";
    c.fillRect(0, 0, width, rows);
    const a = Math.min(964, rows * ratio * 0.87);
    c.drawImage(logo, (width - a) / 2, (rows - a / ratio) / 2, a, a / ratio);
    paint.map!.needsUpdate = true;
  };
  logo.src = "/" + file;
  b.add(b.kit.plane, paint, x, y, z, w, h);
}

export function marketEntry(b: Batch, models: Scenery, obstacles: Obstacle[]) {
  const frame = new Batch(b.kit);
  for (const side of [-1, 1]) frame.box("#164d3f", side * 5.74, 3, 0, 0.46, 6, 0.46);
  frame.box("#164d3f", 0, 5.962, 0.1115, 12, 1.64, 0.51);
  const gate = models.site("exhibits", "MarketGate", frame.finish());
  const x = -0.57,
    z = 59.65,
    y = height(x, z);
  gate.position.set(x, y, z);
  b.group.add(gate);
  const sign = print(2048, 344, (c) => {
    c.fillStyle = "#164d3f";
    c.fillRect(0, 0, 2048, 344);
    c.textAlign = "center";
    c.fillStyle = "#ffd077";
    c.font = "bold 49px Georgia, serif";
    c.fillText("T O W N   S Q U A R E", 1024, 77);
    c.fillStyle = "#fff1c9";
    c.font = "bold 209px Georgia, serif";
    c.fillText("Farmers’ Market", 1024, 274, 1550);
    for (const s of [-1, 1]) {
      c.fillStyle = "#fcb966";
      c.fillRect(1024 + 378 * s - 133, 55, 266, 5);
      const px = 1024 + 887 * s;
      for (const [u, v, a, color] of [
        [-36, 165, 0.32, "#ff9854"],
        [32, 178, 0, "#eb562c"],
        [0, 218, 0, "#ffbb35"],
        [-29, 91, 0.53, "#97c777"],
        [34, 83, -0.61, "#65ad71"],
      ] as const) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(px + u, v, 52, v < 100 ? 23 : 52, a, 0, 2 * Math.PI);
        c.fill();
      }
    }
  });
  for (const side of [-1, 1]) {
    b.add(b.kit.plane, sign, x, y + 5.962, z + (side === 1 ? 0.375 : -0.152), 9.23, 1.55, 1, side === 1 ? 0 : Math.PI);
    const post = x + side * 5.74;
    obstacles.push({ x: post, z, w: 0.27, d: 0.27 });
    for (let n = 0; n < 3; n++) {
      const crate = models.site("exhibits", ["Pears", "Tomatoes", "Lemons"][n]);
      crate.position.set(post, y + 0.026 + (n === 2 ? 0.452 : 0), z + (n === 0 ? 0.83 : 1.72));
      crate.rotation.y = 0.15 * side + n * 0.057;
      b.group.add(crate);
    }
    obstacles.push({ x: post, z: z + 1.25, w: 0.55, d: 0.91 });
  }
}
