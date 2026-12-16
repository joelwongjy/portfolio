// Two bars in 4/4 at 120 BPM. Each eighth note can hold all three drums.
// Save the pattern alone. No microphone or audio recording is involved.
export const tapeKey = "coast-drums-v1";
export const drumBits = { kick: 1, snare: 2, hat: 4 } as const;
export type Drum = keyof typeof drumBits;
// The house drummer and the recorded take share a clock with the dancers.
export function houseBeat(tick: number) {
  const n = tick % 16;
  return (
    ([0, 3, 8, 11, 14].includes(n) ? drumBits.kick : 0) |
    (n % 8 === 4 ? drumBits.snare : 0) |
    (n % 2 === 0 ? drumBits.hat : 0)
  );
}
export class Tape {
  recording = false;
  radio = false;
  private pattern = "0000000000000000";
  private lastTick = -1;
  private liveTick = -1;
  private liveMask = 0;
  get saved() {
    return this.pattern !== "0000000000000000";
  }
  get notes() {
    return this.pattern;
  }
  load(s: string | null) {
    if (s && /^[0-7]{16}$/.test(s)) this.pattern = s;
  }
  clear() {
    this.pattern = "0000000000000000";
    this.radio = this.recording = false;
    this.liveTick = -1;
  }
  hit(part: Drum, time: number) {
    if (!this.recording) return;
    const t = Math.round(time * 4),
      i = t % 16;
    if (t !== this.liveTick) this.liveMask = 0;
    this.liveTick = t;
    this.liveMask |= drumBits[part];
    const mask = Number(this.pattern[i]) | this.liveMask;
    this.pattern = this.pattern.slice(0, i) + mask + this.pattern.slice(i + 1);
    this.radio = true;
  }
  // Live taps sound immediately. Don't double-trigger a tap just before
  // the quantized beat, or replay missed notes after a pause.
  read(time: number, house = false) {
    const t = Math.floor(time * 4);
    if (this.lastTick === t) return 0;
    this.lastTick = t;
    if (house) return houseBeat(t);
    return Number(this.pattern[t % 16]) & ~(t === this.liveTick ? this.liveMask : 0);
  }
}
