import type * as T from "three";

import type { Ctx } from "../../core/types";
import { recall } from "../drive/keep";

export const makeVoice = (ctx: Ctx) => {
  let ac: AudioContext | null = null, roll: GainNode, tone: BiquadFilterNode, hiss: AudioBuffer, tick = 0, puff = 0, close = 0;
  const wake = () => {
    if (ac) return;
    if (!navigator.userActivation?.hasBeenActive) return;
    try {
      ac = new AudioContext(); hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = hiss.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.96 + (Math.random() * 2 - 1) * 0.14; d[i] = b * 1.8; }
      const src = ac.createBufferSource(); src.buffer = hiss; src.loop = true; tone = ac.createBiquadFilter(); tone.type = "bandpass"; tone.Q.value = 0.6; roll = ac.createGain(); roll.gain.value = 0;
      src.connect(tone).connect(roll).connect(ac.destination); src.start();
    } catch { ac = null; }
  };
  const loud = () => { const k = recall<{ volume: number; muted: boolean } | null>("main-street-sound", null); return k ? (k.muted ? 0 : k.volume) : 0.7; };
  const tones = (list: number[], long: number, gain: number, type: OscillatorType, attack: number) => {
    wake(); if (!ac) return; const t = ac.currentTime, g = ac.createGain(), v = gain * loud();
    if (v <= 0) return;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + long); g.connect(ac.destination);
    list.forEach((f, i) => { const o = ac!.createOscillator(), k = ac!.createGain(); o.type = type; o.frequency.value = f; k.gain.value = 1 / (i + 1.5); o.connect(k).connect(g); o.start(t); o.stop(t + long); });
  };
  const burst = (v: number, long: number) => { if (!ac || v <= 0.001) return; const t = ac.currentTime, n = ac.createBufferSource(), g = ac.createGain(); n.buffer = hiss; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long); n.connect(g).connect(ac.destination); n.start(t, Math.random()); n.stop(t + long); };
  return {
    bell() { tones([1180, 2360, 3190, 4730], 1.6, 0.16, "sine", 0.004); },
    whistle() { tones([392, 523, 659, 784], 1.1, 0.1, "triangle", 0.08); },
    hear(at: T.Vector3, v: number, chain: boolean, stopped: boolean, dt: number) {
      const far = ctx.camera.position.distanceTo(at); close = Math.max(0, 1 - far / 55) ** 2;
      if (close > 0) wake();
      if (!ac) return;
      const k = loud() * close, t = ac.currentTime;
      roll.gain.setTargetAtTime(k * Math.min(0.5, v * 0.04), t, 0.12); tone.frequency.setTargetAtTime(130 + v * 60, t, 0.15);
      tick += dt * v * 2.6; puff += dt * (stopped ? 0.5 : 1 + v * 0.35);
      if (chain && tick > 1) { tick = 0; burst(k * 0.35, 0.05); }
      if (puff > 1) { puff = 0; burst(k * 0.16, 0.22); }
    },
  };
};
