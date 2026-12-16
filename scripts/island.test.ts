import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { Object3D, PerspectiveCamera, Vector3, Box3, Triangle } from "three";
import { alignExpress, gangways } from "../components/island/express";
import { flightFrame, sample } from "../components/island/flight";
import { flight, cues, mover, monorail } from "../components/island/anaheim";
import { skyLine, summit } from "../components/island/skyLine";
import guideway from "../components/island/peopleMover.json";
import {
  loading,
  mountainCenter,
  tour,
  chainage,
  terminal,
  inTerminal,
  seatView,
  passage as rooms,
  rideShade,
} from "../components/island/peopleMover";
import { Resident } from "../components/island/routines";
import { careerSites } from "../components/island/trail";
import { DriveReel, islandFilmView } from "../components/island/driveIn";
import { DriveInput } from "../components/island/input";
import {
  clear,
  closest,
  dirtRoad,
  distance,
  land,
  nearPlace,
  coastStamp,
  supperTable,
  Obstacle,
  pierRoad,
  places,
  rail,
  roadHalfWidth,
  roads,
  spawn,
  trainAt,
  trainLift,
  carOverlaps,
  railLength,
  insideObstacle,
  deckHeight,
  rampSlab,
  onConcourse,
  coachSpacing,
  coast,
  roadPoints,
  trackPoints,
  randomSequence,
  Trip,
} from "../components/island/map";
import {
  atLot,
  headland,
  headlandRail,
  allotment,
  bench,
  beds,
  bayLamps,
  homeModel,
  bayRail,
  baySeating,
  bayWalk,
  camps,
  gardenEdges,
  homes,
  shops,
  sidewalks,
} from "../components/island/neighborhoods";
import { length, pose, redLine, Service, stations } from "../components/island/rail";

function advance(s: Service, seconds: number) {
  for (let i = 0; i < Math.round(seconds * 100); i++) s.step(0.01);
}

test("All portfolio stops are reachable from the fast travel positions", () => {
  const trip = new Trip([]);
  assert.equal(nearPlace(spawn), -1);
  places.forEach((_, i) => {
    trip.jump(i);
    assert.ok(land(trip.car.x, trip.car.z));
    assert.equal(nearPlace(trip.car), i === 1 ? -1 : i);
  });
  trip.jump(-1);
  assert.deepEqual(trip.car, spawn);
});

test("The convertible can steer, coast, reverse and recover from contact", () => {
  const trip = new Trip([]);
  const keys = { gas: true, left: false, right: true, brake: false };
  for (let i = 0; i < 100; i++) trip.step(0.01, keys);
  assert.ok(trip.car.yaw > spawn.yaw);
  keys.right = keys.gas = false;
  for (let i = 0; i < 400; i++) trip.step(0.01, keys);
  assert.equal(trip.speed, 0);
  keys.brake = true;
  for (let i = 0; i < 100; i++) trip.step(0.01, keys);
  assert.ok(trip.speed < 0);
  assert.equal(clear({ x: 0, z: 42 }, [{ x: 0, z: 41, w: 2, d: 2 }]), false);
  trip.jump(-1);
  assert.equal(trip.speed, 0);
});

test("Mapped line contains all eight station centres in travel order", () => {
  assert.ok(length > 6650 && length < 6700);
  assert.equal(stations.length, 8);
  stations.forEach((s, i) => {
    assert.ok(s.at > (stations[i - 1]?.at ?? 0) && s.at < length);
    assert.ok(Object.values(pose(s.at)).every(Number.isFinite));
  });
});

test("The Shōnan cab turns continuously through the entire line", () => {
  let last = pose(0);
  for (let d = 0.25; d < length; d += 0.25) {
    const next = pose(d);
    const delta = next.yaw - last.yaw;
    assert.ok(Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) < Math.PI / 360, "heading at " + d);
    assert.ok(Math.abs(distance(last, next) - 0.25) < 0.006, "spacing at " + d);
    last = next;
  }
});

test("Traction is inhibited through the chime and door travel", () => {
  const s = new Service();
  const start = s.d;
  assert.ok(s.door());
  advance(s, 1.5);
  assert.ok(s.doors > 0 && s.doors < 1);
  s.change(4);
  assert.equal(s.notch, -4);
  assert.ok(!s.door());
  advance(s, 1.3);
  assert.ok(s.locked);
  assert.equal(s.d, start);
  assert.equal(s.index, 1);
  s.change(4);
  advance(s, 3);
  assert.ok(s.speed > 1);
  assert.ok(!s.door());
});

test("Each section can be driven, braked to the marker and departed in both directions", () => {
  const s = new Service();
  for (let leg = 0; leg < 14; leg++) {
    assert.ok(s.door());
    advance(s, 2.7);
    s.change(4);
    for (let i = 0; i < 4000; i++) {
      advance(s, 0.05);
      assert.ok(s.speed <= 75 / 3.6);
      if (s.remaining < 350 && s.remaining <= s.stoppingDistance + 0.44) break;
    }
    assert.ok(!s.stopped);
    s.change(-7);
    advance(s, 40);
    assert.ok(s.aligned, stations[s.index].name + " error " + s.remaining);
    assert.ok(s.door());
    advance(s, 2.2);
  }
  assert.equal(s.index, 0);
});

test("Emergency braking beats service braking and an overshoot cannot open doors", () => {
  const s = new Service();
  s.door();
  advance(s, 3);
  s.change(4);
  advance(s, 10);
  const b = Object.assign(new Service(), s);
  s.change(-8);
  b.change(-7);
  advance(s, 18);
  advance(b, 18);
  assert.ok(s.d < b.d);
  s.d = stations[1].at + 4;
  assert.ok(!s.door());
});

import { doorway, sideAt, span, Walker } from "../components/island/walk";
test("Approach, board, reach the driving compartment and walk back through the gangways", () => {
  for (let i = 0; i < stations.length; i++) {
    const walker = new Walker();
    walker.station(i, i % 2 === 1 ? -1 : 1);
    assert.equal(walker.kind, "platform");
    const forward = { gas: true, brake: false, left: false, right: false };
    for (let n = 0; n < 940; n++) walker.step(0.01, forward, []);
    assert.ok(walker.atCab, stations[i].name + " " + walker.z);
    walker.yaw = walker.direction === 1 ? 0 : Math.PI;
    for (let n = 0; n < 1450; n++) walker.step(0.01, forward, []);
    assert.equal(walker.kind, "aisle");
    assert.ok(walker.z * walker.direction < -14);
    assert.ok(!walker.canMove(sideAt(i), span, []));
    assert.ok(walker.canMove(sideAt(i), span - doorway, []));
  }
});

import { height, ramp } from "../components/island/map";
import {
  autopiaPosts,
  discoveries,
  moverDistance,
  rampEntry,
  driveTires,
  moverDoor,
  moverLength,
  moverPitch,
  moverScale,
  moverWidth,
  moverTrains,
  platformSpeed,
  moverDuration,
  rocketPitch,
  Park,
  parkStops,
  platformPoint,
  rides,
  secondStation,
} from "../components/island/park";

const released = { gas: false, brake: false, left: false, right: false };
test("The causeway and Ōfuna pedestrian connection meet the island at continuous heights", () => {
  for (let x = 96; x <= 346; x++) assert.ok(land(x, 42));
  for (let z = 76; z >= 47; z--) {
    assert.ok(ramp(317, z) && land(317, z));
    assert.ok(Math.abs(height(317, z) - height(317, z + 1)) < 0.27);
    assert.ok(!clear({ x: 317, z }, []));
  }
});

test("Both platforms allow walking to a carriage or taking the pilot seat", () => {
  const trip = new Trip([]);
  for (const index of [2, 6]) {
    const p = discoveries[index];
    for (const pilot of [true, false]) {
      const park = new Park();
      park.interact(p, trip, true);
      const platform = park.platform;
      assert.ok(platform && !park.aboard);
      assert.equal(platform.dock, index === 2 ? 0 : secondStation);
      if (!pilot)
        for (let j = 0; j < 300; j++) platform.step(0.01, platform.point.yaw + Math.PI, { ...released, gas: true });
      assert.equal(platform.pilot, pilot);
      park.interact(p, trip, true);
      assert.equal(park.id, 2);
      assert.equal(park.passenger, !pilot);
      assert.equal(park.platform, undefined);
      park.leave(trip);
      assert.ok(!park.aboard && !park.passenger);
    }
  }
});

test("Park monorail end walls and bellows stay outside the next cabin around the entire beam", () => {
  const cars = Array.from({ length: 5 }, () => new Object3D());
  const joint = gangways(cars);
  const positions = joint.mesh.geometry.getAttribute("position");
  const n = positions.count / 4;
  const pin = new Vector3();
  for (let d = 0; d < monorail.getLength(); d += 0.25) {
    if (Number.isInteger(d)) joint.update(d);
    else alignExpress(cars, d);
    for (let i = 0; i < 4; i++) {
      const lead = cars[i],
        rear = cars[i + 1];
      for (const side of [-1, 1])
        for (const h of [-0.43, 2.08]) {
          pin.set(side * 1.05, h, -3.164);
          assert.ok(lead.worldToLocal(rear.localToWorld(pin)).z > 3.24, `lead wall at ${d}`);
          pin.set(side * 1.05, h, 3.164);
          assert.ok(rear.worldToLocal(lead.localToWorld(pin)).z < -3.24, `rear wall at ${d}`);
        }
      if (!Number.isInteger(d)) continue;
      for (let j = i * n; j < (i + 1) * n; j++) {
        assert.ok(lead.worldToLocal(pin.fromBufferAttribute(positions, j)).z > 3.115, `lead joint at ${d}`);
        assert.ok(rear.worldToLocal(pin.fromBufferAttribute(positions, j)).z < -3.115, `rear joint at ${d}`);
      }
    }
  }
});

test("Both monorail legs require closed doors and a power command, then stop at the next platform", () => {
  const trip = new Trip([]),
    park = new Park(),
    p = discoveries[2];
  park.interact(p, trip);
  for (const dock of [secondStation, 0]) {
    park.setHandle(4);
    assert.equal(park.handle, 0);
    park.interact(p, trip);
    for (let j = 0; j < 30; j++) park.step(0.01, released);
    assert.ok(park.doorOpen > 0 && !park.locked);
    for (let j = 0; j < 130; j++) park.step(0.01, { ...released, gas: true });
    assert.equal(park.speed, 0);
    assert.ok(park.locked);
    park.setHandle(4);
    for (let j = 0; j < 300; j++) park.step(0.01, released);
    const speed = park.speed;
    assert.ok(speed > 0);
    park.interact(p, trip);
    assert.ok(park.locked);
    park.setHandle(-4);
    for (let j = 0; j < 100; j++) park.step(0.01, released);
    assert.ok(park.speed < speed);
    park.setHandle(4);
    for (let j = 0; j < 14000 && park.active; j++) park.step(0.01, released);
    assert.equal(park.dock, dock);
    assert.ok(!park.active && park.speed === 0 && !park.locked);
    for (let j = 0; j < 100; j++) park.step(0.01, released);
    assert.equal(park.doorOpen, 1);
  }
});

