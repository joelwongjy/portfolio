import * as T from "three";

import { forest } from "./forest";
import { capturePointer, DriveInput } from "./input";
import { atmosphere, landscape } from "./land";
import { clamp, height, nearPlace, Obstacle, places, randomSequence, trainAt, Trip } from "./map";
import { railwayWorld } from "./monorail";
import { Park, ParkStatus } from "./park";
import { pier } from "./pier";
import { Service, stations } from "./rail";
import { Scenery } from "./scenery";
import { Batch, ivory, Palette } from "./shapes";
import { Sound } from "./sound";
import { carriage, convertible } from "./vehicles";
import { village } from "./village";
import { Walker, WalkKind } from "./walk";

export type Status = {
  park?: ParkStatus;
  walk?: WalkKind;
  atCab?: boolean;
  atExit?: boolean;
  speed: number;
  x: number;
  z: number;
  yaw: number;
  train?: { index: number; canStand: boolean; cab: boolean };
  near: number;
};
export type Game = ReturnType<typeof start>;
const angle = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));

function motion(scene: T.Scene, k: Palette) {
  const rand = randomSequence(197);
  const gulls = Array.from({ length: 8 }, (_, i) => {
    const b = new Batch(k, false);
    b.ball(ivory, 0, 0, 0, 0.172, 0.217, 0.638);
    b.ball("#ffd34e", 0, 0.021, -0.328, 0.083, 0.064, 0.211);
    const wings = [-1, 1].map((s) => {
      const wing = new Batch(k, false);
      wing.box(ivory, 0.227 * s, 0, 0, 0.516, 0.067, 0.242, 0, 0, 0.258 * s);
      wing.box("#425163", s * 0.611, 0.014, 0.03, 0.316, 0.05, 0.153, 0, 0, -s * 0.329);
      const group = wing.finish();
      b.group.add(group);
      return group;
    });
    const g = b.finish();
    scene.add(g);
    return { g, wings, phase: i * 2.1 };
  });
  const dust = new T.InstancedMesh(
    k.rock,
    new T.MeshBasicMaterial({ color: "#ffd793", transparent: true, opacity: 0.27, depthWrite: false }),
    28
  );
  const trail = Array.from({ length: dust.count }, () => ({ p: new T.Vector3(), age: 1 }));
  const temp = new T.Object3D();
  dust.frustumCulled = false;
  scene.add(dust);
  let honk = -10,
    origin = new T.Vector3(),
    next = 0;
  return {
    honk(t: number, pos: T.Vector3) {
      honk = t;
      origin.copy(pos);
    },
    update(t: number, dt: number, pos: T.Vector3, trip: Trip) {
      const elapsed = t - honk;
      gulls.forEach(({ g, wings, phase }, i) => {
        const a = t * 0.167 + phase;
        if (elapsed < 5) {
          const r = 4 + elapsed * 6.24;
          g.position.copy(origin).add(new T.Vector3(Math.sin(phase) * r, 1 + elapsed * 4, -r + Math.cos(phase) * 3));
          g.rotation.y = -Math.sin(phase);
        } else {
          g.position.set(-18 + Math.sin(a) * 22, 9 + i * 0.843 + Math.sin(a * 2), 8 + Math.cos(a) * 21);
          g.rotation.y = a - Math.PI / 2;
        }
        wings[0].rotation.z = -(wings[1].rotation.z = 0.556 * Math.sin(t * (elapsed < 5 ? 12 : 4) + phase));
      });
      const speed = Math.abs(trip.speed);
      if (speed > 3 && t > next) {
        const puff = trail.find((p) => p.age >= 1);
        if (puff) {
          puff.p
            .set(rand() > 0.5 ? 1 : -1, 0.23, 1.51)
            .applyQuaternion(posRotation(trip.car.yaw))
            .add(pos);
          puff.age = 0;
        }
        next = t + 0.039;
      }
      trail.forEach((p, i) => {
        p.age = Math.min(1, p.age + dt * 1.6);
        p.p.y += dt * 0.921;
        temp.position.copy(p.p);
        temp.scale.setScalar(0.89 * Math.sin(p.age * Math.PI));
        temp.updateMatrix();
        dust.setMatrixAt(i, temp.matrix);
      });
      dust.instanceMatrix.needsUpdate = true;
    },
  };
}
const posRotation = (yaw: number) => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -yaw);
function place(g: T.Object3D, p: { x: number; z: number; yaw: number }, lift: number, roll = 0) {
  const { x, z, yaw } = p,
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  const slope = (height(x + s, z - c) - height(x - s, z + c)) * 0.5;
  const tilt = (height(x + c, z + s) - height(x - c, z - s)) * 0.5;
  g.position.set(x, height(x, z) + lift, z);
  g.rotation.set(Math.atan(slope), -yaw, Math.atan(tilt) + roll, "YXZ");
}

