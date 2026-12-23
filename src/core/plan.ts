export type P = [number, number];
export const KERB_WEST: P[] = [[-13.23, 6.73], [-6.76, 0.45], [-5.72, -0.7], [-5.36, -1.61], [-5.29, -2.67], [-5.31, -4], [-4.93, -46.64]];
export const KERB_EAST: P[] = [[13.42, 6], [9.99, 2.96], [7.72, 0.57], [6.91, -0.75], [6.59, -2.02], [6.32, -3.35], [6.3, -4.33], [5.49, -40.46], [5.58, -41.42], [5.97, -42.03], [6.73, -42.42], [7.48, -42.72], [11.1, -43.4], [18.86, -45.13]];
export const KERB_NORTH_EAST: P[] = [[15.77, -48.46], [10.24, -47.73], [6.95, -47.54], [5.58, -47.97], [5.31, -48.72], [5.02, -62.21], [4.76, -74.07], [4.12, -102.92]];
export const FACADE_WEST: P[] = [[-13.71, 3.42], [-10.66, 0.34], [-7.67, -2.67], [-7.7, -7.13], [-7.76, -16.34], [-7.09, -17.3], [-7.1, -22.44], [-7.14, -30.26], [-7.86, -30.26], [-7.9, -36.44], [-8, -42.28], [-7.96, -45.36], [-8.9, -45.95]];
export const FACADE_EAST: P[] = [[13.73, 2.74], [11.34, 0.16], [7.99, -2.81], [7.97, -3.62], [7.94, -5.35], [7.93, -8.77], [8.32, -10.72], [9.35, -10.68], [9.32, -12.22], [8.91, -12.53], [8.99, -13.45], [8.15, -14.6], [8.07, -15.41], [8.06, -21.48], [8.02, -22.39], [8.1, -27.12], [8.09, -30.09], [8.05, -35.96], [8.03, -38.52], [6.67, -39.65], [9.26, -42.64], [10.57, -41.54]];
export const TRAM: P[] = [[-0.55, -1.65], [0.18, -3.46], [0.17, -10.3], [0.04, -44.18], [0.1, -55.84], [0.13, -56.94]];
export const TRAM_SOUTH: P[][] = [[[0.18, -3.46], [-0.55, -1.65], [-1.64, 0.88], [-3.07, 3.4], [-5.35, 6.21], [-9.49, 10.72], [-13.21, 14.81]], [[0.18, -3.46], [0.93, -1.82], [2.03, 0.86], [3.28, 3.25], [4.9, 5.53], [8.7, 9.6]]];
export const TRAM_NORTH: P[][] = [[[0.13, -56.94], [-1.34, -62.42], [-1.29, -84.81], [0.09, -92.13]], [[0.13, -56.94], [1.39, -62.16], [1.49, -84.84], [0.09, -92.13]]];
export const GAUGE = 0.914;
export const TRACK_BED = 0.92;
export const LAMPS: P[] = [[-5.58, -3.72], [6.69, -5.24], [6.2, -22.2], [-5.17, -25.31], [5.85, -36.26], [-5.78, -42.69], [5.92, -49.57], [-5.19, -55.75], [2.03, 13.33], [-1.84, 13.36], [-5.65, -67.9], [5.75, -65.4], [-5.5, -81.7], [5.6, -79.2], [-5.35, -95.5], [5.4, -93]];
export const TREES: P[] = [[-5.65, -6.11], [6.73, -9.6], [-5.15, -21.25], [6.2, -29], [-5.54, -40.54], [5.56, -53.82]];
export const HYDRANTS: P[] = [[-5.17, -56.75]];
export const FLAGPOLES: P[] = [[-12.74, -1.91], [9.33, -51.28]];
export const CENTRE_STREET = { north: -47.7, south: -42.4 };
export const GROUND_FLOOR = 3.7;
export const KERB_HEIGHT = 0.13;

export type Lot = {
  id: string; stop: string; sign: string; kind: string;
  a: P; b: P; height: number; floors: 2 | 3;
  body: "brick" | "clapboard" | "stucco" | "stone"; colour: string; trim: string; accent: string; awning?: [string, string];
};
export const LOTS: Lot[] = [
  { id: "w1", stop: "tiktok", sign: "GENERAL STORE", kind: "grand corner emporium, chamfered corner entrance onto Town Square, long display windows, warm bulbs", a: [-7.67, -2.67], b: [-7.76, -16.34], height: 9.6, floors: 2, body: "stucco", colour: "#e8c27a", trim: "#f6eedd", accent: "#7c2420", awning: ["#8e2a26", "#8e2a26"] },
  { id: "w2", stop: "skills", sign: "THE ARCADE", kind: "arched arcade entrance ringed with bulbs, projecting front, mint and cream", a: [-7.09, -17.3], b: [-7.14, -30.26], height: 9.2, floors: 2, body: "clapboard", colour: "#b9cfb8", trim: "#f5efe0", accent: "#2f5a4c", awning: ["#2f5a4c", "#efe6d2"] },
  { id: "w3", stop: "kisi", sign: "LOCKSMITH", kind: "narrow shop, recessed door, brass and dark green", a: [-7.86, -30.26], b: [-7.9, -36.44], height: 8.4, floors: 2, body: "brick", colour: "#b5654f", trim: "#eee3cc", accent: "#23382f", awning: ["#28483a", "#efe6d2"] },
  { id: "w4", stop: "shopee", sign: "PARCEL OFFICE", kind: "corner shop facing Center Street, parcels stacked in the window", a: [-7.9, -36.44], b: [-7.96, -45.36], height: 9.4, floors: 3, body: "clapboard", colour: "#dcb0a4", trim: "#f7efe2", accent: "#74323a", awning: ["#a8493a", "#f3e8d4"] },
  { id: "e1", stop: "about", sign: "J. WONG", kind: "small corner house with a bay window and a lamp always lit upstairs", a: [7.99, -2.81], b: [7.93, -8.77], height: 8.6, floors: 2, body: "clapboard", colour: "#a9bfca", trim: "#f6f0e3", accent: "#2c4160" },
  { id: "e2", stop: "propel", sign: "PATTERN & PARTS", kind: "recessed angled entrance between two show windows", a: [7.93, -8.77], b: [8.07, -15.41], height: 9, floors: 2, body: "brick", colour: "#c08a6c", trim: "#f2e8d3", accent: "#1f5058", awning: ["#26606a", "#f1e8d6"] },
  { id: "e3", stop: "projects", sign: "PICTURE HOUSE", kind: "cinema with a projecting marquee canopy to x=6.1 between z -15.4 and -21.5, ticket booth, poster cases, chasing bulbs", a: [8.07, -15.41], b: [8.02, -22.39], height: 9.8, floors: 2, body: "stucco", colour: "#ead9b4", trim: "#fbf4e4", accent: "#7a1e2a" },
  { id: "e4", stop: "school", sign: "NIGHT SCHOOL", kind: "two broad windows with desks, books and a blackboard", a: [8.02, -22.39], b: [8.09, -30.09], height: 8.8, floors: 2, body: "clapboard", colour: "#efdba4", trim: "#fbf5e6", accent: "#3b5a34", awning: ["#48693f", "#f3ead6"] },
  { id: "e5", stop: "resume", sign: "POST OFFICE", kind: "corner post office with a chamfered corner door toward Center Street and brass letter slots", a: [8.09, -30.09], b: [8.03, -38.52], height: 9.6, floors: 3, body: "brick", colour: "#a9523f", trim: "#efe5cf", accent: "#26365c", awning: ["#2b3d66", "#f1e8d5"] },
];
