export class Sound {
  private context?: AudioContext;
  private motor?: OscillatorNode;
  private volume?: GainNode;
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
    wind.connect(ctx.destination);
    wind.start();
    this.motor = ctx.createOscillator();
    this.motor.type = "triangle";
    this.volume = ctx.createGain();
    this.volume.gain.value = 0;
    this.motor.connect(this.volume).connect(ctx.destination);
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
    o.connect(gain).connect(ctx.destination);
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
  private nextRecord = 0;
  jukebox(time: number) {
    if (!this.on || time < this.nextRecord) return;
    const n = Math.floor(time / 0.25) % 32;
    const root = [196, 196, 261.63, 293.66][Math.floor(n / 8)];
    const degree = [0, 4, 7, 9, 12, 9, 7, 4][n % 8];
    this.note(root * Math.pow(2, degree / 12), 0, 0.32, 0.066);
    if (n % 2 === 0) this.note(root / 2, 0, 0.39, 0.086);
    if (n % 4 === 2) for (const d of [4, 7, 12]) this.note(root * Math.pow(2, d / 12), 0.038, 0.179, 0.037);
    this.nextRecord = (Math.floor(time / 0.25) + 1) * 0.25;
  }
  stamp() {
    [523, 659, 784, 1046].forEach((f, i) => this.note(f, i * 0.077, 0.55, 0.075));
  }
  update(speed: number, train: boolean) {
    const ctx = this.context;
    if (!ctx || !this.on || !this.volume || !this.motor) return;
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
