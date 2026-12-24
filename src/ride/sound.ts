import type { Event } from "./model";

const DIR = `${import.meta.env.BASE_URL}sound/`;

// An electric motor, tyres, wind, a horn and a street, made while the page loads (that takes long enough to drop frames) and let go on the first touch. Two recorded loops follow once the ride is under way.
export const sound = () => {
  let ac: AudioContext | null = null, muted = false, out: GainNode, hiss: AudioBuffer, bed: GainNode;
  let motor: { voices: OscillatorNode[]; gain: GainNode; tone: BiquadFilterNode }, tyre: { gain: GainNode; tone: BiquadFilterNode }, wind: { gain: GainNode; tone: BiquadFilterNode }, horn: GainNode, tick = 0, awake = false;
  try { muted = localStorage.getItem("ride-muted") === "1"; } catch {}
  const tie = (a: AudioNode, ...rest: AudioNode[]) => rest.reduce((p, q) => (p.connect(q), q), a), gain = (v: number) => new GainNode(ac!, { gain: v }), filter = (type: BiquadFilterType, frequency: number, Q = 0.7) => new BiquadFilterNode(ac!, { type, frequency, Q });
  const make = () => {
    if (ac) return;
    try { ac = new AudioContext({ latencyHint: "interactive" }); } catch { return; }
    out = gain(muted ? 0 : 0.9); tie(out, new DynamicsCompressorNode(ac, { threshold: -14, ratio: 4 }), ac.destination);
    hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const noise = (tone: BiquadFilterNode, g: GainNode) => { const s = new AudioBufferSourceNode(ac!, { buffer: hiss, loop: true }); tie(s, tone, g, out); s.start(); return { tone, gain: g }; };
    { const tone = filter("lowpass", 900, 1.2), g = gain(0), voices = ([["triangle", 1, 0.5], ["sawtooth", 2.01, 0.16], ["sine", 5.03, 0.24], ["sine", 11.02, 0.09]] as const).map(([type, , v]) => { const o = new OscillatorNode(ac!, { type, frequency: 60 }), l = gain(v); tie(o, l, tone); o.start(); return o; }); tie(tone, g, out); motor = { voices, gain: g, tone }; }
    tyre = noise(filter("bandpass", 420, 0.6), gain(0)); wind = noise(filter("bandpass", 700, 0.4), gain(0));
    horn = gain(0); { const f = filter("lowpass", 2600); for (const hz of [415, 523]) { const o = new OscillatorNode(ac, { type: "square", frequency: hz }); o.connect(f); o.start(); } tie(f, horn, out); }
    bed = gain(0); bed.connect(out);
    const loop = async (file: string, from: number, long: number, v: number) => { const b = await ac!.decodeAudioData(await (await fetch(DIR + file)).arrayBuffer()), s = new AudioBufferSourceNode(ac!, { buffer: b, loop: true, loopStart: from, loopEnd: from + long }); tie(s, gain(v), bed); s.start(0, from); };
    later = () => setTimeout(() => { void Promise.allSettled([loop("crowd.m4a", 0.25, 31, 1.5), loop("birds.m4a", 0.25, 23, 0.7)]).then(() => bed.gain.setTargetAtTime(0.5, ac!.currentTime, 1.2)); }, 2500);
  };
  let later = () => {};
  const wake = () => { make(); if (!ac) return; if (ac.state === "suspended") void ac.resume(); if (!awake) { awake = true; later(); } };
  const puff = (hz: number, q: number, loud: number, long: number, at = 0, side = 0) => { if (!ac || !awake) return; const t = ac.currentTime + at, s = new AudioBufferSourceNode(ac, { buffer: hiss }), g = gain(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + Math.min(0.006, long / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + long); tie(s, filter("bandpass", hz, q), g, new StereoPannerNode(ac, { pan: Math.max(-1, Math.min(1, side)) }), out); s.start(t, Math.random() * 1.5, long + 0.05); };
  const thump = (from: number, to: number, loud: number, long: number, at = 0) => { if (!ac || !awake) return; const t = ac.currentTime + at, o = new OscillatorNode(ac, { type: "sine", frequency: from }), g = gain(0); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + long); tie(o, g, out); o.start(t); o.stop(t + long + 0.02); };
  const basket = (loud: number, n = 4) => { for (let i = 0; i < n; i++) puff(3400 + Math.random() * 2400, 9, loud * (1 - i / n), 0.035, i * 0.034 + Math.random() * 0.016); };
  return {
    make, wake, bus: () => (ac && awake ? { ac, out, hiss } : null),
    get muted() { return muted; },
    mute(v: boolean) { muted = v; try { localStorage.setItem("ride-muted", v ? "1" : "0"); } catch {} if (ac) out.gain.setTargetAtTime(v ? 0 : 0.9, ac.currentTime, 0.05); },
    rest(away: boolean) { if (ac && awake) void (away ? ac.suspend() : ac.resume()); },
    wings(side: number, loud: number) { for (let i = 0; i < 9; i++) puff(900 + Math.random() * 700, 1.2, 0.09 * loud, 0.05, i * 0.062 + Math.random() * 0.02, side); },
    pop() { thump(900, 1700, 0.05, 0.05); },
    tell(e: Event, force: number) {
      if (!ac || !awake) return;
      if (e === "go") { puff(2400, 4, 0.1, 0.02); thump(110, 60, 0.12, 0.08); }
      else if (e === "kerb") { thump(130, 46, 0.4 * Math.min(1, force / 2), 0.14); basket(0.12, 5); }
      else if (e === "person") { thump(120, 45, 0.35, 0.16); basket(0.14, 6); }
      else if (e === "bounce") { thump(150, 40, 0.5, 0.2); puff(320, 0.9, 0.3, 0.12); basket(0.16, 7); }
      else if (e === "rail") { thump(210, 92, 0.16, 0.05); thump(200, 90, 0.13, 0.05, 0.1); basket(0.07, 3); }
      else if (e === "splash") { puff(1500, 0.5, 0.3, 0.34); puff(3800, 0.6, 0.16, 0.42, 0.03); }
      else if (e === "drift" || e === "finish") { puff(1180, 5, 0.12, 0.45); puff(940, 6, 0.08, 0.6, 0.05); }
      else if (e === "stop") { puff(2100, 4, 0.1, 0.02); basket(0.05, 3); }
    },
    hear(dt: number, s: { speed: number; rush: number; bump: number; horn: number }, brick: boolean) {
      if (!ac || !awake) return;
      const t = ac.currentTime, v = Math.abs(s.speed), pull = Math.max(0, s.rush), hz = 46 + v * 17 + pull * 14;
      motor.voices.forEach((o, i) => o.frequency.setTargetAtTime(hz * [1, 2.01, 5.03, 11.02][i], t, 0.05));
      motor.gain.gain.setTargetAtTime(v > 0.1 ? 0.035 + pull * 0.05 + Math.min(0.035, v * 0.004) : 0, t, 0.06);
      motor.tone.frequency.setTargetAtTime(700 + v * 190 + pull * 900, t, 0.06);
      tyre.gain.gain.setTargetAtTime(Math.min(1, v / 8) ** 1.4 * (brick ? 0.26 : 0.15), t, 0.06); tyre.tone.frequency.setTargetAtTime(260 + v * 45 + (brick ? 0 : 160), t, 0.08);
      wind.gain.gain.setTargetAtTime(Math.min(1, v / 9.4) ** 2.2 * 0.13, t, 0.12); wind.tone.frequency.setTargetAtTime(420 + v * 80, t, 0.12);
      horn.gain.setTargetAtTime(s.horn > 0.5 ? 0.07 : 0, t, 0.012);
      tick -= dt * v;
      if (tick < 0 && v > 1.5) { tick = brick ? 0.42 : 1.1; if (brick) thump(120 + Math.random() * 30, 60, 0.045, 0.04); if (Math.random() < (brick ? 0.5 : 0.25)) basket(0.025 + s.bump * 0.05, 2); }
    },
  };
};
