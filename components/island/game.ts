import * as T from "three";

import { inTerminal, arcadeLight, rideShade } from "./peopleMover";
import { bayLife } from "./bayLife";
import { Companion } from "./companion";
import { retriever } from "./retriever";
import { clearArm, driveCeiling, driveFov } from "./clearance";

import type { Demo } from "./demos";
import { driveIn } from "./driveIn";
import { blueHour, nightShow } from "./evening";
import { explorer } from "./explorer";
import { exhibits } from "./exhibits";
import { filmLine } from "./film";
import { forest } from "./forest";
import { capturePointer, DriveInput } from "./input";
import { atmosphere, landscape } from "./land";
import {
  clamp,
  deckHeight,
  dirtRoad,
  height,
  insideObstacle,
  nearPlace,
  Obstacle,
  places,
  randomSequence,
  spawn,
  Trip,
  atSupper,
  supperTable,
  carSize,
  trainLift,
  onRail,
  trainAt,
  coachSpacing,
} from "./map";
import { railwayWorld } from "./monorail";
import { Park, ParkStatus, parkStops, PlatformWalk } from "./park";
import { pier } from "./pier";
import { Service, stations } from "./rail";
import { Scenery } from "./scenery";
import { Batch, ivory, Palette } from "./shapes";
import { Tape, tapeKey, drumBits, Drum } from "./tape";
import { Sound } from "./sound";
import { carriage, convertible } from "./vehicles";
import { residents } from "./residents";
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
  train?: ReturnType<Service["panel"]>;
  interchange?: boolean;
  far?: boolean;
  parkedCar?: { x: number; z: number };
  fetch?: boolean;
  lens?: number;
  proof?: string;
  canFrame?: boolean;
  tape?: { notes: string; recording: boolean; step: number; radio: boolean; saved: boolean };
  demo?: Demo;
  exhibit?: string;
  vendor?: string;
  caption?: { title: string; sub: string; dates: string; detail: string };
  replay?: boolean;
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
    return { g, wings, phase: i * 2.1, lift: 0, flutter: 0 };
  });
  const dust = new T.InstancedMesh(
    k.rock,
    new T.MeshBasicMaterial({ color: "#ffd793", transparent: true, opacity: 0.27, depthWrite: false }),
    28
  );
  const trail = Array.from({ length: dust.count }, () => ({ p: new T.Vector3(), age: 1 }));
  const temp = new T.Object3D();
  dust.frustumCulled = false;
  dust.visible = false;
  scene.add(dust);
  let next = 0,
    activeDust = false;
  return {
    honk(pos: T.Vector3) {
      for (const bird of gulls) if (bird.g.position.distanceToSquared(pos) < 30 ** 2) bird.flutter = 1;
    },
    update(t: number, dt: number, pos: T.Vector3, trip: Trip, camX: number) {
      // Startle only the birds within earshot. Keep their flight paths
      // continuous, even when the driver sounds the horn repeatedly.
      if (camX < 280) {
        gulls.forEach((bird, i) => {
          const { g, wings, phase } = bird;
          bird.flutter *= Math.exp(-dt * 0.84);
          bird.lift += (bird.flutter * 6.5 - bird.lift) * (1 - Math.exp(-dt * 1.76));
          const a = t * 0.167 + phase;
          g.position.set(-18 + Math.sin(a) * 22, 9 + i * 0.843 + Math.sin(a * 2) + bird.lift, 8 + Math.cos(a) * 21);
          g.rotation.y = a - Math.PI / 2;
          wings[0].rotation.z = -(wings[1].rotation.z = 0.556 * Math.sin(t * 4 + phase - 9.5 * bird.flutter));
        });
      }
      const speed = Math.abs(trip.speed);
      if (speed > 3 && t > next) {
        const puff = dirtRoad(trip.car) && trail.find((p) => p.age >= 1);
        if (puff) {
          puff.p
            .set(rand() > 0.5 ? 1 : -1, 0.23, 1.51)
            .applyQuaternion(posRotation(trip.car.yaw))
            .add(pos);
          puff.age = 0;
          activeDust = true;
        }
        next = t + 0.039;
      }
      if (!activeDust) return;
      let alive = false;
      for (let i = 0; i < trail.length; i++) {
        const p = trail[i];
        p.age = Math.min(1, p.age + dt * 1.6);
        if (p.age < 1) alive = true;
        p.p.y += dt * 0.921;
        temp.position.copy(p.p);
        temp.scale.setScalar(0.89 * Math.sin(p.age * Math.PI));
        temp.updateMatrix();
        dust.setMatrixAt(i, temp.matrix);
      }
      dust.visible = activeDust = alive;
      dust.instanceMatrix.needsUpdate = true;
    },
  };
}
const upAxis = new T.Vector3(0, 1, 0),
  yawQuat = new T.Quaternion();
const posRotation = (yaw: number) => yawQuat.setFromAxisAngle(upAxis, -yaw);
function place(g: T.Object3D, p: { x: number; z: number; yaw: number }, lift: number) {
  const { x, z, yaw } = p,
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  const slope = (height(x + s, z - c) - height(x - s, z + c)) * 0.5;
  const tilt = (height(x + c, z + s) - height(x - c, z - s)) * 0.5;
  g.position.set(x, height(x, z) + lift, z);
  g.rotation.set(Math.atan(slope), -yaw, Math.atan(tilt), "YXZ");
}

