import type * as T from "three";

export type Loose = { group: T.Object3D; size: [number, number, number]; mass: number; ring: "tin" | "wood" | "brass" | "clay"; id?: string; bolt?: number };
