import { recall } from "../drive/keep";
import { S } from "./path";
import { ROAR } from "./rock";

export const makeVoice = () => {
  let ac: AudioContext | null = null, roll: GainNode, tone: BiquadFilterNode, click: GainNode, hiss: AudioBuffer, last = -1, tick = 0;
  const wake = () => {
    if (ac) { void ac.resume(); return; }
    try {
      ac = new AudioContext();
      hiss = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
      const d = hiss.getChannelData(0); let b = 0;
      for (let i = 0; i < d.length; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.09; d[i] = b * 2.4; }
      const src = ac.createBufferSource(); src.buffer = hiss; src.loop = true;
      tone = ac.createBiquadFilter(); tone.type = "bandpass"; tone.Q.value = 0.5; tone.frequency.value = 200;
      roll = ac.createGain(); roll.gain.value = 0;
      src.connect(tone).connect(roll).connect(ac.destination); src.start();
      click = ac.createGain(); click.gain.value = 0; click.connect(ac.destination);
      const o = ac.createOscillator(); o.type = "square"; o.frequency.value = 92; o.connect(click); o.start();
    } catch { ac = null; }
  };
  const loud = () => { const k = recall<{ volume: number; muted: boolean } | null>("main-street-sound", null); return k ? (k.muted ? 0 : k.volume) : 0.7; };
  const roar = () => {
    if (!ac) return;
    const t = ac.currentTime, out = ac.createGain(), low = ac.createBiquadFilter(), v = loud();
    low.type = "lowpass"; low.frequency.setValueAtTime(300, t); low.frequency.linearRampToValueAtTime(900, t + 0.5); low.frequency.exponentialRampToValueAtTime(160, t + 2.4);
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.5 * v + 0.0001, t + 0.25); out.gain.setValueAtTime(0.5 * v + 0.0001, t + 1.1); out.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    low.connect(out).connect(ac.destination);
    for (const [f, k] of [[68, 0.5], [71.5, 0.4], [103, 0.25]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(f * 0.8, t); o.frequency.linearRampToValueAtTime(f * 1.5, t + 0.5); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 2.5); g.gain.value = k; o.connect(g).connect(low); o.start(t); o.stop(t + 2.7); }
    const n = ac.createBufferSource(), shake = ac.createGain(), lfo = ac.createOscillator(), depth = ac.createGain();
    n.buffer = hiss; lfo.frequency.value = 27; depth.gain.value = 0.7; shake.gain.value = 0.9; lfo.connect(depth).connect(shake.gain); n.connect(shake).connect(low); n.start(t); n.stop(t + 2.7); lfo.start(t); lfo.stop(t + 2.7);
  };
  const hear = (v: number, s: number, dark: number, dt: number) => {
    if (!ac) return;
    const t = ac.currentTime, k = s < 0 ? 0 : loud();
    roll.gain.setTargetAtTime(k * Math.min(0.5, v * 0.035) * (1 + dark * 0.8), t, 0.12);
    tone.frequency.setTargetAtTime(140 + v * 55, t, 0.15);
    tick += dt * v * 3.1;
    if (s > S.lift && s < S.top && tick > 1) { tick = 0; click.gain.cancelScheduledValues(t); click.gain.setValueAtTime(k * 0.12, t); click.gain.exponentialRampToValueAtTime(0.0001, t + 0.045); }
    if (s >= 0 && last >= 0 && last < ROAR - 9 && s >= ROAR - 9 && s - last < 4) roar();
    last = s;
  };
  return { wake, hear };
};