test("Autopia canopy posts clear both lanes through the loading bay", () => {
  for (const p of rides[3].path.getSpacedPoints(1000)) {
    for (const post of autopiaPosts) assert.ok(distance(p, post) > 2.05);
  }
});

test("Rides complete a circuit after dispatch and Autopia steering stays inside the rails", () => {
  const trip = new Trip([]);
  for (const index of [1, 3]) {
    const park = new Park(),
      p = discoveries[index];
    park.interact(p, trip);
    assert.equal(park.id, index);
    if (index === 1) park.interact(p, trip);
    else assert.ok(park.active && park.locked);
    for (let j = 0; j < 150; j++) park.step(0.01, released);
    if (index === 3) assert.equal(park.travel, 0);
    for (let j = 0; j < 200; j++) park.step(0.01, { ...released, gas: true, left: true });
    if (index === 3) assert.ok(park.offset < 0 && park.offset >= -0.736);
    assert.ok(park.travel > 0);
    for (let j = 0; j < 12000 && park.active; j++) park.step(0.01, { ...released, gas: true });
    assert.equal(park.active, false, rides[park.id].name);
    assert.equal(park.result, "Back at the station");
  }
});
test("Space Mountain clears itself at crossings and coasts without driver input", () => {
  const points = flight.getSpacedPoints(1200);
  for (let i = 0; i < 1200; i++) {
    for (let j = i + 20; j < Math.min(1200, i + 1180); j++) {
      assert.ok(points[i].distanceToSquared(points[j]) > 4.5 ** 2, "Track overlap at " + i + " and " + j);
    }
  }
  const park = new Park(),
    trip = new Trip([]);
  park.interact(parkStops[1], trip, true);
  assert.equal(park.status(parkStops[1]).action, "Dispatch");
  park.interact(parkStops[1], trip, true);
  let top = 0,
    seconds = 0;
  while (park.active && seconds < 120) {
    const before = park.speed;
    park.step(0.01, { ...released, brake: true });
    assert.ok(Math.abs(park.speed - before) < 0.075, "Abrupt speed change at " + park.travel);
    if (park.active && park.travel < cues.release) assert.ok(seconds < 42);
    if (park.travel > cues.release && park.travel < cues.reentry) top = Math.max(top, park.speed);
    seconds += 0.01;
  }
  assert.ok(top > 13 && top <= 14.3);
  assert.ok(seconds > 80 && seconds < 95);
  assert.equal(park.travel, 0);
  assert.equal(park.result, "Back at the station");
  park.interact(parkStops[1], trip, true);
  assert.ok(park.active);
});

test("Dispatch closes the gates, holds the rocket and reopens only at the dock", () => {
  const park = new Park(),
    trip = new Trip([]);
  const board = () => park.interact(parkStops[1], trip, true);
  board();
  for (let i = 0; i < 200; i++) park.step(0.01, released);
  assert.equal(park.doorOpen, 1);
  board();
  for (let i = 0; i < 50; i++) park.step(0.01, released);
  assert.ok(park.doorOpen > 0 && park.doorOpen < 1);
  for (let i = 0; i < 230; i++) park.step(0.01, released);
  assert.ok(park.locked && park.travel === 0);
  for (let i = 0; i < 10000 && park.active; i++) {
    assert.ok(park.locked);
    park.step(0.01, released);
  }
  assert.ok(!park.active);
  for (let i = 0; i < 110; i++) park.step(0.01, released);
  assert.equal(park.doorOpen, 1);
});
test("Both directions bank into the turn, lifting the outside wheel", () => {
  let left = 0,
    right = 0;
  for (let d = cues.release; d < cues.brakes; d += 0.1) {
    const pose = flightFrame(d);
    const dir = sample(d + 0.25)
      .sub(sample(d - 0.25))
      .normalize();
    const turn = sample(d + 2.5)
      .add(sample(d - 2.5))
      .addScaledVector(sample(d), -2)
      .dot(new Vector3(-dir.z, 0, dir.x).normalize());
    const rise = new Vector3(0.94, 0, 0).applyQuaternion(pose.quaternion).y;
    if (Math.abs(rise) < 0.082 || Math.abs(turn) < 0.05) continue;
    assert.ok(turn * rise < 0, "Outward bank at " + d);
    if (turn > 0) right++;
    else left++;
  }
  assert.ok(left > 500 && right > 500);
});
test("PeopleMover slows for boarding without stretching a train", () => {
  assert.ok(Math.abs(moverDistance(6, 0) - (6 * platformSpeed) / rides[0].speed) < 1e-8);
  assert.ok(moverDistance(106, 0) - moverDistance(100, 0) > 6);
  for (let d = 0; d < moverLength; d += 0.5) {
    assert.ok(
      Math.abs(((moverDistance(d, 0) - moverDistance(d, 3) + moverLength) % moverLength) - 3 * moverPitch) < 1e-7
    );
  }
});
test("Adjacent PeopleMover roofs and rocket cars clear the tightest turns", () => {
  for (const [path, pitch, width, depth, chord] of [
    [mover, moverPitch, 1.02 * moverWidth, 1.483 * moverScale, 1.04],
    [flight, rocketPitch, 0.65, 2.03, 1.42],
  ] as const) {
    const length = path.getLength();
    const at = (d: number) => path.getPointAt((1 + d / length) % 1);
    const axes = (d: number) => {
      const forward = at(d + chord)
        .sub(at(d - chord))
        .normalize();
      const right = forward.clone().set(-forward.z, 0, forward.x).normalize();
      return { forward, right };
    };
    for (let d = 0; d < length; d += 0.1) {
      const gap = at(d).sub(at(d - pitch));
      const a = axes(d),
        b = axes(d - pitch);
      const projected =
        depth * (1 + Math.abs(a.forward.dot(b.forward))) +
        width * Math.max(Math.abs(a.forward.dot(b.right)), Math.abs(b.forward.dot(a.right)));
      assert.ok(Math.max(Math.abs(gap.dot(a.forward)), Math.abs(gap.dot(b.forward))) > projected, "Overlap at " + d);
    }
  }
});

test("Park shortcuts reach their boarding zones and the lagoon is a free lookout", () => {
  const park = new Park();
  assert.deepEqual(
    parkStops.map((p) => park.nearby(p)),
    [0, 1, 6, -1]
  );
  assert.equal(park.nearby(rampEntry), 0);
  assert.ok(explore(0, rampEntry) & district.mover);
  assert.equal(park.nearby({ x: 185, z: 16 }), -1);
});
test("PeopleMover cars stay on the same moving belt before, during and after a lap", () => {
  const park = new Park(),
    trip = new Trip([]);
  park.step(1, released);
  assert.equal(park.belt, rides[0].speed);
  park.interact(discoveries[0], trip);
  assert.equal(park.id, 0);
  assert.ok(park.active && park.waiting);
  park.cycleView();
  assert.ok(park.guest);
  for (let frame = 0; frame < 160 && park.waiting; frame++) park.step(0.1, released);
  assert.ok(park.travel >= -2 && park.travel < 0 && !park.waiting);
  park.cycleView();
  assert.ok(!park.guest);
  for (let j = 0; j < Math.ceil((moverLength / rides[0].speed + 4) * 10) && park.aboard; j++) {
    assert.ok(park.speed > 0 && park.speed <= 7 * 0.44704);
    const lead = moverDistance(park.belt, park.boarded * 4);
    assert.ok(Math.abs(lead - ((park.travel + moverLength) % moverLength)) < 1e-7);
    park.step(0.1, released);
  }
  assert.ok(!park.aboard);
  assert.ok(park.guest);
  const before = park.belt;
  park.step(0.1, released);
  assert.ok(park.belt > before);
});

test("Releasing one thumb leaves the other pedal and keyboard controls alone", () => {
  const input = new DriveInput();
  input.press(10, "gas");
  input.press(11, "left");
  input.press("KeyW", "gas");
  input.release(10);
  input.release(10);
  assert.deepEqual(input.controls, { ...released, gas: true, left: true });
  input.release("KeyW");
  assert.deepEqual(input.controls, { ...released, left: true });
  input.release(11);
  assert.deepEqual(input.controls, released);
});

test("Pressed controls follow each finger and keep earlier frames immutable", () => {
  const input = new DriveInput();
  const frames: (typeof input.controls)[] = [];
  input.onChange = (held) => frames.push(held);
  input.press(5, "gas");
  input.press(6, "right");
  input.slide(5, "brake");
  input.release(6);
  input.clear();
  assert.deepEqual(frames, [
    { ...released, gas: true },
    { ...released, gas: true, right: true },
    { ...released, brake: true, right: true },
    { ...released, brake: true },
    released,
  ]);
});

test("Sliding across buttons releases the previous direction and cannot revive a cancelled touch", () => {
  const input = new DriveInput();
  input.press(3, "left");
  input.slide(3);
  assert.deepEqual(input.controls, released);
  input.slide(3, "right");
  assert.deepEqual(input.controls, { ...released, right: true });
  input.release(3);
  input.slide(3, "left");
  assert.deepEqual(input.controls, released);
  input.press(3, "left");
  input.press(4, "gas");
  input.clear();
  input.slide(4, "gas");
  assert.deepEqual(input.controls, released);
});

test("Buildings, porches and camps clear the entire road and railway width", () => {
  // Measure from the centreline to the nearest edge of each rotated footprint.
  // The small extra margin covers half the sampling interval and road edge jitter.
  const lots: Obstacle[] = [
    ...bayLamps,
    bayRail,
    ...baySeating,
    bench,
    headlandRail,
    ...beds,
    ...exportedFootprints(),
    ...homes.flatMap(gardenEdges),
    ...homes.map((h) => ({ ...h, w: 4, d: 3.85 })),
    ...shops.map((s) => ({ ...s, w: 5.7, d: 5.5 })),
    ...camps.map((p) => ({ ...p, z: p.z + 1.5, w: 2.7, d: 4.2 })),
    { x: places[1].x, z: places[1].z, w: 2.4, d: 2.4 },
    { x: places[3].x, z: places[3].z, w: 0.5, d: 8.4 },
  ];
  const corridors = [
    ...roads.map((path, i) => ({ path, width: roadHalfWidth(i) + 0.203 })),
    { path: pierRoad, width: 5.344 },
    { path: rail, width: 2.1 },
  ];
  for (const { path, width } of corridors) {
    const points = path.getSpacedPoints(Math.ceil(path.getLength() * 5));
    for (const lot of lots) {
      const c = Math.cos(lot.yaw ?? 0),
        s = Math.sin(lot.yaw ?? 0);
      for (const p of points) {
        const x = p.x - lot.x,
          z = p.z - lot.z;
        const dx = Math.max(0, Math.abs(x * c - z * s) - lot.w);
        const dz = Math.max(0, Math.abs(x * s + z * c) - lot.d);
        if (Math.hypot(dx, dz) < width + 0.11)
          assert.fail(`Building at ${lot.x},${lot.z} obstructs route near ${p.x},${p.z}`);
      }
    }
  }
});

