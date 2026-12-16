import { RoadSound, Street } from "./roadSound";
import { cues } from "./anaheim";
import { driveTires, moverLength } from "./park";
import { enclosures } from "./peopleMover";
export class Sound {
  private context?: AudioContext;
  private master?: GainNode;
  private street?: RoadSound;
  private breeze?: GainNode;
  private noise?: AudioBuffer;
  private motor?: OscillatorNode;
  private volume?: GainNode;
  private lastTire?: number;
  private nextBeat = 0;
  on = false;
  toggle() {
    this.on = !this.on;
    if (!this.on) {
      void this.context?.suspend();
      return;
    }
    if (this.context) {
      void this.context.resume();
      return;
    }
    const ctx = (this.context = new AudioContext());
    this.master = ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < samples.length; i++) {
      last = (last + 0.023 * (Math.random() * 2 - 1)) / 1.016;
      samples[i] = last * (0.36 + 0.155 * Math.cos((i / samples.length) * 2 * Math.PI));
    }
    const wind = ctx.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    this.noise = noise;
    this.street = new RoadSound(ctx, this.master, noise);
    this.breeze = ctx.createGain();
    this.breeze.gain.value = 0;
    wind.connect(this.breeze).connect(this.master!);
    wind.start();
    this.motor = ctx.createOscillator();
    this.motor.type = "triangle";
    this.volume = ctx.createGain();
    this.volume.gain.value = 0;
    this.motor.connect(this.volume).connect(this.master!);
    this.motor.start();
  }
  private note(f: number, t: number, duration: number, v: number) {
    if (!this.on || !this.context) return;
    const ctx = this.context,
      o = ctx.createOscillator(),
      gain = ctx.createGain();
    const start = ctx.currentTime + t;
    o.frequency.value = f;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(v, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    o.connect(gain).connect(this.master!);
    o.start(start);
    o.stop(start + duration);
  }
  horn(rail: boolean) {
    for (const t of [0, 0.184]) {
      const tones = rail ? [785, 1184, 1572, 2189] : [345, 436, 690];
      tones.forEach((f, i) => this.note(f, t, rail ? 1.8 : t ? 0.626 : 0.389, 0.105 / (1 + i)));
    }
  }
  doors(opening: boolean) {
    const notes = opening ? [660, 880] : [988, 740, 660];
    notes.forEach((f, i) => this.note(f, i * 0.211, 0.58, 0.074));
    this.note(103, opening ? 1.9 : 2.417, 0.14, 0.163);
  }
  private burst(hz: number, sec: number, level: number) {
    const ctx = this.context;
    if (!this.on || !ctx || !this.noise) return;
    const sample = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    sample.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    gain.gain.setValueAtTime(level, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + sec);
    sample.connect(filter).connect(gain).connect(this.master!);
    sample.start(ctx.currentTime, Math.random() * 2, sec);
  }
  supper() {
    // The bowl touches the table, then the chopsticks knock its rim.
    this.burst(267, 0.126, 1.28);
    for (const f of [812, 1786, 2904]) {
      this.note(f, 0.062, 0.44, (0.019 * 812) / f);
      this.note(f * 1.027, 0.31, 0.23, (0.014 * 812) / f);
    }
  }
  shutter() {
    this.burst(1850, 0.084, 4);
    this.note(260, 0.077, 0.072, 0.031);
  }
  reply() {
    if (!this.on || !this.context) return;
    const c = this.context;
    for (const delay of [0.79, 1.07]) {
      const voice = c.createOscillator(),
        amp = c.createGain(),
        at = c.currentTime + delay;
      voice.frequency.setValueAtTime(1070, at);
      voice.frequency.exponentialRampToValueAtTime(1720, at + 0.087);
      voice.frequency.exponentialRampToValueAtTime(1270, at + 0.195);
      amp.gain.setValueAtTime(0, at);
      amp.gain.linearRampToValueAtTime(0.026, at + 0.06);
      amp.gain.linearRampToValueAtTime(0, at + 0.211);
      voice.connect(amp).connect(this.master!);
      voice.start(at);
      voice.stop(at + 0.22);
    }
  }
  whistle() {
    this.note(1175, 0, 0.23, 0.041);
    this.note(1568, 0.119, 0.414, 0.031);
  }
  private lastPulse = -1;
  private lastDistance = 0;
  dispatch() {
    this.lastPulse = -1;
    this.lastDistance = 0;
    this.burst(370, 0.4, 3);
    this.note(93, 0.84, 0.14, 0.118);
    this.note(720, 2.14, 0.33, 0.039);
    this.note(960, 2.4, 0.52, 0.044);
  }
  flight(d: number) {
    if (!this.on || !this.context || d === 0) return;
    const before = this.lastDistance;
    this.lastDistance = d;
    const crossed = (cue: number) => d >= cue && before < cue && d - before < 2;
    if (crossed(cues.transfer)) for (let j = 0; j < 6; j++) this.note(165 * 2 ** (j / 4), 0.155 * j, 1.6, 0.032);
    for (let j = 1; j <= 3; j++) if (crossed(cues.release - 4.35 * j)) this.note(784, 0, 0.23, 0.06);
    if (crossed(cues.release)) {
      this.burst(267, 0.66, 4);
      [65, 98, 196, 294].forEach((f) => this.note(f, 0, 1.8, 0.05));
    }
    if (crossed(cues.reentry)) [523, 392, 330, 262].forEach((f, i) => this.note(f, i * 0.172, 1.16, 0.039));
    if (crossed(cues.brakes)) this.burst(1540, 1.91, 7);
    if (crossed(cues.dock)) this.burst(375, 0.46, 2);
    const chain = (d > cues.lift && d < cues.transfer) || (d > cues.climb && d < cues.crest);
    const pulse = Math.floor(d / (chain ? 0.81 : 5.32));
    if (pulse === this.lastPulse) return;
    this.lastPulse = pulse;
    if (chain) {
      this.burst(pulse % 3 ? 1140 : 790, 0.086, 3.6);
      this.note(pulse % 2 ? 108 : 89, 0, 0.097, 0.043);
    } else if (d < cues.countdown || d > cues.release) {
      this.burst(154, 0.14, 1.65);
      this.note(73, 0.052, 0.097, 0.046);
    }
  }
  projector(on: boolean) {
    this.burst(560, 0.11, 2.8);
    this.note(on ? 88 : 58, 0, 0.18, 0.045);
    if (on) this.note(133, 0.106, 0.21, 0.026);
  }
  drum(part: "kick" | "snare" | "hat", level = 1) {
    if (part === "snare") this.snare(level);
    else if (part === "kick") {
      this.note(67, 0, 0.24, 0.17 * level);
      this.burst(140, 0.13, 2.8 * level);
    } else this.burst(5200, 0.11, 5 * level);
  }
  snare(level = 1) {
    this.burst(875, 0.27, 9 * level);
    this.note(181, 0, 0.162, 0.116 * level);
  }
  private nextRecord = 0;
  jukebox(time: number, volume = 1) {
    if (!this.on || volume < 0.01 || time < this.nextRecord) return;
    const n = Math.floor(time / 0.25) % 32;
    const root = [196, 196, 261.63, 293.66][Math.floor(n / 8)];
    const degree = [0, 4, 7, 9, 12, 9, 7, 4][n % 8];
    this.note(root * Math.pow(2, degree / 12), 0, 0.32, 0.066 * volume);
    if (n % 2 === 0) this.note(root / 2, 0, 0.39, 0.086 * volume);
    if (n % 4 === 2) for (const d of [4, 7, 12]) this.note(root * Math.pow(2, d / 12), 0.038, 0.179, 0.037 * volume);
    this.nextRecord = (Math.floor(time / 0.25) + 1) * 0.25;
  }
  stamp() {
    [523, 659, 784, 1046].forEach((f, i) => this.note(f, i * 0.077, 0.55, 0.075));
  }
  pause(paused: boolean) {
    if (this.context && this.master)
      this.master.gain.setTargetAtTime(paused ? 0 : 0.85, this.context.currentTime, 0.018);
  }
  update(speed: number, train: boolean, flight = false, belt?: number, street?: Street) {
    const ctx = this.context;
    if (!ctx || !this.on || !this.volume || !this.motor) return;
    this.street?.update(street);
    if (street) {
      this.lastTire = undefined;
      this.breeze?.gain.setTargetAtTime(0.09 + Math.min(1.4, (speed / 24) ** 2), ctx.currentTime, 0.27);
      this.volume.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      return;
    }
    // These cars coast over rubber drives in the track. Trigger the
    // brief contact sound at the same distances as the visible tires.
    if (belt !== undefined) {
      const inside = enclosures.some(([a, b]) => belt > a && belt < b);
      this.breeze?.gain.setTargetAtTime(inside ? 0.065 : 0.32, ctx.currentTime, 0.35);
      this.volume.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      const tire = Math.floor((belt * driveTires) / moverLength - 0.25);
      if (speed > 0 && this.lastTire !== undefined && tire !== this.lastTire) {
        this.burst(176, 0.29, 0.034);
        this.note(64, 0, 0.21, 0.018);
      }
      this.lastTire = tire;
      return;
    }
    this.lastTire = undefined;
    this.breeze?.gain.setTargetAtTime(
      flight ? 0.23 + 1.65 * (speed / 14.3) ** 2 : train ? 0.28 + Math.min(speed / 24, 0.7) : 0.035,
      ctx.currentTime,
      0.25
    );
    if (flight) speed = 0;
    this.motor.frequency.setTargetAtTime(41 + speed * (train ? 5 : 3.4), ctx.currentTime, 0.09);
    this.volume.gain.setTargetAtTime(Math.min(speed * 0.014, train ? 0.019 : 0.053), ctx.currentTime, 0.06);
    if (train && speed > 0.5 && ctx.currentTime > this.nextBeat) {
      this.note(119, 0, 0.157, 0.09);
      this.note(95, 0.098, 0.148, 0.08);
      this.nextBeat = ctx.currentTime + 4.55 / speed;
    }
  }
  dispose() {
    void this.context?.close();
  }
}
