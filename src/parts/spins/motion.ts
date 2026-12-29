const TAU = Math.PI * 2;
export const ARMS = 16, LONG = 5.4, PIVOT = 2.75, HUB = 2.1, CUPS = 18;
export const DOWN = -Math.asin((PIVOT - 0.62) / LONG), LOW = -0.2, TOP = 0.5;

export type Phase = "load" | "run" | "settle" | "halt";
export type Pace = { load: number; run: number; normal: number; fast: number; brake: number };
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const HARD = 0.4, CREEP = 0.28;

export class Cycle {
  phase: Phase = "load";
  clock = 0;
  turned = 0;
  speed = 0;
  seated = false;
  manual = false;
  power = true;
  stopped = false;
  asked = false;
  dial = 0.5;
  limit = 1;
  gate = 1;
  gateGoal = 1;
  held = 0;
  constructor(public calm: boolean, public pace: Pace) {}
  get home() { return true; }
  get still() { return this.phase === "load" && this.speed === 0; }
  get open() { return this.gate > 0.6; }
  push() { this.held = 6; }
  get ready() { return this.still && this.power && !this.stopped && this.gate < 0.02; }
  get cruise() { const { normal, fast } = this.pace, wild = Math.max(0, this.dial - 0.85) / 0.15; if (wild) return mix(fast, fast * 2.3, wild); return this.dial < 0.5 ? mix(normal * 0.45, normal, this.dial * 2) : mix(normal, fast, this.dial * 2 - 1); }
  begin() { if (this.ready) Object.assign(this, { phase: "run", clock: 0, asked: false }); }
  finish() { if (this.phase === "run") { this.phase = "settle"; this.clock = 0; } }
  stop(on: boolean) {
    this.stopped = on;
    if (on && (this.phase === "run" || this.phase === "settle")) this.phase = "halt";
    if (!on && this.phase === "halt") this.phase = "settle";
  }
  hand(on: boolean) {
    this.manual = on;
    if (on) return;
    Object.assign(this, { power: true, dial: 0.5, limit: 1 });
    this.stop(false);
    if (this.phase === "load") this.clock = Math.min(this.clock, this.pace.load - 12);
  }
  board(on: boolean) {
    this.seated = on;
    if (on && !this.calm && this.phase === "load") this.clock = Math.max(this.clock, this.pace.load - 6);
  }
  private wheel(dt: number) {
    const { brake } = this.pace;
    if (this.phase === "load") return;
    if (this.phase === "halt") { this.speed = Math.max(0, this.speed - HARD * dt); }
    else if (this.phase === "run") this.speed += clamp((this.cruise - this.speed) * 0.7, -0.12, this.dial > 0.85 ? 0.24 : 0.1) * dt;
    else {
      const lap = ((this.turned % TAU) + TAU) % TAU;
      if (this.turned === 0 && this.speed === 0) { if (this.home) { this.phase = "load"; this.clock = 0; } return; }
      const need = (this.speed * this.speed) / (2 * brake), near = TAU - lap;
      const left = near + TAU * Math.max(0, Math.ceil((need - near - 0.12) / TAU));
      if (left <= need + this.speed * dt * 2 || this.speed < CREEP) this.speed = Math.min(Math.max(this.speed, Math.min(CREEP, this.speed + 0.09 * dt)), Math.sqrt(2 * brake * left) + 0.004);
      if (left <= this.speed * dt) { this.turned = this.speed = 0; return; }
    }
    this.turned += this.speed * dt;
  }
  step(dt: number, crowded: boolean) {
    this.clock += dt;
    if (this.phase === "load") {
      if (!this.manual) {
        const due = this.asked || (!this.calm && this.clock > this.pace.load - 3);
        this.gateGoal = due && !crowded ? 0 : 1;
        if (due && !crowded && this.gate === 0 && (this.asked || this.clock > this.pace.load)) this.begin();
      }
    } else {
      this.gateGoal = 0;
      if (this.phase === "run" && ((!this.manual && this.clock > this.pace.run) || !this.power)) this.finish();
    }
    this.held = Math.max(0, this.held - dt);
    const goal = this.held > 0 ? 1 : this.gateGoal, pace = this.held > 0 ? 1.3 : 0.55;
    this.gate = clamp(this.gate + clamp(goal - this.gate, -pace * dt, pace * dt), 0, 1);
    this.wheel(dt);
  }
  jump(t: number) {
    const was = this.calm;
    this.calm = false;
    for (let s = 0; s < t; s += 1 / 30) this.step(1 / 30, false);
    this.calm = was;
  }
}

