import type { Want } from "./model";

export type Buttons = { boost: HTMLElement; horn: HTMLElement; grab: HTMLElement; stick: HTMLElement };

/** Keys, or a thumb stick that appears wherever the left thumb lands and three buttons for the right one. */
export const controls = (surface: HTMLElement, { boost, horn, grab, stick }: Buttons, tell: { wake: () => void; hide: () => void; grab: () => void; touch: () => void }) => {
  const keys = new Set<string>(), want: Want = { steer: 0, drive: 0, boost: false, horn: false, brake: false, go: false }, held = { boost: new Set<number>(), horn: new Set<number>() };
  const MAP: Record<string, string> = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ShiftLeft: "b", ShiftRight: "b", ArrowDown: "s", KeyS: "s", Space: "h" };
  let press = false;
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = MAP[e.code];
    if (e.code === "KeyH" && !e.repeat) tell.hide();
    if ((e.target as HTMLElement)?.closest?.("a,button") && (e.code === "Space" || e.code === "Enter")) return;
    if (k) { keys.add(k); e.preventDefault(); }
    if (!e.repeat && (k === "u" || k === "s" || e.code === "Enter")) press = true;
    if (k || e.code === "Enter") tell.wake();
    if (e.code === "KeyE" && !e.repeat) { tell.wake(); tell.grab(); }
  });
  addEventListener("keyup", (e) => { const k = MAP[e.code]; if (k) keys.delete(k); });

  // ---- touch
  const knob = stick.firstElementChild as HTMLElement, REACH = 52, pad = { id: -1, x: 0, y: 0, dx: 0, dy: 0 };
  const show = () => { stick.style.transform = `translate(${pad.x}px,${pad.y}px)`; knob.style.transform = `translate(${pad.dx * REACH}px,${pad.dy * REACH}px)`; };
  const release = () => { pad.id = -1; pad.dx = pad.dy = 0; stick.classList.remove("on"); };
  const drop = () => { keys.clear(); held.boost.clear(); held.horn.clear(); boost.classList.remove("down"); horn.classList.remove("down"); release(); };
  addEventListener("blur", drop);
  document.addEventListener("visibilitychange", () => document.hidden && drop());
  surface.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") { surface.focus({ preventScroll: true }); return; }
    tell.touch(); tell.wake();
    if (pad.id >= 0 || e.clientX > innerWidth * 0.55) return;
    surface.setPointerCapture(e.pointerId);
    Object.assign(pad, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); show(); stick.classList.add("on"); press = true;
  });
  surface.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pad.id) return;
    let dx = (e.clientX - pad.x) / REACH, dy = (e.clientY - pad.y) / REACH; const d = Math.hypot(dx, dy);
    // past the rim the whole stick comes along, so turning back is instant
    if (d > 1) { dx /= d; dy /= d; if (d > 1.35) { pad.x = e.clientX - dx * REACH * 1.35; pad.y = e.clientY - dy * REACH * 1.35; } }
    pad.dx = dx; pad.dy = dy; show();
  });
  const lift = (e: PointerEvent) => { if (e.pointerId === pad.id) release(); };
  surface.addEventListener("pointerup", lift); surface.addEventListener("pointercancel", lift);
  surface.addEventListener("contextmenu", (e) => e.preventDefault());
  for (const [b, set] of [[boost, held.boost], [horn, held.horn]] as const) {
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); set.add(e.pointerId); b.classList.add("down"); press = true; tell.touch(); tell.wake(); });
    for (const end of ["pointerup", "pointercancel", "lostpointercapture"] as const) b.addEventListener(end, (e) => { set.delete(e.pointerId); if (!set.size) b.classList.remove("down"); });
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  grab.addEventListener("pointerdown", (e) => { e.preventDefault(); grab.classList.add("down"); setTimeout(() => grab.classList.remove("down"), 160); tell.wake(); tell.grab(); });
  const curve = (v: number, dead: number) => Math.sign(v) * Math.max(0, Math.abs(v) - dead) / (1 - dead);
  return {
    want,
    read() {
      const turn = (keys.has("l") ? 1 : 0) - (keys.has("r") ? 1 : 0), run = (keys.has("u") ? 1 : 0) - (keys.has("s") ? 1 : 0);
      // a thumb held straight to the side still rolls, slowly, so that a turn can be made without thinking about it
      const out = Math.min(1, Math.hypot(pad.dx, pad.dy)), side = curve(pad.dx, 0.14), ahead = pad.dy > 0.32 ? -curve(pad.dy, 0.32) : out > 0.2 ? Math.min(1, Math.max(curve(-pad.dy, 0.1) * 1.12, Math.abs(side) * 0.42)) : 0;
      want.steer = turn || -Math.sign(side) * Math.abs(side) ** 1.35;
      want.drive = run || ahead;
      want.boost = (keys.has("b") && !keys.has("s")) || held.boost.size > 0;
      want.horn = keys.has("h") || held.horn.size > 0;
      want.brake = want.drive < -0.1; want.go = press; press = false;
      return want;
    },
    drop,
  };
};
