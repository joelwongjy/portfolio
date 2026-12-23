import { recall } from "../drive/keep";
import { S } from "./path";

const BASS = [41.2, 41.2, 49, 41.2, 55, 41.2, 61.7, 55], HIGH = [329.6, 392, 493.9, 587.3, 493.9, 392, 659.3, 587.3];
export type Heard = { on: boolean; near: number; v: number; s: number; back: number };
export const makeVoice = () => {
  let ac: AudioContext | null = null, out: GainNode, seat: GainNode, song: GainNode, songTone: BiquadFilterNode, roll: GainNode, rollTone: BiquadFilterNode, wind: GainNode, windTone: BiquadFilterNode, hum: GainNode, noise: AudioBuffer;
  let tick = 0, beat = 0, next = 0, last = -1, woke = false;
  const wake = () => {
    if (ac) { void ac.resume(); return; }
    try {
      ac = new AudioContext();
      noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * 0.97 + w * 0.06; d[i] = b * 1.6 + w * 0.16; }
      out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
      const loop = (q: number) => { const s = ac!.createBufferSource(), f = ac!.createBiquadFilter(), g = ac!.createGain(); s.buffer = noise; s.loop = true; f.type = "bandpass"; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, Math.random() * 2); return [g, f] as const; };
      [roll, rollTone] = loop(0.6); [wind, windTone] = loop(0.35);
      seat = ac.createGain(); seat.connect(out);
      song = ac.createGain(); song.gain.value = 0; songTone = ac.createBiquadFilter(); songTone.type = "lowpass"; songTone.frequency.value = 500; songTone.connect(song).connect(out);
      hum = ac.createGain(); hum.gain.value = 0; const low = ac.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 260; low.connect(hum).connect(out);
      for (const [f, k] of [[55, 0.5], [82.6, 0.26], [110.4, 0.2], [164.6, 0.1]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sawtooth"; o.frequency.value = f; g.gain.value = k; o.connect(g).connect(low); o.start(); }
    } catch { ac = null; }
  };
  const loud = () => { const k = recall<{ volume: number; muted: boolean } | null>("main-street-sound", null); return k ? (k.muted ? 0 : k.volume) : 0.7; };
  const burst = (from: number, to: number, long: number, gain: number, type: BiquadFilterType = "bandpass", at = 0) => { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = 0.9; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.03, long * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(f).connect(g).connect(seat); s.start(t, Math.random()); s.stop(t + long + 0.05); };
  const note = (hz: number, long: number, gain: number, type: OscillatorType, to: AudioNode, at: number, slide = 1) => { const t = Math.max(ac!.currentTime, at), o = ac!.createOscillator(), g = ac!.createGain(); o.type = type; o.frequency.setValueAtTime(hz, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(hz * slide, t + long); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(to); o.start(t); o.stop(t + long + 0.05); };
  const hear = (h: Heard, dt: number) => {
    if (!ac || ac.state !== "running") return;
    const t = ac.currentTime, fast = Math.min(1, h.v / 14), lift = h.on && ((h.s > S.one && h.s < S.oneTop) || (h.s > S.two && h.s < S.twoTop) || (h.s > S.three && h.s < S.top)), dive = h.on && h.s > S.top && h.s < S.home;
    out.gain.setTargetAtTime(loud() * (h.on ? 1 : h.near), t, 0.3);
    hum.gain.setTargetAtTime(h.on ? (lift ? 0.05 : 0.02) : 0.05, t, 0.6);
    roll.gain.setTargetAtTime(h.on ? Math.min(0.75, h.v * 0.05) * (0.85 + 0.15 * Math.sin(t * 23)) : h.near * 0.05, t, 0.08); rollTone.frequency.setTargetAtTime(90 + h.v * 34, t, 0.1);
    wind.gain.setTargetAtTime(dive ? 0.55 * fast ** 1.7 : 0, t, 0.15); windTone.frequency.setTargetAtTime(420 + 1100 * fast, t, 0.15);
    song.gain.setTargetAtTime(h.on ? (dive ? 0.5 : lift ? 0.26 : 0.16) : 0.1, t, 0.8); songTone.frequency.setTargetAtTime(dive ? 2600 : h.s > S.three && h.on ? 380 + 1500 * Math.max(0, (h.s - S.three) / (S.top - S.three)) ** 2 : 620, t, 0.3);
    if (next < t) next = t + 0.05;
    while (next < t + 0.12) {
      const step = dive ? 0.16 : 0.215, i = beat % 8, bar = Math.floor(beat / 32) % 2 ? 0.891 : 1;
      if (h.on || beat % 2 === 0) note(BASS[i] * bar * (dive ? 2 : 1), step * 1.7, 0.2, "sawtooth", songTone, next);
      if (dive) { if (beat % 2 === 0) note(105, 0.16, 0.6, "sine", song, next, 0.35); note(HIGH[(beat * 3) % 8] * bar, 0.14, 0.045, "square", songTone, next); }
      else if (beat % 4 === 0) note(HIGH[(beat / 4) % 8] * bar * 0.5, 1.1, 0.05, "triangle", song, next);
      next += step; beat++;
    }
    if (!h.on) { last = -1; return; }
    if (lift) { tick += dt * h.v * 2.7; if (tick > 1) { tick = 0; burst(1500, 700, 0.05, 0.22); burst(260, 160, 0.07, 0.3); } }
    const past = (at: number) => last >= 0 && last < at && h.s >= at && h.s - last < 5;
    if (past(S.door - 8)) note(60, 3.4, 0.28, "sawtooth", songTone, t, 5);
    if (h.s > S.one && h.s < S.oneTop && Math.floor(h.s / 3.1) !== Math.floor(last / 3.1)) { note(58, 0.5, 0.5, "sine", seat, t, 0.5); burst(3200, 600, 0.35, 0.16); }
    if (past(S.top)) { note(70, 2.2, 0.6, "sawtooth", songTone, t, 6); burst(300, 5200, 1.8, 0.5); }
    if (past(S.home + 5)) { burst(6000, 900, 0.22, 0.6, "highpass"); note(1500, 0.6, 0.05, "sine", seat, t, 1.6); }
    if (past(S.brake) || past(S.slow)) { burst(5200, 2400, 1.1, 0.35, "highpass"); burst(180, 80, 0.4, 0.5); }
    if (last >= 0 && last !== h.s && h.v < 0.01 && h.s === S.stop) burst(4200, 1500, 0.7, 0.3, "highpass");
    last = h.s;
  };
  const clunk = () => { if (ac) { burst(900, 300, 0.09, 0.5); burst(2600, 1500, 0.35, 0.16, "highpass", 0.05); } };
  return { wake() { if (!woke) { woke = true; } wake(); }, hear, clunk, get up() { return Boolean(ac); } };
};
