import { pull as bring } from "../../core/files";
import { random } from "../../core/tools";
import { keep, recall } from "./keep";
import { HARE } from "./ride";

const LOUD = 1.8;
type Place = { far: number; side: number };
export type Heard = { gale: number; rods: number; speed: number; throttle: number; rough: number; crowd: number; arcade: number; side: number; on: boolean; jets: Place[]; falls: Place[]; train: Place & { pace: number }; orbit: Place & { on: boolean; bell: boolean }; terrace: Place; ponds: Place[]; vault: number; hush: number; timber: boolean; park: number; street: number; shops: Record<string, Place>; rail: Place };
export type Bit = "stone" | "wood" | "grass" | "hoof" | "wings" | "laugh" | "bird" | "whistle" | "shopbell" | "coin" | "shutter";
export const TUNES: Record<string, string | [number, number]> = { arcade: "skills", toys: "tiktok", cafe: [11, -45.2] };
const DIR = "sound/";
export type Sound = {
  bus: () => { ac: AudioContext; out: AudioNode; hiss: AudioBuffer; dip: (k: number) => void } | null; prepare: () => void; wake: () => void; hear: (h: Heard, dt: number) => void; horn: (on: boolean) => void; volume: number; muted: boolean; set: (volume: number, muted?: boolean) => void; bit: (name: Bit, loud?: number, side?: number, far?: number, pace?: number) => boolean; step: (on: "stone" | "wood" | "grass", pace: number) => void; level: () => number; tap: () => MediaStream | null;
  play: (name: "key" | "beep" | "relay" | "clunk" | "bump" | "rail" | "paper" | "stamp" | "tick" | "peep" | "gush" | "spill" | "thud" | "edge" | "plank" | "swell" | "grand" | "flap" | "bell" | "snow" | "chime" | "step" | "tread" | "tin" | "wood" | "brass" | "clay", loud?: number) => void;
};

