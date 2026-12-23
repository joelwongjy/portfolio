import * as T from "three";

import type { Ctx } from "../../core/types";

export type Now = { s: number; speed: number; limit: number; doors: number; mode: "auto" | "driver"; lever: number; power: number; braking: number; horn: boolean; light: boolean; stopped: boolean; atMark: boolean; hold: number; mark?: number };
type Key = { label: string; col: string; lit: number; id: string | null };

const FACE = '"Libre Franklin", "Helvetica Neue", Arial, sans-serif', MONO = 'ui-monospace, Menlo, monospace';
const sheet = (w: number, h: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.anisotropy = 8;
  return { g: canvas.getContext("2d")!, map };
};

const DYE: Record<string, [string, string, string]> = { blue: ["#0b3fa6", "#35a7ff", "#eaf6ff"], grey: ["#b9bcbd", "#f4f6f6", "#33363a"], white: ["#d8dbdc", "#ffffff", "#3a3d42"], red: ["#a80f14", "#ff3b3b", "#2a0405"], green: ["#0d6a22", "#38e05a", "#04240b"], orange: ["#b9560c", "#ffa62a", "#2c1402"], black: ["#17181a", "#2c2e31", "#d6d8da"] };
export const keySheet = (keys: Key[]) => {
  const { g, map } = sheet(1024, 512);
  const draw = (on: (k: Key) => boolean) => {
    keys.forEach((k, i) => {
      const x = (i % 8) * 128, y = Math.floor(i / 8) * 64, [dull, lit, ink] = DYE[k.col], a = on(k);
      g.fillStyle = a ? lit : dull;
      g.fillRect(x, y, 128, 64);
      if (a) { const r = g.createRadialGradient(x + 64, y + 32, 4, x + 64, y + 32, 76); r.addColorStop(0, "rgba(255,255,255,.75)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(x, y, 128, 64); }
      g.fillStyle = k.col === "blue" ? (a ? "#06285c" : "#cfe4ff") : ink;
      g.textAlign = "center"; g.textBaseline = "middle";
      const words = k.label.split(" ");
      g.font = `700 ${words.some((w) => w.length > 6) ? 17 : 20}px ${FACE}`;
      words.forEach((w, n) => g.fillText(w, x + 64, y + 33 + (n - (words.length - 1) / 2) * 20, 112));
    });
    map.needsUpdate = true;
  };
  return { map, draw };
};

export const touchSheet = () => {
  const { g, map } = sheet(1024, 768);
  const log: string[] = ["Beam power steady", "Cabin doors checked", "Lamp test passed"];
  let last = "";
  const note = (t: string) => { if (t !== last) { last = t; log.push(t); while (log.length > 5) log.shift(); } };
  const box = (x: number, y: number, w: number, h: number, c: string, edge = "#6d6a5e") => { g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeStyle = edge; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); };
  const say = (t: string, x: number, y: number, size: number, c = "#1c1d1c", align: CanvasTextAlign = "left", weight = 700, face = FACE) => { g.font = `${weight} ${size}px ${face}`; g.fillStyle = c; g.textAlign = align; g.textBaseline = "middle"; g.fillText(t, x, y); };
  const draw = (n: Now, lamp: number, clock: string, path: [number, number][], left: number) => {
    g.fillStyle = "#e4d6bd"; g.fillRect(0, 0, 1024, 768);
    g.fillStyle = "#dd3a2c"; g.fillRect(0, 0, 640, 52); g.fillStyle = "#7fd0c4"; g.fillRect(640, 0, 384, 52);
    say(n.mode === "driver" ? "DRIVER HAS THE TRAIN" : "TRAIN RUNS ITSELF", 18, 27, 27, "#fff"); say(clock, 1006, 27, 27, "#0e3a35", "right");
    const good = "#8fd06a", bad = "#dd4a3a", shut = n.doors === 0;
    const rows: [string, boolean][] = [["BEAM POWER", true], [shut ? "DOORS SHUT" : "DOORS OPEN", shut], [n.braking > 0.02 ? "BRAKE ON" : "BRAKE FREE", n.braking <= 0.02], ["GUIDE WHEELS", true], ["LOAD TYRES", true], [lamp === 2 ? "BEAM CLEAR" : lamp === 1 ? "SLOW AHEAD" : "HOLD HERE", lamp === 2], ["CABIN AIR", true], [n.light ? "HEAD LIGHTS ON" : "HEAD LIGHTS OFF", n.light], ["CABIN CALL", true], ["TAIL CAB", true]];
    rows.forEach(([t, ok], i) => { box(16, 70 + i * 45, 270, 41, ok ? good : bad); say(t, 151, 91 + i * 45, 21, ok ? "#16300d" : "#fff", "center"); });
    g.fillStyle = "#17191a"; g.beginPath(); g.roundRect(322, 74, 96, 250, 20); g.fill();
    [["#ff3a2e", "#4a1512"], ["#ffc02c", "#4a3a10"], ["#4be35d", "#12401a"]].forEach(([on, off], i) => { g.fillStyle = i === lamp ? on : off; g.beginPath(); g.arc(370, 118 + i * 81, 32, 0, 7); g.fill(); });
    box(452, 74, 262, 250, "#f3ead6"); say("SPEED", 470, 98, 20, "#6a6354"); say("LIMIT", 696, 98, 20, "#6a6354", "right");
    say(String(Math.round(n.speed * 2.237)), 583, 192, 132, "#17191a", "center", 800); say("miles an hour", 583, 268, 23, "#4c483d", "center", 500); say(String(Math.round(n.limit * 2.237)), 696, 126, 30, "#c33a2c", "right", 800);
    g.fillStyle = "#cfc3a8"; g.fillRect(470, 294, 226, 12); g.fillStyle = "#2f7fd0"; g.fillRect(470, 294, 226 * Math.min(1, n.speed / 15.6), 12);
    [["POWER", n.power, "#e8a72a"], ["BRAKE", n.braking, "#d6483a"]].forEach(([t, v, c], i) => {
      const x = 752 + i * 132; box(x, 74, 104, 250, "#f3ead6"); say(t as string, x + 52, 98, 19, "#6a6354", "center");
      for (let k = 0; k < 10; k++) { g.fillStyle = (v as number) * 10 > k + 0.1 ? (c as string) : "#d5c9ae"; g.fillRect(x + 22, 292 - k * 19, 60, 14); }
    });
    box(322, 344, 684, 206, "#22262b", "#22262b"); say("BEAM AHEAD", 340, 366, 19, "#9fb2c4"); say(left > 0 ? `${Math.round(left)} m to the platform` : "At the platform", 988, 366, 19, "#9fb2c4", "right", 500);
    g.save(); g.beginPath(); g.rect(322, 344, 684, 206); g.clip(); g.lineWidth = 12; g.strokeStyle = "#516072"; g.beginPath(); path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.lineWidth = 4; g.strokeStyle = lamp === 2 ? "#61e07a" : "#ffc02c"; g.stroke();
    g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(354, 470); g.lineTo(334, 459); g.lineTo(334, 481); g.fill(); g.restore();
    box(16, 566, 690, 150, "#10130f", "#10130f"); log.forEach((t, i) => say(`> ${t}`, 32, 588 + i * 27, 19, i === log.length - 1 ? "#7df08a" : "#3f9a4c", "left", 500, MONO));
    [["DOORS", n.doors > 0 ? "#ffc02c" : good], ["HORN", n.horn ? "#ffc02c" : "#d5c9ae"]].forEach(([t, c], i) => { box(726, 566 + i * 78, 280, 70, c); say(t, 866, 602 + i * 78, 26, "#1c1d1c", "center"); });
    ["TRAIN", "BEAM", "CABINS", "RECORD"].forEach((t, i) => { box(16 + i * 176, 726, 168, 34, i ? "#cfc3a8" : "#f3ead6"); say(t, 100 + i * 176, 744, 18, "#3b382f", "center"); });
    map.needsUpdate = true;
  };
  return { map, draw, note };
};

export const lcdSheet = () => {
  const { g, map } = sheet(256, 256);
  const draw = (n: Now, clock: string) => {
    g.fillStyle = "#8fa312"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#1d2604"; g.textAlign = "left"; g.textBaseline = "middle"; g.font = `700 24px ${MONO}`;
    [`TIME  ${clock}`, "OUT   74 F", "CAB   71 F", `VOLT  ${600 - Math.round(n.power * 22)}`, `AMP   ${Math.round(n.power * 410)}`, n.doors > 0 ? "DOORS OPEN" : "DOORS SHUT"].forEach((t, i) => g.fillText(t, 22, 34 + i * 38));
    map.needsUpdate = true;
  };
  return { map, draw };
};

export const rearView = (ctx: Ctx) => {
  const target = new T.WebGLRenderTarget(320, 240, { type: T.HalfFloatType });
  const camera = new T.PerspectiveCamera(62, 4 / 3, 0.3, 160);
  return {
    target, camera,
    shoot(hide: T.Object3D[]) {
      const r = ctx.renderer, was = hide.map((o) => o.visible), old = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, tone = r.toneMapping;
      for (const o of hide) o.visible = false;
      r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping;
      r.setRenderTarget(target); r.clear(); r.render(ctx.scene, camera); r.setRenderTarget(old);
      r.shadowMap.autoUpdate = auto; r.toneMapping = tone;
      hide.forEach((o, i) => { o.visible = was[i]; });
    },
  };
};
