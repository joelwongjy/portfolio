import { random } from "../../core/tools";

type Chord = [bass: number, fifth: number, ...tones: number[]];
const CHORDS: Record<string, Chord> = {
  C: [36, 43, 52, 55, 60], C7: [36, 43, 52, 58, 60], F: [41, 36, 53, 57, 60], F7: [41, 36, 51, 57, 60], Fs: [42, 36, 51, 57, 60], G7: [43, 38, 53, 55, 59], D7: [38, 45, 54, 57, 60],
  A7: [45, 40, 52, 55, 61], Bb: [46, 41, 53, 58, 62], Bo: [47, 41, 53, 56, 62],
};
const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const RAG: [string, string][] = [
  ["C", "G4 1 C5 2 E5 1 G5 2 E5 2"], ["C", "A5 1 G5 2 E5 1 C5 4"], ["F", "A4 1 C5 2 F5 1 A5 2 F5 2"], ["C", "G5 1 E5 2 D5 1 C5 4"],
  ["D7", "D5 1 F#5 2 A5 1 C6 2 A5 2"], ["G7", "B5 1 A5 2 F5 1 D5 2 B4 2"], ["C", "C5 1 E5 2 G5 1 E5 2 D#5 1 E5 1"], ["G7", "D5 1 E5 1 F5 1 D5 1 B4 2 G4 2"],
  ["C", "G4 1 C5 2 E5 1 G5 2 E5 2"], ["C7", "Bb5 1 G5 2 E5 1 C5 4"], ["F", "A5 1 C6 2 A5 1 F5 2 A5 2"], ["Fs", "A5 1 C6 2 A5 1 D#5 2 F#5 2"],
  ["C", "G5 1 E5 2 C5 1 E5 2 G5 2"], ["A7", "A5 1 G5 2 E5 1 C#5 2 E5 2"], ["D7 G7", "F#5 1 D5 1 A4 1 C5 1 B4 1 D5 1 F5 1 B4 1"], ["C", "C5 2 E5 2 C6 4"],
  ["F", "C5 2 A5 1 A5 2 G5 1 F5 2"], ["F", "A5 1 C6 2 A5 1 F5 4"], ["C7", "E5 2 G5 1 G5 2 F5 1 E5 2"], ["C7", "G5 1 Bb5 2 G5 1 E5 4"],
  ["C7", "Bb4 2 E5 1 E5 2 D5 1 E5 2"], ["C7", "G5 1 E5 2 C5 1 Bb4 2 C5 2"], ["F", "A4 1 C5 2 F5 1 A5 2 F5 2"], ["F", "C6 4 C5 4"],
  ["F", "C5 2 A5 1 A5 2 G5 1 F5 2"], ["F7", "A5 1 C6 2 Eb6 1 C6 2 A5 2"], ["Bb", "Bb5 1 D6 2 Bb5 1 F5 2 D5 2"], ["Bo", "B5 1 D6 2 B5 1 F5 2 G#5 2"],
  ["F", "C6 1 A5 2 F5 1 A5 2 C6 2"], ["D7", "D6 1 C6 2 A5 1 F#5 2 D5 2"], ["G7 C7", "G5 1 B5 1 D5 1 F5 1 E5 1 G5 1 Bb5 1 E5 1"], ["F", "F5 2 A5 2 F5 4"],
];
const pitch = (n: string) => {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n)!;
  return STEP[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) + 1) * 12;
};