export function start(canvas: HTMLCanvasElement, notify: (state: Status) => void) {
  const mobile = matchMedia("(pointer:coarse)").matches;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.15, 510);
  const hazeDepth = new T.FogExp2("#e8d8c7", 0.0071);
  scene.fog = hazeDepth;
  const sun = new T.DirectionalLight("#ffdda5", 4.15);
  const size = mobile ? 36 : 49;
  Object.assign(sun.shadow.camera, {
    top: size,
    left: -size,
    right: size,
    bottom: -size,
    near: 1,
    far: mobile ? 142 : 168,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  sun.shadow.normalBias = 0.031;
  sun.shadow.bias = -0.00017;
  sun.shadow.radius = 1.85;
  const hemisphere = new T.HemisphereLight("#c8dfff", "#ffcbab", 1.44);
  scene.add(sun, sun.target, hemisphere);
  const show = nightShow(scene);
  const terminalHaze = new T.Color("#080916");
  const haze = new T.Color("#b28696"),
    twilight = new T.Color("#95a4fa"),
    eveningSun = new T.Color("#ff8794"),
    shonanSun = new T.Color("#fff0d0");
  const sunCoastOffset = new T.Vector3(-48, 34, -65),
    sunRailOffset = new T.Vector3(23, 74, -49),
    sunOffset = new T.Vector3();
  function light(t: number) {
    scenery.light(t, park.id === 0 ? rideShade(park.travel) : 0);
    scene.fog!.color.set("#e8d8c7").lerp(haze, t);
    hemisphere.color.set("#c8dfff").lerp(twilight, t * 0.61);
    hemisphere.intensity = 1.44 - t * 0.191;
  }
  // One local bulb follows the active set. Keep the light count fixed to
  // avoid recompiling materials as the player crosses a threshold.
  const practical = new T.PointLight("#ffce89", 0, 9, 1.55);
  // The two headlamps overlap on the road. One soft cone keeps the
  // shader count fixed, including when the car is parked or in replay.
  const beam = new T.SpotLight("#ffe5bf", 0, 25, 0.5, 0.77, 1.1);
  scene.add(practical, beam, beam.target);
  const k = new Palette(),
    obstacles: Obstacle[] = [];
  const depths = landscape(scene, k);
  const sky = atmosphere(scene, depths);
  const scenery = new Scenery(k);
  const film = filmLine(scene, k, obstacles);
  let lens = 0,
    shutter = false,
    proof = "",
    exposed = -10,
    finderPitch = 0;
  const bay = bayLife(scene, k);
  const updateVillage = village(scene, k, obstacles, scenery);
  const cinema = driveIn(scene, k, mobile);
  const sound = new Sound();
  const tape = new Tape();
  try {
    tape.load(localStorage.getItem(tapeKey));
  } catch {}
  function saveTape() {
    try {
      if (tape.saved) localStorage.setItem(tapeKey, tape.notes);
      else localStorage.removeItem(tapeKey);
    } catch {}
  }
  const gallery = exhibits(scene, k, scenery, obstacles);
  const plants = forest(scene, k, obstacles, scenery);
  const park = new Park();
  const amusement = pier(scene, k, obstacles, scenery, mobile);
  let dusk = 0,
    look = 0,
    lookUp = -0.129;
  const walls = obstacles.filter((o) => o.overhang !== undefined);
  const neighbors = residents(scene, k, obstacles);
  const trip = new Trip(obstacles);
  const parked = { ...spawn, ...carSize };
  const footObstacles = [...obstacles, ...trip.trainObstacles, parked];
  const car = convertible(k);
  car.pose(0, 0);
  car.shell.add(film.keepsake);
  const dog = new Companion();
  const showDog = retriever(scene, k, car.dog);
  const passenger = car.occupant.clone();
  passenger.name = "Ride passenger";
  amusement.rider.add(passenger);
  const train = [carriage(k, true), carriage(k, false)];
  const trucks = train.map(() =>
    [-1, 1].map(() => {
      const truck = new Batch(k);
      truck.box("#273336", 0, 0.568, 0, 1.75, 0.38, 1.97);
      for (const side of [-1, 1])
        for (const z of [-0.65, 0.65]) truck.cylinder("#213039", side * 1.02, 0.545, z, 1.09, 0.25, 0, Math.PI / 2);
      scene.add(truck.finish());
      return truck.group;
    })
  );
  // Attach a concertina gangway to the rotating ends, including on grades.
  const connector = new Batch(k);
  connector.box("#243239", 0, 0, 0, 1.63, 2.74, 1);
  for (let i = 0; i < 8; i++) connector.box("#435356", 0, 0, (i - 3.5) / 8, 1.78, 2.84, 0.048);
  const joint = connector.finish();
  scene.add(joint);
  const a = new T.Vector3(),
    b = new T.Vector3();
  function placeTrain(replayDistance?: number) {
    train.forEach((g, i) => {
      const p = replayDistance === undefined ? trip.coaches[i] : trainAt(replayDistance - i * coachSpacing);
      g.position.set(p.x, p.y, p.z);
      g.rotation.set(p.pitch, p.yaw, 0, "YXZ");
      trucks[i].forEach((truck, j) => {
        const d = (replayDistance ?? trip.trainDistance) - i * coachSpacing + (j ? 3.35 : -3.35);
        const center = onRail(d),
          front = onRail(d + 0.65),
          rear = onRail(d - 0.65);
        const rise = height(front.x, front.z) - height(rear.x, rear.z);
        truck.position.set(center.x, height(center.x, center.z) + 0.19, center.z);
        truck.rotation.set(Math.atan2(rise, 1.3), Math.atan2(rear.x - front.x, rear.z - front.z), 0, "YXZ");
      });
    });
    train[0].localToWorld(a.set(0, 2.42, 5.73));
    train[1].localToWorld(b.set(0, 2.42, -5.73));
    joint.position.lerpVectors(a, b, 0.5);
    joint.scale.z = a.distanceTo(b) + 0.14;
    joint.lookAt(b);
  }
  const shadow = new Batch(k, false);
  shadow.shadow(0, 0, 0, 4.42, 7.82);
  shadow.shadow(0, 0.003, 0, 3.79, 7.12);
  for (const wheel of car.wheels) shadow.shadow(wheel.position.x, 0.006, wheel.position.z, 0.9, 1.32);
  const contact = shadow.finish();
  scene.add(car.body, contact, ...train);
  const effects = motion(scene, k);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const input = new DriveInput(() => trip.releaseBrake());
  const controls = input.controls;
  const sim = new Service();
  const walker = new Walker();
  const player = explorer(k, car.head);
  scene.add(player.body);
  let walking = false,
    stationWalk = true;
  const resetInput = () => {
    gallery.clear();
    mouseAim = false;
    canvas.style.cursor = "grab";
    input.clear();
    fingers.clear();
    held = false;
    endDrag();
    updated = -1;
  };

  const railView = railwayWorld(scene, k, scenery);
  function transfer(x: number, z: number, yaw: number) {
    riding = false;
    walking = true;
    walker.coast({ x, z }, yaw);
    walker.concourse = true;
    updated = -1;
  }

  let riding = false,
    cab = true,
    orbit = 0,
    speedView = 0,
    turnView = 0;
  let pitch = -0.306,
    railZoom = 1,
    operating = false;
  const atDesk = () => riding && cab && !walking;
  let mouseX = 0,
    mouseY = 0,
    mouseAim = false;
  let manualUntil = 0;
  const resetHead = () => {
    mouseAim = false;
    orbit = 0;
    pitch = -0.306;
    railZoom = 1;
  };

  let lastSpeed = -1,
    lastStatus = "",
    disposed = false;
  let paused = false,
    time = 0,
    last = 0,
    updated = -1,
    frame = 0;
  // Centre the market arch on narrow displays.
  const openingYaw = () => T.MathUtils.lerp(-0.017, 0.005, clamp((camera.aspect - 0.46) / 0.95, 0, 1));
  let cameraRise = 0,
    arm = Infinity;
  let yaw = 0,
    tilt = 0.26,
    zoom = 1,
    held = false,
    returning = false,
    first = true;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(
      Math.min(Math.max(1.25, devicePixelRatio), mobile ? 2 : 2.25, Math.sqrt((mobile ? 2300000 : 5800000) / (w * h)))
    );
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
    const beltDt = last ? clamp((now - last) / 1000, 0, 1) : 0;
    const dt = Math.min(0.09, beltDt);
    last = now;
    if (paused) return;
    time += dt;
    const evening = blueHour(time);
    dusk += ((park.dusk ? 1 : 0) - dusk) * (1 - Math.exp(-dt * 1.54));
    const night = Math.max(evening, dusk);
    show(time, riding ? 0 : park.aboard ? park.position.x : walking ? walker.x : trip.car.x);
    if (lens && (!walking || riding || park.platform || park.aboard || park.record || park.movie || gallery.title)) {
      lens = 0;
      shutter = false;
    }
    const chasing = !riding && !walking && !park.aboard && !park.movie && !park.record && !gallery.title;
    const followCar = chasing && !reducedMotion.matches && !held && time > manualUntil;
    speedView =
      chasing && !reducedMotion.matches
        ? T.MathUtils.damp(speedView, T.MathUtils.smoothstep(trip.speed, 6, 26), 3.2, dt)
        : 0;
    turnView = chasing
      ? T.MathUtils.damp(turnView, followCar ? trip.steering * T.MathUtils.smoothstep(trip.speed, 1, 11) : 0, 5.8, dt)
      : 0;
    const fov = lens
      ? 2 * T.MathUtils.radToDeg(Math.atan((camera.aspect < 1 ? 0.94 : 0.57) / lens))
      : park.id === 2 && park.passenger
      ? clamp(69 / Math.pow(camera.aspect, 0.28), 58, 87)
      : park.id === 2
      ? clamp((2 * Math.atan(0.704 / camera.aspect) * 180) / Math.PI, 64, 135)
      : park.id === 0 && park.guest
      ? clamp(66 / Math.pow(camera.aspect, 0.32), 52, 91)
      : park.aboard
      ? clamp(88 / camera.aspect, 67, 96) + (park.id === 1 ? 6 * T.MathUtils.smoothstep(park.speed, 5, 14) : 0)
      : atDesk()
      ? clamp((2 * Math.atan(0.881 / camera.aspect) * 180) / Math.PI, 71, 134) * railZoom
      : walking
      ? clamp(84 / Math.pow(camera.aspect, 0.34), 63, 96)
      : clamp(53 / Math.pow(camera.aspect / 1.55, 0.43), 48, 77) + 4.2 * speedView;
    const near = riding || park.aboard || lens ? 0.041 : 0.15;
    if (camera.fov !== fov || camera.near !== near) {
      camera.near = near;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    // The mountain should resolve through the haze as the road crests the bridge.
    hazeDepth.density =
      0.0071 -
      (riding
        ? 0
        : 0.0036 *
          T.MathUtils.smoothstep(camera.position.x, 65, 150) *
          (1 - T.MathUtils.smoothstep(camera.position.x, 295, 386)));
    scenery.update(camera.position.x, camera.position.z, riding);
    // Absolute mouse position gives a repeatable centre. Pause tracking
    // at the dashboard and screen edges so reaching a control never
    // swings the view away from the track. Touch and dragging stay relative.
    if (mouseAim && !held) {
      if (riding && !walking) {
        orbit = T.MathUtils.damp(orbit, -mouseX * (cab ? 0.88 : 1.36), 10, dt);
        pitch = T.MathUtils.damp(pitch, -0.306 - mouseY * 0.54, 10, dt);
      } else if (park.aboard && (park.id === 2 || park.id === 0)) {
        look = T.MathUtils.damp(
          look,
          (park.passenger ? -Math.PI / 2 : 0) - mouseX * (park.id === 0 ? 1.98 : 1.02),
          10,
          dt
        );
        lookUp = T.MathUtils.damp(
          lookUp,
          (park.id === 2 && park.guest && !park.passenger ? -0.364 : -0.129) - mouseY * 0.52,
          10,
          dt
        );
      }
    }
    const steps = Math.ceil(dt * 100);
    beam.intensity = 0;
    if (riding) {
      tape.recording = false;
      practical.intensity = 0;
      dog.reset();
      car.coPilot.visible = true;
      showDog(dog, time, false);
      car.occupant.visible = false;
      car.pose(-trip.odometer / 0.431, 0);
      car.animate(time, 0, 0, false);
      player.body.visible = false;
      car.body.visible = contact.visible = true;
      for (let i = 0; i < steps; i++) {
        sim.step(dt / steps);
        trip.moveTrain(dt / steps);
        park.step(dt / steps, controls, beltDt / steps);
      }
      placeTrain();
      amusement.chaseDepth.value = 0;
      if (sim.d < 560) {
        amusement.update(park, camera, look, lookUp);
        updateVillage(time, night, camera.position);
      }

      const walkerOnTrain = walking ? walker : undefined;
      if (walking) for (let i = 0; i < steps; i++) walker.step(dt / steps, controls, []);
      const p = railView.render(sim, camera, cab, orbit, pitch, walkerOnTrain);
      if (walking && sim.index === 0 && walker.kind === "platform" && walker.z < -24.17 && walker.x > 1.77) {
        transfer(320.5 - walker.x, 24.42, walker.yaw - Math.PI);
        return;
      }
      light(night);
      sky.update(time, camera, night);
      const away = T.MathUtils.smoothstep(sim.d, 105, 320);
      sun.intensity = T.MathUtils.lerp(4.15 - night * 3.53, 2.85, away);
      sun.color.set("#ffdda5").lerp(eveningSun, night).lerp(shonanSun, away);
      sun.target.position.set(p.x, p.y, p.z);
      sun.position.copy(sun.target.position).add(sunOffset.copy(sunCoastOffset).lerp(sunRailOffset, away));
      sound.update(sim.speed, true);
      renderer.render(scene, camera);
      if (time - updated > 0.065) {
        notify({
          x: camera.position.x,
          z: camera.position.z,
          yaw: -camera.rotation.y,
          walk: walkerOnTrain?.kind,
          atExit: walkerOnTrain?.atExit,
          atCab: walkerOnTrain?.atCab,
          speed: Math.round(sim.speed * 36) / 10,
          near: -1,
          train: sim.panel(cab),
        });
        updated = time;
      }
      return;
    }
    parked.x = trip.car.x;
    parked.z = trip.car.z;
    parked.yaw = -trip.car.yaw;
    // Stay together on a continuous walk. Fast travel and platforms
    // end the outing, leaving the passenger in the parked convertible.
    const walkingOut = dog.pos && dog.continuous(walker);
    if (
      walking &&
      !park.aboard &&
      !park.platform &&
      !walker.concourse &&
      (walkingOut || (walker.x < 306 && trip.car.x < 306))
    )
      dog.prepare(walker, footObstacles);
    else dog.reset();
    for (let i = 0; i < steps; i++) sim.unattended(dt / steps);
    railView.render(sim, camera, false, 0, 0, undefined, true);
    for (let i = 0; i < steps; i++) {
      park.step(dt / steps, controls, beltDt / steps);
      if (walking || park.aboard) trip.moveTrain(dt / steps, walking && !park.aboard ? walker : undefined, dog.pos);
      if (park.aboard) continue;
      if (park.platform) {
        park.platform.step(dt / steps, walker.yaw, controls);
        const deck = park.platform.point;
        walker.x = deck.x;
        walker.z = deck.z;
        if (!park.platform.dock && park.platform.distance > 4.28) {
          park.leave(trip);
          transfer(deck.x, 31.56, walker.yaw);
        }
      } else if (walking) {
        if (!lens) walker.step(dt / steps, controls, footObstacles);
      } else trip.step(dt / steps, controls);
    }
    if (walking && walker.concourse && walker.z < 24.3) {
      const x = 320.5 - walker.x,
        heading = walker.yaw;
      if (sim.index !== 0 || !sim.opening) sim.jump(0);
      walker.station(0, 1);
      walker.z = -24.07;
      walker.x = clamp(x, 1.83, 3.84);
      walker.yaw = heading + Math.PI;
      walker.boarding = false;
      riding = true;
      updated = -1;
      return;
    }
    if (walking && walker.concourse && walker.x > 330 && walker.z > 31.68) {
      park.dock = park.boardingDock = 0;
      park.platform = new PlatformWalk(0);
      park.platform.distance = 4.19;
      park.platform.offset = 334.9 - walker.x;
      walker.concourse = false;
    }
    const { speed, steering, car: p } = trip;
    const active = walking ? walker : trip.car;
    neighbors.update(time, dt, trip.car, walking && !park.aboard ? walker : undefined, dog.pos);
    bay.update(time, active);
    if (dog.pos) {
      for (let i = 0; i < Math.ceil(dt / 0.035); i++) {
        dog.step(dt / Math.ceil(dt / 0.035), walker);
        if (dog.delivered) sound.whistle();
      }
    }
    park.updateVenue(active);
    film.sway(time);
    // Stage the screen before placing the live vehicles. The replay never
    // writes to the physics state or changes the parked car.
    updateVillage(time, night, camera.position);
    cinema.project(renderer, time, park.movie, (lens, shot) => {
      light(0.24);
      sky.update(time, lens, 0.24);
      plants(lens, time);
      sun.intensity = 3.4;
      sun.color.set("#ffd699");
      player.body.visible = false;
      showDog(dog, time, false);
      car.coPilot.visible = true;
      car.body.visible = contact.visible = !!shot;
      if (shot) {
        place(car.body, shot, 0.065);
        car.pose(shot.spin, shot.wheelAngle, shot.pitch, shot.roll);
        car.animate(shot.time, shot.speed, shot.steering, shot.braking);
        place(contact, shot, 0.083);
        car.occupant.visible = true;
      }
      placeTrain(shot?.rail);
    });
    const v = speed;
    const braking = trip.braking;
    const driving = !walking && !park.aboard && !park.movie && !park.record && !gallery.title;
    const dipped = driving ? T.MathUtils.smoothstep(night, 0.23, 0.8) : 0;
    car.animate(time, v, steering, driving && braking, dipped);
    place(car.body, p, 0.065);
    const wheelSpin = -trip.odometer / 0.431;
    car.pose(wheelSpin, trip.wheelAngle, trip.pitch, trip.roll);
    if (dipped > 0) {
      beam.intensity = 31 * dipped;
      car.shell.localToWorld(beam.position.set(0, 1.04, -2.69));
      car.shell.localToWorld(beam.target.position.set(0, -0.5, -13));
    }
    place(contact, p, 0.083);

    placeTrain();
    if (Math.abs(speed) > 0.5 && !held && time > manualUntil) {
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
    let framing = d;
    if (driving) {
      const full = d * Math.cos(tilt);
      const clear = clearArm(focus, camera.position, walls);
      // Retract immediately before clipping, then ease back into the
      // original framing after rounding the corner.
      arm = clear < arm ? clear : T.MathUtils.damp(arm, clear, 6, dt);
      const fraction = clamp(arm / full, 0, 1);
      camera.position.x = focus.x + (camera.position.x - focus.x) * fraction;
      camera.position.z = focus.z + (camera.position.z - focus.z) * fraction;
      // As the lens moves in, lift it to keep both bumpers on screen.
      // Ease the look-ahead out too, so the car stays centred below us.
      const tight = 1 - T.MathUtils.smoothstep(arm, Math.min(2, full * 0.25), Math.min(full, 10));
      framing *= (1 - tight) ** 2;
      const lift = Math.max(0, (camera.aspect < 0.75 ? 10.3 : 10.8) - (camera.position.y - focus.y));
      camera.position.y = Math.max(
        camera.position.y + lift * tight,
        height(camera.position.x, camera.position.z) + 1.237
      );
      const rise = trainLift(camera.position, focus, trip.coaches);
      cameraRise = Math.max(rise, cameraRise * Math.exp(-dt * 3.8));
      camera.position.y += cameraRise;
      camera.position.y = driveCeiling(camera.position, focus);
      // On a phone, a side view can be wider than the street will let us
      // back up. Widen the lens only when scenery forced it forward.
      if (camera.aspect < 0.85 && fraction < 0.999) {
        const fit = driveFov(fov, camera.aspect, camera.position.distanceTo(focus), yaw - p.yaw);
        if (fit > fov) {
          camera.fov = fit;
          camera.updateProjectionMatrix();
        }
      }
    } else {
      cameraRise = 0;
      arm = Infinity;
    }
    const lead = Math.min(1, framing / 10) * turnView * 0.65;
    camera.lookAt(focus.x + Math.cos(yaw) * lead, focus.y + framing * 0.13, focus.z + Math.sin(yaw) * lead);
    if (walking && park.platform) {
      camera.position.set(walker.x, park.platform.point.y + 1.644 + 0.038 * Math.sin(walker.stride), walker.z);
      camera.rotation.set(walker.pitch, -walker.yaw, 0, "YXZ");
      focus.copy(camera.position);
    }
    if (gallery.title && (controls.gas || controls.brake || controls.left || controls.right || held)) {
      gallery.clear();
      updated = -1;
    }
    car.occupant.visible = !walking && !park.aboard;
    // The roadster loading bay is also reachable by car. Keep the
    // convertible out of the ride camera until the player returns.
    car.body.visible = contact.visible = !gallery.title && park.id !== 3;
    player.body.visible = walking && !park.aboard && !park.platform && !gallery.title;
    if (player.body.visible) {
      player.follow(walker, camera, time, dt, zoom, footObstacles);
      focus.copy(player.body.position);
    }
    if (lens) {
      player.body.visible = false;
      camera.position.set(walker.x, height(walker.x, walker.z) + 1.68, walker.z);
      camera.rotation.set(finderPitch, -walker.yaw, 0, "YXZ");
      focus.copy(camera.position);
    }
    car.coPilot.visible = !dog.pos;
    showDog(dog, time, (player.body.visible || !!lens) && !park.record && !park.movie);
    gallery.update(time, dt, active, camera);
    if (!park.record) tape.recording = false;
    if (!park.aboard && !park.movie && !gallery.title) {
      const distance = Math.hypot(active.x - 228, active.z - 31);
      const radio = tape.radio && !walking && active.x < 350;
      const volume = park.record
        ? 1
        : Math.max(
            radio ? 0.66 * (1 - T.MathUtils.smoothstep(active.x, 320, 350)) : 0,
            0.44 * (1 - T.MathUtils.smoothstep(distance, 5, 31))
          );
      const custom = tape.saved || tape.recording;
      sound.jukebox(time, volume);
      const notes = tape.read(time, !custom);
      if (notes && volume > 0.01)
        for (const part of ["kick", "hat", "snare"] as const) {
          if (!(notes & drumBits[part])) continue;
          sound.drum(part, volume);
          park.strike(part);
        }
    }
    amusement.chaseDepth.value = driving ? camera.position.distanceTo(focus) : 0;
    amusement.update(park, camera, look, lookUp);
    practical.distance = 9;
    if (park.record) {
      camera.position.set(229.35, 2.94, camera.aspect < 0.75 ? 36.95 : 35.24);
      camera.lookAt(230.19, 1.25, 31.6);
      player.body.visible = car.body.visible = contact.visible = false;
      practical.position.set(230.4, 4.28, 33.17);
      practical.color.set("#ffd091");
      practical.intensity = reducedMotion.matches
        ? 21
        : 21 + 2 * Math.cos(time * 4 * Math.PI) + 8 * park.accent("kick") + 5 * park.accent("snare");
    } else if (gallery.stall) {
      const { x, y, z, yaw } = gallery.stall;
      practical.position.set(x + Math.sin(yaw) * 1.7, y + 2.76, z + Math.cos(yaw) * 1.7);
      practical.color.set("#ffe3b6");
      practical.intensity = 1.1 + night * 4.2;
    } else if (nearPlace(active) === 2 && !park.aboard) {
      const atTable = atSupper(active);
      if (atTable)
        practical.position.set(supperTable.x, height(supperTable.x, supperTable.z) + 2.65, supperTable.z + 1.41);
      else practical.position.set(55.035, height(56, -81) + 3.472, -82.129);
      practical.color.set(atTable ? "#ffdca6" : "#ffce89");
      practical.intensity = atTable ? 4 + night * 9 : 5.1;
    } else if (!park.aboard && Math.abs(active.x - 228) < 16 && Math.abs(active.z - 28) < 17) {
      practical.position.set(227, 4.38, 27.968);
      practical.color.set("#ffb475");
      practical.intensity =
        (19 + night * 22) * (1 - T.MathUtils.smoothstep(Math.hypot(active.x - 228, active.z - 28), 13, 16));
    } else practical.intensity = 0;
    if (park.movie) cinema.view(camera);
    else if (!walking && !park.aboard && !gallery.title && Math.abs(speed) > 1)
      cinema.reel.record(time, p, trip.trainDistance, camera.position, {
        spin: wheelSpin,
        pitch: trip.pitch,
        roll: trip.roll,
        wheelAngle: trip.wheelAngle,
        steering,
        speed,
        braking,
      });
    if (park.aboard || gallery.title || park.record || park.movie) focus.copy(camera.position);
    light(night);
    sun.target.position.copy(focus);
    sun.position.copy(focus).add(sunCoastOffset);

    sun.intensity = 4.15 - night * 3.53;
    sun.color.set("#ffdda5").lerp(eveningSun, night);
    if (park.id === 0) {
      const dim = rideShade(park.travel);
      const daylight = arcadeLight(park.travel);
      sun.intensity *= 1 - dim + daylight;
      hemisphere.intensity *= 1 - 0.945 * dim + 0.55 * daylight;
      hemisphere.color.lerp(twilight, dim * 0.56);
      scene.fog!.color.lerp(terminalHaze, dim);
      if (inTerminal(park.travel) > 0) {
        const arcade = park.travel > 201;
        if (arcade) practical.position.set(456.4, 5.63, 79.7);
        else practical.position.set(403, 8.51, 59.3);
        practical.color.set("#fff4e4");
        practical.distance = 16;
        practical.intensity = dim * (arcade ? 51 : 32);
      }
    }
    sky.update(time, camera, night);
    plants(camera, time);
    if (park.id === 1 && park.active) sound.flight(park.travel);
    effects.update(time, dt, car.body.position, trip, camera.position.x);
    sound.update(
      park.waiting ? 0 : park.aboard ? park.speed : Math.abs(speed),
      park.aboard && park.id !== 1,
      park.id === 1,
      park.id === 0 ? park.travel : undefined,
      park.aboard || park.movie || park.record || gallery.title
        ? undefined
        : {
            listener: active,
            yaw: walking ? walker.yaw : yaw,
            trip,
            driving,
            stride: walking ? walker.stride : undefined,
            time,
          }
    );
    if (park.id === 2 && park.guest && !park.passenger) amusement.rearview(renderer, scene, time);
    renderer.render(park.id === 1 ? amusement.interior : scene, camera);
    if (shutter && lens) {
      shutter = false;
      proof = film.expose(canvas);
      exposed = time;
      updated = -1;
    }
    if (
      time - updated > 0.065 &&
      (park.aboard || walking || speed !== 0 || lastSpeed !== speed || updated < 0 || park.nearby(active) >= 0)
    ) {
      lastSpeed = speed;
      const nextStatus: Status = {
        interchange:
          !park.aboard &&
          !park.platform &&
          !lens &&
          // Both approaches, including the map link on the footbridge, serve the same two platforms.
          active.x >= 306 &&
          active.x <= 343 &&
          Math.abs(active.z - 36) < 10,
        replay: cinema.reel.ready,
        exhibit: gallery.title,
        demo: gallery.controls,
        canFrame:
          walking &&
          !walker.concourse &&
          !park.aboard &&
          !park.platform &&
          !park.record &&
          !park.movie &&
          !gallery.title,
        lens,
        proof: lens && time - exposed < 2.2 ? proof : undefined,
        fetch: !!dog.aim(walker),
        tape:
          park.record || (tape.saved && !walking && !park.aboard && active.x < 350)
            ? {
                notes: tape.notes,
                recording: tape.recording,
                radio: tape.radio,
                step: Math.floor(time * 4) % 16,
                saved: tape.saved,
              }
            : undefined,
        parkedCar: walking && !park.aboard ? { x: parked.x, z: parked.z } : undefined,
        far: walking && Math.hypot(walker.x - trip.car.x, walker.z - trip.car.z) > 4.5,
        caption: gallery.caption,
        vendor: gallery.vendor(active),
        park: park.status(active, walking, walker.concourse),
        x: park.aboard ? park.position.x : active.x,
        z: park.aboard ? park.position.z : active.z,
        yaw: active.yaw,
        walk: walking ? "coast" : undefined,
        speed: Math.round(speed * 3.6),
        near: park.aboard ? -1 : nearPlace(active),
      };
      const serialized = JSON.stringify(nextStatus);
      if (updated < 0 || serialized !== lastStatus) {
        lastStatus = serialized;
        notify(nextStatus);
      }
      updated = time;
    }
  }
  frame = requestAnimationFrame(update);
  function door() {
    if (!riding || walking) return;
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
    mouseAim = false;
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
      if (lens) lens = clamp(lens / scale, 1, 4);
      else if (atDesk()) railZoom = clamp(railZoom * scale, 0.47, 1.08);
      else zoom = clamp(zoom * scale, 0.62, 1.87);
      return;
    }
    if (held && !fingers.has(e.pointerId)) return;
    fingers.get(e.pointerId)?.set(e.clientX, e.clientY);
    if (!held || operating) {
      const overControl = interact(e, false);
      if (held || paused || e.pointerType !== "mouse" || e.buttons || gallery.title || park.movie || park.record)
        return;
      if ((riding && !walking) || park.id === 2 || park.id === 0) {
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        if (overControl || y < 0.12 || y > 0.77 || x < 0.03 || x > 0.97) return;
        mouseX = (x - 0.5) * 2;
        mouseY = (y - 0.5) * 2;
        mouseAim = true;
      } else if (!park.aboard && document.activeElement === canvas && !lens) {
        if (Math.abs(e.movementX) + Math.abs(e.movementY) > 160) return;
        if (walking) {
          walker.boarding = false;
          walker.yaw += e.movementX * 0.0033;
          walker.pitch = clamp(walker.pitch - e.movementY * 0.003, -1.15, riding || park.platform ? 1.2 : 0.33);
        } else {
          yaw += e.movementX * 0.0033;
          tilt = clamp(tilt + e.movementY * 0.0024, 0.052, 1.32);
          first = returning = false;
          manualUntil = time + 1.8;
        }
      }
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
      walker.yaw += ((e.clientX - px) * 0.006) / (lens || 1);
      if (lens) {
        finderPitch = clamp(finderPitch - ((e.clientY - py) * 0.005) / lens, -1.49, 1.49);
        px = e.clientX;
        py = e.clientY;
        return;
      }
      const enclosed = riding || !!park.platform;
      walker.pitch = clamp(walker.pitch - (e.clientY - py) * 0.005, -1.32, enclosed ? 1.32 : 0.33);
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
    manualUntil = time + 2.2;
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
    if (lens) {
      lens = clamp(lens - e.deltaY * 0.002, 1, 4);
      return;
    }
    if (atDesk()) {
      railZoom = clamp(railZoom + e.deltaY * 0.0007, 0.54, 1.08);
      return;
    }
    zoom = clamp(zoom + e.deltaY * 0.001, 0.62, 1.87);
  };
  function offRide() {
    if (park.platform || (park.id === 2 && (park.dock !== park.boardingDock || walking))) {
      const arrival = park.dock ? parkStops[2] : { x: 331.5, z: 41 };
      walker.coast(arrival, park.dock ? -2.46 : Math.PI / 2);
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
      if (paused === value || disposed) return;
      paused = value;
      resetInput();
      sound.pause(value);
      if (paused) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) {
        last = 0;
        frame = requestAnimationFrame(update);
      }
    },
    pilot(delta: number) {
      park.setHandle(park.handle + delta);
      updated = -1;
    },
    discover() {
      if (walking && walker.concourse) return;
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
      park.interact(walking ? walker : trip.car, trip, walking);
      if (park.platform) {
        walking = true;
        const p = park.platform.point;
        walker.coast(p, p.yaw + Math.PI + (park.dock ? 0.72 : -0.72));
      }
      if (!was && park.aboard) {
        look = park.passenger ? -Math.PI / 2 : 0;
        lookUp = park.id === 2 && !park.passenger ? -0.364 : -0.129;
      }
      if (park.id === 1) {
        if (park.active) sound.dispatch();
      } else if (park.nearby(walking ? walker : trip.car) === 5) sound.projector(park.movie);
      else if (park.id === 0) sound.doors(true);
      else if (park.active) sound.horn(true);
      else if (park.restraint) sound.doors(false);
      resetInput();
    },
    viewRide() {
      mouseAim = false;
      park.cycleView();
      look = park.passenger ? -Math.PI / 2 : 0;
      lookUp = park.id === 2 && park.guest && !park.passenger ? -0.364 : -0.129;
      updated = -1;
    },
    perform(choice: number | string) {
      gallery.perform(choice);
      updated = -1;
    },
    inspect(place: number) {
      trip.park();
      gallery.next(place, walking ? walker : trip.car);
      if (gallery.title === "OpenJio") sound.supper();
      updated = -1;
    },
    returnToRoad() {
      gallery.clear();
      updated = -1;
    },
    supper() {
      park.leave(trip);
      riding = false;
      walking = true;
      walker.coast({ x: supperTable.x - 1.62, z: supperTable.z + 7.55 }, 0.207);
      walker.pitch = 0.052;
      zoom = camera.aspect < 0.75 ? 1.15 : 1.08;
      resetInput();
    },
    studio() {
      park.leave(trip);
      riding = false;
      walking = true;
      walker.coast({ x: 224.83, z: 39.24 }, 0.203);
      walker.pitch = 0.172;
      zoom = camera.aspect < 0.75 ? 1.32 : 1.1;
      resetInput();
    },
    market() {
      park.leave(trip);
      riding = false;
      walking = true;
      trip.jump(-1);
      walker.coast({ x: -2.18, z: 55.94 }, -1.24);
      walker.pitch = -0.156;
      zoom = 1;
      resetInput();
    },
    visitPark(index: number) {
      park.leave(trip);
      riding = false;
      walking = true;
      const stop = parkStops[index];
      walker.coast(stop, stop.yaw);
      walker.pitch = index === 3 ? -0.287 : index === 2 ? 0.074 : index === 1 ? 0.126 : 0.183;
      // The entrance lettering extends across the whole facade. Leave room
      // for both ends on portrait screens without changing the ride camera.
      const portrait = clamp((0.66 - camera.aspect) / 0.2, 0, 1);
      zoom =
        index === 2
          ? camera.aspect < 0.75
            ? 1.062
            : 0.91
          : index === 3
          ? 0.935
          : index === 0
          ? 1.29 + 0.42 * portrait
          : 1.21 + 0.66 * portrait;
      resetInput();
    },
    interchange() {
      park.leave(trip);
      transfer(317, 33.1, 0);
      walker.pitch = 0.053;
      zoom = 0.979;
      resetInput();
    },
    jump(id: number) {
      park.leave(trip);
      if (id === 4) {
        riding = false;
        walking = true;
        walker.coast({ x: 54, z: 91.3 }, Math.PI);
        walker.pitch = -0.095;
        zoom = 1;
        resetInput();
        return;
      }
      riding = false;
      walking = false;
      resetInput();
      trip.jump(id);
      cameraRise = 0;
      arm = Infinity;
      first = id < 0;
      yaw = first ? openingYaw() : trip.car.yaw;
      tilt = id === 1 ? 0.058 : id === 3 ? 0.19 : 0.26;
      zoom = id === 1 ? 1.763 : id === 3 ? 1.14 : id === 2 ? 0.748 : 1;
      returning = false;
      updated = -1;
    },
    framePhoto(action: "toggle" | "zoom" | "snap") {
      if (action === "toggle") {
        if (
          !walking ||
          walker.concourse ||
          park.aboard ||
          park.platform ||
          park.movie ||
          park.record ||
          riding ||
          gallery.title
        )
          return;
        lens = lens ? 0 : 1;
        finderPitch = walker.pitch * 0.39;
        shutter = false;
        proof = "";
        resetInput();
      } else if (lens && action === "zoom") lens = lens >= 3.99 ? 1 : lens < 2 ? 2 : 4;
      else if (lens && action === "snap" && time - exposed > 0.22) {
        shutter = true;
        sound.shutter();
      }
      updated = -1;
    },
    tape(action: "record" | "clear" | "radio") {
      if (action === "radio" && tape.saved) tape.radio = !tape.radio;
      if (park.record && action === "record") tape.recording = !tape.recording;
      if (park.record && action === "clear") {
        tape.clear();
        saveTape();
      }
      updated = -1;
    },
    drum(part: Drum) {
      if (!park.record) return;
      park.strike(part);
      sound.drum(part);
      if (tape.recording) {
        tape.hit(part, time);
        saveTape();
        updated = -1;
      }
    },
    horn() {
      if (park.record && park.nearby(walking ? walker : trip.car) === 4) {
        this.drum("snare");
        return;
      }
      if (!riding && !park.aboard && !gallery.title && bay.call(time, walking ? walker : trip.car)) sound.reply();
      if (!riding && !park.aboard && !gallery.title) neighbors.greet(time, walking ? walker : trip.car);
      gallery.honk(time, walking ? walker : trip.car);
      if (walking) {
        if (!gallery.title && dog.throwBall(walker)) {
          walker.facing = walker.yaw;
          player.toss(time);
        } else player.wave(time);
        sound.whistle();
        return;
      }
      effects.honk(car.body.position);
      sound.horn(riding);
    },
    switchVehicle() {
      park.leave(trip);
      if (riding) stationWalk = walking;
      else trip.park();
      riding = !riding;
      walking = riding && stationWalk;
      resetInput();
      if (walking && sim.opening && sim.doors === 1) walker.station(sim.index, sim.direction);
      else walking = false;
    },
    boardLine(line: "park" | "shonan") {
      park.leave(trip);
      resetInput();
      if (line === "shonan") {
        riding = true;
        this.station(0);
      } else {
        riding = false;
        walking = true;
        walker.coast({ x: 331.5, z: 41 }, 0);
        this.discover();
      }
    },
    station(index: number) {
      sim.jump(index);
      resetHead();
      cab = true;
      walking = true;
      walker.station(index, sim.direction);
      resetInput();
    },
    walk() {
      park.movie = false;
      if (park.platform || park.aboard) {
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
          if (!walker.dismount(trip.car, [...obstacles, ...trip.trainObstacles])) return;
          trip.park();
        } else {
          if (Math.hypot(walker.x - trip.car.x, walker.z - trip.car.z) > 4.5)
            canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 330 });
          yaw = trip.car.yaw;
          tilt = 0.3;
          first = false;
          returning = true;
        }
        zoom = 1;
        walking = !walking;
      }
      resetInput();
    },
    exit() {
      if (!walking || !riding) return;
      riding = false;
      stationWalk = true;
      if (!sim.index) {
        transfer(317, 28, Math.PI / 2);
        resetInput();
        return;
      }
      const [x, z, heading] = places[stations[sim.index].place].arrive;
      walker.coast({ x, z }, heading);
      const car = trip.car;
      if (insideObstacle(x, z, { ...car, yaw: -car.yaw, ...carSize }, 0.35))
        walker.dismount(car, [...obstacles, ...trip.trainObstacles]);
      resetInput();
    },
    change(n: number) {
      if (riding && !walking) sim.change(n);
    },
    notch(delta: number) {
      if (riding && !walking) sim.change(sim.notch + delta);
    },
    camera() {
      cab = !cab;
      resetHead();
    },
    operate() {
      if (!riding || walking) return;
      if (sim.operate()) sound.doors(sim.opening);
      updated = -1;
    },
    center: resetHead,
    door,
    reward(on: boolean) {
      k.enamel.color.set(on ? "#e72919" : "#12b7af");
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      frame = 0;
      observer.disconnect();
      for (const event of releases) window.removeEventListener(event, releasePointer, true);
      canvas.onpointerdown = canvas.onpointermove = canvas.onwheel = null;
      const resources = new Set<{ dispose(): void }>();
      for (const world of [scene, amusement.interior, ...scenery.dispose()])
        world.traverse((o) => {
          if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
            if (o instanceof T.InstancedMesh) resources.add(o);
            resources.add(o.geometry);
            resources.add(o.material);
            if (o.material.map) resources.add(o.material.map);
          }
        });
      resources.forEach((r) => r.dispose());
      k.horizon.dispose();
      sky.dispose();

      cinema.dispose();
      amusement.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      sound.dispose();
    },
  };
}