test("Homes face their street, have a walkable front path and stand on separate plots", () => {
  const walker = new Walker();
  const obstacles = [...homes, ...homes.flatMap(gardenEdges)];
  const paving = sidewalks.flatMap((path) => path.getSpacedPoints(Math.ceil(path.getLength() * 5)));
  for (const h of homes) {
    const street = roads[h.road];
    const front = atLot(h, 0, h.setback);
    assert.ok(distance(front, street.getPointAt(h.metres / street.getLength())) < 0.001);
    assert.ok(paving.some((p) => distance(p, atLot(h, 0, 5.72)) < 0.2));
    for (const x of [-4, 4])
      for (const z of [-3.85, 3.85]) {
        const corner = atLot(h, x, z);
        assert.ok(land(corner.x, corner.z));
      }
    for (const other of homes) if (other !== h) assert.ok(distance(h, other) > 9);
    for (let f = 3.3; f < h.setback; f += 0.25) {
      const p = atLot(h, 0, f);
      assert.ok(walker.canMove(p.x, p.z, obstacles));
    }
    const wall = atLot(h, 3.4, 2.8);
    assert.ok(!walker.canMove(wall.x, wall.z, homes));
    assert.ok(!clear(wall, homes));
  }
  for (const {
    arrive: [x, z],
  } of places)
    assert.ok(clear({ x, z }, obstacles));
});

test("The drive-in loops a bounded history without recording stops or moving the real car", () => {
  const reel = new DriveReel(),
    eye = new Vector3(0, 5, 9);
  const car = { ...spawn };
  for (let i = 0; i < 100; i++) reel.record(i, car, 0, eye);
  assert.equal(reel.sample(0), undefined);
  for (let i = 1; i <= 400; i++) {
    car.x = i;
    reel.record(100 + i / 18, car, i, eye);
  }
  eye.setScalar(0);
  assert.equal(reel.sample(0)?.x, 41);
  assert.equal(reel.sample(20)?.x, 41);
  assert.equal(reel.sample(19.99)?.rail, 400);
  assert.equal(reel.sample(0)?.eye.y, 5);
  assert.equal(car.x, 400);
});
test("Drive-in timing and wheel motion agree at 12, 30, 60 and 120 fps", () => {
  for (const hz of [12, 30, 60, 120]) {
    const reel = new DriveReel();
    for (let i = 0; i <= 3 * hz; i++) {
      const t = i / hz;
      reel.record(t, { x: t * 10, z: 0, yaw: t < 1 ? 3.13 : -3.13 }, 2 * t, new Vector3(t * 10, 5, 9), {
        spin: -20 * t,
        wheelAngle: 0.3,
        steering: 0.6,
        speed: 10,
        braking: false,
      });
    }
    const shot = reel.sample(1)!;
    assert.ok(Math.abs(shot.x - 10) < 1e-6 && Math.abs(shot.eye.x - 10) < 1e-6);
    assert.ok(Math.abs(shot.rail - 2) < 1e-6 && Math.abs(shot.spin + 20) < 1e-6);
    assert.ok(Math.cos(shot.yaw) < -0.99);
    reel.record(3.09, { x: 300, z: 0, yaw: 0 }, 0, new Vector3());
    assert.equal(reel.sample(3.06)?.x, 300);
    reel.record(80, { x: 301, z: 0, yaw: 0 }, 0, new Vector3());
    assert.equal(reel.sample(3.12)?.x, 301);
  }
});

test("Movie mode ends on movement, exit and fast travel", () => {
  const trip = new Trip([]),
    park = new Park();
  trip.jump(3);
  for (const leave of [
    () => park.step(0.01, { ...released, gas: true }),
    () => park.interact(trip.car, trip),
    () => park.leave(trip),
    () => park.updateVenue(spawn),
  ]) {
    assert.equal(nearPlace(trip.car), 3);
    park.interact(trip.car, trip);
    assert.ok(park.status(trip.car).movie && park.dusk);
    leave();
    assert.ok(!park.movie && !park.dusk);
  }
});
test("Leaving the rehearsal room stops the backing track and restores daylight", () => {
  const park = new Park(),
    trip = new Trip([]),
    hall = { x: 224.83, z: 39.24 };
  park.interact(hall, trip, true);
  park.updateVenue(hall);
  assert.ok(park.record && park.dusk);
  park.updateVenue({ x: 388, z: 38 });
  assert.ok(!park.record && !park.dusk);
});
test("Fast travel keeps the station visible and the bay walk is clear of ride prompts", () => {
  const trip = new Trip([]);
  trip.jump(0);
  for (const offset of [0, coachSpacing]) assert.ok(distance(trainAt(trip.trainDistance - offset), places[0]) > 22);
  trip.jump(4);
  const park = new Park();
  assert.equal(nearPlace(trip.car), 4);
  assert.equal(park.status(trip.car).action, "");
});

function readPack(pack: string) {
  const file = readFileSync(`public/models/${pack}.glb`);
  assert.equal(file.toString("ascii", 0, 4), "glTF");
  assert.equal(file.readUInt32LE(8), file.length);
  return JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12)));
}

function meshFootprint(gltf: ReturnType<typeof readPack>, name: string) {
  const node = gltf.nodes.find((n: { name: string }) => n.name === name);
  assert.ok(node, name);
  // gltfpack stores quantized vertex positions under a scaled child.
  const child = gltf.nodes[node.children[0]];
  const attrs = gltf.meshes[child.mesh].primitives[0].attributes;
  assert.ok(attrs.COLOR_0 !== undefined, "Baked palette is missing");
  const pos = gltf.accessors[attrs.POSITION];
  const extent = (axis: number) => {
    const at = (v: number) => Math.abs(v * child.scale[axis] + child.translation[axis]);
    return Math.max(at(pos.min[axis]), at(pos.max[axis]));
  };
  return { w: extent(0), d: extent(2) };
}

function exportedFootprints() {
  const packs = { bay: readPack("bay"), coast: readPack("coast"), streets: readPack("streets") };
  const plots = [
    ...homes.map((h) => ({ ...h, name: homeModel(h), pack: h.district === "bay" ? packs.bay : packs.streets })),
    ...shops.map((s) => ({ ...s, name: s.model, pack: packs.coast })),
    { ...places[1], name: "Beacon", yaw: 1.122, pack: packs.coast },
    { ...places[3], name: "CinemaCrown", yaw: -Math.PI / 2, pack: packs.coast },
    ...camps.map((p, i) => ({ ...p, name: i === 0 || i === 3 ? "RidgeTent" : "BellTent", yaw: 0, pack: packs.coast })),
  ];
  return plots.map(({ pack: gltf, ...plot }) => {
    return { ...plot, ...meshFootprint(gltf, plot.name) };
  });
}

test("Each island building has its own Blender mesh with baked color", () => {
  const plots = exportedFootprints().slice(0, homes.length + shops.length + 2);
  assert.equal(new Set(plots.map((lot) => lot.name)).size, plots.length);
  for (const { name, w, d } of plots.slice(0, homes.length)) {
    assert.ok(w > 3 && w < 4.6, name + " width");
    assert.ok(d > 2 && d < 5.6, name + " depth");
  }
});

test("The pier, boats, woodland and railway have matching scenery templates", () => {
  for (const [pack, names] of Object.entries({
    coast: ["Cutter"],
    rollingstock: ["Suspended", "DrivingEnd", "ExpressCab", "ExpressCoach"],
    tomorrowland: [
      "Spaceport",
      "JetTower",
      "OrbitJets",
      "Lemon",
      "Sky",
      "Poppy",
      "Mint",
      "MoverCanopy",
      "TerminalShuttle",
      "LagoonCanopy",
      "LagoonPylon",
      "Orbiter",
      "ResearchVessel",
      "SurveySub",
    ],
    exhibits: [
      "MarketGate",
      "Tomatoes",
      "Pears",
      "Lemons",
      "Orchard",
      "Java",
      "Florist",
      "Volunteer",
      "Parcel",
      "Assembly",
      "Lock",
      "Barrier",
      "Cargo",
      "Fan",
      "Rescue",
      "Courier",
      "PilotBird",
      "Tutor",
      "Grower",
      "FloristBird",
      "Guard",
      "Chef",
      "ShopBag",
      "Pair",
      "Calendar",
      "Supper",
    ],
    grove: ["Cedar", "Spruce", "Maple", "CloudPine", "Basalt", "Ochre", "Shale"],
    bay: ["SeaBenches", "BayHouse", "Boatworks", "Ryokan"],
    pier: ["Tutorial", "SpireGate", "FilmVan", "OrbitDiner", "Palm"],
    transit: ["Books", "Bakery", "Radio", "TeaHouse", "Villa", "Studio"],
  })) {
    const data = readPack(pack);
    for (const name of names) {
      const node = data.nodes.find((n: { name: string }) => n.name === name);
      assert.ok(node, name);
      const mesh = data.meshes[data.nodes[node.children[0]].mesh];
      assert.ok(mesh.primitives[0].attributes.COLOR_0 !== undefined);
    }
  }
});

test("The market side izakaya occupies the former Provision lot and the interchange opens directly into the park", () => {
  const lot = homes.find((h) => homeModel(h) === "Station22")!;
  assert.ok(distance(atLot(lot, 0, 2.25), supperTable) < 0.001);
  assert.equal(nearPlace(atLot(lot, 0, lot.setback)), 2);
  assert.notEqual(nearPlace({ x: 394, z: 32 }), 2);
  assert.ok(townGate.x - discoveries[2].x <= 21);
  assert.ok(Math.abs(townGate.z - discoveries[2].z) < 1);
  const pier = readPack("pier");
  assert.ok(!pier.nodes.some((n: { name: string }) => n.name === "OpenJio" || n.name === "Arcade"));
});
test("The bay promenade has a clear walk from the benches to the lookout", () => {
  const walker = new Walker();
  const obstacles = [...homes, ...homes.flatMap(gardenEdges), ...bayLamps, ...baySeating, bayRail];
  for (const p of bayWalk.getSpacedPoints(300)) {
    assert.ok(walker.canMove(p.x, p.z, obstacles), "Blocked promenade at " + p.x + ", " + p.z);
  }
  assert.ok(!walker.canMove(bayRail.x, bayRail.z, obstacles));
});