const rag = (rate: number) => {
  const six = 0.182, bar = six * 8, tail = 1.4, r = random(1899);
  const halves = [0, 1].map(() => new Float32Array(Math.ceil((bar * 16 + tail) * rate)));
  const strike = (out: Float32Array, midi: number, at: number, hold: number, loud: number) => {
    const from = Math.floor((at + r() * 0.012) * rate), life = Math.min(1.3, hold + 0.35);
    for (const cents of [-5, 6]) {
      const hz = 440 * 2 ** ((midi - 69 + cents / 100) / 12);
      for (let p = 1; p <= 5; p++) {
        const f = hz * p * (1 + 0.0004 * p * p);
        if (f > 5200) break;
        const w = (2 * Math.PI * f) / rate, k = 2 * Math.cos(w), fall = Math.exp(-(1.7 + p * 1.1 + midi / 60) / rate);
        let a = 0, b = Math.sin(w), env = (loud * 0.5) / p ** 1.35;
        const n = Math.min(out.length - from, Math.floor(life * rate)), damp = Math.floor(hold * rate);
        for (let i = 0; i < n; i++) {
          out[from + i] += a * env * Math.min(1, i / 60);
          env *= i > damp ? fall * 0.9994 : fall;
          [a, b] = [b, k * b - a];
        }
      }
    }
  };
  for (const [i, [names, tune]] of RAG.entries()) {
    const out = halves[i >> 4], at = (i % 16) * bar, [first, second = first] = names.split(" ");
    for (const [half, name] of [first, second].entries()) {
      const [low, fifth, ...tones] = CHORDS[name], bass = half && second === first ? fifth : low, t = at + half * six * 4;
      strike(out, bass, t, six * 1.6, 0.2);
      strike(out, bass - 12, t, six * 1.6, 0.12);
      for (const m of tones) strike(out, m, t + six * 2, six * 1.1, 0.075);
    }
    const parts = tune.split(" ");
    for (let k = 0, t = 0; k < parts.length; k += 2) {
      const m = pitch(parts[k]), n = Number(parts[k + 1]);
      strike(out, m, at + t * six, n * six, 0.2);
      if (n > 1) strike(out, m + 12, at + t * six, n * six, 0.07);
      t += n;
    }
  }
  return { halves, length: bar * 16 };
};

const murmur = (rate: number, seconds: number) => {
  const n = Math.floor(rate * seconds), out = new Float32Array(n), r = random(41);
  for (let v = 0; v < 16; v++) {
    const base = 95 + r() * 150, loud = 0.02 + r() * 0.05;
    let phase = r(), y1 = 0, y2 = 0, z1 = 0, z2 = 0, env = 0, goal = 0, next = Math.floor(r() * rate * 0.4), f1 = 500, f2 = 1300, hz = base;
    for (let i = 0; i < n; i++) {
      if (i >= next) {
        const pause = r() < 0.24;
        goal = pause || i > n - rate * 0.3 ? 0 : 0.35 + r() * 0.65;
        [f1, f2, hz] = [300 + r() * 450, 850 + r() * 1100, base * (0.88 + r() * 0.3)];
        next = i + Math.floor(rate * (pause ? 0.25 + r() * 0.9 : 0.09 + r() * 0.15));
      }
      env += (goal - env) * 0.0022;
      phase = (phase + hz / rate) % 1;
      const x = (phase * 2 - 1 + (r() - 0.5) * 0.5) * env * loud;
      const c1 = 2 * 0.985 * Math.cos((2 * Math.PI * f1) / rate), c2 = 2 * 0.98 * Math.cos((2 * Math.PI * f2) / rate);
      [y1, y2] = [x + c1 * y1 - 0.970225 * y2, y1];
      [z1, z2] = [x + c2 * z1 - 0.9604 * z2, z1];
      out[i] += y1 * 0.05 + z1 * 0.03;
    }
  }
  return out;
};

const rate = 22050, crowd = murmur(rate, 7);
postMessage({ rate, crowd }, { transfer: [crowd.buffer] });
const { halves, length } = rag(rate);
postMessage({ rate, halves, length }, { transfer: halves.map((h) => h.buffer) });

