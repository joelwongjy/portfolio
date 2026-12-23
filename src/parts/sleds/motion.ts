import { LENGTH, S, slope } from "./path";
import { CAR } from "./car";

export const COUNT = 3, CAP = 12;
const TRAIN = CAR.step * 3 + 1.2, DRIVE = 3, CHAIN = 2.6, HOLD = 16;
const wrap = (s: number) => ((s % LENGTH) + LENGTH) % LENGTH;
export type Train = { s: number; v: number; still: boolean; wait: number };
export class Motion {
  trains: Train[] = Array.from({ length: COUNT }, (_, i) => ({ s: wrap(S.stop - i * (TRAIN + 1)), v: 0, still: i === 0, wait: 0 }));
  held = -1; pull = 0; brake = false; asked = false; crowd = false; running = true; pace = 1;
  ahead(i: number) { let best = LENGTH; this.trains.forEach((t, j) => { if (j !== i) best = Math.min(best, wrap(t.s - this.trains[i].s)); }); return best; }
  get ready() { return this.trains.findIndex((t) => t.still); }
  private leave(i: number, t: Train) {
    if (this.brake || this.ahead(i) < S.top + 45 - S.stop) return false;
    if (this.asked) return true;
    if (this.held === i) return t.wait > 3.5;
    const queue = this.held >= 0 && wrap(S.stop - this.trains[this.held].s) < 30;
    return queue ? t.wait > 1.5 : this.running && t.wait > (this.crowd ? HOLD * 2 : HOLD);
  }
  step(dt: number) {
    this.trains.forEach((t, i) => {
      t.wait += dt;
      if (t.still) { if (!this.leave(i, t)) return; t.still = false; this.asked = false; t.wait = 0; }
      const mine = this.held === i ? this.pull : 0, s = t.s, driven = (to: number, by = 1.4) => { const d = to - t.v; t.v += Math.sign(d) * Math.min(Math.abs(d), by * dt); };
      if (s > S.stop - 0.01 && s < S.lift - 3) driven(DRIVE * (1 - mine * 0.6));
      else if (s >= S.lift - 3 && s < S.top + 1.5) driven(CHAIN * (1 - mine * 0.6), 2);
      else if (s >= S.top + 1.5 && s < S.brake) {
        let g = 0; for (const c of [-1, 0, 1]) { const k = slope(s - c * CAR.step); g += k / Math.sqrt(1 + k * k) / 3; }
        const wet = s > S.splash - 1 && s < S.wet ? 1 : 0;
        t.v += (-9.81 * g - 0.2 - t.v * t.v * 0.0035 - wet * t.v * 0.32 - mine * 4.2) * dt;
        t.v = Math.min(CAP * this.pace, Math.max(s > S.splash ? 3.4 : 2.2, t.v));
      } else { const left = wrap(S.stop - s); driven(this.brake && left > 2 ? 0 : Math.min(3.4, Math.sqrt(1.3 * left) + 0.12), 2.6); }
      const gap = this.ahead(i) - TRAIN;
      t.v = Math.min(t.v, Math.sqrt(3 * Math.max(0, gap)));
      const from = wrap(S.stop - t.s), go = t.v * dt;
      if (t.s > S.brake || t.s < S.stop) if (from <= go + 0.02) { t.s = S.stop; t.v = 0; t.still = true; t.wait = 0; return; }
      t.s = wrap(t.s + go);
    });
  }
}
