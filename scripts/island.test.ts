import assert from "node:assert/strict";
import test from "node:test";

import { DriveInput } from "../components/island/input";
import { clear, land, nearPlace, places, spawn, Trip } from "../components/island/map";
import { length, pose, Service, stations } from "../components/island/rail";

function advance(s: Service, seconds: number) {
  for (let i = 0; i < Math.round(seconds * 100); i++) s.step(0.01);
}

test("All portfolio stops are reachable from the fast travel positions", () => {
  const trip = new Trip([]);
  assert.equal(nearPlace(spawn), -1);
  places.forEach((_, i) => {
    trip.jump(i);
    assert.ok(land(trip.car.x, trip.car.z));
    assert.equal(nearPlace(trip.car), i);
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
import { discoveries, gates, Park, rides, secondStation } from "../components/island/park";

const released = { gas: false, brake: false, left: false, right: false };
test("The causeway and Ōfuna pedestrian connection meet the island at continuous heights", () => {
  for (let x = 96; x <= 346; x++) assert.ok(land(x, 42));
  for (let z = -69; z >= -97; z--) {
    assert.ok(ramp(220.5, z) && land(220.5, z));
    assert.ok(Math.abs(height(220.5, z) - height(220.5, z + 1)) < 0.27);
    assert.ok(!clear({ x: 220.5, z }, []));
  }
});

test("Both platforms allow walking to a carriage or taking the pilot seat", () => {
  const trip = new Trip([]);
  for (const index of [2, 7]) {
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

test("Both monorail legs require closed doors and a power command, then stop at the next platform", () => {
  const trip = new Trip([]),
    park = new Park(),
    p = discoveries[2];
  park.interact(p, trip);
  for (const dock of [secondStation, 0]) {
    park.setHandle(4);
    assert.equal(park.handle, 0);
    park.interact(p, trip);
    for (let j = 0; j < 30; j++) park.step(0.01, released, trip);
    assert.ok(park.doorOpen > 0 && !park.locked);
    for (let j = 0; j < 130; j++) park.step(0.01, { ...released, gas: true }, trip);
    assert.equal(park.speed, 0);
    assert.ok(park.locked);
    park.setHandle(4);
    for (let j = 0; j < 300; j++) park.step(0.01, released, trip);
    const speed = park.speed;
    assert.ok(speed > 0);
    park.interact(p, trip);
    assert.ok(park.locked);
    park.setHandle(-4);
    for (let j = 0; j < 100; j++) park.step(0.01, released, trip);
    assert.ok(park.speed < speed);
    park.setHandle(4);
    for (let j = 0; j < 14000 && park.active; j++) park.step(0.01, released, trip);
    assert.equal(park.dock, dock);
    assert.ok(!park.active && park.speed === 0 && !park.locked);
    for (let j = 0; j < 100; j++) park.step(0.01, released, trip);
    assert.equal(park.doorOpen, 1);
  }
});

test("Rides complete a circuit after dispatch and Autopia steering stays inside the rails", () => {
  const trip = new Trip([]);
  for (const index of [0, 1, 8]) {
    const park = new Park(),
      p = discoveries[index];
    park.interact(p, trip);
    assert.equal(park.id, index === 8 ? 3 : index);
    park.interact(p, trip);
    assert.equal(park.active, false);
    park.interact(p, trip);
    for (let j = 0; j < 150; j++) park.step(0.01, released, trip);
    if (index === 8) assert.equal(park.travel, 0);
    for (let j = 0; j < 200; j++) park.step(0.01, { ...released, gas: true, left: true }, trip);
    if (index === 8) assert.ok(park.offset < 0 && park.offset >= -0.736);
    assert.ok(park.travel > 0);
    for (let j = 0; j < 12000 && park.active; j++) park.step(0.01, { ...released, gas: true }, trip);
    assert.equal(park.active, false, rides[park.id].name);
    assert.equal(park.result, "Back at the station");
  }
});
test("The motor circuit counts gates in order and restores the convertible", () => {
  const trip = new Trip([]),
    p = new Park(),
    original = trip.car;
  p.interact(discoveries[3], trip);
  for (const g of [gates[0], gates[3], ...gates.slice(1), gates[0]]) {
    trip.car.x = g.x;
    trip.car.z = g.z;
    p.step(0.01, released, trip);
  }
  assert.ok(p.best > 0 && p.finish === p.best);
  p.leave(trip);
  assert.equal(trip.car, original);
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
