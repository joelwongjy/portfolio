import { recall } from "../drive/keep";

let ac: AudioContext | null = null, engine: { a: OscillatorNode; beat: OscillatorNode; depth: GainNode; gain: GainNode; tone: BiquadFilterNode } | null = null;
const loud = () => { const s = recall<{ volume: number; muted: boolean } | null>("main-street-sound", null); return s?.muted ? 0 : s?.volume ?? 0.6; };
const awake = () => { ac ??= new AudioContext(); if (ac.state === "suspended") void ac.resume(); return ac; };

export const honk = (low: boolean, level = 1) => {
  const a = awake(), t = a.currentTime, out = new GainNode(a, { gain: 0 }), nose = new BiquadFilterNode(a, { type: "bandpass", frequency: low ? 620 : 860, Q: 1.6 });
  for (const [k, g] of [[1, 0.6], [1.012, 0.4]]) {
    const o = new OscillatorNode(a, { type: "sawtooth", frequency: (low ? 176 : 262) * k }), v = new GainNode(a, { gain: g });
    o.frequency.setValueAtTime((low ? 176 : 262) * k, t);
    o.frequency.linearRampToValueAtTime((low ? 196 : 294) * k, t + 0.07);
    o.frequency.linearRampToValueAtTime((low ? 160 : 236) * k, t + 0.36);
    o.connect(v).connect(nose);
    o.start(t); o.stop(t + 0.42);
  }
  const top = 0.34 * loud() * level;
  out.gain.linearRampToValueAtTime(top, t + 0.025);
  out.gain.setValueAtTime(top, t + 0.2);
  out.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  nose.connect(out).connect(a.destination);
};

export const chug = (on: boolean, v: number, pedal: number, low: boolean, level = 1) => {
  if (!on && !engine) return;
  if (!engine) {
    const a = awake(), e = { a: new OscillatorNode(a, { type: "sawtooth", frequency: 42 }), beat: new OscillatorNode(a, { type: "square", frequency: 7 }), depth: new GainNode(a, { gain: 0 }), gain: new GainNode(a, { gain: 0 }), tone: new BiquadFilterNode(a, { type: "lowpass", frequency: 180 }) };
    const pulse = new GainNode(a, { gain: 0.5 });
    e.beat.connect(e.depth).connect(pulse.gain);
    e.a.connect(e.tone).connect(pulse).connect(e.gain).connect(a.destination);
    e.a.start(); e.beat.start();
    engine = e;
  }
  const t = ac!.currentTime, k = Math.abs(v) / 5 + Math.abs(pedal) * 0.25;
  engine.gain.gain.setTargetAtTime(on ? (0.1 + 0.07 * k) * loud() * level : 0, t, 0.12);
  engine.depth.gain.setTargetAtTime(0.42, t, 0.1);
  engine.beat.frequency.setTargetAtTime((low ? 5.5 : 7.5) + 11 * k, t, 0.15);
  engine.a.frequency.setTargetAtTime((low ? 34 : 46) + 26 * k, t, 0.15);
  engine.tone.frequency.setTargetAtTime(170 + 260 * k, t, 0.15);
};
