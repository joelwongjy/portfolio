import type { Controls } from "./map";

type Source = number | string; // Pointer ID or keyboard code

export function capturePointer(target: Element, id: number) {
  try {
    target.setPointerCapture(id);
  } catch {
    // Window-level pointerup and pointercancel still release the input.
  }
}

export class DriveInput {
  readonly controls: Controls = { left: false, right: false, gas: false, brake: false };
  onChange?: (controls: Controls) => void;
  // A quick release and second press can both arrive between frames.
  constructor(private brakeReleased?: () => void) {}
  private held = new Map<Source, keyof Controls | undefined>();

  press(source: Source, action: keyof Controls) {
    this.held.set(source, action);
    this.update();
  }

  // A captured finger can leave a pedal, cross the gap and press another.
  // Keep it registered until release, but ignore moves after a reset.
  slide(pointer: number, action?: keyof Controls) {
    if (!this.held.has(pointer) || this.held.get(pointer) === action) return;
    this.held.set(pointer, action);
    this.update();
  }

  release(source: Source) {
    if (this.held.delete(source)) this.update();
  }

  clear() {
    this.held.clear();
    this.update();
  }

  private update() {
    const c = this.controls;
    const braking = c.brake;
    c.left = c.right = c.gas = c.brake = false;
    this.held.forEach((action) => {
      if (action) c[action] = true;
    });
    if (braking && !c.brake) this.brakeReleased?.();
    this.onChange?.({ ...c });
  }
}