type Bar = [pad: number[], tune: string];
const HYMN: Bar[] = [
  [[41, 53, 57, 60], "C5 1 F5 1 A5 2"], [[46, 53, 58, 62], "Bb5 1.5 A5 .5 G5 2"], [[41, 53, 57, 65], "A5 1 C6 2 A5 1"], [[36, 52, 58, 67], "G5 3 C5 1"],
  [[38, 53, 57, 65], "A5 1 D6 2 C6 1"], [[46, 53, 58, 65], "Bb5 1 A5 1 G5 1 E5 1"], [[41, 53, 60, 69], "F5 4"],
];
const hymn = (rate: number, grand: boolean) => {
  const beat = 0.6, bar = beat * 4, out = new Float32Array(Math.ceil((bar * HYMN.length + 3.2) * rate)), r = random(1901);
  const sing = (midi: number, at: number, hold: number, loud: number, soft: number, parts: number) => {
    for (const cents of [-7, 0, 6]) {
      const hz = 440 * 2 ** ((midi - 69 + cents / 100) / 12), from = Math.floor(at * rate), n = Math.min(out.length - from, Math.floor((hold + soft * 1.6) * rate)), start = r();
      for (let i = 0; i < n; i++) {
        const t = i / rate, env = Math.min(1, t / soft) * (t > hold ? Math.max(0, 1 - (t - hold) / (soft * 1.6)) : 1), turn = 6.28318 * (hz * t + start) + Math.sin(t * 32 + start * 6) * 0.09 * Math.min(1, t);
        let v = 0;
        for (let p = 1; p <= parts; p++) v += Math.sin(turn * p) / (p * p * 0.55 + p * 0.45);
        out[from + i] += v * env * env * loud;
      }
    }
  };
  const ring = (midi: number, at: number, loud: number, long: number) => {
    const hz = 440 * 2 ** ((midi - 69) / 12), from = Math.floor(at * rate), n = Math.min(out.length - from, Math.floor(long * rate));
    for (const [ratio, level, fall] of [[1, 1, 1], [2, 0.5, 1.7], [2.99, 0.28, 2.6], [4.07, 0.18, 3.6], [5.4, 0.08, 6]]) {
      if (hz * ratio > rate * 0.45) continue;
      const w = (6.28318 * hz * ratio) / rate;
      for (let i = 0; i < n; i++) out[from + i] += Math.sin(i * w) * Math.min(1, i / 40) * Math.exp((-i / rate) * (3.4 / long) * fall * 1.3) * level * loud;
    }
  };
  for (const [i, [pad, tune]] of HYMN.entries()) {
    const swell = [0.35, 0.5, 0.7, 0.75, 1, 0.9, 0.75][i];
    pad.forEach((m, k) => sing(m, i * bar, bar * 0.92, (k ? 0.03 : 0.042) * swell, i ? 0.35 : 1, 5));
    const words = tune.split(" ");
    for (let k = 0, t = 0; k < words.length; k += 2) {
      const m = pitch(words[k]), n = Number(words[k + 1]), at = i * bar + t * beat;
      ring(m + 12, at, 0.06 + 0.02 * swell, 1.8);
      if (i > 1 || grand) sing(m, at, n * beat * 0.95, 0.034 * swell, 0.16, 6);
      if (grand) {
        sing(m - 12, at, n * beat * 0.95, 0.03 * swell, 0.12, 8);
        if (n >= 1) ring(m, at, 0.09, 2.6);
      }
      t += n;
    }
  }
  const end = bar * (HYMN.length - 1);
  [65, 69, 72, 77, 81, 84, 89].forEach((m, k) => ring(m, end + 0.15 * k + 0.3, grand ? 0.09 : 0.055, 2.6));
  if (grand) for (let k = 0; k < 10; k++) ring([77, 76, 74, 72, 70, 69, 67, 65][k % 8], end - bar * 2 + k * beat * 0.8, 0.05, 2.4);
  return out;
};
for (const name of ["swell", "grand"]) {
  const tune = hymn(rate, name === "grand");
  postMessage({ rate, name, tune }, { transfer: [tune.buffer] });
}
