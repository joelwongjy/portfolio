import { clamp, coast, dirtRoad, distance, inlets, Point, quayEdge, Trip, wharf } from "./map";

// Throttle opens the intake even before the wheels catch up. The firing
// frequency of a four-stroke V8 is four times its crankshaft frequency.
export function engineTone(speed: number, gear: number, load: number) {
  const rpm = 640 + Math.abs(speed) * (gear === 1 ? 289 : gear === 2 ? 169 : 107) + load * 365;
  return { frequency: rpm / 15, cutoff: 220 + 660 * load + rpm * 0.085, level: 0.022 + 0.059 * load + 0.000005 * rpm };
}

export function bearing(listener: Point, yaw: number, source: Point) {
  return clamp(
    ((source.x - listener.x) * Math.cos(yaw) + (source.z - listener.z) * Math.sin(yaw)) /
      Math.max(3, distance(listener, source)),
    -1,
    1
  );
}

// Sample the actual inlet edges. Facing the other way also flips the surf.
const shore: Point[] = [...coast.filter((p) => p.x < 110 || Math.abs(p.z - 42) > 6)];
for (const [x1, x2, z] of [...wharf, ...inlets.map(([a, b]) => [a, b, quayEdge])])
  for (let x = x1; x <= x2; x += 2) shore.push({ x, z });
for (let x = 121; x <= 157; x += 2) for (const z of [36.75, 47.25]) shore.push({ x, z });

export type Street = { listener: Point; yaw: number; trip: Trip; driving: boolean; stride?: number; time: number };

function band(ctx: AudioContext, noise: AudioBuffer, output: AudioNode, offset: number) {
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain(),
    pan = ctx.createStereoPanner();
  source.buffer = noise;
  source.loop = true;
  filter.type = "bandpass";
  filter.Q.value = 0.69;
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(pan).connect(output);
  source.start(0, offset);
  return (amount: number, hz: number, balance = 0, lag = 0.1) => {
    const t = ctx.currentTime;
    filter.frequency.setTargetAtTime(hz, t, lag);
    gain.gain.setTargetAtTime(amount, t, lag);
    pan.pan.setTargetAtTime(balance, t, lag);
  };
}

export class RoadSound {
  private engine: OscillatorNode;
  private intake: BiquadFilterNode;
  private level: GainNode;
  private tires: ReturnType<typeof band>;
  private water: ReturnType<typeof band>;
  private rail: ReturnType<typeof band>;
  private foot?: number;
  private joint?: number;
  private lastImpact = 0;
  private lastGear = 1;
  private changed = -1;
  private active = false;
  constructor(private ctx: AudioContext, private output: AudioNode, private noise: AudioBuffer) {
    this.tires = band(ctx, noise, output, 0.77);
    this.water = band(ctx, noise, output, 1.91);
    this.rail = band(ctx, noise, output, 2.76);
    this.engine = ctx.createOscillator();
    // Two banks, slightly uneven exhaust pulses, with a softer low idle.
    const harmonics = new Float32Array([0, 0.37, 1, 0.12, 0.64, 0.22, 0.32, 0.12, 0.18, 0.035, 0.16, 0.027, 0.07]);
    this.engine.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length), harmonics));
    this.engine.frequency.value = 21;
    this.intake = ctx.createBiquadFilter();
    this.intake.Q.value = -4;
    this.level = ctx.createGain();
    this.level.gain.value = 0;
    this.engine.connect(this.intake).connect(this.level).connect(output);
    this.engine.start();
  }
  private tap(hz: number, level: number, length: number, pan = 0, delay = 0) {
    const ctx = this.ctx,
      at = ctx.currentTime + delay;
    const hit = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      position = ctx.createStereoPanner();
    hit.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    position.pan.value = pan;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    hit.connect(filter).connect(gain).connect(position).connect(this.output);
    hit.start(at, Math.random() * 3, length);
  }
  update(street?: Street) {
    const t = this.ctx.currentTime;
    if (!street) {
      if (this.active) {
        this.water(0, 520);
        this.tires(0, 300);
        this.rail(0, 120);
        this.level.gain.setTargetAtTime(0, t, 0.05);
        this.foot = this.joint = undefined;
        this.active = false;
      }
      return;
    }
    const { listener, yaw, trip, driving, stride, time } = street;
    const speed = Math.abs(trip.speed);
    const dirt = dirtRoad(listener);
    const tone = engineTone(speed, trip.gear, trip.load);
    if (this.active && trip.gear > this.lastGear) this.changed = t;
    this.lastGear = trip.gear;
    const shift = 1 - 0.47 * Math.exp(-Math.max(0, t - this.changed) * 12);
    this.engine.frequency.setTargetAtTime(0.5 * tone.frequency + 0.43 * Math.sin(time * 6.3), t, 0.084);
    this.intake.frequency.setTargetAtTime(tone.cutoff, t, 0.09);
    this.level.gain.setTargetAtTime(driving ? tone.level * shift : 0, t, 0.055);
    const scrub = Math.min(1, Math.abs(trip.roll) * 15 + (trip.braking ? 0.68 : 0));
    this.tires(
      driving ? Math.min(1, speed / 14) * ((dirt ? 0.85 : 0.42) + 0.38 * scrub) : 0,
      (dirt ? 980 : 440) + 19 * speed + scrub * 550
    );
    if (driving && trip.impact > 1 && trip.impact > this.lastImpact) {
      const force = Math.min(1, trip.impact / 12);
      this.tap(108, force * 3.4, 0.26);
      this.tap(770, force * 1.3, 0.12, 0, 0.048);
    }
    this.lastImpact = trip.impact;
    const step = stride === undefined ? undefined : Math.floor(stride / Math.PI + 0.5);
    if (step !== undefined && this.foot !== undefined && this.foot !== step) {
      const side = step % 2 ? -0.14 : 0.14;
      this.tap(dirt ? 290 : 187, 1.4, 0.14, side);
      this.tap(dirt ? 1850 : 920, dirt ? 1.1 : 0.56, 0.123, side, 0.039);
    }
    this.foot = step;
    let wet = 26,
      nearest = shore[0];
    for (const point of shore) {
      const d2 = (point.x - listener.x) ** 2 + (point.z - listener.z) ** 2;
      if (d2 < wet * wet) {
        wet = Math.sqrt(d2);
        nearest = point;
      }
    }
    const swell = 0.53 + 0.25 * Math.sin(1.17 * time) + 0.19 * Math.sin(0.51 * time + 0.66);
    this.water((1 - wet / 26) ** 2 * (0.42 + swell), 390 + 420 * swell, 0.69 * bearing(listener, yaw, nearest), 0.42);
    const train = trip.coaches;
    const coach = distance(listener, train[0]) < distance(listener, train[1]) ? train[0] : train[1];
    const near = Math.max(0, 1 - distance(listener, coach) / 32) ** 2;
    const side = 0.86 * bearing(listener, yaw, coach);
    this.rail(near * trip.tramSpeed * 0.29, 116 + trip.tramSpeed * 17, side);
    const joint = Math.floor(trip.trainDistance / 5.7);
    if (this.joint !== undefined && joint === this.joint + 1 && near > 0.015 && trip.tramSpeed > 0.6) {
      this.tap(315, near * 2.8, 0.16, side);
      this.tap(234, near * 2.2, 0.15, side, Math.min(0.24, 1.3 / trip.tramSpeed));
    }
    this.joint = joint;
    this.active = true;
  }
}
