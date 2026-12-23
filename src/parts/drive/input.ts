import type { Levers } from "./ride";

export type Input = {
  read: () => Levers; release: () => void; look: { yaw: number; pitch: number; held: boolean; dx: number; dy: number }; run: () => boolean; tapped: () => boolean; side: () => boolean; free: () => void; padded: () => boolean; used: { go: boolean; turn: boolean };
};
export type Hooks = {
  wake: () => void; horn: (on: boolean) => void; dial: (v: number | ((d: number) => number)) => void; map: () => void; mute: () => void; close: () => boolean;
  tap: (x: number, y: number) => void; hover: (x: number, y: number) => void; busy: () => boolean; ride: () => void;
  act: () => void; key: (key: string, down: boolean, repeat: boolean) => boolean; afoot: () => boolean; loose: () => boolean; phone: () => boolean; lock: (x: number, y: number) => boolean; grab: (x: number, y: number) => boolean; haul: (dy: number) => void; drop: (tapped: boolean) => void;
};

const GO = ["KeyW", "ArrowUp"], BACK = ["KeyS", "ArrowDown"], LEFT = ["KeyA", "ArrowLeft"], RIGHT = ["KeyD", "ArrowRight"];
const RIDE = [...GO, ...BACK, ...LEFT, ...RIGHT];