export class Flight extends Cycle {
  lift = Array.from({ length: ARMS }, () => DOWN);
  rise = Array.from({ length: ARMS }, () => 0);
  want = 0;
  lever = 0;
  constructor(calm: boolean) { super(calm, { load: 24, run: 80, normal: 0.56, fast: 0.95, brake: 0.09 }); }
  get home() { return this.lift.every((h) => h === DOWN); }
  get ceiling() { return mix(LOW + 0.12, TOP, this.limit); }
  board(on: boolean) { super.board(on); this.lever = 0; }
  step(dt: number, crowded: boolean) {
    super.step(dt, crowded);
    if (this.phase === "load") this.want = 0;
    if (this.seated && this.phase === "run") this.want = clamp(this.want + this.lever * 0.34 * dt, LOW, this.ceiling);
    for (let i = 0; i < ARMS; i++) {
      const own = i === 0 && this.seated, u = 0.5 + 0.36 * Math.sin(this.clock * 0.29 + i * 2.4) + 0.2 * Math.sin(this.clock * 0.16 + i * 1.1);
      const flying = this.phase === "run" && this.speed > 0.14, slow = this.phase === "settle" && this.speed > 0.36;
      const goal = flying ? (own ? this.want : mix(LOW, this.ceiling, clamp(u, 0, 1))) : slow ? LOW : this.phase === "halt" && this.speed > 0 ? this.lift[i] : DOWN;
      const gap = goal - this.lift[i], pace = clamp(gap * 1.4, -0.24, 0.26), push = 0.32 * dt;
      this.rise[i] += clamp(pace - this.rise[i], -push, push);
      this.lift[i] = Math.max(DOWN, this.lift[i] + this.rise[i] * dt);
      if (goal === DOWN && gap > -0.004) { this.lift[i] = DOWN; this.rise[i] = 0; }
    }
  }
}

export class Tea extends Cycle {
  spin = Array.from({ length: CUPS }, () => 0);
  rate = Array.from({ length: CUPS }, () => 0);
  hold = 0;
  constructor(calm: boolean) { super(calm, { load: 24, run: 75, normal: 0.4, fast: 0.66, brake: 0.07 }); }
  get home() { return this.rate.every((r) => r === 0); }
  board(on: boolean) { super.board(on); this.hold = 0; }
  step(dt: number, crowded: boolean) {
    super.step(dt, crowded);
    const drive = clamp(this.speed / this.pace.normal, 0, 1);
    for (let i = 0; i < CUPS; i++) {
      const own = i === 0 && this.seated;
      if (this.phase === "run") {
        const want = own ? this.hold * 3 : (0.5 + 1.5 * Math.abs(Math.sin(i * 2.1 + this.clock * 0.08))) * (i % 3 ? 1 : -1);
        this.rate[i] += (want * drive - this.rate[i]) * (own && !this.hold ? 0.35 : 0.9) * dt;
      } else if (this.phase === "halt" && this.speed > 0) this.rate[i] *= Math.exp(-dt);
      else if (this.rate[i] !== 0 || this.spin[i] !== 0) {
        const gap = this.spin[i] - TAU * Math.round((this.spin[i] + this.rate[i] * 0.7) / TAU);
        this.rate[i] += (-1.1 * gap - 1.9 * this.rate[i]) * dt;
        if (Math.abs(gap) < 0.004 && Math.abs(this.rate[i]) < 0.01) this.spin[i] = this.rate[i] = 0;
      }
      this.spin[i] += this.rate[i] * dt;
    }
  }
}
