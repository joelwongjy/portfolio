import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { DriveInput } from "../components/island/input";
import {
  clear,
  closest,
  distance,
  land,
  nearPlace,
  Obstacle,
  pierRoad,
  places,
  rail,
  roadHalfWidth,
  roads,
  spawn,
  trainAt,
  touchesCoach,
  railLength,
  insideObstacle,
  deckHeight,
  onConcourse,
  coachSpacing,
  Trip,
} from "../components/island/map";
import {
  atLot,
  bayLamps,
  homeModel,
  bayRail,
  bayWalk,
  camps,
  gardenEdges,
  homes,
  shops,
  sidewalks,
} from "../components/island/neighborhoods";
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
import { discoveries, gates, Park, platformPoint, rides, secondStation, shopRows } from "../components/island/park";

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

test("Buildings, porches and camps clear the entire road and railway width", () => {
  // Measure from the centreline to the nearest edge of each rotated footprint.
  // The small extra margin covers half the sampling interval and road edge jitter.
  const lots: Obstacle[] = [
    ...bayLamps,
    bayRail,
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

test("Fast travel keeps the station visible and the postcard action within reach", () => {
  const trip = new Trip([]);
  trip.jump(0);
  for (const offset of [0, coachSpacing]) assert.ok(distance(trainAt(trip.trainDistance - offset), places[0]) > 22);
  trip.jump(4);
  const park = new Park();
  assert.equal(park.status(trip.car, trip).action, "Send a postcard");
});

function readPack(pack: string) {
  const file = readFileSync(`public/models/${pack}.glb`);
  assert.equal(file.toString("ascii", 0, 4), "glTF");
  assert.equal(file.readUInt32LE(8), file.length);
  return JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12)));
}

function exportedFootprints() {
  const packs = { bay: readPack("bay"), coast: readPack("coast"), streets: readPack("streets") };
  const plots = [
    ...homes.map((h) => ({ ...h, name: homeModel(h), pack: h.district === "bay" ? packs.bay : packs.streets })),
    ...shops.map((s) => ({ ...s, name: s.model, pack: s.model === "PostOffice" ? packs.bay : packs.coast })),
    { ...places[1], name: "Beacon", yaw: 1.122, pack: packs.coast },
    { ...places[3], name: "CinemaCrown", yaw: -Math.PI / 2, pack: packs.coast },
    ...camps.map((p, i) => ({ ...p, name: i === 0 || i === 3 ? "RidgeTent" : "BellTent", yaw: 0, pack: packs.coast })),
  ];
  return plots.map(({ pack: gltf, ...plot }) => {
    const node = gltf.nodes.find((n: { name: string }) => n.name === plot.name);
    assert.ok(node, plot.name);
    // gltfpack stores quantized vertex positions under a scaled child.
    const child = gltf.nodes[node.children[0]];
    const attrs = gltf.meshes[child.mesh].primitives[0].attributes;
    assert.ok(attrs.COLOR_0 !== undefined, "Baked palette is missing");
    const pos = gltf.accessors[attrs.POSITION];
    const extent = (axis: number) => {
      const at = (v: number) => Math.abs(v * child.scale[axis] + child.translation[axis]);
      return Math.max(at(pos.min[axis]), at(pos.max[axis]));
    };
    return { ...plot, w: extent(0), d: extent(2) };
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
    exhibits: ["Volunteer", "Parcel", "Assembly", "Lock", "Shackle", "ShopBag", "Pair", "Calendar", "Supper"],
    grove: ["Cedar", "Spruce", "Maple", "CloudPine", "Basalt", "Ochre", "Shale"],
    pier: ["OrbitDiner", "TideGate", "Soda", "Arcade", "Sundae", "Palm"],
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

test("Pier storefronts clear both promenades, neighboring lots and ride tracks", () => {
  const tracks = rides.flatMap(({ path }) => path.getSpacedPoints(Math.ceil(path.getLength() * 2)));
  const sites = shopRows.flatMap(({ z, street, doors }) => doors.map((x) => ({ x, z, street })));
  for (const site of sites) {
    assert.ok(Math.abs(site.z - site.street) >= 14);
    assert.ok(closest(site, tracks) > 10, JSON.stringify(site));
    for (const other of sites) if (other !== site) assert.ok(distance(site, other) >= 14);
  }
});

test("The bay promenade has a clear walk from the post office to the lookout", () => {
  const walker = new Walker();
  const obstacles = [...homes, ...homes.flatMap(gardenEdges), ...bayLamps, bayRail];
  for (const p of bayWalk.getSpacedPoints(300)) {
    assert.ok(walker.canMove(p.x, p.z, obstacles), "Blocked promenade at " + p.x + ", " + p.z);
  }
  assert.ok(!walker.canMove(bayRail.x, bayRail.z, obstacles));
});

test("A straight drive from spawn collects the five career tickets inside the station district", () => {
  const trip = new Trip([]);
  for (let z = 35; z >= 11; z -= 6) {
    for (let i = 0; i < 200 && trip.car.z > z; i++) trip.step(0.01, { ...released, gas: true });
    assert.ok(distance(trip.car, { x: -0.84, z }) < 2.65);
    assert.equal(nearPlace(trip.car), 0);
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
      assert.ok(!trip.coaches.some((c) => touchesCoach(trip.car, c)));
    }
    assert.ok(Math.abs(trip.car.x - car.x) > 4.5);
    const x = trip.car.x;
    for (let i = 0; i < 60; i++) trip.step(0.01, { ...released, brake: true });
    assert.ok((trip.car.x - x) * side > 1);
  }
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
      assert.ok(!trip.coaches.some((c) => touchesCoach(trip.car, c)));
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
  for (let i = 0; i < 100; i++) park.step(0.01, released, trip);
  park.setHandle(4);
  for (let i = 0; i < 450; i++) park.step(0.01, released, trip);
  const progress = park.travel;
  park.leave(trip);
  assert.equal(park.expressDistance, progress);
  assert.ok(progress > 0);
  for (let i = 0; i < 14000 && park.inService; i++) park.step(0.01, released, trip);
  assert.ok(!park.inService);
  assert.equal(park.parkedDock, secondStation);
});
