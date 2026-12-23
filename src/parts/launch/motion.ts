import { LENGTH, pace, S, wrap } from "./path";
import { CAR } from "./train";

export const COUNT = 5;
const TRAIN = CAR.step * 2 + 1.7, HOLD = 19, SHUT = 2.4;
export type Train = { s: number; v: number; still: boolean; wait: number; go: number; bar: number };
export class Motion {
  trains: Train[] = Array.from({ length: COUNT }, (_, i) => ({ s: wrap(S.stop - (i ? (i * LENGTH) / COUNT + 14 : 0)), v: i ? pace(S.stop - (i * LENGTH) / COUNT - 14) : 0, still: i === 0, wait: 0, go: -1, bar: i ? 1 : 0 }));
  done = false; held = -1; hold = false; asked = false; crowd = false; guard = false; running = true; pace = 1;
  ahead(i: number) { let best = LENGTH; this.trains.forEach((t, j) => { if (j !== i) best = Math.min(best, wrap(t.s - this.trains[i].s) || LENGTH); }); return best; }
  get ready() { return this.trains.findIndex((t) => t.still); }
  get open() { const t = this.trains[this.ready]; return Boolean(t) && t.go < 0 && t.wait > 1.1; }
  private leave(i: number, t: Train) {
    if (t.go < 0) {
      if (this.guard || this.hold || (!this.running && this.held !== i && !this.asked) || this.ahead(i) < 46) return false;
      if (this.asked ? t.wait > 1.5 : this.held === i ? t.wait > (this.done ? 24 : 9) : t.wait > (this.crowd ? HOLD * 2.3 : HOLD)) t.go = t.wait;
      return false;
    }
    return t.wait - t.go > SHUT;
  }
  step(dt0: number) {
    const dt = dt0 * this.pace;
    this.trains.forEach((t, i) => {
      t.wait += dt0;
      const down = !t.still || t.go >= 0 ? 1 : t.wait < 0.7 ? 1 : 0;
      t.bar += Math.max(-dt0 / 0.9, Math.min(dt0 / 1.1, down - t.bar));
      if (t.still) { if (!this.leave(i, t)) return; t.still = false; this.asked = false; t.wait = 0; t.go = -1; if (this.held === i) t.wait = 0; else if (this.held < 0) this.hold = false; }
      const s = t.s, to = (v: number, by = 1.2) => { const d = v - t.v; t.v += Math.sign(d) * Math.min(Math.abs(d), by * dt); };
      const left0 = wrap(S.stop - s), home = s > S.home || s < S.stop - 0.01;
      if (home) to(Math.min(pace(s), Math.sqrt(1.1 * left0) + 0.12), 7);
      else if (s < S.door - 5) to(Math.min(1.7 + Math.max(0, s - S.gate) * 0.12, pace(s)), 0.9);
      else to(s > S.top - 5 && s < S.top ? 1.6 : pace(s), s < S.top ? 1.4 : 6.5);
      const gap = this.ahead(i) - TRAIN;
      t.v = Math.min(t.v, Math.sqrt(5 * Math.max(0, gap - 0.6)));
      const left = wrap(S.stop - t.s), go = t.v * dt;
      if (left <= go + 0.015 && (t.s > S.home || t.s < S.stop)) { t.s = S.stop; t.v = 0; t.still = true; t.wait = 0; t.go = -1; return; }
      t.s = wrap(t.s + go);
    });
  }
}