export function start(canvas: HTMLCanvasElement, notify: (state: Status) => void) {
  const mobile = matchMedia("(pointer:coarse)").matches;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.15, 510);
  scene.fog = new T.FogExp2("#e8d8c7", 0.0071);
  const sun = new T.DirectionalLight("#ffdda5", 4.15);
  const size = mobile ? 36 : 49;
  Object.assign(sun.shadow.camera, { top: size, left: -size, right: size, bottom: -size, near: 1, far: 224 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  sun.shadow.normalBias = 0.031;
  sun.shadow.bias = -0.00017;
  sun.shadow.radius = 1.85;
  scene.add(sun, sun.target, new T.HemisphereLight("#c8dfff", "#ffcbab", 1.44));
  const k = new Palette(),
    obstacles: Obstacle[] = [];
  const depths = landscape(scene, k);
  const sky = atmosphere(scene, depths);
  const scenery = new Scenery();
  const boats = village(scene, k, obstacles, scenery);
  const plants = forest(scene, k, obstacles, scenery);
  const park = new Park();
  const amusement = pier(scene, k, obstacles, scenery);
  let dusk = 0,
    look = 0,
    lookUp = -0.129;
  const trip = new Trip(obstacles);
  const car = convertible(k);
  car.body.scale.z = 1.104;
  const train = [carriage(k, true), carriage(k, false)];
  const shadow = new Batch(k, false);
  shadow.shadow(0, 0, 0, 4.42, 7.82);
  shadow.shadow(0, 0.003, 0, 3.79, 7.12);
  for (const wheel of car.wheels)
    shadow.shadow(wheel.position.x, 0.006, wheel.position.z * car.body.scale.z, 0.9, 1.32);
  const contact = shadow.finish();
  scene.add(car.body, contact, ...train);
  const effects = motion(scene, k);
  const sound = new Sound();
  const input = new DriveInput();
  const controls = input.controls;
  const sim = new Service();
  const walker = new Walker();
  let walking = false,
    stationWalk = true;
  const resetInput = () => {
    canvas.style.cursor = "grab";
    input.clear();
    fingers.clear();
    held = false;
    endDrag();
    updated = -1;
  };

  const railView = railwayWorld(scene, k, scenery);
  let railRefresh = -1;

  let riding = false,
    cab = true,
    orbit = 0,
    lean = 0;
  let pitch = -0.306,
    railZoom = 1,
    operating = false;
  const atDesk = () => riding && cab && !walking;
  const resetHead = () => {
    orbit = 0;
    pitch = -0.306;
    railZoom = 1;
  };

  let lastSpeed = -1;
  let paused = false,
    time = 0,
    last = 0,
    updated = -1,
    frame = 0;
  // Aim across the bay on narrow displays so the beacon stays in frame.
  const openingYaw = () => T.MathUtils.lerp(-0.308, 0.048, clamp((camera.aspect - 0.46) / 0.95, 0, 1));
  let yaw = 0,
    tilt = 0.26,
    zoom = 1,
    held = false,
    returning = false,
    first = true;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.48 : 2, Math.sqrt(3200000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (first) yaw = openingYaw();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const focus = new T.Vector3();
  function update(now: number) {
    frame = requestAnimationFrame(update);
    const dt = last ? clamp((now - last) / 1000, 0, 0.09) : 0;
    last = now;
    if (paused) return;
    time += dt;
    const fov =
      park.id === 2
        ? clamp((2 * Math.atan(0.704 / camera.aspect) * 180) / Math.PI, 64, 135)
        : park.aboard
        ? clamp(88 / camera.aspect, 67, 96)
        : atDesk()
        ? clamp((2 * Math.atan(0.881 / camera.aspect) * 180) / Math.PI, 71, 134) * railZoom
        : walking
        ? clamp(84 / Math.pow(camera.aspect, 0.34), 63, 96)
        : clamp(53 / Math.pow(camera.aspect / 1.55, 0.43), 48, 77);
    const near = riding || park.aboard ? 0.041 : 0.15;
    if (camera.fov !== fov || camera.near !== near) {
      camera.near = near;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    scenery.update(camera.position.x, camera.position.z, riding);
    const steps = Math.ceil(dt * 100);
    if (riding) {
      railRefresh = -1;
      for (let i = 0; i < steps; i++) sim.step(dt / steps);

      const walkerOnTrain = walking ? walker : undefined;
      if (walking) for (let i = 0; i < steps; i++) walker.step(dt / steps, controls, []);
      const p = railView.render(sim, camera, cab, orbit, pitch, walkerOnTrain);
      if (walking && sim.index === 0 && walker.kind === "platform" && walker.z < -24.17 && walker.x > 1.77) {
        const heading = walker.yaw - Math.PI;
        walker.coast({ x: 224 - walker.x, z: -96.94 }, heading);
        riding = false;
        resetInput();
      }
      sky.update(time, camera, dusk);
      sun.intensity = 2.85;
      sun.color.set("#fff0d0");
      sun.target.position.set(p.x, p.y, p.z);
      sun.position.copy(sun.target.position).add(new T.Vector3(23, 74, -49));
      sound.update(sim.speed, true);
      renderer.render(scene, camera);
      if (time - updated > 0.065) {
        notify({
          ...trip.car,
          walk: walkerOnTrain?.kind,
          atExit: walkerOnTrain?.atExit,
          atCab: walkerOnTrain?.atCab,
          speed: Math.round(sim.speed * 36) / 10,
          near: -1,
          train: { index: sim.index, canStand: sim.opening && sim.doors === 1, cab },
        });
        updated = time;
      }
      return;
    }
    if (time > railRefresh) {
      railView.render(sim, camera, false, 0, 0, undefined, true);
      railRefresh = time + 1;
    }
    for (let i = 0; i < steps; i++) {
      park.step(dt / steps, controls, trip);
      if (park.aboard) continue;
      if (park.platform) {
        park.platform.step(dt / steps, walker.yaw, controls);
        const deck = park.platform.point;
        walker.x = deck.x;
        walker.z = deck.z;
      } else if (walking) walker.step(dt / steps, controls, obstacles);
      else trip.step(dt / steps, controls);
    }
    if (walking && walker.z < -96.86 && Math.abs(walker.x - 220.5) < 2.46 && Math.cos(walker.yaw) > 0.01) {
      const x = 224 - walker.x,
        heading = walker.yaw;
      if (sim.index !== 0 || !sim.opening) sim.jump(0);
      walker.station(0, 1);
      walker.z = -24.07;
      walker.x = clamp(x, 1.83, 3.84);
      walker.yaw = heading + Math.PI;
      walker.boarding = false;
      riding = true;
      resetInput();
      return;
    }
    if (walking || park.aboard) trip.trainDistance += dt * 6.5;
    const { speed, steering, car: p } = trip;
    const v = speed;
    car.body.visible = !trip.racing;
    car.animate(time, v, steering, v >= 0 ? controls.brake : controls.gas);
    place(car.body, p, 0.065 + 0.012 * Math.sin(time * 2), steering * v * 0.005);
    lean += (Number(controls.gas) - Number(controls.brake) - lean) * (1 - Math.exp(-dt * 5));
    car.body.rotation.x += lean * 0.028;
    place(contact, p, 0.083);
    car.wheels.forEach((g, i) => {
      g.rotation.order = "YXZ";
      g.rotation.y = i % 2 === 0 ? -steering * 0.4 : 0;
      g.rotation.x -= (v * dt) / 0.441;
    });
    train.forEach((g, i) => place(g, trainAt(trip.trainDistance - i * 12.183), 0.137));
    const active = walking ? walker : trip.car;
    if (Math.abs(speed) > 0.5 && !held) {
      returning = true;
      first = false;
    }
    if (returning && !held) {
      const target = active.yaw;
      yaw += angle(target - yaw) * (1 - Math.exp(-dt * 6.6));
      tilt += (0.347 - tilt) * (1 - Math.exp(-dt * 4));
    }
    focus.copy(car.body.position);
    focus.y += 1.05;
    const d = 10.82 * zoom * (camera.aspect < 0.67 ? 1.16 : 1);
    camera.position
      .set(-Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt))
      .multiplyScalar(d)
      .add(focus);
    camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + 1.237);
    camera.lookAt(focus.x, focus.y + d * 0.13, focus.z);
    if (walking) {
      camera.position.set(
        walker.x,
        (park.platform?.point.y ?? height(walker.x, walker.z)) + 1.644 + 0.038 * Math.sin(walker.stride),
        walker.z
      );
      camera.rotation.set(walker.pitch, -walker.yaw, 0, "YXZ");
      focus.copy(camera.position);
    }
    amusement.update(park, trip, camera, look, lookUp);
    if (park.aboard) focus.copy(camera.position);
    sun.target.position.copy(focus);
    sun.position.copy(focus).add(new T.Vector3(-48, 34, -65));
    dusk += ((park.dusk ? 1 : 0) - dusk) * (1 - Math.exp(-dt * 1.54));
    sun.intensity = 4.15 - dusk * 3.53;
    sun.color.set("#ffdda5").lerp(new T.Color("#ff8693"), dusk);
    sky.update(time, camera, dusk);
    plants(camera, time);
    boats(time, park.movie, park.mail);
    if (park.record) sound.jukebox(time);
    effects.update(time, dt, car.body.position, trip);
    sound.update(park.aboard ? park.speed : Math.abs(speed), park.aboard);
    if (park.id === 2 && park.guest && !park.passenger) amusement.rearview(renderer, scene, time);
    renderer.render(scene, camera);
    if (
      time - updated > 0.065 &&
      (park.aboard || trip.racing || walking || speed !== 0 || lastSpeed !== speed || updated < 0)
    ) {
      lastSpeed = speed;
      notify({
        park: park.status(active, trip, walking),
        x: park.aboard ? park.position.x : active.x,
        z: park.aboard ? park.position.z : active.z,
        yaw: active.yaw,
        walk: walking ? "coast" : undefined,
        speed: Math.round(speed * 3.6),
        near: park.aboard || trip.racing ? -1 : nearPlace(active),
      });
      updated = time;
    }
  }
  frame = requestAnimationFrame(update);
  function door() {
    if (!atDesk()) return;
    if (sim.remaining < -2.5) {
      sim.jump(sim.index - sim.direction, sim.direction);
      cab = true;
      resetHead();
    } else if (sim.aligned && sim.locked && sim.notch >= 0) sim.change(-4);
    else if (sim.door()) sound.doors(sim.opening);
    updated = -1;
  }
  let pilotHandle: number | undefined;
  function interact(e: PointerEvent, press: boolean) {
    if (park.id === 2 && park.guest && !park.passenger) {
      const rect = canvas.getBoundingClientRect();
      const target = amusement.pick(
        camera,
        ((e.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((e.clientY - rect.top) * 2) / rect.height
      );
      canvas.style.cursor = target === "lever" ? "ns-resize" : target ? "pointer" : "grab";
      if (press) {
        if (target === "lever") pilotHandle = park.handle;
        if (target === "horn") sound.horn(true);
        if (target === "doors" && !park.active) {
          park.interact(trip.car, trip);
          sound.doors(!park.restraint);
        }
      } else if (pilotHandle !== undefined) park.setHandle(pilotHandle + (py - e.clientY) / 15);
      return !!target || pilotHandle !== undefined;
    }
    if (!atDesk()) return false;
    const rect = canvas.getBoundingClientRect();
    const { action, notch } = railView!
      .driver(sim)
      .controls!.pick(
        camera,
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
        press
      );
    canvas.style.cursor = action === "lever" ? "ns-resize" : action ? "pointer" : "grab";
    if (notch !== undefined) sim.change(notch);
    if (press) {
      if (action === "door") door();
      if (action === "bell") sound.horn(true);
      if (action === "emergency") sim.change(-8);
      if (action === "brake") sim.change(-7);
      if (action === "coast") sim.change(0);
    }
    return !!action;
  }
  let px = 0,
    py = 0;
  const fingers = new Map<number, T.Vector2>();
  function gap() {
    const [a, b] = Array.from(fingers.values());
    return a.distanceTo(b);
  }
  canvas.onpointerdown = (e) => {
    capturePointer(canvas, e.pointerId);
    fingers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
    if (fingers.size === 1) operating = interact(e, true);
    else endDrag();
    held = true;
    px = e.clientX;
    py = e.clientY;
    returning = false;
    first = false;
  };
  canvas.onpointermove = (e) => {
    if (fingers.size >= 2) {
      const old = gap();
      fingers.get(e.pointerId)?.set(e.clientX, e.clientY);
      const scale = old / Math.max(1, gap());
      if (atDesk()) railZoom = clamp(railZoom * scale, 0.47, 1.08);
      else zoom = clamp(zoom * scale, 0.62, 1.87);
      return;
    }
    if (held && !fingers.has(e.pointerId)) return;
    fingers.get(e.pointerId)?.set(e.clientX, e.clientY);
    if (!held || operating) {
      interact(e, false);
      return;
    }
    if (park.aboard) {
      look -= (e.clientX - px) * 0.006;
      lookUp = clamp(lookUp - (e.clientY - py) * 0.005, -1.12, 1.18);
      px = e.clientX;
      py = e.clientY;
      return;
    }
    if (walking) {
      walker.boarding = false;
      walker.yaw += (e.clientX - px) * 0.006;
      walker.pitch = clamp(walker.pitch - (e.clientY - py) * 0.005, -1.32, 1.32);
      px = e.clientX;
      py = e.clientY;
      return;
    }
    if (riding) {
      orbit = clamp(orbit - (e.clientX - px) * 0.004, -1.65, 1.65);
      pitch = clamp(pitch - (e.clientY - py) * 0.004, -1.28, 0.78);
      px = e.clientX;
      py = e.clientY;
      return;
    }
    yaw -= (e.clientX - px) * 0.006;
    tilt = clamp(tilt + (e.clientY - py) * 0.005, 0.052, 1.32);
    px = e.clientX;
    py = e.clientY;
  };
  function endDrag() {
    operating = false;
    pilotHandle = undefined;
    railView.driver(sim).controls!.release();
  }
  function releasePointer(e: PointerEvent) {
    input.release(e.pointerId);
    if (!fingers.delete(e.pointerId)) return;
    const next = fingers.values().next().value;
    if (next) {
      px = next.x;
      py = next.y;
    }
    held = !!next;
    endDrag();
  }
  // The original target can disappear when a ride starts or a menu opens.
  const releases = ["pointerup", "pointercancel", "lostpointercapture"] as const;
  for (const event of releases) window.addEventListener(event, releasePointer, true);
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (atDesk()) {
      railZoom = clamp(railZoom + e.deltaY * 0.0007, 0.54, 1.08);
      return;
    }
    zoom = clamp(zoom + e.deltaY * 0.001, 0.62, 1.87);
  };
  function offRide() {
    if (park.platform || (park.id === 2 && (park.dock !== park.boardingDock || walking))) {
      const arrival = park.dock ? { x: 525, z: -52.8 } : { x: 331.5, z: 41 };
      walker.coast(arrival, park.dock ? Math.PI : Math.PI / 2);
      walking = true;
    }
    park.leave(trip);
    resetInput();
  }
  return {
    input,
    sound,
    pause(value: boolean) {
      // Late focus events and additional fingers must preserve active controls.
      if (paused === value) return;
      paused = value;
      resetInput();
      sound.update(0, false);
    },
    pilot(delta: number) {
      park.setHandle(park.handle + delta);
      updated = -1;
    },
    discover() {
      if (park.id === 2) {
        if (!park.active) {
          park.interact(trip.car, trip);
          sound.doors(!park.restraint);
        }
        return;
      }
      if (park.active) {
        offRide();
        return;
      }
      const was = park.aboard;
      const previous = trip.racing;
      park.interact(walking ? walker : trip.car, trip, walking);
      if (park.platform) {
        const p = park.platform.point;
        walker.coast(p, p.yaw + Math.PI + (park.dock ? 0.72 : -0.72));
      }
      if (trip.racing || previous) {
        walking = false;
        yaw = trip.car.yaw;
        tilt = 0.31;
        returning = true;
      }
      if (!was && park.aboard) {
        look = park.passenger ? -0.58 : 0;
        lookUp = park.id === 2 && !park.passenger ? -0.364 : -0.129;
      }
      if (park.active) sound.horn(true);
      else if (park.restraint) sound.doors(false);
      else sound.stamp();
      resetInput();
    },
    viewRide() {
      park.cycleView();
      look = park.passenger ? -0.58 : 0;
      lookUp = park.id === 2 && park.guest && !park.passenger ? -0.364 : -0.129;
      updated = -1;
    },
    jump(id: number) {
      park.leave(trip);
      riding = false;
      walking = false;
      resetInput();
      trip.jump(id);
      first = id < 0;
      yaw = first ? openingYaw() : trip.car.yaw;
      tilt = id === 1 ? 0.058 : id === 3 ? 0.19 : 0.26;
      zoom = id === 1 ? 1.763 : id === 3 ? 1.14 : 1;
      returning = false;
      updated = -1;
    },
    horn() {
      effects.honk(time, car.body.position);
      sound.horn(riding);
    },
    switchVehicle() {
      park.leave(trip);
      if (riding) stationWalk = walking;
      else trip.speed = 0;
      riding = !riding;
      walking = riding && stationWalk;
      resetInput();
      if (walking) walker.station(sim.index, sim.direction);
    },
    station(index: number) {
      sim.jump(index);
      orbit = 0;
      cab = true;
      walking = true;
      walker.station(index, sim.direction);
      resetInput();
    },
    walk() {
      if (park.platform || park.aboard || trip.racing) {
        offRide();
        return;
      }
      if (riding) {
        if (!sim.opening || sim.doors !== 1) return;
        walking = !walking;
        if (walking) walker.station(sim.index, sim.direction, true);
        else {
          cab = true;
          resetHead();
        }
      } else {
        if (!walking) {
          trip.speed = 0;
          const p = trip.car;
          const side =
            [-1, 1].find((s) =>
              walker.canMove(p.x + s * 2.2 * Math.cos(p.yaw), p.z + s * 2.2 * Math.sin(p.yaw), obstacles)
            ) ?? 1;
          walker.coast({ x: p.x + side * 2.2 * Math.cos(p.yaw), z: p.z + side * 2.2 * Math.sin(p.yaw) }, p.yaw);
        }
        walking = !walking;
      }
      resetInput();
    },
    exit() {
      if (!walking || !riding) return;
      riding = false;
      stationWalk = true;
      const [x, z, heading] = places[stations[sim.index].place].arrive;
      walker.coast({ x, z }, heading);
      resetInput();
    },
    change(n: number) {
      if (atDesk() || n === -8) sim.change(n);
    },
    notch(delta: number) {
      if (atDesk()) sim.change(sim.notch + delta);
    },
    camera() {
      cab = !cab;
      resetHead();
    },
    center: resetHead,
    door,
    reward(on: boolean) {
      k.enamel.color.set(on ? "#e72919" : "#12b7af");
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const event of releases) window.removeEventListener(event, releasePointer, true);
      canvas.onpointerdown = canvas.onpointermove = canvas.onwheel = null;
      const resources = new Set<{ dispose(): void }>();
      for (const world of [scene, ...scenery.dispose()])
        world.traverse((o) => {
          if (o instanceof T.Mesh) {
            if (o instanceof T.InstancedMesh) resources.add(o);
            resources.add(o.geometry);
            resources.add(o.material);
            if (o.material.map) resources.add(o.material.map);
          }
        });
      resources.forEach((r) => r.dispose());
      k.horizon.dispose();
      sky.dispose();

      amusement.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      sound.dispose();
    },
  };
}