test("Driving straight through the market passes all eight stalls within visiting range", () => {
  const trip = new Trip(careerSites);
  assert.deepEqual(
    careerSites.map((site) => site.model),
    ["ShopBag", "Lock", "Assembly", "Parcel", "Florist", "Java", "Orchard", "Volunteer"]
  );
  for (const { z } of careerSites) {
    for (let i = 0; i < 240 && trip.car.z > z; i++) trip.step(0.01, { ...released, gas: true });
    assert.ok(trip.car.z <= z && z - trip.car.z < 0.3);
    assert.equal(nearPlace(trip.car), 0);
  }
});
test("Stalls leave both the station road and tram clear", () => {
  const path = roads[0].getSpacedPoints(3000);
  const track = rail.getSpacedPoints(2000);
  for (const stand of careerSites) {
    // Measure to the nearest edge or corner, preserving the round swept
    // radius of the road on the approach to an angled stall.
    const { x, z, yaw, w, d } = stand;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const clearance = (p: { x: number; z: number }) => {
      const dx = p.x - x,
        dz = p.z - z;
      return Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - w), Math.max(0, Math.abs(s * dx + c * dz) - d));
    };
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        assert.ok(land(x + side * w * c + end * d * s, z - side * w * s + end * d * c), JSON.stringify(stand));
    for (const p of path) assert.ok(clearance(p) > roadHalfWidth(0), JSON.stringify(stand));
    for (const p of track) assert.ok(clearance(p) > 1.66, JSON.stringify(stand));
  }
});
test("Dismount finds an open door and does not let the driver walk through the car", () => {
  const w = new Walker();
  const car = { x: 0, z: 42, yaw: 0 };
  const solid = { ...car, w: 1.31, d: 3.16 };
  const wall = { x: -2.1, z: 42, w: 0.77, d: 3.3 };
  assert.ok(w.dismount(car, []));
  assert.ok(w.x < 0);
  assert.ok(w.dismount(car, [wall]));
  assert.ok(w.x > 0);
  for (let j = 0; j < 100; j++) w.step(0.01, { ...released, left: true }, [solid]);
  assert.ok(w.x >= 1.51);
  const last = { x: w.x, z: w.z };
  assert.ok(!w.dismount(car, [{ x: 0, z: 42, w: 5, d: 5 }]));
  assert.deepEqual({ x: w.x, z: w.z }, last);
});
test("A full lap visits all 278 georeferenced points in 16 minutes", () => {
  assert.equal(guideway.points.length, 278);
  assert.equal(guideway.ways.length, 24);
  assert.ok(moverLength > 1427 && moverLength < 1430);
  guideway.points.forEach(([lon, lat], i) => {
    const p = mover.getPointAt(chainage(i) / moverLength);
    assert.ok(
      Math.hypot(
        (lon + 117.91718277994792) * 92587.596 - (p.x - 476),
        (33.81209634888438 - lat) * 110918.998 - (p.z - 36)
      ) < 0.001
    );
  });
  assert.equal(moverDuration, 960);
  const park = new Park();
  park.interact(parkStops[0], new Trip([]));
  for (let s = 0; s < 960; s++) {
    assert.ok(park.aboard);
    park.step(0.09, released, 1);
    assert.ok(park.speed <= 7 * 0.44704);
  }
  assert.ok(!park.aboard);
});
test("Successive four-car trains maintain clearance through every drive zone", () => {
  assert.equal(moverTrains, 62);
  assert.equal(driveTires, 517);
  for (let d = 0; d < moverLength; d += 0.1) {
    const span = (moverDistance(d, 7) - moverDistance(d, 0) + moverLength) % moverLength;
    assert.ok(span >= moverPitch - 1e-7);
  }
});
const timeAt = (d: number) => {
  let lo = 0,
    hi = moverDuration;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    if (moverDistance(mid * rides[0].speed, 0) < d) lo = mid;
    else hi = mid;
  }
  return hi;
};
test("The 1990 Star Tours pass reveals the shuttle twice, then the arcade", () => {
  const entry = timeAt(terminal.entry);
  const [first, second, arcade] = terminal.windows;
  for (const [[a, b], start, duration] of [
    [first, 10, 13],
    [second, 26, 6],
    [arcade, 67, 11],
  ] as const) {
    assert.ok(Math.abs(timeAt(a) - entry - start) < 1.2);
    assert.ok(Math.abs(timeAt(b) - timeAt(a) - duration) < 1);
    const mid = (a + b) / 2;
    assert.equal(inTerminal(mid), 1);
    const view = seatView(mid, 0, -0.129);
    assert.ok(view.heading > 1 && view.pitch < -0.15 && view.lean > 0.95);
  }
  assert.ok(second[0] - first[1] > 3 && second[1] < arcade[0]);
  assert.equal(inTerminal(terminal.exit + 2), 0);
});
test("The Star Tours marquee stays centred as the car passes the queue", () => {
  for (let d = 86; d <= 103; d += 0.5) {
    const u = d / moverLength;
    const p = mover.getPointAt(u),
      dir = mover.getTangentAt(u);
    const x = 396.77 - p.x,
      z = 43.1 - p.z;
    const angle = Math.atan2(dir.z * x - dir.x * z, dir.x * x + dir.z * z);
    assert.ok(Math.abs(seatView(d, 0, 0).heading - angle) < 0.15);
  }
});
test("PeopleMover camera follows manual steering through both terminal windows", () => {
  for (let d = 30; d < 270; d += 0.5) {
    let prior = -Infinity;
    for (let turn = -3; turn <= 3; turn += 0.05) {
      const { heading, lean } = seatView(d, turn, -0.129);
      assert.ok(heading > prior);
      assert.ok(lean >= 0 && lean <= 1);
      prior = heading;
    }
  }
  for (const d of [150, 155, 161, 171]) {
    const u = d / moverLength;
    const p = mover.getPointAt(u),
      dir = mover.getTangentAt(u);
    const yaw = seatView(d, 0, -0.129).heading;
    const relative = Math.atan2(
      dir.z * (402.6 - p.x) - dir.x * (60.2 - p.z),
      dir.x * (402.6 - p.x) + dir.z * (60.2 - p.z)
    );
    assert.ok(Math.abs(relative - yaw) < 0.3);
  }
});
test("The arcade, mountain, bridge and return gallery follow the filmed sequence", () => {
  const span = (a: number, b: number) => timeAt(b) - timeAt(a);
  for (const [from, to, seconds] of [
    [terminal.windows[2][1], rooms.glass, 59],
    [rooms.glass, rooms.balcony, 26],
    [tour.tunnel, tour.daylight, 68],
    [rooms.pictures, rooms.exit, 60],
  ]) {
    assert.ok(Math.abs(span(from, to) - seconds) < 3, from + " to " + to + " took " + span(from, to));
  }
  for (let d = terminal.windows[2][1]; d < rooms.glass - 5; d += 0.25) assert.ok(rideShade(d) > 0.96);
  for (const d of [425, 458, 490, 655, 900, 1050, 1170, 1300, 1400]) assert.equal(rideShade(d), 0);
  for (const d of [310, 550, 575, 1217, 1240, 1272]) assert.equal(rideShade(d), 1);
  let last = 0;
  for (let i = 1; i < 9600; i++) {
    const d = moverDistance((i * rides[0].speed) / 10, 0);
    assert.ok(d > last && (d - last) * 10 < 3.14);
    last = d;
  }
});
test("A passenger can look both ways throughout the guided sections", () => {
  for (let d = 0; d < moverLength; d += 0.33) {
    const neutral = seatView(d, 0, -0.129);
    assert.ok(Math.abs(neutral.lean) <= 1);
    for (const s of [-1, 1]) {
      const moved = seatView(d, s * 0.36, -0.129);
      assert.ok(s * (moved.heading - neutral.heading) > 0);
      assert.ok(s * seatView(d, s * 2, -0.129).heading > 1.9);
    }
  }
  for (const d of [619, 783, 1217, 1248, 1265, 1365]) assert.ok(seatView(d, 0, 0).heading > 0.85);
  for (const d of [910, 954, 1003, 1132]) assert.ok(seatView(d, 0, 0).heading < -0.93);
});
test("Skyway cabins clear both operating railways and one another", () => {
  const line = skyLine.getSpacedPoints(1300);
  const trains = monorail
    .getSpacedPoints(5800)
    .concat(mover.getSpacedPoints(3200))
    .filter((p) => p.x >= 408 && p.x <= 556 && p.z >= -86 && p.z <= 22);
  for (const p of line) {
    for (const v of trains) {
      if (p.y < v.y - 0.99 || p.y - 3 > v.y + 3.29) continue;
      assert.ok((p.x - v.x) ** 2 + (p.z - v.z) ** 2 > 2.69 ** 2, JSON.stringify([p, v]));
    }
  }
  for (let j = 0; j < 170; j++) {
    const cars = Array.from({ length: 14 }, (_, i) => skyLine.getPointAt((i + j / 170) / 14));
    cars.forEach((p, k) => cars.slice(k + 1).forEach((q) => assert.ok(p.distanceTo(q) > 2.92)));
  }
});
test("The Anaheim tour visits the galleries in order and returns on the north track", () => {
  const at = (d: number) => mover.getPointAt(d / moverLength);
  const stops = Object.values(tour);
  assert.ok(stops.every((d, i) => i === 0 || d > stops[i - 1]));
  for (let d = 43; d < 107; d += 0.25) {
    const outbound = at(d),
      inbound = at(moverLength - d);
    assert.ok(Math.abs(outbound.x - inbound.x) < 1);
    assert.ok(outbound.z - inbound.z > 1.7 && outbound.z - inbound.z < 2.6);
  }
  assert.ok(at(tour.shop).z > 69 && at(tour.shop).z < 72);
  assert.ok(distance(at((tour.mountain + tour.exit) / 2), mountainCenter) < 33);
  assert.ok(at(tour.tunnel).x > 525 && at(tour.daylight).z < 20);
  assert.ok(at(tour.woods).z < -184);
  assert.ok(at(tour.lagoon).z < -32 && at(tour.circle + 20).z < -16);
  assert.ok(distance(at(0), loading) > 11.5 && distance(at(0), loading) < 12);
  assert.ok(mover.getTangentAt(0).z > 0.97);
  const route = mover.getSpacedPoints(1500);
  for (let i = 0; i < route.length; i++) {
    const p = route[i];
    assert.ok(Math.abs(mover.getTangentAt(i / 1500).y) < 0.19);
    for (let j = i + 15; j < Math.min(route.length, i + 1486); j++) assert.ok(distance(p, route[j]) > 1.54);
  }
});
test("The two Harbor Boulevard beams separate before they cross", () => {
  const beam = monorail.getSpacedPoints(3600);
  for (let i = 0; i < beam.length; i++) {
    const p = beam[i];
    if (p.x < 580) continue;
    for (let j = i + 24; j < beam.length; j++)
      assert.ok(p.distanceTo(beam[j]) > 3.1, "Beams overlap at " + p.toArray());
  }
});
test("The sightseeing loop leaves vertical clearance at monorail crossings", () => {
  const beam = rides[2].path.getSpacedPoints(2100);
  for (const p of rides[0].path.getSpacedPoints(950)) {
    for (const q of beam) if (distance(p, q) < 2.55) assert.ok(Math.abs(p.y - q.y) > 3.25);
  }
});

test("Both bogies stay on the rail and the carriage nose points in the direction of travel", () => {
  for (let d = -coachSpacing; d < railLength + 1; d += 0.25) {
    const p = trainAt(d);
    for (const s of [-1, 1]) {
      const truck = rail.getPointAt(((d + s * 3.35) / railLength + 1) % 1);
      const dx = truck.x - p.x,
        dz = truck.z - p.z;
      assert.ok(Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) < 0.001);
      assert.ok(-s * (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) > 3);
    }
  }
});

