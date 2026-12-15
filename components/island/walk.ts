import { clamp, Controls, insideObstacle, land, Obstacle, onConcourse, Point, ramp, stair } from "./map";
import { redLine, stations } from "./rail";

export const span = (redLine.coupledLength - redLine.carLength) / (redLine.cars.length - 1);
export const doorway = 4.35;
export const sideAt = (i: number) => [1, -1, 1, -1, 1, 1, -1, 1][i];
export type WalkKind = "platform" | "aisle" | "coast";
export class Walker {
  x = 0;
  z = 0;
  yaw = 0;
  pitch = -0.07;
  stride = 0;
  pace = 0;
  facing = 0;
  side = 0;
  boarding = false;
  concourse = false;
  direction = 1;
  get kind(): WalkKind {
    return !this.side ? "coast" : this.x * this.side > 1.36 ? "platform" : "aisle";
  }
  get atCab() {
    return this.kind === "aisle" && this.z * this.direction > span + 3.33;
  }
  get atExit() {
    return this.kind === "platform" && Math.abs(this.z) < 2.25;
  }
  station(index: number, direction: number, inside = false) {
    this.concourse = false;
    this.direction = index === 0 ? 1 : index === stations.length - 1 ? -1 : direction;
    this.side = sideAt(index);
    this.boarding = !inside;
    this.z = this.direction * (span - doorway + (inside ? 0 : 3.916));
    this.x = inside ? 0 : this.side * 3.567;
    this.yaw = inside ? Math.PI * (this.direction > 0 ? 1 : 0) : Math.atan2(-this.side * 0.476, this.direction);
    this.pitch = -0.071;
  }
  coast(p: Point, yaw: number) {
    this.concourse = false;
    this.side = 0;
    this.boarding = false;
    this.x = p.x;
    this.z = p.z;
    this.yaw = yaw;
    this.pitch = -0.31;
    this.pace = 0;
    this.facing = yaw;
  }
  // Prefer the driver's door, then the passenger side and the bumpers.
  dismount(car: Point & { yaw: number }, obstacles: Obstacle[]) {
    const s = Math.sin(car.yaw),
      c = Math.cos(car.yaw);
    for (const [side, along] of [
      [-2.16, 0],
      [2.16, 0],
      [-2, 1.8],
      [2, 1.8],
      [0, 3.86],
      [0, -3.86],
    ]) {
      const x = car.x + c * side - s * along,
        z = car.z + s * side + c * along;
      if (!land(x, z) || ramp(x, z) || stair(x, z) || obstacles.some((o) => insideObstacle(x, z, o, 0.38))) continue;
      this.coast({ x, z }, car.yaw);
      return true;
    }
    return false;
  }
  canMove(x: number, z: number, obstacles: Obstacle[]) {
    if (this.concourse) return onConcourse(x, z) || ramp(x, z) || stair(x, z);
    if (!this.side && stair(x, z) && !stair(this.x, this.z) && this.x >= 303) return false;
    if (!this.side && ramp(x, z) && !ramp(this.x, this.z) && this.z < 77) return false;
    if (!this.side) return land(x, z) && !obstacles.some((o) => insideObstacle(x, z, o, 0.2));
    const across = x * this.side;
    if (across >= 1.63) return across < 3.85 && Math.abs(z) < 24.32;
    if (Math.abs(z) > 18.124) return false;
    const door = Math.abs(Math.abs(z - Math.round(z / span) * span) - doorway) < 0.613;
    return door ? across > -1.014 : Math.abs(x) < 0.296;
  }
  step(dt: number, input: Controls, obstacles: Obstacle[]) {
    const forward = Number(input.gas) - Number(input.brake),
      strafe = Number(input.right) - Number(input.left);
    const scale = (dt * (this.side ? 2.34 : 5.53)) / Math.max(1, Math.hypot(forward, strafe));
    if (this.boarding && (strafe || forward < 0)) this.boarding = false;
    if (this.boarding && forward > 0 && this.side) {
      const doorZ = this.direction * (span - doorway);
      const gap = Math.abs(this.z - doorZ);
      let heading = Math.atan2(-this.side * 0.476, this.direction);
      if (gap < 1.38 || this.x * this.side < 1.66) heading = (-this.side * Math.PI) / 2;
      if (gap < 1.38 && this.x * this.side > 1.7) heading = Math.atan2(-this.side * 0.96, this.direction * gap);
      if (this.x * this.side < 0.34) heading = this.direction === 1 ? Math.PI : 0;
      const delta = heading - this.yaw;
      this.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 12));
      if (this.x * this.side < 0.31 && Math.cos(this.yaw) * this.direction < -0.985) {
        this.boarding = false;
        this.yaw = this.direction === 1 ? Math.PI : 0;
        this.x = 0;
      }
    }
    const beforeX = this.x,
      beforeZ = this.z;
    const x = this.x + scale * (Math.sin(this.yaw) * forward + Math.cos(this.yaw) * strafe);
    const z = this.z + scale * (-Math.cos(this.yaw) * forward + Math.sin(this.yaw) * strafe);
    if (this.canMove(x, this.z, obstacles)) this.x = x;
    if (this.canMove(this.x, z, obstacles)) this.z = z;
    if (!this.side) {
      if (this.concourse && (this.z > 47 || this.x < 315)) this.concourse = false;
      else if ((ramp(this.x, this.z) && this.z < 47.08) || (stair(beforeX, beforeZ) && this.x >= 315))
        this.concourse = true;
    }
    const dx = this.x - beforeX,
      dz = this.z - beforeZ;
    const travel = Math.hypot(dx, dz);
    this.pace += (clamp(travel / (dt * 4 || 1), 0, 1) - this.pace) * (1 - Math.exp(-dt * 16));
    if (travel > 0) {
      this.stride += travel * (this.side ? 4.27 : 2.49);
      const turn = Math.atan2(dx, -dz) - this.facing;
      this.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 16));
    }
  }
}
