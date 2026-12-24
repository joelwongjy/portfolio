import type { Want } from "./model";

export const controls = (surface: HTMLElement, wake: () => void, hide: () => void) => {
  const keys = new Set<string>(), want: Want = { steer: 0, brake: false, boost: false, horn: false, go: false };
  const MAP: Record<string, string> = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ShiftLeft: "u", ShiftRight: "u", ArrowDown: "s", KeyS: "s", Space: "h" };
  const fingers = new Map<number, { x: number; y: number; from: number; top: number; at: number; moved: boolean }>();
  let lead = -1, drag = 0, down = false, toot = 0, press = false;
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = MAP[e.code];
    if (e.code === "KeyH" && !e.repeat) hide();
    if ((e.target as HTMLElement)?.closest?.("a,button") && (e.code === "Space" || e.code === "Enter")) return;
    if (k) { keys.add(k); e.preventDefault(); }
    if (!e.repeat && (k === "u" || e.code === "Enter")) press = true;
    if (k || e.code === "Enter") wake();
  });
  addEventListener("keyup", (e) => { const k = MAP[e.code]; if (k) keys.delete(k); });
  const drop = () => { keys.clear(); fingers.clear(); lead = -1; drag = 0; down = false; };
  addEventListener("blur", drop);
  document.addEventListener("visibilitychange", () => document.hidden && drop());
  surface.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button) return;
    surface.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, from: e.clientX, top: e.clientY, at: performance.now(), moved: false });
    press = true;
    if (lead < 0) lead = e.pointerId;
    wake();
  });
  surface.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    if (Math.abs(e.clientX - f.x) + Math.abs(e.clientY - f.y) > 6) f.moved = true;
    f.x = e.clientX; f.y = e.clientY;
    if (e.pointerId !== lead) return;
    const reach = Math.min(110, innerWidth * 0.24), d = (f.x - f.from) / reach;
    if (Math.abs(d) > 1) f.from = f.x - Math.sign(d) * reach;       // the anchor follows, so turning back is instant
    drag = -Math.max(-1, Math.min(1, d));
    down = f.y - f.top > 54 && f.y - f.top > Math.abs(f.x - f.from) * 0.8;
    if (f.y < f.top) f.top = f.y;
  });
  const lift = (e: PointerEvent) => { const f = fingers.get(e.pointerId); if (f && !f.moved && performance.now() - f.at < 260) toot = 0.32; fingers.delete(e.pointerId); if (e.pointerId === lead) { lead = -1; drag = 0; down = false; } };
  surface.addEventListener("pointerup", lift);
  surface.addEventListener("pointercancel", lift);
  surface.addEventListener("contextmenu", (e) => e.preventDefault());
  return {
    want,
    read(dt: number) {
      const turn = (keys.has("l") ? 1 : 0) - (keys.has("r") ? 1 : 0), touch = Math.sign(drag) * Math.max(0, Math.abs(drag) - 0.06) / 0.94;
      want.steer = turn || touch;
      want.brake = keys.has("s") || down;
      want.boost = keys.has("u") || fingers.size > 1;
      want.horn = keys.has("h") || toot > 0;
      want.go = press; press = false;
      toot -= dt;
      return want;
    },
    drop,
  };
};
