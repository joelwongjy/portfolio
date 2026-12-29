import type * as T from "three";
import type { Part, Solid } from "./types";

export type V3 = [number, number, number];

export type Control = {
  id: string;
  kind: "lever" | "button" | "switch" | "dial";
  object: T.Object3D;
  grip?: T.Object3D;
  min: number;
  max: number;
  rest?: number;
  value: number;
  live: boolean;
  set: (value: number) => void;
};

export type Spot = {
  id: string;
  kind: "seat" | "stand";
  frame: T.Object3D | null;
  eye: V3;
  yaw: number;
  pitch: number;
  swing: [number, number];
  from: V3;
  reach: number;
  axis?: string;
  turn?: string;
  words?: string;
  view?: "out";
  label?: string;
  gaze?: number;
  far?: number;
  hover?: { up: number; low: number };
  chase?: { up: number; far: number; low: number; clear: () => boolean; seat?: boolean };
  sit?: { drop: number; reach: number; back: number };
  keys?: Record<string, string>;
  controls: Control[];
  hands?: T.Object3D;
  palms?: [T.Object3D | null, T.Object3D | null];
  lift?: { words: string; hold: (on: boolean) => void };
  rush?: { words: string; press: () => void; pace: () => number };
  free: () => boolean;
  brake?: (dt: number) => void;
  enter?: () => void;
  leave?: () => void;
};

export type Floor = {
  id: string;
  frame: T.Object3D | null;
  edge: [number, number][];
  y: number | ((x: number, z: number) => number);
  tread?: (x: number, z: number) => number;
  walls: Solid[];
  eye?: number;
  indoor?: boolean;
  carry?: (x: number, z: number) => [number, number];
  open?: () => boolean;
};

export type Lot = { id: string; at: V3; heading: number; reach: number; foot: V3 };

export type Gate = { id: string; at: V3; reach: number; open: () => boolean; push: () => void };

export type Deed = { id: string; at: V3; reach: number; words: () => string | null; run: () => void };

export type Ladder = { id: string; at: V3; n: [number, number]; low: number; top: number; rail: number; land: V3 };

export type Rides = { ladders?: Ladder[]; deeds?: Deed[]; spots?: Spot[]; floors?: Floor[]; lots?: Lot[]; gates?: Gate[] };

export const ridesOf = (parts: Record<string, Part>): Required<Rides> => {
  const all: Required<Rides> = { deeds: [], spots: [], floors: [], lots: [], gates: [], ladders: [] };
  for (const p of Object.values(parts)) {
    const r = p.rides as Rides | undefined;
    if (!r) continue;
    all.deeds.push(...(r.deeds ?? []));
    all.spots.push(...(r.spots ?? []));
    all.floors.push(...(r.floors ?? []));
    all.lots.push(...(r.lots ?? []));
    all.gates.push(...(r.gates ?? []));
    all.ladders.push(...(r.ladders ?? []));
  }
  return all;
};
