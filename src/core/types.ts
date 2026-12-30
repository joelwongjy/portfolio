import type * as T from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import type { populate } from "../parts/people/guests";
import type { Cast, Clip } from "../parts/people/rig";

export type Ride = {
  x: number; z: number; heading: number; speed: number; steer: number; throttle: number; dial: number;
  battery: number; horn: number; bump: number; lean: number; on: boolean; mode: "title" | "ride" | "panel"; visited: string[]; near: string | null;
};
export type Solid = { x: number; z: number; r: number; loose?: boolean } | { a: [number, number]; b: [number, number]; loose?: boolean };
export type Ctx = {
  renderer: T.WebGLRenderer; scene: T.Scene; camera: T.PerspectiveCamera; canvas: HTMLCanvasElement; ui: HTMLElement;
  low: boolean; calm: boolean; time: number; ride: Ride; parts: Record<string, Part>;
  tex: (url: string, o?: { srgb?: boolean; metres?: number; clamp?: boolean }) => T.Texture;
  gltf: (url: string) => Promise<GLTF>;
  bin: (url: string) => Promise<ArrayBuffer>;
  sheets?: (names: string[], o: { srgb?: boolean }) => Promise<T.CompressedArrayTexture>;     // the ride's own way of loading pictures
  pixels?: (name: string) => Promise<{ w: number; h: number; data: Uint8Array }>;
  rest: () => Promise<void> | undefined;
  groves?: [x: number, z: number, yaw: number, size: number][];
  thrift?: boolean;
  crumbs?: { x: number; z: number } | null;
  bus?: () => { ac: AudioContext; out: AudioNode; hiss: AudioBuffer } | null;
  crowd?: { names: string[]; cast: (cast: Cast[], clips: Record<string, Clip>) => Troupe; move: (dt: number) => void };
};
export type Troupe = ReturnType<typeof populate>;
export type Part = {
  group: T.Object3D;
  update?: (dt: number, ctx: Ctx) => void;
  /** once the camera stands where the picture will be taken from */
  late?(dt: number): void;
  after?: () => void | Promise<void>;
  solids?: Solid[] | (() => Solid[]);
  render?: (dt: number) => void;
  resize?: (w: number, h: number, ratio: number) => void;
  eye?: T.Object3D;
  [extra: string]: unknown;
};
export type Build = (ctx: Ctx) => Promise<Part> | Part;
