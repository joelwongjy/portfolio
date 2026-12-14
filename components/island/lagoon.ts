// Each skipper holds the loading berth for four seconds. Integrate a
// trapezoidal speed curve so the boats arrive and leave at zero speed.
export function passage(seconds: number, index: number) {
  const t = (seconds + [0, 15.6, 31.6][index]) % 48;
  const moving = Math.max(0, t - 4);
  const progress = moving < 2 ? (moving * moving) / 4 : moving > 42 ? 42 - (44 - moving) ** 2 / 4 : moving - 1;
  const speed = Math.min(1, moving / 2, (44 - moving) / 2);
  return { angle: (progress * Math.PI) / 21, speed };
}