test("The convertible cannot put its bumper through a carriage from either side", () => {
  for (const side of [-1, 1]) {
    const trip = new Trip([]);
    const car = trip.coaches[0];
    trip.car = { x: car.x + side * 5, z: car.z, yaw: (-side * Math.PI) / 2 };
    trip.speed = 16;
    for (let i = 0; i < 30; i++) {
      trip.step(0.01, { ...released, gas: true });
      assert.ok(!trip.coaches.some((c) => carOverlaps(trip.car, c)));
    }
    assert.ok(Math.abs(trip.car.x - car.x) > 4.5);
    const x = trip.car.x;
    for (let i = 0; i < 60; i++) trip.step(0.01, { ...released, brake: true });
    assert.ok((trip.car.x - x) * side > 1);
  }
});

test("A slow frame cannot tunnel through the tram or twist the stopped car", () => {
  const trip = new Trip([]);
  const coach = trip.coaches[0];
  trip.car = { x: coach.x - 7, z: coach.z, yaw: Math.PI / 2 };
  trip.speed = 18;
  trip.step(1, { ...released, gas: true });
  assert.ok(trip.car.x < coach.x - 4.8);
  const stopped = { ...trip.car };
  trip.step(0.4, { ...released, gas: true, right: true });
  assert.ok(distance(stopped, trip.car) < 0.08);
  assert.ok(Math.abs(stopped.yaw - trip.car.yaw) < 0.015);
  trip.step(0.75, { ...released, brake: true });
  assert.ok(trip.car.x < stopped.x - 1);
});
test("The gangway blocks pedestrians, and the chase camera sees over a passing train", () => {
  const trip = new Trip([]),
    walker = new Walker();
  trip.departed = true;
  let largest = 0;
  for (let i = 0; i < 1500; i++) {
    trip.moveTrain(0.05);
    const [a, b] = trip.coaches;
    largest = Math.max(largest, Math.abs(Math.asin(Math.sin(a.yaw - b.yaw))));
    assert.ok(!walker.canMove(trip.connector.x, trip.connector.z, trip.trainObstacles));
    const dx = Math.cos(a.yaw),
      dz = -Math.sin(a.yaw);
    const focus = new Vector3(a.x + 5 * dx, a.y + 1, a.z + 5 * dz),
      eye = new Vector3(a.x - 5 * dx, a.y + 4, a.z - 5 * dz);
    assert.ok(trainLift(eye, focus, trip.coaches) > 4);
  }
  assert.ok(trip.trainDistance > railLength);
  assert.ok(largest < Math.PI / 5);
});
test("Steering follows the same arc in reverse and never crabs along a wall", () => {
  const trip = new Trip([{ x: 4, z: 48, w: 0.1, d: 26 }]);
  trip.car = { x: 0, z: 57, yaw: 0.5 };
  trip.step(1.4, { ...released, gas: true });
  const stopped = { ...trip.car };
  assert.ok(stopped.x < 1.4);
  trip.step(1, { ...released, gas: true });
  assert.deepEqual(trip.car, stopped);
  const drive = new Trip([]);
  drive.car = { x: 53, z: 81, yaw: 0 };
  drive.steering = 1;
  drive.step(0.8, { ...released, gas: true, right: true });
  const angle = drive.car.yaw;
  assert.ok(angle > 0.24 && angle < 0.57);
  drive.speed = 0;
  drive.step(0.8, { ...released, brake: true, right: true });
  assert.ok(Math.abs(drive.car.yaw) < 0.06);
});
test("Cars cannot cross either side of a moving coach anywhere on the loop", () => {
  const trip = new Trip([]);
  trip.departed = true;
  for (let i = 0; i < 200; i++) {
    trip.car = { ...spawn };
    trip.moveTrain(1.45);
    const coach = trip.coaches[i % 2],
      side = i % 4 < 2 ? 1 : -1;
    const x = coach.x,
      z = coach.z,
      yaw = coach.yaw;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    trip.car = { x: x + side * 6 * c, z: z - side * 6 * s, yaw: -yaw - (side * Math.PI) / 2 };
    trip.speed = 18;
    trip.step(0.28, { ...released, gas: true });
    assert.ok(!trip.trainObstacles.some((o) => carOverlaps(trip.car, o)));
    assert.ok(side * ((trip.car.x - x) * c - (trip.car.z - z) * s) > 4.45);
  }
  assert.ok(trip.trainDistance > railLength);
});

test("The tram yields to parked cars and pedestrians, then clears the crossing", () => {
  for (const walking of [true, false]) {
    const trip = new Trip([]);
    const { x, z } = trainAt(21);
    const walker = new Walker();
    walker.coast({ x, z }, 0);
    trip.departed = true;
    if (!walking) trip.car = { x, z, yaw: 0.87 };
    for (let i = 0; i < 750; i++) {
      trip.moveTrain(0.01, walking ? walker : undefined);
      assert.ok(!trip.coaches.some((c) => carOverlaps(trip.car, c)));
      if (walking) assert.ok(walker.canMove(x, z, trip.coaches));
    }
    assert.ok(trip.trainDistance > 7 && trip.trainDistance < 16);
    const coach = trip.coaches[0];
    assert.ok(!walker.canMove(coach.x, coach.z, trip.coaches));
    trip.car = { ...spawn };
    for (let i = 0; i < 700; i++) trip.moveTrain(0.01);
    assert.ok(trip.trainDistance > 40);
    assert.ok(!trip.coaches.some((c) => insideObstacle(x, z, c, 0.25)));
  }
});

test("The visible ramp surface follows the walk from the pier to the landing", () => {
  const { x, y, z, length, thickness, slope } = rampSlab;
  for (let i = 0; i <= 30; i++) {
    const top = new Vector3(0, thickness / 2, length * (i / 30 - 0.5))
      .applyAxisAngle(new Vector3(1, 0, 0), slope)
      .add(new Vector3(x, y, z));
    assert.ok(Math.abs(top.z - (47 + i)) < 1e-6);
    assert.ok(Math.abs(top.y - height(x, 47 + i)) < 1e-6);
  }
});

test("The two platforms and the pier ramp meet the same walkable deck", () => {
  const station = pose(stations[0].at);
  const downtown = platformPoint(0, 4.31, 3.62);
  assert.ok(Math.abs(station.y + 0.216 - deckHeight) < 0.001);
  assert.ok(Math.abs(downtown.y - deckHeight) < 0.001);
  assert.ok(onConcourse(station.x - 3.5, station.z + 24.3));
  assert.ok(onConcourse(downtown.x, downtown.z));
  for (let x = 317; x < downtown.x; x += 0.1) assert.ok(onConcourse(x, 28));
  for (let z = 25; z < 47; z += 0.1) assert.ok(onConcourse(317, z));
  assert.equal(height(317, 47), deckHeight);
  assert.equal(height(317, 42), 0);
  const walker = new Walker();
  walker.coast({ x: 317, z: 78 }, 0);
  for (let i = 0; i < 660; i++) walker.step(0.01, { ...released, gas: true }, []);
  assert.equal(walker.concourse, true);
  walker.yaw = Math.PI;
  for (let i = 0; i < 660; i++) walker.step(0.01, { ...released, gas: true }, []);
  assert.equal(walker.concourse, false);
  assert.ok(walker.z > 77);
});

test("Switching away from a moving monorail lets it complete its leg", () => {
  for (const direction of [-1, 1]) {
    for (let index = 0; index < stations.length; index++) {
      if (!stations[index + direction]) continue;
      const s = new Service();
      s.jump(index, direction);
      s.door();
      advance(s, 3);
      s.change(4);
      advance(s, 5);
      for (let i = 0; i < 24000 && !s.opening; i++) s.unattended(0.01);
      assert.ok(s.aligned && s.opening && s.index === index + direction, JSON.stringify(s));
    }
  }
  const park = new Park(),
    trip = new Trip([]);
  park.interact(discoveries[2], trip);
  park.interact(discoveries[2], trip);
  for (let i = 0; i < 100; i++) park.step(0.01, released);
  park.setHandle(4);
  for (let i = 0; i < 450; i++) park.step(0.01, released);
  const progress = park.travel;
  park.leave(trip);
  assert.equal(park.expressDistance, progress);
  assert.ok(progress > 0);
  for (let i = 0; i < 14000 && park.inService; i++) park.step(0.01, released);
  assert.ok(!park.inService);
  assert.equal(park.parkedDock, secondStation);
});

import { lagoonCenter, lagoonView, lagoonDock, passage } from "../components/island/lagoon";
test("Lagoon boats dwell at the dock without overlapping on approach", () => {
  assert.equal(passage(3.9, 0).angle, 0);
  assert.equal(passage(4, 0).speed, 0);
  for (let t = 0; t < 48; t += 0.05) {
    for (let i = 0; i < 3; i++) {
      const a = passage(t, i).angle,
        b = passage(t, (i + 1) % 3).angle;
      assert.ok(14.84 * Math.abs(Math.sin((a - b) / 2)) > 9.5);
    }
  }
});

import { Demos } from "../components/island/demos";

test("Static market displays and supper have no tasks and the fan runs only when switched on", () => {
  const demo = new Demos();
  for (const model of ["Orchard", "Florist", "Volunteer", "Java", "Supper"])
    assert.deepEqual(demo.status(model).buttons, []);
  assert.equal(demo.spinning, false);
  demo.act("Assembly", 0);
  assert.equal(demo.spinning, true);
  demo.act("Assembly", 0);
  assert.equal(demo.spinning, false);
});

test("A live order travels between two stalls exactly once", () => {
  const demo = new Demos();
  assert.equal(demo.act("Parcel", 0), "ShopBag");
  demo.act("ShopBag", 0);
  assert.ok(demo.live && !demo.packed);
  demo.act("ShopBag", 1);
  assert.equal(demo.product, "Salmon");
  assert.equal(demo.act("ShopBag", 0), "Parcel");
  assert.ok(demo.packed);
  assert.equal(demo.deliveredFish, "");
  demo.act("Parcel", 0);
  assert.ok(!demo.packed);
  assert.equal(demo.deliveredFish, "Salmon");
  assert.equal(demo.act("Parcel", 0), "ShopBag");
  demo.act("ShopBag", 0);
  demo.act("ShopBag", 0);
  assert.equal(demo.deliveredFish, "Salmon");
  demo.act("Parcel", 0);
  assert.equal(demo.deliveredFish, "Tuna");
  demo.act("Lock", 0);
  assert.ok(demo.unlocked);
  demo.act("Lock", 0);
  assert.ok(!demo.unlocked);
});
test("The desk counts calendar days and keeps editor input local", () => {
  const now = new Date(2028, 1, 28, 23, 59);
  const demo = new Demos(now);
  assert.equal(demo.days(now), 100);
  demo.act("Calendar", "2028-03-01");
  assert.equal(demo.days(now), 2);
  demo.act("Calendar", "");
  assert.equal(demo.days(now), 2);
  demo.act("Pair", "let w = 2");
  assert.equal(demo.status("Pair").value, "let w = 2");
  demo.act("Pair", 0);
  assert.equal(demo.code, "");
});

import { district, explore } from "../components/island/discovery";
import { clearArm, driveFov, driveCeiling, interchangeBoards, townGate } from "../components/island/clearance";

