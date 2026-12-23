const TAU = Math.PI * 2;
export const ARMS = 12, MINE = 2, LONG = 5.96, PIVOT = 4.75, HUB = 1.6, TIP = 0.42;
export const DOWN = -Math.asin((PIVOT - TIP) / LONG), LOW = -0.42, TOP = 0.42;
export const GATE = 2.4537;
export const PARK = GATE - ((MINE + 0.5) * TAU) / ARMS;
export const LOAD = 25, RUN = 75;
const BRAKE = 0.11, HARD = 0.5, CREEP = 0.16;
export const NORMAL = 0.675, FAST = NORMAL * 2.5, WARN = 0.95;

export type Phase = "load" | "run" | "settle" | "halt";
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class Motion {
  phase: Phase = "load";
  clock = 0;
  turned = 0;
  speed = 0;
  private surge = 0;
  lift = Array.from({ length: ARMS }, () => DOWN);
  rise = Array.from({ length: ARMS }, () => 0);
  want = LOW + 0.2;
  lever = 0;
  seated = false;
  manual = false;
  power = true;
  stopped = false;
  asked = false;
  dial = 0.5;
  limit = 1;
  gate = 0;
  gateGoal = 0;
  held = 0;
  planets = 0;
  constructor(public calm: boolean) { if (calm) this.gate = this.gateGoal = 1; }
  get spin() { return PARK - this.turned; }
  get still() { return this.phase === "load" && this.speed === 0; }
  get armsDown() { return this.lift.every((h) => h < DOWN + 0.012); }
  get open() { return this.gate > 0.6; }
  push() { this.held = 6; }
  get ready() { return this.still && this.armsDown && this.power && !this.stopped && this.gate < 0.02; }
  get cruise() { return this.dial < 0.5 ? mix(0.3, NORMAL, this.dial * 2) : mix(NORMAL, FAST, this.dial * 2 - 1); }
  get fling() { const t = clamp((this.speed - WARN) / (FAST - WARN), 0, 1); return t * t * (3 - 2 * t); }
  get bell() { return this.speed > WARN; }
  get ceiling() { return mix(LOW + 0.22, TOP, this.limit); }
  begin() {
    if (!this.ready) return false;
    Object.assign(this, { phase: "run", clock: 0, asked: false, want: LOW + 0.2 });
    return true;
  }
  settle() { if (this.phase === "run") { this.phase = "settle"; this.clock = 0; } }
  stop(on: boolean) {
    this.stopped = on;
    if (on && (this.phase === "run" || this.phase === "settle")) this.phase = "halt";
    if (!on && this.phase === "halt") this.phase = "settle";
  }
  private wish(i: number) {
    if (i === MINE) return this.want;
    const t = this.clock * 0.31 + i * 2.4, u = 0.5 + 0.34 * Math.sin(t) + 0.24 * Math.sin(this.clock * 0.17 + i * 1.1);
    return mix(LOW, this.ceiling, clamp(u, 0, 1));
  }
  private wheel(dt: number) {
    let goal = 0;
    if (this.phase === "run") goal = this.cruise;
    if (this.phase === "halt") { this.speed = Math.max(0, this.speed - HARD * dt); this.surge = 0; }
    else if (this.phase === "settle" && this.turned === 0 && this.speed === 0) {
      if (this.armsDown) { this.phase = "load"; this.clock = 0; }
      return;
    } else if (this.phase === "settle") {
      const need = (this.speed * this.speed) / (2 * BRAKE);
      const near = TAU - (((this.turned % TAU) + TAU) % TAU), left = near + TAU * Math.max(0, Math.ceil((need - near - 0.15) / TAU));
      const far = left > need + this.speed * dt * 2 && this.speed > CREEP;
      if (!far) this.speed = Math.min(Math.max(this.speed, Math.min(CREEP, this.speed + 0.05 * dt)), Math.sqrt(2 * BRAKE * left) + 0.004);
      this.surge = 0;
      if (left <= this.speed * dt) { this.turned = this.speed = 0; return; }
    } else {
      this.surge += (clamp((goal - this.speed) * 0.7, -0.2, goal > WARN ? 0.2 : 0.1) - this.surge) * Math.min(1, dt * 1.5);
      this.speed = Math.max(0, this.speed + this.surge * dt);
      if (goal === 0) this.speed = 0;
    }
    this.turned += this.speed * dt;
  }
  private arm(i: number, dt: number) {
    const flying = this.phase === "run" && this.speed > 0.16, slow = this.phase === "settle" && this.speed > 0.42;
    const goal = flying ? clamp(this.wish(i), LOW, this.ceiling) + this.fling * (0.2 + 0.1 * Math.sin(i * 2.1)) : slow ? LOW : this.phase === "halt" && this.speed > 0 ? this.lift[i] : DOWN;
    const gap = goal - this.lift[i], pace = clamp(gap * 1.5, -0.3, 0.34), push = 0.42 * dt;
    this.rise[i] += clamp(pace - this.rise[i], -push, push);
    this.lift[i] = Math.max(DOWN, this.lift[i] + this.rise[i] * dt);
    if (this.lift[i] === DOWN) this.rise[i] = Math.max(0, this.rise[i]);
    if (goal === DOWN && gap > -0.002) { this.lift[i] = DOWN; this.rise[i] = 0; }
  }
  step(dt: number, crowded: boolean) {
    if (!this.calm || this.phase !== "load") this.planets += dt;
    this.clock += dt;
    if (this.seated && this.phase === "run") this.want = clamp(this.want + this.lever * 0.36 * dt, LOW, this.ceiling);
    if (this.phase === "load") {
      if (!this.manual) {
        const due = this.asked || (!this.calm && this.clock > LOAD - 3);
        this.gateGoal = due && !crowded ? 0 : 1;
        if (due && !crowded && this.gate === 0 && (this.asked || this.clock > LOAD)) this.begin();
      }
    } else {
      this.gateGoal = 0;
      if (this.phase === "run" && ((!this.manual && this.clock > RUN) || !this.power)) this.settle();
    }
    this.held = Math.max(0, this.held - dt);
    const goal = this.held > 0 ? 1 : this.gateGoal, pace = this.held > 0 ? 1.3 : 0.55;
    this.gate = clamp(this.gate + clamp(goal - this.gate, -pace * dt, pace * dt), 0, 1);
    this.wheel(dt);
    for (let i = 0; i < ARMS; i++) this.arm(i, dt);
  }
  hand(on: boolean) {
    this.manual = on;
    this.gateGoal = this.gate > 0.5 ? 1 : 0;
    if (!on) { this.power = true; this.dial = 0.5; this.limit = 1; this.stop(false); if (this.phase === "load") this.clock = Math.min(this.clock, LOAD - 12); }
  }
  board(on: boolean) {
    this.seated = on;
    this.lever = 0;
    if (on && !this.calm && this.phase === "load") this.clock = Math.max(this.clock, LOAD - 7);
  }
  jump(t: number) {
    const was = this.calm;
    Object.assign(this, new Motion(false));
    for (let s = 0; s < t; s += 1 / 30) this.step(1 / 30, false);
    this.calm = was;
  }
}
