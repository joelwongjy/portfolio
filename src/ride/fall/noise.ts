/**
 * Blows and voices. Recordings (public/sound/blows.flac, made by tools/blows.mjs) as soon as they are there; until then, and for the
 * small things that have none, the same made on the spot from noise and tones.
 */
export type Bus = { ac: AudioContext; out: AudioNode; hiss: AudioBuffer; dip?: (k: number) => void } | null;
type Takes = Record<string, [number, number][]>;
let tape: { buffer: AudioBuffer; takes: Takes } | null = null, asked = false;
const fetchTape = async (ac: AudioContext) => {
  if (asked) return; asked = true;
  try {
    const at = `${import.meta.env.BASE_URL}sound/`, [sound, list] = await Promise.all([fetch(`${at}blows.flac`).then((r) => { if (!r.ok) throw Error(String(r.status)); return r.arrayBuffer(); }), fetch(`${at}blows.json`).then((r) => r.json() as Promise<Takes>)]);
    tape = { buffer: await ac.decodeAudioData(sound), takes: list };
  } catch (e) { console.warn("recorded blows skipped", String(e)); }
};
/** what was played, newest last: for tools */
export const played: { name: string; loud: number; at: number }[] = [];
// How hard a part of the body has to strike to be heard, when it is as loud as it gets, and how much it weighs in the ear.
type Part = "trunk" | "head" | "limb";
const LEAST = { trunk: 0.9, head: 1.0, limb: 1.5 }, FULL = { trunk: 4.6, head: 4.6, limb: 7 }, WEIGHT = { trunk: 1, head: 0.7, limb: 0.42 };
const PART = (b: number): Part => (b < 3 ? "trunk" : b === 3 ? "head" : "limb");
// A fall knocks on the ground twenty times and more. Two to five of those are the blows it is made of: how loud one has to be to stand by itself after none, one, two others.
const BAR = [0.1, 0.24, 0.4, 0.8, 1.2, 1.8];
type Ear = { t: number; k: number; n: number };
const voices: number[] = [], ears = new WeakMap<object, Ear>(), turns: Record<string, number> = {}, pitch: Record<string, number> = {};
export const noises = (bus: () => Bus) => {
  const tie = (a: AudioNode, ...rest: AudioNode[]) => rest.reduce((p, q) => (p.connect(q), q), a);
  const puff = (hz: number, q: number, loud: number, long: number, at = 0, side = 0, to = hz, soft = 0.004) => { const b = bus(); if (!b || loud < 0.002) return; const { ac } = b, t = ac.currentTime + at, s = new AudioBufferSourceNode(ac, { buffer: b.hiss }), f = new BiquadFilterNode(ac, { type: "bandpass", frequency: hz, Q: q }), g = new GainNode(ac, { gain: 0 }); f.frequency.setValueAtTime(hz, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + long); tie(s, f, g, new StereoPannerNode(ac, { pan: Math.max(-1, Math.min(1, side)) }), b.out); s.start(t, Math.random() * 1.4, long + 0.05); };
  const tone = (from: number, to: number, loud: number, long: number, at = 0, side = 0, type: OscillatorType = "sine") => { const b = bus(); if (!b || loud < 0.002) return; const { ac } = b, t = ac.currentTime + at, o = new OscillatorNode(ac, { type, frequency: from }), g = new GainNode(ac, { gain: 0 }); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + long); tie(o, g, new StereoPannerNode(ac, { pan: Math.max(-1, Math.min(1, side)) }), b.out); o.start(t); o.stop(t + long + 0.03); };
  // A voice: a buzzing throat through the two resonances that make a vowel. mouth: [first, second] in Hz.
  const voice = (high: number, bend: number[], mouth: [number, number], loud: number, long: number, at = 0, side = 0, breath = 0.3) => {
    const b = bus(); if (!b || loud < 0.002) return; const { ac } = b, t = ac.currentTime + at, o = new OscillatorNode(ac, { type: "sawtooth", frequency: high }), g = new GainNode(ac, { gain: 0 }), air = new AudioBufferSourceNode(ac, { buffer: b.hiss }), thin = new GainNode(ac, { gain: breath }), pan = new StereoPannerNode(ac, { pan: Math.max(-1, Math.min(1, side)) });
    bend.forEach((v, i) => o.frequency.linearRampToValueAtTime(high * v, t + (long * (i + 1)) / bend.length)); const wob = new OscillatorNode(ac, { frequency: 6 }), depth = new GainNode(ac, { gain: high * 0.015 }); tie(wob, depth); depth.connect(o.frequency); wob.start(t); wob.stop(t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.03); g.gain.setValueAtTime(loud, t + long * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + long); tie(air, thin);
    for (const [hz, q, v] of [[mouth[0], 5, 1], [mouth[1], 8, 0.6], [2700, 7, 0.18]]) { const f = new BiquadFilterNode(ac, { type: "bandpass", frequency: hz, Q: q }), l = new GainNode(ac, { gain: v }); o.connect(f); thin.connect(f); tie(f, l, g); } tie(g, pan, b.out); o.start(t); o.stop(t + long + 0.02); air.start(t, Math.random(), long + 0.02);
  };
  const near = (d: number) => 1 / (1 + (d / 5) ** 2);
  const warm = setInterval(() => { const b = bus(); if (b) { void fetchTape(b.ac); clearInterval(warm); } }, 500);
  // one recording: the takes of a kind come round in turn, and never twice running at the same pitch
  const take = (name: string, loud: number, side: number, d: number, rate = 1, cut = 11000, at = 0) => {
    const b = bus(), list = tape?.takes[name]; if (!b || !list?.length) return false;
    const v = loud * near(d); if (v < 0.004) return true;
    // in a pile-up the ear follows three voices, not ten
    if (/^(oof|yelp|gasp|hey)/.test(name)) { const now = b.ac.currentTime; while (voices.length && voices[0] < now - 0.45) voices.shift(); if (voices.length > 2) return true; voices.push(now); }
    const { ac } = b, i = (turns[name] = ((turns[name] ?? Math.floor(Math.random() * list.length)) + 1) % list.length); let r = rate * (0.95 + Math.random() * 0.1);
    if (Math.abs(r - (pitch[name] ?? 0)) < 0.03) r *= 1.05; pitch[name] = r;
    const s = new AudioBufferSourceNode(ac, { buffer: tape!.buffer, playbackRate: r }), t = ac.currentTime + at;
    tie(s, new BiquadFilterNode(ac, { type: "lowpass", frequency: cut / (1 + d / 14), Q: 0.5 }), new GainNode(ac, { gain: v }), new StereoPannerNode(ac, { pan: Math.max(-1, Math.min(1, side)) }), b.out); s.start(t, list[i][0], list[i][1]);
    played.push({ name, loud: v, at: t }); if (played.length > 80) played.shift(); return true;
  };
  // the harder, the deeper, the louder and the brighter
  const strike = (name: string, k: number, loud: number, side: number, d: number, at = 0) => take(name, loud, side, d, 1.12 - 0.2 * k, 1400 + 9000 * k, at);
  return {
    /** What of a tumbling body struck the ground since the last picture. */
    body(doll: { blows: [number, number][] }, side: number, d: number) {
      const l = doll.blows; if (!l.length) return; const b = bus(); if (!tape || !b) { l.length = 0; return; }
      const top: Partial<Record<Part, [number, number]>> = {};
      for (const [n, v] of l) { const p = PART(n), k = Math.min(1, (v - LEAST[p]) / (FULL[p] - LEAST[p])); if (k <= 0) continue; const loud = WEIGHT[p] * (0.12 + 0.88 * k ** 0.8); if (!(top[p] && top[p]![1] >= loud)) top[p] = [k, loud]; }
      l.length = 0; const main: Part | null = (top.trunk?.[1] ?? 0) >= (top.limb?.[1] ?? 0) ? (top.trunk ? "trunk" : null) : "limb", list = [main, top.head && (!main || top.head[1] > top[main]![1] * 0.35) ? "head" : null].filter(Boolean) as Part[]; if (!list.length) return;
      const t = b.ac.currentTime, e = ears.get(doll) ?? { t: -9, k: 0, n: 0 }, loud = Math.max(...list.map((p) => top[p]![1])); if (t - e.t > 5) e.n = 0; ears.set(doll, e); const ago = t - e.t;
      if (ago < 0.07 ? loud <= e.k * 1.6 : loud <= Math.max(BAR[Math.min(e.n, 5)] * (0.5 + 0.5 * Math.exp(-ago / 0.6)), e.k * 0.95 * Math.exp(-ago / 0.28))) { if (loud > 0.2 && ago > 0.12) take("drag", 0.16 * loud, side, d, 1.1); return; }
      if (ago >= 0.07) e.n++; e.t = t; e.k = loud;
      for (const p of list) { const [k, v] = top[p]!; strike(p === "head" ? "limb" : p, k, v * (p === "head" ? 1.15 : 1), side, d); if (p === "trunk" && k > 0.35) take("drag", 0.3 * k, side, d, 0.95, 5000, 0.05); }
      if (main === "trunk") b.dip?.(top.trunk![0] * near(d));
    },
    hit(force: number, side: number) { const f = Math.min(1, force / 8); if (strike("trunk", f, 0.5 + 0.5 * f, side, 0.5)) { strike("plastic", f, 0.1 + 0.34 * f, side, 0.5, 0.012); if (f > 0.35) strike("tin", f, 0.2 * f, side, 0.5, 0.03); bus()?.dip?.(0.4 + f); return; } tone(120, 42, 0.5 * f + 0.12, 0.16, 0, side); puff(260, 0.8, 0.34 * f + 0.08, 0.09, 0, side); puff(3100, 6, 0.1 * f, 0.05, 0.01, side); puff(4300, 9, 0.07 * f, 0.04, 0.05, side); if (f > 0.4) puff(2300, 3, 0.05 * f, 0.34, 0.05, side, 1500, 0.05); },
    land(force: number, side: number, d: number) { if (tape) return; /* body() tells it blow by blow */ const f = Math.min(1, force / 6) * near(d); tone(88, 38, 0.42 * f, 0.15, 0, side); puff(190, 0.7, 0.4 * f, 0.13, 0, side); puff(900, 0.5, 0.1 * f, 0.22, 0.02, side, 400); },
    oof(female: boolean, side: number, d: number, luck: number) { if (take(female ? "oofF" : "oofM", 0.62, side, d, 0.95 + luck * 0.12, 9000, 0.02)) return; const h = (female ? 232 : 124) * (0.94 + luck * 0.14); voice(h * 1.25, [1.2, 0.86, 0.7], [560, 980], 0.2 * near(d), 0.24, 0.02, side, 0.6); },
    yelp(female: boolean, side: number, d: number, luck: number) { if (take(female ? "yelpF" : "yelpM", female ? 0.5 : 0.7, side, d, 0.93 + luck * 0.14, 9000, 0.05)) return; const h = (female ? 330 : 178) * (0.92 + luck * 0.2); voice(h, [1.35, 1.28, 0.9], luck < 0.5 ? [830, 1300] : [640, 1750], 0.16 * near(d), 0.3 + luck * 0.14, 0, side, 0.35); },
    gasp(side: number, d: number, at = 0) { if (Math.random() < 0.16 ? take("crowd", 0.3, side * 0.6, d, 1, 8000, at) : take(Math.random() < 0.5 ? "gaspF" : "gaspM", 0.4, side, d, 1, 9000, at)) return; puff(1150, 1.6, 0.13 * near(d), 0.34, at, side, 1900, 0.16); puff(2700, 2.4, 0.05 * near(d), 0.3, at, side, 3300, 0.14); },
    hey(female: boolean, side: number, d: number, luck: number) { if (!female && take("hey", 0.6, side, d, 0.94 + luck * 0.12)) return; if (female && take("gaspF", 0.4, side, d, 0.96)) return; const h = (female ? 262 : 142) * (0.95 + luck * 0.12); voice(h, [1.3, 1.36, 1.0], [520, 1850], 0.15 * near(d), 0.42, 0, side, 0.25); },
    laugh(female: boolean, side: number, d: number) { if (take(female ? "laughF" : "laughM", 0.36, side, d)) return; for (let i = 0; i < 5; i++) voice((female ? 292 : 158) * (1.1 - i * 0.05), [1.08, 0.86], [760, 1300], 0.09 * near(d), 0.12, i * 0.17, side, 0.8); },
    clatter(kind: string, force: number, side: number, d: number) { const v = Math.min(1, force / 3) * near(d); if (kind === "phone") { puff(2600, 5, 0.16 * v, 0.03, 0, side); puff(4200, 8, 0.1 * v, 0.025, 0.022, side); tone(640, 430, 0.05 * v, 0.04, 0, side, "triangle"); } else if (kind === "cup" || kind === "cone") { puff(700, 2, 0.14 * v, 0.05, 0, side); if (kind === "cup") puff(1700, 0.6, 0.08 * v, 0.25, 0.02, side); } else if (kind === "popcorn") puff(1900, 0.9, 0.1 * v, 0.14, 0, side); else if (kind === "shades") puff(3700, 9, 0.09 * v, 0.03, 0, side); else puff(420, 0.8, 0.09 * v, 0.08, 0, side); },
    /** something hard knocked over: 0..1 loud, by what it is made of */
    crash(ring: string, f: number, side: number, d: number) {
      const v = f * near(d); if (v < 0.02) return; if (ring !== "brass" && strike(ring === "tin" ? "tin" : ring === "clay" ? "plastic" : "wood", f, 0.25 + 0.75 * f, side, d)) return; const u = 0.9 + Math.random() * 0.25;
      tone(110 * u, 46, 0.34 * v, 0.14, 0, side);
      if (ring === "tin") { puff(520 * u, 3, 0.34 * v, 0.16, 0, side); for (const [hz, l, t] of [[410, 0.1, 0.34], [655, 0.075, 0.26], [1130, 0.05, 0.2], [1810, 0.03, 0.13]]) tone(hz * u, hz * u * 0.985, l * v, t, 0, side, "triangle"); puff(2600, 1.5, 0.14 * v, 0.1, 0.03, side); }
      else if (ring === "brass") { puff(1900 * u, 2, 0.2 * v, 0.06, 0, side); for (const [hz, l, t] of [[920, 0.06, 0.3], [1540, 0.05, 0.24], [2480, 0.035, 0.17], [3650, 0.02, 0.1]]) tone(hz * u, hz * u * 0.99, l * v, t, 0, side); }
      else if (ring === "clay") { puff(340 * u, 1, 0.4 * v, 0.12, 0, side); puff(2100, 1.2, 0.2 * v, 0.2, 0.03, side); }
      else { puff(300 * u, 2.4, 0.42 * v, 0.1, 0, side); puff(760 * u, 3, 0.26 * v, 0.07, 0.015, side); puff(1350 * u, 2.5, 0.14 * v, 0.09, 0.06, side); }
    },
    pops(side: number) { for (let i = 0; i < 3; i++) { const t = i * 0.11 + Math.random() * 0.05; puff(1500, 0.6, 0.3, 0.05, t, side); tone(300, 90, 0.2, 0.05, t, side); } },
    bang(side: number, d: number) { const v = near(d); puff(1700, 0.5, 0.42 * v, 0.045, 0, side, 900, 0.001); tone(260, 80, 0.26 * v, 0.06, 0, side); },
    /** rubber on rubber, or a string pulled through a fist */
    squeak(side: number, d: number) { const v = near(d); tone(620 + Math.random() * 200, 980, 0.03 * v, 0.07, 0, side, "triangle"); puff(2100, 3, 0.05 * v, 0.09, 0.02, side, 2900, 0.02); },
    scrape(side: number) { if (take("drag", 0.3, side, 1, 1.25, 9000)) return; puff(1650, 7, 0.07, 0.4, 0, side, 1180, 0.05); puff(2350, 11, 0.04, 0.3, 0.06, side, 1900, 0.04); },
  };
};
