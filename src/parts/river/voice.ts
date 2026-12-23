import { recall } from "../drive/keep";

export const makeVoice = () => {
  let ac: AudioContext | null = null, hiss: AudioBuffer, whistle: GainNode, wash: GainNode, chuff: GainNode, beat = 0;
  const loud = () => { const k = recall<{ volume: number; muted: boolean } | null>("main-street-sound", null); return k ? (k.muted ? 0 : k.volume) : 0.7; };
  const wake = () => {
    if (ac) { void ac.resume(); return; }
    try {
      ac = new AudioContext(); hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const noise = (f: number, q: number, out: AudioNode) => { const n = ac!.createBufferSource(), b = ac!.createBiquadFilter(); n.buffer = hiss; n.loop = true; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; n.connect(b).connect(out); n.start(); };
      const bus = () => { const g = ac!.createGain(); g.gain.value = 0; g.connect(ac!.destination); return g; };
      whistle = bus(); wash = bus(); chuff = bus();
      noise(1400, 0.6, whistle); noise(520, 0.4, wash); noise(150, 0.7, chuff);
      for (const [f, k] of [[262, 0.3], [330, 0.24], [392, 0.22], [523, 0.1]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.value = f; g.gain.value = k; o.connect(g).connect(whistle); o.start(); }
    } catch { ac = null; }
  };
  const blow = (on: boolean) => { if (ac) whistle.gain.setTargetAtTime(on ? loud() * 0.35 : 0, ac.currentTime, on ? 0.08 : 0.16); };
  const strike = (f: number, long: number, k: number) => { if (!ac) return; const t = ac.currentTime; for (const [m, a] of [[1, 1], [2.02, 0.5], [2.76, 0.35], [5.4, 0.14]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(loud() * k * a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long / m ** 0.5); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + long); } };
  const hear = (speed: number, close: number, paddle: number) => {
    if (!ac) return;
    const t = ac.currentTime, v = loud() * close, pace = Math.min(1, Math.abs(speed) / 3), now = Math.floor((Math.abs(paddle) * 2) / Math.PI);
    wash.gain.setTargetAtTime(v * pace * 0.09, t, 0.3);
    if (now !== beat) { beat = now; chuff.gain.cancelScheduledValues(t); chuff.gain.setValueAtTime(v * 0.3 * pace + 0.0001, t); chuff.gain.exponentialRampToValueAtTime(0.0001, t + 0.38); }
  };
  return { wake, blow, bell: () => strike(494, 2.6, 0.18), ding: () => strike(1568, 0.7, 0.07), hear };
};
