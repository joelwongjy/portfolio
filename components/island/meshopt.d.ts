// TypeScript's legacy node resolution skips the decoder subpath used by @types/three.
declare module "meshoptimizer/decoder" {
  export { MeshoptDecoder } from "meshoptimizer";
}