test("The map learns the two lines separately and keeps past discoveries", () => {
  assert.equal(explore(0, spawn), 0);
  assert.equal(explore(0, { x: 475, z: 23, train: {} }), district.station);
  const bridge = explore(0, { x: 167, z: 42 });
  const station = explore(bridge, { x: 331, z: 35 });
  const dinner = explore(station, { x: 22, z: 6 });
  assert.equal(dinner, district.pier | district.station | district.openJio);
  assert.equal(explore(dinner, { x: townGate.x - 1, z: 36 }), dinner);
  const all = explore(dinner, { x: townGate.x + 1, z: 36 });
  assert.equal(explore(all, spawn), dinner | district.park);
  for (const p of parkStops) assert.ok(explore(0, p) & district.park);
});
test("The lens clears the station deck and arch going either way, including at full zoom", () => {
  for (const dir of [-1, 1])
    for (const x of [317, 331, 335, townGate.x]) {
      for (const span of [6, 11, 20])
        for (let offset = 0; offset <= span; offset += 0.25) {
          const eye = { x: x + offset * dir, z: 36, y: 14 };
          assert.ok(driveCeiling(eye, { x: eye.x - dir * span, z: 36 }) < 3.63);
        }
    }
  assert.equal(driveCeiling({ x: 50, y: 7, z: 0 }, spawn), 7);
});
test("Both faces of each interchange sign clear the Shōnan and park trains", () => {
  const paths = [Array.from({ length: 801 }, (_, i) => pose(i / 10)), rides[2].path.getSpacedPoints(10000)];
  for (const { x, z, width } of interchangeBoards) {
    for (const path of paths)
      for (const p of path) {
        const gap = Math.hypot(Math.max(0, Math.abs(p.x - x) - width / 2), Math.max(0, Math.abs(p.z - z) - 0.08));
        assert.ok(gap > 1.64, "Station sign at " + x + " intrudes into railway");
      }
  }
});
test("The Shōnan red set is marshalled from Ōfuna and fits its 40.25 m nominal length", () => {
  const pack = readPack("rollingstock");
  const body = meshFootprint(pack, "Suspended");
  assert.deepEqual(redLine.cars, ["5601", "5201", "5602"]);
  // Check the exported aluminium shell including trim, separately from projecting cab fittings.
  assert.ok(Math.abs(body.d * 2 - 12.75) < 0.01);
  assert.ok(Math.abs(body.w * 2 - 2.65) < 0.08);
  assert.ok(Math.abs(body.d * 2 + (redLine.cars.length - 1) * span - 40.25) < 0.01);
  assert.equal(redLine.maxSpeed, 75);
  assert.equal(redLine.bogieSpacing, 7.65);
  assert.ok(pose(stations[0].at + span).z < pose(stations[0].at - span).z);
});

async function decodedMesh(pack: string, name: string) {
  const { MeshoptDecoder } = require("three/examples/jsm/libs/meshopt_decoder.module.js");
  await MeshoptDecoder.ready;
  const data = readPack(pack);
  const raw = readFileSync(`public/models/${pack}.glb`);
  const start = 28 + raw.readUInt32LE(12);
  const node = data.nodes.find((n: { name: string }) => n.name === name);
  const child = data.nodes[node.children[0]];
  const primitive = data.meshes[child.mesh].primitives[0];
  function unpack(id: number) {
    const attr = data.accessors[id];
    assert.equal(attr.componentType, 5123);
    const { byteStride, count, byteOffset, byteLength, mode } =
      data.bufferViews[attr.bufferView].extensions.EXT_meshopt_compression;
    const buffer = Buffer.alloc(byteStride * count);
    MeshoptDecoder.decodeGltfBuffer(
      buffer,
      count,
      byteStride,
      raw.subarray(start + byteOffset, start + byteOffset + byteLength),
      mode
    );
    return {
      count: attr.count,
      at: (i: number, axis = 0) => buffer.readUInt16LE((attr.byteOffset ?? 0) + i * byteStride + axis * 2),
    };
  }
  const vertices = unpack(primitive.attributes.POSITION),
    indices = unpack(primitive.indices);
  return { vertices, indices, child };
}

test("The exported mountain has a through passage for the Skyway", async () => {
  const { child, vertices, indices } = await decodedMesh("tomorrowland", "AlpinePeak");
  const world = Array.from({ length: vertices.count }, (_, i) => {
    const [x, y, z] = [0, 1, 2].map((k) => vertices.at(i, k) * child.scale[k] + child.translation[k]);
    return new Vector3(x + summit.x, y, z + summit.z);
  });
  const boxes = skyLine
    .getSpacedPoints(2000)
    .filter((p) => distance(p, summit) < 25)
    .map((p) => new Box3().setFromCenterAndSize(p.clone().add(new Vector3(0, -1.5, 0)), new Vector3(2.55, 3.1, 2.55)));
  assert.ok(boxes.length > 280 && Math.max(...world.map((p) => p.y)) > 43);
  for (let i = 0; i < indices.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => world[indices.at(i + j)]);
    if (Math.max(a.y, b.y, c.y) < 16 || Math.min(a.y, b.y, c.y) > 22) continue;
    const bounds = new Box3().setFromPoints([a, b, c]),
      tri = new Triangle(a, b, c);
    const hit = boxes.find((box) => box.intersectsBox(bounds) && box.intersectsTriangle(tri));
    if (hit) assert.fail("Cabin intersects the rock at " + hit.getCenter(new Vector3()).toArray());
  }
});
test("The PeopleMover car body and roof fit through the exported portals", async () => {
  const samples = mover.getSpacedPoints(Math.ceil(moverLength / 0.22));
  for (const [name, x, z, sx, sz] of [
    ["Spaceport", mountainCenter.x, mountainCenter.z, 2.24, 2.24],
    ["StarTerminal", 424, 81, 1, 1],
    ["CircleVision", 424, -1.5, 72 / 29.5, 53 / 13.8],
    ["JetTower", loading.x, loading.z, 2.36, 2.36],
    ["LagoonPylon", 514, -18, 0.89, 1],
  ] as const) {
    const { child, vertices, indices } = await decodedMesh("tomorrowland", name);
    const world = Array.from({ length: vertices.count }, (_, i) => {
      const [a, h, b] = [0, 1, 2].map((k) => vertices.at(i, k) * child.scale[k] + child.translation[k]);
      return new Vector3(x + sx * a, h * (name === "LagoonPylon" ? 0.795 : 1), z + sz * b);
    });
    // Include the lifted edge of the hinged roof while boarding.
    const top = name === "JetTower" ? 2.51 : 2.19;
    const size = new Vector3(2.08, top - 0.21, 2.08);
    const boxes = samples
      .filter((p) => Math.abs(p.x - x) < 43 && Math.abs(p.z - z) < 43)
      .map((p) => new Box3().setFromCenterAndSize(new Vector3(p.x, p.y + 0.21 + size.y / 2, p.z), size));
    for (let i = 0; i < indices.count; i += 3) {
      const a = world[indices.at(i)],
        b = world[indices.at(i + 1)],
        c = world[indices.at(i + 2)];
      if (Math.max(a.y, b.y, c.y) < 4.6 || Math.min(a.y, b.y, c.y) > 8.85) continue;
      const face = new Triangle(a, b, c);
      const bounds = new Box3().setFromPoints([a, b, c]);
      const hit = boxes.find((box) => box.intersectsBox(bounds) && box.intersectsTriangle(face));
      if (hit) assert.fail(name + " overlaps the car at " + hit.getCenter(new Vector3()).toArray());
    }
  }
});

test("The exported gateway leaves space under the guideway and beside every passing coach", async () => {
  // Decode the shipped geometry. The decorative spire rises above the
  // track off to one side, so a single bounding box would be misleading.
  const { vertices, indices, child } = await decodedMesh("pier", "SpireGate");
  const track = rides[2].path
    .getSpacedPoints(35000)
    .filter((p) => Math.abs(p.x - townGate.x) < 5 && Math.abs(p.z - townGate.z) < 32);
  assert.ok(track.length > 80);
  let top = -Infinity;
  const points = Array.from({ length: vertices.count }, (_, i) => {
    const [u, y, v] = [0, 1, 2].map((axis) => vertices.at(i, axis) * child.scale[axis] + child.translation[axis]);
    return { x: townGate.x - v, z: townGate.z + u, y };
  });
  for (let i = 0; i < indices.count; i += 3) {
    const tri = [0, 1, 2].map((k) => points[indices.at(i + k)]);
    const low = Math.min(...tri.map((p) => p.z)),
      high = Math.max(...tri.map((p) => p.z));
    const y = Math.max(...tri.map((p) => p.y));
    if (low <= townGate.z && high >= townGate.z) top = Math.max(top, y);
    if (y < 4) continue;
    const west = Math.min(...tri.map((p) => p.x)),
      east = Math.max(...tri.map((p) => p.x));
    for (const p of track) {
      // Includes cab overhang on the curve and 0.6 m below the beam.
      const gap = Math.hypot(Math.max(0, west - p.x, p.x - east), Math.max(0, low - p.z, p.z - high));
      if (gap < 1.76) assert.ok(y < p.y - 1.47, "Obstruction at " + [west, y, low]);
    }
  }
  assert.ok(top > townGate.y + 0.8 && top < 6.53);
});

import { blueHour, dayLength } from "../components/island/evening";
test("Evening falls gradually, peaks for the show and wraps to daylight", () => {
  assert.equal(blueHour(0), 0);
  for (let t = 0; t < dayLength; t++) {
    const value = blueHour(t);
    assert.ok(Math.abs(value - blueHour(t + 1)) < 0.023);
    assert.equal(value, blueHour(t + dayLength));
    if (t >= 230 && t <= 271) assert.equal(value, 1);
  }
});
test("The park entrance has a passing express, but never takes an occupied train", () => {
  const p = new Park(),
    trip = new Trip([]),
    street = { x: 362, z: 32 };
  p.updateVenue(discoveries[2]);
  assert.ok(!p.inService);
  p.updateVenue(street);
  assert.ok(p.inService);
  let gateway = false;
  for (let i = 0; i < 18000 && p.inService; i++) {
    p.step(0.01, released);
    if (p.expressDistance > 138 && p.expressDistance < 140) gateway = true;
  }
  assert.ok(gateway && !p.inService && p.parkedDock === secondStation);
  p.interact(discoveries[6], trip, true);
  for (let i = 0; i < 3000; i++) {
    p.updateVenue(street);
    p.step(0.01, released);
  }
  assert.ok(!p.inService && p.platform);
});

test("Entering the departure platform mid-service never teleports the express", () => {
  const p = new Park(),
    trip = new Trip([]);
  p.updateVenue({ x: 362, z: 36 });
  for (let i = 0; i < 740; i++) p.step(0.01, released);
  const prior = p.expressDistance;
  p.interact(discoveries[2], trip);
  assert.ok(p.platform && !p.aboard);
  assert.equal(p.expressDistance, prior);
  assert.equal(p.status(discoveries[2]).action, "");
  const length = rides[2].path.getLength();
  for (let i = 0; i < 20000 && p.inService; i++) {
    const before = p.expressDistance;
    p.step(0.01, released);
    assert.ok((p.expressDistance - before + length) % length < 0.204);
  }
  assert.equal(p.parkedDock, 0);
  assert.equal(p.status(discoveries[2]).action, "Take controls");
});