export const makeSound = (): Sound => {
  let ac: AudioContext | null = null, master: GainNode, dry: GainNode, bed!: GainNode, hall: ConvolverNode, arch: GainNode;
  const water: { gain: GainNode; pan: StereoPannerNode }[] = [], tunes: Record<string, AudioBuffer> = {};
  let motor: { a: OscillatorNode; b: OscillatorNode; c: OscillatorNode; gain: GainNode; tone: BiquadFilterNode }, tyre: { gain: GainNode; tone: BiquadFilterNode }, crowd: GainNode, piano: { gain: GainNode; pan: StereoPannerNode; tone: BiquadFilterNode } | null = null;
  type Hum = { gain: GainNode; pan: StereoPannerNode; tone: BiquadFilterNode; voices: OscillatorNode[] };
  let rail: Hum, wheel: Hum, rods: Hum, gale: { gain: GainNode; tone: BiquadFilterNode }, talk: { gain: GainNode; pan: StereoPannerNode }, plateAt = 0;
  let hiss: AudioBuffer, toot: GainNode, beepAt = 0, gongAt = 0, birdAt = 0, duckAt = 0, stepAt = 0, laughAt = 0, hootAt = 0, meter: AnalyserNode;
  let bits: { buffer: AudioBuffer; list: Record<Bit, [number, number][]> } | null = null, begun = false;
  const last: Partial<Record<Bit, number>> = {}, made: GainNode[] = [], beds: Partial<Record<"birds" | "street", GainNode>> = {}, waters: GainNode[] = [];
  type Shop = { gain: GainNode; pan: StereoPannerNode; tone: BiquadFilterNode; state: 0 | 1 | 2 };
  const shops: Record<string, Shop> = {};
  const kept = recall<{ volume: number; muted: boolean } | null>("main-street-sound", null);
  const tie = (node: AudioNode, ...rest: AudioNode[]) => rest.reduce((a, b) => (a.connect(b), b), node);
  const gain = (v: number) => new GainNode(ac!, { gain: v });
  const filter = (type: BiquadFilterType, frequency: number, Q = 0.7) => new BiquadFilterNode(ac!, { type, frequency, Q });
  const pan = (v: number) => new StereoPannerNode(ac!, { pan: Math.max(-1, Math.min(1, v)) });
  const puff = (hz: number, q: number, loud: number, long: number, at = 0, type: BiquadFilterType = "bandpass", side = 0) => {
    const t = ac!.currentTime + at, s = new AudioBufferSourceNode(ac!, { buffer: hiss }), g = gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + Math.min(0.004, long / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    tie(s, filter(type, hz, q), g, pan(side), dry);
    s.start(t, Math.random() * 1.5, long + 0.05);
  };
  const tone = (type: OscillatorType, from: number, to: number, loud: number, long: number, at = 0, side = 0, cut = 6000, wet = 0) => {
    const t = ac!.currentTime + at, o = new OscillatorNode(ac!, { type, frequency: from }), g = gain(0), p = pan(side);
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.006);
    g.gain.setValueAtTime(loud, t + long * 0.7);
    g.gain.linearRampToValueAtTime(0, t + long);
    tie(o, filter("lowpass", cut), g, p, dry);
    if (wet) tie(p, gain(wet), hall);
    o.start(t);
    o.stop(t + long + 0.02);
  };

  // music and chatter make room for a hard blow, and come back
  const dip = (k: number) => { const t = ac!.currentTime, g = bed.gain; g.cancelScheduledValues(t); g.setTargetAtTime(1 - 0.5 * Math.min(1, k), t, 0.03); g.setTargetAtTime(1, t + 0.25, 0.35); };
  const ring = (hz: number, loud: number, long: number, at: number) => {
    const t = ac!.currentTime + at, o = new OscillatorNode(ac!, { type: "sine", frequency: hz }), g = gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    tie(o, g, dry);
    tie(g, gain(0.5), hall);
    o.start(t);
    o.stop(t + long + 0.05);
  };
  const quack = (hz: number, loud: number, at: number, side: number) => {
    const t = ac!.currentTime + at, long = 0.13, o = new OscillatorNode(ac!, { type: "sawtooth", frequency: hz }), g = gain(0);
    o.frequency.setValueAtTime(hz * 1.12, t);
    o.frequency.exponentialRampToValueAtTime(hz * 0.86, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.018);
    g.gain.setValueAtTime(loud * 0.8, t + long * 0.6);
    g.gain.linearRampToValueAtTime(0, t + long);
    for (const [f, q, level] of [[950, 5, 1.6], [1750, 6, 1], [2700, 6, 0.5]]) tie(o, filter("bandpass", f, q), gain(level), g);
    tie(g, pan(side), dry);
    o.start(t);
    o.stop(t + long + 0.02);
  };

  const pull = async (file: string, rate: number, channels = 1) => {
    const r = await bring(DIR + file);
    if (!r.ok) throw new Error(`${file} ${r.status}`);
    return new OfflineAudioContext({ numberOfChannels: channels, length: 1, sampleRate: rate }).decodeAudioData(await r.arrayBuffer());
  };
  const around = (buffer: AudioBuffer, [from, long]: [number, number], to: AudioNode, at = 0, rate = 1) => {
    const s = new AudioBufferSourceNode(ac!, { buffer, loop: true, loopStart: from, loopEnd: from + long, playbackRate: rate });
    s.connect(to);
    s.start(0, from + at);
  };
  const record = async () => {
    if (!document.documentElement.dataset.ready) await new Promise((done) => addEventListener("game-ready", done, { once: true }));
    const { bits: list, loops } = (await (await bring(`${DIR}bits.json`)).json()) as { bits: Record<Bit, [number, number][]>; loops: Record<string, [number, number]> };
    const [short, folk, birds, jet] = await Promise.all([pull("bits.wav", 24000), pull("crowd.m4a", 32000, 2), pull("birds.m4a", 32000, 2), pull("fountain.m4a", 32000)]);
    bits = { buffer: short, list };
    begun = true;
    for (const g of made) g.gain.value = 0;
    const loud = gain(3.4);
    loud.connect(crowd);
    around(folk, loops.crowd, loud);
    around(folk, loops.crowd, loud, 13, 0.94);
    const chat = gain(2.2);
    chat.connect(talk.gain);
    around(folk, loops.crowd, chat, 7, 1.05);
    beds.birds = gain(0);
    beds.birds.connect(dry);
    around(birds, loops.birds, beds.birds);
    waters.forEach((w, i) => {
      w.gain.value = 0.25;
      const g = gain(2.6);
      g.connect(water[i].gain);
      around(jet, loops.fountain, g, i * 5, 1 - i * 0.07);
    });
    const [a, b] = await Promise.all([pull("street.m4a", 32000, 2), pull("parade.m4a", 32000, 2)]);
    beds.street = gain(0);
    const horn = filter("highpass", 190), roof = filter("lowpass", 5200);
    tie(beds.street, horn, roof, bed);
    tie(roof, gain(0.3), hall);
    let next = ac!.currentTime + 1.5, i = 0;
    const queue = () => {
      while (next < ac!.currentTime + 60) {
        const buffer = [a, b][i++ % 2], s = new AudioBufferSourceNode(ac!, { buffer });
        s.connect(beds.street!);
        s.start(next);
        next += buffer.duration + 5;
      }
      setTimeout(queue, 20000);
    };
    queue();
  };
  const open = async (id: string) => {
    const s: Shop = (shops[id] = { gain: gain(0), pan: pan(0), tone: filter("lowpass", 900), state: 1 });
    try {
      const buffer = await pull(`${id}.m4a`, 24000), own = new AudioBufferSourceNode(ac!, { buffer, loop: true });
      tie(own, s.tone, s.pan, s.gain, bed);
      tie(s.gain, gain(0.35), hall);
      own.start(0, Math.random() * buffer.duration * 0.6);
      s.state = 2;
    } catch (e) { console.warn("shop music skipped", String(e)); }
  };

  const sound: Sound = {
    volume: kept?.volume ?? 0.6, muted: kept?.muted ?? false,
    wake() {
      sound.prepare();
      if (ac?.state === "suspended") ac.resume().catch(() => {});
    },
    bit(name, loud = 1, side = 0, far = 0, pace = 1) {
      if (!ac || !bits) return false;
      const list = bits.list[name], t = ac.currentTime;
      let i = Math.floor(Math.random() * list.length);
      if (i === last[name]) i = (i + 1) % list.length;
      last[name] = i;
      const [at, long] = list[i], s = new AudioBufferSourceNode(ac, { buffer: bits.buffer, playbackRate: pace * (0.95 + Math.random() * 0.1) }), near = 1 / (1 + (far / 6) ** 2), g = gain(loud * near), p = pan(side * Math.min(1, 0.25 + far / 6));
      tie(s, filter("lowpass", Math.max(900, 12000 / (1 + far / 14))), g, p, dry);
      tie(p, gain(0.12 + Math.min(0.9, far / 40)), hall);
      s.start(t, at, long);
      return true;
    },
    step(on, pace) {
      const k = Math.min(1, 0.55 + pace * 0.17);
      if (!sound.bit(on, (on === "stone" ? 0.2 : 0.24) * k, (last.stone ?? 0) % 2 ? 0.12 : -0.12, 0, pace > 2.2 ? 1.08 : 0.98)) sound.play(on === "wood" ? "tread" : "step", k);
    },
    tap() {
      if (!ac) return null;
      const out = new MediaStreamAudioDestinationNode(ac);
      master.connect(out);
      return out.stream;
    },
    level() {
      if (!ac) return -99;
      const d = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(d);
      return 10 * Math.log10(d.reduce((a, v) => a + v * v, 0) / d.length + 1e-10);
    },
    bus: () => (ac && ac.state === "running" ? { ac, out: dry, hiss, dip } : null),
    prepare() {
      if (ac) return;
      ac = new AudioContext({ latencyHint: "interactive" });
      master = gain(sound.muted ? 0 : sound.volume * LOUD);
      dry = gain(1);
      bed = gain(1);
      bed.connect(dry);
      const r = random(5);
      hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      hiss.getChannelData(0).forEach((_, i, d) => (d[i] = r() * 2 - 1));
      const room = ac.createBuffer(2, ac.sampleRate * 1.1, ac.sampleRate);
      for (const c of [0, 1]) room.getChannelData(c).forEach((_, i, d) => (d[i] = (r() * 2 - 1) * Math.exp((-i / ac!.sampleRate) * 5.2) * (i < 900 ? i / 900 : 1)));
      hall = new ConvolverNode(ac, { buffer: room });
      tie(hall, gain(0.35), dry);
      const press = new DynamicsCompressorNode(ac, { threshold: -14, ratio: 5 });
      meter = new AnalyserNode(ac, { fftSize: 32768 });
      tie(dry, press, new DynamicsCompressorNode(ac, { threshold: -5, knee: 0, ratio: 20, attack: 0.002, release: 0.09 }), master, ac.destination);
      master.connect(meter);
      const stone = ac.createBuffer(2, ac.sampleRate * 1.9, ac.sampleRate);
      for (const c of [0, 1]) {
        const d = stone.getChannelData(c);
        let y = 0;
        for (let i = 0; i < d.length; i++) d[i] = (y += (r() * 2 - 1 - y) * 0.42) * Math.exp((-i / ac.sampleRate) * 3.1) * Math.min(1, i / 500);
        for (const [at, v] of [[0.011, 0.8], [0.023, 0.6], [0.037, 0.45], [0.052, 0.35]]) d[Math.floor((at + c * 0.003) * ac.sampleRate)] += v;
      }
      arch = gain(0);
      tie(dry, arch, new ConvolverNode(ac, { buffer: stone }), press);

      const mix = gain(0), low = filter("lowpass", 700);
      const osc = (type: OscillatorType, level: number) => {
        const o = new OscillatorNode(ac!, { type, frequency: 90 });
        tie(o, gain(level), low);
        o.start();
        return o;
      };
      motor = { a: osc("sawtooth", 0.18), b: osc("triangle", 0.5), c: osc("sine", 0.24), gain: mix, tone: low };
      tie(low, mix, dry);
      const loop = new AudioBufferSourceNode(ac, { buffer: hiss, loop: true });
      tyre = { gain: gain(0), tone: filter("lowpass", 200) };
      tie(loop, tyre.tone, tyre.gain, dry);
      loop.start();
      for (const [low, high] of [[700, 5200], [700, 5200], [160, 1500], [130, 1900]]) {
        const s = new AudioBufferSourceNode(ac, { buffer: hiss, loop: true, playbackRate: 0.82 + water.length * 0.11 }), w = { gain: gain(0), pan: pan(0) };
        const plain = gain(1);
        if (water.length < 2) waters.push(plain);
        tie(s, filter("highpass", low), filter("lowpass", high, 0.4), plain, w.gain, w.pan, dry);
        s.start(0, water.length * 0.6);
        water.push(w);
      }
      const hum = (notes: [OscillatorType, number, number][], cut: number): Hum => {
        const sum = gain(1), h = { gain: gain(0), pan: pan(0), tone: filter("lowpass", cut), voices: notes.map(([type, frequency, level]) => {
          const o = new OscillatorNode(ac!, { type, frequency });
          tie(o, gain(level), sum);
          o.start();
          return o;
        }) };
        tie(sum, h.tone, h.gain, h.pan, dry);
        return h;
      };
      rail = hum([["sawtooth", 58, 0.3], ["triangle", 116.6, 0.6], ["sine", 407, 0.12]], 620);
      rods = hum([["sawtooth", 62, 0.34], ["triangle", 124.8, 0.5], ["sine", 371, 0.16]], 500);
      const air = new AudioBufferSourceNode(ac, { buffer: hiss, loop: true, playbackRate: 0.74 });
      gale = { gain: gain(0), tone: filter("bandpass", 300, 0.5) };
      tie(air, gale.tone, gale.gain, dry);
      air.start(0, 0.9);
      const whoosh = new AudioBufferSourceNode(ac, { buffer: hiss, loop: true, playbackRate: 0.6 });
      tie(whoosh, filter("bandpass", 420, 0.6), gain(0.9), rail.tone);
      whoosh.start();
      wheel = hum([["triangle", 98, 0.6], ["sawtooth", 49.3, 0.25], ["sine", 294, 0.1]], 520);
      const sway = new OscillatorNode(ac, { type: "sine", frequency: 0.31 });
      for (const v of wheel.voices) tie(sway, gain(v.frequency.value * 0.05)).connect(v.frequency);
      sway.start();
      talk = { gain: gain(0), pan: pan(0) };
      tie(talk.gain, talk.pan, dry);
      toot = gain(0);
      for (const hz of [466, 587]) {
        const o = new OscillatorNode(ac, { type: "square", frequency: hz });
        tie(o, gain(0.5), filter("lowpass", 2300), toot);
        o.start();
      }
      tie(toot, dry);
      tie(toot, gain(0.5), hall);
      crowd = gain(0);
      tie(crowd, bed);
      birdAt = duckAt = laughAt = ac.currentTime + 3;
      hootAt = ac.currentTime + 14;
      record().catch((e) => console.warn("recordings skipped", String(e)));

      const buffer = (d: Float32Array<ArrayBuffer>, rate: number) => {
        const b = ac!.createBuffer(1, d.length, rate);
        b.copyToChannel(d, 0);
        return b;
      };
      type Made = { rate: number; crowd?: Float32Array<ArrayBuffer>; halves?: Float32Array<ArrayBuffer>[]; length?: number; name?: string; tune?: Float32Array<ArrayBuffer> };
      const band = new Worker(new URL("./tune.ts", import.meta.url), { type: "module" });
      band.onerror = (e) => console.warn("music skipped", e.message);
      band.onmessage = ({ data }: MessageEvent<Made>) => {
        if (data.crowd) {
          const b = buffer(data.crowd, data.rate);
          for (const [offset, side, speed] of [[0, -0.6, 1], [3.1, 0.6, 0.93]]) {
            const s = new AudioBufferSourceNode(ac!, { buffer: b, loop: true, playbackRate: speed });
            const old = gain(begun ? 0 : 1);
            made.push(old);
            tie(s, filter("lowpass", 1500), pan(side), old, crowd);
            s.start(0, offset);
          }
          const s = new AudioBufferSourceNode(ac!, { buffer: b, loop: true, playbackRate: 1.09 });
          const old = gain(begun ? 0 : 1);
          made.push(old);
          tie(s, filter("bandpass", 900, 0.5), old, talk.gain);
          s.start(0, 1.7);
        }
        if (data.tune) {
          tunes[data.name!] = buffer(data.tune, data.rate);
          if (data.name === "grand") band.terminate();
        }
        if (!data.halves) return;
        const length = data.length!;
        piano = { gain: gain(0), pan: pan(0), tone: filter("lowpass", 1700) };
        tie(piano.tone, piano.pan, piano.gain, dry);
        tie(piano.gain, gain(1.1), hall);
        const [a, b] = data.halves.map((h) => buffer(h, data.rate)), order = [a, a, b, b, a];
        let next = ac!.currentTime + 0.5, i = 0;
        const queue = () => {
          while (next < ac!.currentTime + length) {
            const s = new AudioBufferSourceNode(ac!, { buffer: order[i % 5] });
            s.connect(piano!.tone);
            s.start(next);
            next += length + (i % 5 === 4 ? 6 : 0);
            i++;
          }
          setTimeout(queue, 6000);
        };
        queue();
      };
    },
    hear(h, dt) {
      if (ac?.state !== "running" || dt <= 0) return;
      if (h.hush > 0.5) { const off = { far: 999, side: 0 }; h = { ...h, crowd: 0, arcade: 99, park: 0, street: 0, jets: h.jets.map(() => off), falls: h.falls.map(() => off), train: { ...off, pace: 0 }, orbit: { ...off, on: false, bell: false }, terrace: off, ponds: h.ponds.map(() => off), shops: Object.fromEntries(Object.keys(h.shops).map((n) => [n, off])), rail: off }; laughAt = Math.max(laughAt, ac.currentTime + 2); hootAt = Math.max(hootAt, ac.currentTime + 6); birdAt = Math.max(birdAt, ac.currentTime + 2); }
      const t = ac.currentTime, v = Math.abs(h.speed), k = Math.min(2.1, v / HARE), hz = 70 + 330 * k;
      motor.a.frequency.setTargetAtTime(hz, t, 0.05);
      motor.b.frequency.setTargetAtTime(hz * 2.02, t, 0.05);
      motor.c.frequency.setTargetAtTime(hz * 5.6, t, 0.05);
      motor.tone.frequency.setTargetAtTime(420 + 1500 * k, t, 0.08);
      motor.gain.gain.setTargetAtTime(h.on && v > 0.01 ? 0.016 + 0.03 * k + 0.018 * Math.abs(h.throttle) : 0, t, 0.06);
      tyre.gain.gain.setTargetAtTime(h.timber ? k * 0.3 : Math.min(0.17, k * 0.1 * (0.7 + h.rough)), t, 0.08);
      tyre.tone.frequency.setTargetAtTime(h.timber ? 120 : 110 + 260 * k * (0.7 + h.rough), t, 0.1);
      gale.gain.gain.setTargetAtTime(0.2 * h.gale ** 1.4, t, 0.12);
      gale.tone.frequency.setTargetAtTime(260 + 900 * h.gale, t, 0.12);
      rods.gain.gain.setTargetAtTime(h.rods > 0.01 ? 0.07 + 0.13 * h.rods : 0, t, 0.15);
      rods.tone.frequency.setTargetAtTime(380 + 1500 * h.rods, t, 0.12);
      for (const [i, hz] of [62, 124.8, 371].entries()) rods.voices[i].frequency.setTargetAtTime(hz * (0.8 + 1.9 * h.rods), t, 0.12);
      arch.gain.setTargetAtTime(h.vault * 0.9, t, 0.12);
      [...h.jets, ...h.falls].forEach(({ far, side }, i) => {
        water[i].gain.gain.setTargetAtTime(far > 60 ? 0 : (i < 2 ? 0.09 : 0.32) / (1 + (far / (i < 2 ? 5 : 5.5)) ** 2), t, 0.2);
        water[i].pan.pan.setTargetAtTime(side * 0.8, t, 0.1);
      });
      const pass = h.train.far > 90 ? 0 : (0.42 * h.train.pace) / (1 + (h.train.far / 11) ** 2);
      rail.gain.gain.setTargetAtTime(pass, t, 0.25);
      rail.pan.pan.setTargetAtTime(h.train.side * 0.85, t, 0.1);
      for (const [i, hz] of [58, 116.6, 407].entries()) rail.voices[i].frequency.setTargetAtTime(hz * (0.6 + 0.4 * h.train.pace), t, 0.3);
      wheel.gain.gain.setTargetAtTime(h.orbit.on && h.orbit.far < 70 ? 0.13 / (1 + (Math.max(0, h.orbit.far - 8) / 7) ** 2) : 0, t, 0.3);
      wheel.pan.pan.setTargetAtTime(h.orbit.side * 0.7, t, 0.1);
      if (h.orbit.bell && t > gongAt && h.orbit.far < 90) {
        const near = 0.06 / (1 + (Math.max(0, h.orbit.far - 7) / 12) ** 2);
        ring(1180, near, 0.5, 0);
        ring(2960, near * 0.5, 0.25, 0);
        gongAt = t + 0.13;
      }
      const chat = 1 / (1 + (h.terrace.far / 9) ** 2);
      talk.gain.gain.setTargetAtTime(h.terrace.far > 60 ? 0 : 0.28 * chat, t, 0.4);
      talk.pan.pan.setTargetAtTime(h.terrace.side * 0.6, t, 0.2);
      if (t > plateAt && h.terrace.far < 26) {
        const f = 2400 + Math.random() * 2600;
        for (let i = 0; i < 1 + Math.floor(Math.random() * 3); i++) ring(f * (1 + i * 0.07), 0.028 * chat, 0.1 + Math.random() * 0.2, i * 0.09);
        plateAt = t + 0.5 + Math.random() * 2.6;
      }
      crowd.gain.setTargetAtTime(0.03 * (1 - h.park * 0.5) + 0.048 * Math.min(1, h.crowd / 8), t, 0.7);
      let close = 0;
      for (const [id, { far, side }] of Object.entries(h.shops)) {
        const s = shops[id];
        if (!s) { if (far < 40 && begun) open(id); continue; }
        if (s.state < 2) continue;
        const near = 1 / (1 + (far / 4.6) ** 2);
        close = Math.max(close, near);
        s.gain.gain.setTargetAtTime(far > 48 ? 0 : 0.42 * near, t, 0.35);
        s.tone.frequency.setTargetAtTime(700 + 6500 * near ** 1.5, t, 0.3);
        s.pan.pan.setTargetAtTime(side * 0.8 * Math.min(1, far / 3), t, 0.12);
      }
      beds.street?.gain.setTargetAtTime(0.32 * h.street * (1 - 0.74 * close), t, 0.9);
      beds.birds?.gain.setTargetAtTime(h.hush > 0.5 ? 0 : 0.05 + 0.16 * h.park, t, 0.8);
      if (begun && t > laughAt) {
        if (h.crowd > 1) sound.bit("laugh", 0.13, Math.random() * 1.8 - 0.9, 5 + Math.random() * 9);
        laughAt = t + 9 + Math.random() * 16;
      }
      if (begun && t > hootAt) {
        for (const [i, pace] of [0.92, 0.9].entries()) setTimeout(() => sound.bit("whistle", 0.9, h.rail.side, 16 + h.rail.far * 0.12, pace), i * 2900);
        hootAt = t + 70 + Math.random() * 60;
      }
      if (shops.arcade?.state === 2 && piano) piano.gain.gain.setTargetAtTime(0, t, 0.6);
      else if (piano) {
        piano.gain.gain.setTargetAtTime(0.05 + 0.3 / (1 + (h.arcade / 7) ** 2), t, 0.3);
        piano.tone.frequency.setTargetAtTime(900 + 2200 / (1 + h.arcade / 8), t, 0.3);
        piano.pan.pan.setTargetAtTime(h.side * 0.75, t, 0.1);
      }
      if (h.speed < -0.05 && t > beepAt) {
        tone("square", 1240, 1240, 0.018, 0.26, 0, 0, 2600);
        beepAt = t + 0.62;
      }
      if (t > birdAt) {
        const side = Math.random() * 2 - 1, f = 2600 + Math.random() * 1700, n = 2 + Math.floor(Math.random() * 4);
        if (!sound.bit("bird", 0.1 + h.park * 0.06, side, 4 + Math.random() * 12)) for (let i = 0; i < n; i++) tone("sine", f * (1 + Math.random() * 0.25), f * (0.75 + Math.random() * 0.4), 0.012, 0.06 + Math.random() * 0.06, i * 0.13, side, 9000, 0.6);
        birdAt = t + (4 + Math.random() * 8) * (1 - h.park * 0.45);
      }
      if (t > duckAt) {
        const pond = h.ponds.reduce((a, b) => (a.far < b.far ? a : b)), loud = 0.11 / (1 + (pond.far / 9) ** 2);
        if (pond.far < 34) {
          const f = 235 + Math.random() * 90, n = 1 + Math.floor(Math.random() * 4);
          for (let i = 0; i < n; i++) quack(f * (1 - i * 0.03), loud * (1 - i * 0.16), i * 0.19 + Math.random() * 0.02, pond.side * 0.8 + Math.random() * 0.3 - 0.15);
        }
        duckAt = t + 3.5 + Math.random() * 9;
      }
      if (t > stepAt && h.crowd > 0) {
        if (!sound.bit("stone", 0.11, Math.random() * 1.8 - 0.9, 2.5 + Math.random() * 5, 0.9 + Math.random() * 0.25)) puff(500 + Math.random() * 900, 1.6, 0.03, 0.035, 0, "bandpass", Math.random() * 1.6 - 0.8);
        stepAt = t + 0.16 + (Math.random() * 1.6) / Math.min(8, h.crowd);
      }
    },
    horn(on) {
      if (ac) toot.gain.setTargetAtTime(on ? 0.075 : 0, ac.currentTime, on ? 0.008 : 0.03);
    },
    play(name, loud = 1) {
      if (!ac) return;
      if (name === "key") {
        puff(3200, 3, 0.16, 0.02);
        puff(1500, 2, 0.2, 0.035, 0.09);
      } else if (name === "beep") tone("square", 1480, 1480, 0.03, 0.12, 0, 0, 3200);
      else if (name === "relay") puff(2400, 4, 0.13, 0.016);
      else if (name === "clunk") {
        puff(900, 3, 0.12, 0.03);
        tone("sine", 120, 60, 0.07, 0.07);
      } else if (name === "bump") {
        tone("sine", 130, 48, 0.32 * loud, 0.13);
        puff(520, 0.8, 0.16 * loud, 0.07);
      } else if (name === "rail") {
        tone("sine", 190, 90, 0.12 * loud, 0.05);
        puff(1900, 5, 0.07 * loud, 0.05);
      } else if (name === "paper") {
        for (let i = 0; i < 5; i++) puff(2600 + Math.random() * 2600, 0.8, 0.05, 0.05 + Math.random() * 0.06, i * 0.045 + Math.random() * 0.02);
      } else if (name === "plank") {
        tone("sine", 96 + Math.random() * 26, 52, 0.17 * loud, 0.1);
        puff(260 + Math.random() * 160, 1.4, 0.13 * loud, 0.05);
      } else if (name === "swell" || name === "grand") {
        if (!tunes[name]) return;
        const s = new AudioBufferSourceNode(ac, { buffer: tunes[name] }), g = gain(0.55);
        tie(s, g, dry);
        tie(g, gain(0.6), hall);
        s.start();
      } else if (name === "stamp") {
        tone("sine", 150, 55, 0.3, 0.09, 0.25);
        puff(700, 0.7, 0.18, 0.06, 0.25);
      } else if (name === "flap") {
        for (let i = 0; i < 5; i++) puff(1700 + Math.random() * 1500, 2.4, 0.05, 0.018, i * 0.016 + Math.random() * 0.01, "bandpass", Math.random() * 0.8 - 0.4);
      } else if (name === "bell") {
        for (const [hz, level, long] of [[2093, 0.05, 1.1], [4270, 0.025, 0.7], [6620, 0.012, 0.4]]) ring(hz, level, long, 0.1);
      } else if (name === "chime") {
        for (const [i, hz] of [659, 523].entries()) ring(hz, 0.07, 1.3, 0.06 + i * 0.42);
      } else if (name === "snow") {
        puff(4200, 0.5, 0.05, 1);
        puff(1500, 3, 0.14, 0.03);
        tone("sine", 60, 64, 0.03, 0.9, 0.1);
      } else if (name === "step") {
        puff(190 + Math.random() * 90, 0.9, 0.16 * loud, 0.055);
        puff(1500 + Math.random() * 1400, 0.8, 0.028 * loud, 0.05, 0.018);
      } else if (name === "tread") {
        tone("sine", 128 + Math.random() * 30, 74, 0.1 * loud, 0.09);
        puff(820 + Math.random() * 500, 1.8, 0.05 * loud, 0.05);
      } else if (name === "tin" || name === "brass") {
        const small = name === "brass" ? 1.9 : 1;
        for (const [hz, q, level, long] of [[310, 9, 0.5, 0.16], [742, 14, 0.3, 0.22], [1390, 18, 0.18, 0.17], [2610, 12, 0.1, 0.09]]) puff(hz * small * (0.94 + Math.random() * 0.12), q, level * loud, long);
        puff(180, 0.8, 0.34 * loud, 0.08);
      } else if (name === "wood" || name === "clay") {
        for (const [hz, q, level, long] of name === "wood" ? [[260, 6, 0.6, 0.08], [610, 8, 0.35, 0.06], [1250, 5, 0.12, 0.035]] : [[150, 3, 0.7, 0.1], [420, 5, 0.3, 0.07], [2100, 1, 0.07, 0.14]]) puff(hz * (0.92 + Math.random() * 0.16), q, level * loud, long);
      } else if (name === "peep") {
        for (const [at, long] of [[0, 0.16], [0.24, 0.5]]) for (let i = 0; i * 0.034 < long; i++) tone("triangle", i % 2 ? 2720 : 3010, i % 2 ? 2790 : 2950, 0.075 * loud, 0.038, at + i * 0.034, 0, 7000, 0.12);
      } else if (name === "gush") {
        puff(700, 0.5, 0.5 * loud, 0.9);
        puff(3400, 0.5, 0.3 * loud, 1.5, 0.05);
        tone("sine", 170, 44, 0.3 * loud, 0.22);
      } else if (name === "spill") {
        for (let i = 0; i < 26; i++) puff(1900 + Math.random() * 3200, 2.2, 0.085 * loud * Math.random(), 0.02, 0.1 + Math.random() ** 1.6 * 0.95);
      } else if (name === "thud") {
        tone("sine", 118, 46, 0.3 * loud, 0.14);
        puff(340, 0.8, 0.24 * loud, 0.09);
        puff(1500, 0.7, 0.07 * loud, 0.2, 0.16);
      } else if (name === "tick") puff(3000, 6, 0.09, 0.012);
      else if (name === "edge") for (const at of [0, 0.16]) tone("square", 880, 880, 0.022, 0.09, at, 0, 2400);
    },
    set(volume, muted = false) {
      Object.assign(sound, { volume, muted });
      keep("main-street-sound", { volume, muted });
      if (ac) master.gain.setTargetAtTime(muted ? 0 : volume * LOUD, ac.currentTime, 0.03);
    },
  };
  return sound;
};