export const listen = (canvas: HTMLElement, hooks: Hooks): Input => {
  const down = new Set<string>();
  const look = { yaw: 0, pitch: 0, held: false, dx: 0, dy: 0 };
  const used = { go: false, turn: false };
  const thumb = { id: -1, x: 0, y: 0, go: 0, turn: 0 };
  const drag = { id: -1, x: 0, y: 0, moved: 0, at: 0 };
  let horned = false, pad = { go: 0, turn: 0 }, padHorn = -1, padded = false, padSide = false, padRun = false, polled = 0, tap = false, shift = false, grip = -1, second = -1;
  const keyed = new Set<string>();
  const release = () => {
    down.clear();
    for (const k of keyed) hooks.key(k, false, false);
    keyed.clear();
    if (grip >= 0) hooks.drop(false);
    grip = -1;
    shift = false;
    Object.assign(thumb, { id: -1, go: 0, turn: 0 });
    drag.id = -1;
    look.held = false;
    if (horned) hooks.horn((horned = false));
  };
  let barred = !("requestPointerLock" in canvas);
  document.addEventListener("pointerlockerror", () => { barred = true; });
  const locked = () => document.pointerLockElement === canvas;
  const spin = (dx: number, dy: number, s: number) => {
    look.dx += dx * s;
    look.dy += dy * s;
  };
  document.addEventListener("mousemove", (e) => {
    if (!locked() || !hooks.afoot() || Math.abs(e.movementX) + Math.abs(e.movementY) > 400) return;
    if (grip >= 0) {
      drag.moved += Math.abs(e.movementY);
      if (drag.moved > 5) hooks.haul(-e.movementY);
    } else spin(-e.movementX, -e.movementY, 0.0022);
  });
  const typing = (e: Event) => e.target instanceof HTMLElement && e.target.matches("a,button,input,summary");

  addEventListener("keydown", (e) => {
    if (e.shiftKey && !shift && !e.repeat) tap = true;
    shift = e.shiftKey;
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === "Tab" || e.key === "Shift") return;
    if (e.code === "Escape") {
      if (hooks.close()) e.preventDefault();
      return;
    }
    if (e.target instanceof HTMLInputElement && e.code !== "KeyM" && e.code !== "KeyN") return;
    if (typing(e) && (e.code === "Enter" || e.code === "Space")) return;
    if (hooks.busy() && !["KeyM", "KeyN"].includes(e.code)) return;
    if (!e.repeat) hooks.wake();
    if (["KeyE", "KeyF", "Enter", "NumpadEnter"].includes(e.code)) {
      if (!e.repeat) hooks.act();
      return void e.preventDefault();
    }
    const key = e.key.toLowerCase();
    if (!RIDE.includes(e.code) && hooks.key(key, true, e.repeat)) {
      keyed.add(key);
      return void e.preventDefault();
    }
    if (RIDE.includes(e.code)) {
      if (!e.repeat) {
        down.add(e.code);
        hooks.ride();
      }
      e.preventDefault();
    } else if (e.code === "KeyH" || e.code === "Space") {
      if (!horned) hooks.horn((horned = true));
      e.preventDefault();
    } else if (e.repeat) return;
    else if (e.code === "KeyM") hooks.map();
    else if (e.code === "KeyN") hooks.mute();
    else if (/^(Digit|Numpad)[1-5]$/.test(e.code)) hooks.dial((Number(e.code.at(-1)) - 1) / 4);
  });
  addEventListener("keyup", (e) => {
    shift = e.shiftKey;
    down.delete(e.code);
    if (keyed.delete(e.key.toLowerCase())) hooks.key(e.key.toLowerCase(), false, false);
    if (horned && (e.code === "KeyH" || e.code === "Space")) hooks.horn((horned = false));
  });
  addEventListener("blur", release);
  addEventListener("pagehide", release);
  document.addEventListener("visibilitychange", () => document.hidden && release());

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    hooks.wake();
    const [cx, cy] = locked() ? [innerWidth / 2, innerHeight / 2] : [e.clientX, e.clientY];
    if (e.pointerType === "mouse" && !barred && hooks.afoot() && !locked() && hooks.lock(cx, cy)) return void Promise.resolve(canvas.requestPointerLock?.()).catch((e: Error) => { if (e.name !== "SecurityError") barred = true; });
    if (grip < 0 && hooks.grab(cx, cy)) {
      grip = e.pointerId;
      Object.assign(drag, { y: e.clientY, moved: 0, at: performance.now() });
    } else if (e.pointerType !== "mouse" && thumb.id < 0 && (hooks.afoot() ? e.clientX < innerWidth * 0.5 : e.clientY > innerHeight * 0.58)) {
      Object.assign(thumb, { id: e.pointerId, x: e.clientX, y: e.clientY, go: 0, turn: 0 });
      Object.assign(drag, { moved: 0, at: performance.now() });
    } else if (drag.id < 0) {
      Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, at: performance.now() });
      look.held = true;
    } else if (e.pointerType !== "mouse" && second < 0) { second = e.pointerId; hooks.horn((horned = true)); }
    else return;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (locked()) return;
    if (e.pointerId === grip) {
      const dy = drag.y - e.clientY;
      drag.y = e.clientY;
      drag.moved += Math.abs(dy);
      if (drag.moved > 5) hooks.haul(dy);
    } else if (e.pointerId === thumb.id) {
      const dx = e.clientX - thumb.x, dy = thumb.y - e.clientY;
      const ease = (v: number, dead: number, full: number) => Math.sign(v) * Math.min(1, Math.max(0, Math.abs(v) - dead) / (full - dead));
      if (Math.hypot(dx, dy) > 10) drag.moved = 99;
      const was = thumb.go;
      thumb.go = Math.max(-1, Math.min(1, ease(dy, 12, 62)));
      thumb.turn = -ease(dx, 10, 84);
      if (thumb.go && !was) hooks.ride();
    } else if (e.pointerId === drag.id) {
      const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
      drag.moved += Math.hypot(dx, dy);
      if (drag.moved > 5) {
        const s = 2.1 / Math.min(innerWidth, 900);
        if (hooks.afoot()) spin(dx, dy, s * (e.pointerType === "mouse" ? 1.3 : 1.7));
        else {
          look.yaw = Math.max(-2.4, Math.min(2.4, look.yaw + dx * s));
          look.pitch = Math.max(-0.85, Math.min(0.75, look.pitch + dy * s));
        }
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
    } else if (e.pointerType === "mouse" && !e.buttons) hooks.hover(e.clientX, e.clientY);
  });
  const lift = (e: PointerEvent) => {
    if (e.pointerId === second) { second = -1; if (horned) hooks.horn((horned = false)); return; }
    if (e.pointerId === grip) {
      grip = -1;
      return hooks.drop(e.type === "pointerup" && drag.moved <= 5);
    }
    if (e.pointerId !== thumb.id && e.pointerId !== drag.id) return;
    if (e.type === "pointerup" && drag.moved <= 5 && performance.now() - drag.at < 450) hooks.tap(locked() ? innerWidth / 2 : e.clientX, locked() ? innerHeight / 2 : e.clientY);
    if (e.pointerId === thumb.id) Object.assign(thumb, { id: -1, go: 0, turn: 0 });
    else {
      drag.id = -1;
      look.held = false;
    }
  };
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);
  let rolled = 0;
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    rolled += e.deltaY;
    if (Math.abs(rolled) < 24) return;
    const by = rolled > 0 ? -0.05 : 0.05;
    rolled = 0;
    hooks.dial((d) => d + by);
  }, { passive: false });

  const was: boolean[] = [], send = (type: string, code: string) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
  const stick = (x: number, y: number, dead: number): [number, number] => { const d = Math.hypot(x, y), k = d < dead ? 0 : Math.min(1, (d - dead) / (0.95 - dead)) / d; return [x * k, y * k]; };
  addEventListener("pointerdown", () => { padded = false; }, true);
  addEventListener("keydown", (e) => { if (e.isTrusted) padded = false; }, true);
  const poll = () => {
    const now = performance.now(), dt = Math.min(0.05, (now - polled) / 1000);
    polled = now;
    const g = navigator.getGamepads?.().find((p) => p?.connected);
    if (!g) { padRun = padSide = false; return void (pad = { go: 0, turn: 0 }); }
    const loose = hooks.loose(), [lx, ly] = stick(g.axes[0] ?? 0, g.axes[1] ?? 0, 0.16), [rx, ry] = stick(g.axes[2] ?? 0, g.axes[3] ?? 0, 0.13), press = (i: number) => g.buttons[i]?.pressed ?? false;
    const edge = (i: number, on: () => void, off?: () => void) => { const p = press(i); if (p !== (was[i] ?? false)) { was[i] = p; if (p) on(); else off?.(); } };
    if (lx || ly || rx || ry || g.buttons.some((b) => b.pressed)) padded = true;
    if (g.buttons.some((b) => b.pressed) && !hooks.busy()) hooks.wake();
    const pull = (g.buttons[7]?.value ?? 0) - (g.buttons[6]?.value ?? 0);
    pad = loose ? { go: -ly, turn: -lx } : { go: Math.abs(pull) > 0.06 ? pull : 0, turn: -lx };
    padSide = loose && Boolean(lx || ly);
    const bend = (v: number) => v * (0.35 + 0.65 * Math.abs(v));
    if (rx || ry) spin(-bend(rx) * dt, -bend(ry) * 0.62 * dt, 3.1);
    const keyOf = (key: string): [() => void, () => void] => [() => { hooks.key(key, true, false); }, () => { hooks.key(key, false, false); }];
    if (hooks.phone()) {
      [[12, "ArrowUp"], [13, "ArrowDown"], [14, "ArrowLeft"], [15, "ArrowRight"], [0, "Enter"], [1, "Escape"]].forEach(([i, code]) => edge(i as number, () => send("keydown", code as string), () => send("keyup", code as string)));
    } else {
      edge(1, () => { hooks.close(); });
      edge(12, ...keyOf("p"));
      edge(loose ? 2 : 0, () => { padHorn = loose ? 2 : 0; hooks.horn(true); });
      if (!loose) edge(2, hooks.act);
    }
    if (padHorn >= 0 && !press(padHorn)) { padHorn = -1; hooks.horn(false); }
    edge(3, hooks.act);
    edge(8, ...keyOf("v"));
    edge(9, hooks.map);
    edge(10, ...keyOf("c"));
    padRun = press(5) || (loose && press(0));
    if (pad.go) hooks.ride();
  };
  const held = (keys: string[]) => (keys.some((k) => down.has(k)) ? 1 : 0);
  return {
    look, used, release,
    tapped: () => { const was = tap; tap = false; return was; },
    run: () => shift || padRun || Math.hypot(thumb.go, thumb.turn) > 0.97,
    side: () => locked() || look.held || thumb.id >= 0 || padSide,
    padded: () => padded,
    free: () => { if (locked()) document.exitPointerLock(); },
    read: () => {
      poll();
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      const levers = { go: clamp(held(GO) - held(BACK) + thumb.go + pad.go), turn: clamp(held(LEFT) - held(RIGHT) + thumb.turn + pad.turn) };
      if (levers.go) used.go = true;
      if (levers.turn) used.turn = true;
      return levers;
    },
  };
};