test("The PeopleMover opens each car only at the platform", () => {
  for (const d of [-2, 0, 2, moverLength - 1]) assert.equal(moverDoor(d), 1);
  for (const d of [15, 19, 89, moverLength - 16]) assert.equal(moverDoor(d), 0);
  assert.ok(moverDoor(13) > 0 && moverDoor(13) < 1 && moverDoor(3 * moverPitch) === 1);
});
test("The map records individual stops without spoiling the next one", () => {
  const gate = explore(0, { x: townGate.x + 3, z: 36 });
  assert.equal(gate, district.pier | district.park);
  const mountain = explore(gate, parkStops[1]);
  assert.equal(mountain, gate | district.mountain);
  assert.equal(explore(mountain, { ...parkStops[0], park: { onboard: true } }), mountain);
  const platform = explore(mountain, parkStops[0]);
  assert.equal(platform, mountain | district.mover);
  assert.equal(explore(platform, spawn), platform);
  assert.equal(explore(0, { x: 228, z: 42 }), district.pier | district.studio | district.van);
});

import { Tape, houseBeat } from "../components/island/tape";
import { bearing, engineTone } from "../components/island/roadSound";
import { Companion } from "../components/island/companion";

test("A take loops across both bars, layers hits, and never doubles a live tap", () => {
  const t = new Tape();
  t.hit("kick", 0);
  assert.equal(t.saved, false);
  t.recording = true;
  t.hit("kick", 0.21);
  t.hit("hat", 0.23);
  assert.equal(t.read(0.25), 0);
  t.hit("snare", 3.76);
  assert.equal(t.read(4.25), 5);
  assert.equal(t.read(4.31), 0);
  const loaded = new Tape();
  loaded.load(t.notes);
  assert.equal(loaded.radio, false);
  assert.equal(loaded.read(7.76), 2);
  assert.equal(loaded.read(8.25), 5);
  loaded.clear();
  loaded.load("0000invalid");
  assert.equal(loaded.read(12.25), 0);
  assert.equal(loaded.saved, false);
});

test("Fetch works beside the parked car, bounces and comes back to a moving player", () => {
  const w = new Walker();
  assert.ok(w.dismount(spawn, []));
  const dog = new Companion(),
    car = { ...spawn, yaw: -spawn.yaw, w: 1.435, d: 3.19 };
  dog.prepare(w, [car]);
  assert.ok(dog.throwBall(w));
  assert.ok(!dog.throwBall(w));
  let carried = false,
    returns = 0;
  for (let i = 0; i < 500; i++) {
    if (i > 44 && i < 150) w.z -= 0.016;
    dog.prepare(w, [car]);
    dog.step(0.01, w);
    assert.ok(dog.pos && !insideObstacle(dog.pos.x, dog.pos.z, car, 0.28));
    if (dog.ball) assert.ok(land(dog.ball.x, dog.ball.z) && dog.ball.lift >= 0.122);
    carried ||= dog.carrying;
    if (dog.delivered) returns++;
  }
  assert.ok(carried && returns === 1);
  assert.ok(!dog.ball && dog.pos && distance(dog.pos, w) < 1.5);
  dog.reset();
  assert.equal(dog.pos, undefined);
});

test("A wall or the edge of the bay blocks a throw, and a moving obstruction stops pursuit", () => {
  const dog = new Companion(),
    p = { x: 0, z: 65, yaw: 0 },
    wall = { x: 0, z: 62, w: 3, d: 0.19 };
  dog.prepare({ ...bayRail, z: 101, yaw: Math.PI }, [bayRail]);
  assert.ok(!dog.throwBall({ ...bayRail, z: 101, yaw: Math.PI }));
  dog.prepare(p, [wall]);
  assert.ok(!dog.throwBall(p));
  dog.prepare(p, []);
  assert.ok(dog.throwBall(p));
  dog.prepare(p, [wall]);
  dog.step(0.016, p);
  assert.ok(!dog.chasing && !dog.ball);
});

test("A dog beside a crossing holds the tram until it is clear", () => {
  const trip = new Trip([]);
  trip.departed = true;
  const p = trainAt(16);
  for (let i = 0; i < 650; i++) trip.moveTrain(0.01, undefined, p);
  assert.ok(trip.trainDistance < 16 && trip.trainDistance > 1);
  for (const o of trip.trainObstacles) assert.ok(!insideObstacle(p.x, p.z, o, 0.49));
  for (let i = 0; i < 600; i++) trip.moveTrain(0.01);
  assert.ok(trip.trainDistance > 16);
});

test("The road from the market meets the bridge and clears both moorings", () => {
  const exit = roads[4];
  assert.ok(distance(exit.getPointAt(0), roads[0].getPointAt(0)) < 0.01);
  assert.ok(distance(exit.getPointAt(1), pierRoad.getPointAt(0)) < 0.01);
  assert.ok(exit.getTangentAt(1).dot(pierRoad.getTangentAt(0)) > 0.99);
  for (const x of [169, 195, 252, 279, 301]) {
    assert.equal(land(x, 51), true);
    assert.equal(land(x, 54), false);
  }
  for (const x of [202, 228, 238, 308, 317]) assert.equal(land(x, 73), true);
  const trip = new Trip([]);
  trip.car = { x: 96, z: 42, yaw: Math.PI / 2 };
  let elapsed = 0;
  while (trip.car.x < 270 && elapsed < 15) {
    trip.step(1 / 60, { ...released, gas: true });
    elapsed += 1 / 60;
  }
  assert.ok(elapsed < 9);
  assert.ok(trip.speed > 20 && trip.speed < 30);
  trip.step(2, { ...released, brake: true });
  assert.ok(trip.speed <= 0);
});

test("The textured Blender exports retain both grain and finish UVs on every mesh", () => {
  for (const pack of ["tomorrowland", "pier", "rollingstock", "bay", "streets"]) {
    const { meshes, accessors } = readPack(pack);
    for (const mesh of meshes)
      for (const { attributes } of mesh.primitives) {
        for (const key of ["TEXCOORD_0", "TEXCOORD_1"]) {
          const uv = accessors[attributes[key]];
          assert.equal(uv?.type, "VEC2", pack + " " + key);
          assert.equal(uv.count, accessors[attributes.POSITION].count);
        }
      }
  }
});
test("The chase camera passes below the market flags and PeopleMover guideway", () => {
  for (const [x, z, limit] of [
    [0, 59.65, 3.5],
    [parkStops[0].x, 36, 3],
  ]) {
    for (const direction of [-1, 1])
      assert.ok(driveCeiling({ x, y: 8, z: z + direction * 7 }, { x, z: z - direction * 6 }) < limit);
  }
});

test("The camera retracts for the nearest wall, even on a long or rotated orbit", () => {
  const focus = { x: 0, z: 0 },
    eye = { x: 0, z: 20 };
  const wall = { x: 0, z: 8, w: 2, d: 0.1, overhang: 0.5 };
  assert.ok(Math.abs(clearArm(focus, eye, [{ ...wall, z: 15 }, wall]) - 7.08) < 1e-6);
  assert.ok(Math.abs(clearArm(focus, eye, [{ ...wall, yaw: Math.PI / 2 }]) - 5.18) < 1e-6);
  assert.equal(
    clearArm(focus, eye, [
      { ...wall, x: 3 },
      { x: 0, z: 2, w: 1, d: 1 },
    ]),
    20
  );
  assert.equal(clearArm(focus, { x: 0, z: -20 }, [wall]), 20);
  assert.ok(clearArm(focus, eye, [{ ...wall, z: 2, overhang: 3 }]) < 2);
});

test("A legal turn on the garden road keeps the chase camera outside the house", () => {
  const car = { x: 55, z: 34, yaw: Math.PI / 2 };
  const eye = { x: 44.8, z: 34 };
  const walls = homes.map((lot) => ({ ...lot, overhang: 1.18 }));
  assert.ok(!walls.some((w) => carOverlaps(car, w)));
  assert.ok(walls.some((w) => insideObstacle(eye.x, eye.z, w, 0)));
  const length = clearArm(car, eye, walls);
  assert.ok(length > 4 && length < 7);
  assert.ok(!walls.some((w) => insideObstacle(car.x - length, car.z, w, 1.18)));
});

test("Pavement and tracks stay dust free and the market prompt stays by the stalls", () => {
  assert.ok(dirtRoad({ x: 0, z: 51 }));
  assert.ok(!dirtRoad({ x: 274, z: 42 }));
  assert.ok(!dirtRoad({ x: 98, z: 42 }));
  assert.ok(!dirtRoad(rail.getPointAt(0.3)));
  assert.equal(nearPlace({ x: 18, z: 20 }), -1);
  assert.equal(nearPlace({ x: 0, z: 55 }), 0);
});

test("Window masks survive mesh compression alongside the surface UVs", () => {
  for (const pack of ["streets", "coast", "bay", "pier"]) {
    const { meshes, accessors } = readPack(pack);
    for (const mesh of meshes)
      for (const { attributes } of mesh.primitives) {
        const uv = accessors[attributes[pack === "coast" ? "TEXCOORD_0" : "TEXCOORD_2"]];
        assert.equal(uv?.type, "VEC2", pack);
        assert.equal(uv.count, accessors[attributes.POSITION].count);
      }
  }
});

test("Portrait views keep both bumpers in frame next to a market awning", () => {
  const aspect = 390 / 844;
  const fov = driveFov(77, aspect, 6.5, Math.PI / 2);
  assert.ok(Math.tan((fov * Math.PI) / 360) * 6.5 * aspect > 3.19);
  assert.equal(driveFov(77, aspect, 6.5, 0), 77);
  assert.equal(driveFov(77, aspect, 12, Math.PI / 2), 77);
});

test("Shōnan can depart and stop using the visible actions in either view", () => {
  const s = new Service();
  for (let leg = 0; leg < 14; leg++) {
    const cab = leg % 2 === 0;
    assert.equal(s.panel(cab).action, "Close doors");
    assert.equal(s.operate(), true);
    assert.equal(s.panel(!cab).action, "Closing…");
    s.change(4);
    assert.equal(s.notch, -4);
    advance(s, 2.7);
    assert.equal(s.panel(cab).action, "Depart");
    s.operate();
    assert.equal(s.notch, 3);
    for (let i = 0; i < 5000; i++) {
      advance(s, 0.05);
      if (s.remaining < 350 && s.remaining <= s.stoppingDistance + 0.44) break;
    }
    assert.ok(s.speed > 0);
    s.change(-7);
    advance(s, 40);
    assert.equal(s.panel(!cab).action, "Open doors");
    assert.equal(s.operate(), true);
    advance(s, 2.2);
  }
  assert.equal(s.index, 0);
});
test("The wharf ends at the quay and the short stair connects both ways", () => {
  const walker = new Walker();
  walker.coast({ x: 302, z: 28 }, Math.PI / 2);
  assert.ok(!land(189, -2) && !land(275, 17) && land(208, -3));
  assert.ok(!clear({ x: 308, z: 28 }, []));
  for (let i = 0; i < 280; i++) {
    const before = height(walker.x, 28);
    walker.step(0.01, { ...released, gas: true }, []);
    if (!walker.concourse) assert.ok(Math.abs(height(walker.x, 28) - before) < 0.04);
  }
  assert.ok(walker.concourse && onConcourse(walker.x, walker.z));
  walker.yaw = -Math.PI / 2;
  for (let i = 0; i < 280; i++) walker.step(0.01, { ...released, gas: true }, []);
  assert.ok(!walker.concourse && Math.abs(walker.x - 302) < 0.1);
});

function causewayDrive(speed: number) {
  const trip = new Trip([]);
  trip.car = { x: 140, z: 42, yaw: Math.PI / 2 };
  trip.speed = speed;
  return trip;
}
test("Holding the brake stops the car until the last finger lifts and presses again", () => {
  const t = causewayDrive(15);
  const input = new DriveInput(() => t.releaseBrake());
  input.press(1, "brake");
  t.step(0, input.controls);
  assert.equal(t.speed, 15);
  t.step(0.35, input.controls);
  assert.ok(t.pitch < -0.02);
  t.step(1, input.controls);
  assert.equal(t.speed, 0);
  const stopped = t.odometer;
  input.press(2, "brake");
  input.release(1);
  t.step(1, input.controls);
  assert.equal(t.odometer, stopped);
  assert.ok(t.braking && Math.abs(t.pitch) < 0.0001);
  input.release(2);
  input.press(2, "brake");
  t.step(1, input.controls);
  assert.ok(t.speed < 0 && t.speed >= -4.6 && !t.braking);
  assert.ok(t.odometer < stopped);
  t.park();
  assert.equal(t.pitch, 0);
  assert.equal(t.load, 0);
  assert.equal(t.speed, 0);
});
test("Coasting keeps momentum, both pedals brake, and steering eases at speed", () => {
  const slow = causewayDrive(5),
    fast = causewayDrive(18),
    coast = causewayDrive(18);
  slow.steering = fast.steering = 1;
  assert.ok(slow.wheelAngle > fast.wheelAngle * 2);
  fast.steering = 0;
  coast.step(0.6, released);
  fast.step(0.6, { ...released, gas: true, brake: true });
  assert.ok(coast.speed > fast.speed + 2);
  assert.ok(coast.odometer > fast.odometer);
  fast.step(2, { ...released, gas: true, brake: true });
  assert.equal(fast.speed, 0);
});
test("Slow frames preserve cornering, load transfer and distance travelled", () => {
  const run = (hz: number) => {
    const t = causewayDrive(10);
    for (let i = 0; i < hz / 2; i++) t.step(1 / hz, { ...released, gas: true, right: true });
    return t;
  };
  const base = run(120);
  assert.ok(base.roll > 0.03 && base.pitch > 0.01);
  for (const hz of [12, 30, 60]) {
    const t = run(hz);
    assert.ok(distance(t.car, base.car) < 0.04);
    assert.ok(Math.abs(t.roll - base.roll) < 0.003);
    assert.ok(Math.abs(t.odometer - base.odometer) < 0.04);
  }
});
test("A shift drops the engine pitch, throttle opens the intake and turning reverses the stereo field", () => {
  const low = engineTone(9, 1, 1),
    high = engineTone(9, 2, 1),
    coast = engineTone(9, 2, 0);
  assert.ok(low.frequency > high.frequency);
  assert.ok(high.level > coast.level && high.cutoff > coast.cutoff);
  const listener = { x: 1, z: 1 },
    wave = { x: 10, z: 1 };
  assert.equal(bearing(listener, 0, wave), 1);
  assert.equal(bearing(listener, Math.PI, wave), -1);
  assert.equal(bearing(listener, 0, listener), 0);
});
test("Kick, snare and hi-hat retain separate animation clocks on a shared beat", () => {
  const tape = new Tape(),
    p = new Park();
  assert.equal(tape.read(0, true), 5);
  assert.equal(tape.read(0.1, true), 0);
  assert.equal(houseBeat(3), 1);
  assert.equal(tape.read(1, true), 6);
  p.strike("kick");
  p.strike("hat");
  p.elapsed += 0.06;
  p.strike("snare");
  assert.equal(p.ageOf("hat"), p.ageOf("kick"));
  assert.equal(p.accent("snare"), 1);
  assert.ok(p.accent("kick") > 0.5 && p.accent("kick") < 0.6);
});

test("The lagoon shortcut faces open water, and both bankside approaches unlock it", () => {
  const { x, z, yaw } = lagoonView;
  const range = distance(lagoonView, lagoonCenter);
  assert.ok(range > 34 && range < 37);
  assert.ok(Math.hypot(x + range * Math.sin(yaw) - lagoonCenter.x, z - range * Math.cos(yaw) - lagoonCenter.z) < 1.5);
  for (const p of [lagoonDock, lagoonView, { x: 496, z: -24 }]) {
    assert.ok(explore(0, p) & district.lagoon);
    assert.equal(explore(0, { ...p, park: { onboard: true } }) & district.lagoon, 0);
  }
});
test("Each market counter has its own modelled vendor", () => {
  const pack = readPack("exhibits");
  assert.equal(new Set(careerSites.map((s) => s.bird)).size, careerSites.length);
  for (const site of careerSites) assert.ok(pack.nodes.some((n: { name: string }) => n.name === site.bird));
});

test("The full lighthouse stays inside the drive-in frame throughout the opening shot", () => {
  const lens = new PerspectiveCamera(40, 15.86 / 7.509, 0.15, 510);
  const { x, z } = places[1];
  for (let frame = 0; frame < 6 * 18; frame++) {
    islandFilmView(lens, frame / 18);
    lens.updateMatrixWorld();
    for (const y of [0, 16.5]) {
      const p = new Vector3(x, height(x, z) + y, z).project(lens);
      assert.ok(Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.9 && p.z > 0 && p.z < 1);
    }
  }
});

test("The lighthouse is a drive-by landmark and the bay stamp still needs a walk", () => {
  const trip = new Trip([]);
  trip.jump(1);
  for (const walking of [true, false]) {
    assert.equal(coastStamp(trip.car, walking), 1);
    assert.equal(nearPlace(places[1]), -1);
    assert.equal(coastStamp(spawn, walking), undefined);
  }
  assert.equal(coastStamp(places[4], false), undefined);
  assert.equal(coastStamp(places[4], true), 4);
});

test("The two open plots have clear paths from the pavement, with no retired walls or phantom flower boxes", () => {
  const w = new Walker();
  const obstacles = [...homes, ...homes.flatMap(gardenEdges), bench, headlandRail, ...beds];
  for (const lot of [headland, allotment]) {
    assert.ok(!homes.includes(lot));
    assert.ok(!readPack("streets").nodes.some((node: { name: string }) => node.name === homeModel(lot)));
    for (let d = 5.72; d >= -2.35; d -= 0.07) {
      const p = atLot(lot, 0, d);
      assert.ok(w.canMove(p.x, p.z, obstacles));
    }
  }
  for (const name of ["Station22", "Ryokan", "Boatworks"]) {
    const lot = homes.find((l) => homeModel(l) === name)!;
    const p = atLot(lot, 2.45, 4.73);
    assert.ok(w.canMove(p.x, p.z, obstacles), name);
  }
  for (const p of [bench, headlandRail, ...beds]) assert.ok(!w.canMove(p.x, p.z, obstacles));
});

test("Residents turn, pause at both ends and stay clear of the road, buildings and garden beds", () => {
  const walls = [...homes, ...homes.flatMap(gardenEdges), ...bayLamps, bench, headlandRail, ...beds];
  for (const job of ["gardener", "photographer", "shopper"] as const) {
    const person = new Resident(job);
    let visits = 0,
      working = false;
    const route = person.route;
    for (let i = 0; i < 1800; i++) {
      const last = { ...person.body },
        yaw = person.yaw;
      person.step(0.04, spawn);
      const p = person.body;
      assert.ok(distance(p, last) <= route.speed * 0.044, job + " speed");
      assert.ok(Math.abs(person.yaw - yaw) < 0.16);
      assert.ok(land(p.x, p.z) && !walls.some((w) => insideObstacle(p.x, p.z, w, 0.35)), job + " obstructed");
      if (person.work > 0.95) {
        if (!working) {
          assert.ok(distance(p, route.point(route.ends[visits % 2])) < 0.001, job);
          visits++;
        }
        assert.equal(distance(p, last), 0);
        working = true;
      } else working = false;
    }
    assert.ok(visits >= 3, job + " failed to come back");
  }
});

test("The bay shopper yields to walkers, dogs and a parked car, then retraces the promenade", () => {
  for (const who of ["walker", "dog", "car"]) {
    const shopper = new Resident("shopper");
    const p = shopper.route.point(27);
    const car = who === "car" ? { ...p, yaw: 1.3 } : spawn;
    let closest = Infinity,
      retreated = false;
    for (let i = 0; i < 550; i++) {
      shopper.step(0.04, car, who === "walker" ? p : undefined, who === "dog" ? p : undefined);
      const gap = distance(p, shopper.body);
      assert.ok(gap >= 0.84 && !carOverlaps(car, shopper.body));
      closest = Math.min(closest, gap);
      if (closest < 4.5 && gap > 8) retreated = true;
    }
    assert.ok(retreated, who);
  }
});

test("A neighboring doorstep never offers the desk, supper or the film through a wall", () => {
  const park = new Park();
  for (const h of homes) {
    const name = homeModel(h);
    for (const f of [3.7, 5.72]) {
      const p = atLot(h, 0, f);
      if (name === "Station22") assert.equal(nearPlace(p), 2);
      else assert.ok([-1, 4].includes(nearPlace(p)), name);
      assert.equal(park.status(p).action, "", name);
    }
  }
  assert.equal(nearPlace({ x: 56, z: -89 }), -1);
  for (const p of [
    { x: 119, z: 9 },
    { x: 105, z: -5 },
  ]) {
    assert.equal(nearPlace(p), -1);
    assert.equal(park.nearby(p), -1);
  }
});

test("Spatial closest() lookup matches brute-force distance inside and outside bounds", () => {
  const brute = (p: { x: number; z: number }, pts: { x: number; z: number }[]) => {
    let best = Infinity;
    for (const q of pts) best = Math.min(best, (p.x - q.x) ** 2 + (p.z - q.z) ** 2);
    return Math.sqrt(best);
  };
  const rand = randomSequence(2026);
  for (const set of [coast, roadPoints, trackPoints]) {
    for (let i = 0; i < 120; i++) {
      const p = { x: rand() * 340 - 110, z: rand() * 340 - 160 };
      const fast = closest(p, set);
      const exact = brute(p, set);
      assert.ok(Math.abs(fast - exact) < 1e-11, `mismatch at (${p.x},${p.z}): ${fast} vs ${exact}`);
    }
  }
});
