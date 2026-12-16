import * as T from "three";
import { distance, height, places, spawn } from "./map";
import type { Palette } from "./shapes";

const fps = 18;
type Motion = {
  pitch?: number;
  roll?: number;
  spin: number;
  wheelAngle: number;
  steering: number;
  speed: number;
  braking: boolean;
};
const stopped: Motion = { spin: 0, wheelAngle: 0, steering: 0, speed: 0, braking: false };
type Shot = typeof spawn & Motion & { eye: T.Vector3; rail: number; time: number };

// Keep only the last stretch of driving. A cut skips time spent parked,
// walking or fast-travelling. No canvas captures, files or browser storage.
export class DriveReel {
  private frames: Shot[] = [];
  get ready() {
    return this.frames.length >= 2 * fps;
  }
  record(time: number, car: typeof spawn, rail: number, eye: T.Vector3, motion: Motion = stopped) {
    const last = this.frames[this.frames.length - 1];
    const stride = 1 / fps;
    if (last && (time - last.time + 1e-9 < stride || distance(last, car) < 0.001)) return;
    // Sample at the projector's cadence, even on a slow phone. Never draw
    // a path across a cut (parking, leaving the car or travelling by map).
    if (!last || time - last.time > 0.2 || distance(last, car) > 4) {
      this.frames.push({ ...car, ...motion, rail, time, eye: eye.clone() });
    } else {
      const turn = car.yaw - last.yaw;
      for (let at = last.time + stride; at <= time + 1e-9; at += stride) {
        const u = Math.min(1, (at - last.time) / (time - last.time));
        const mix = (a: number, b: number) => T.MathUtils.lerp(a, b, u);
        this.frames.push({
          time: at,
          x: mix(last.x, car.x),
          z: mix(last.z, car.z),
          yaw: last.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * u,
          rail: mix(last.rail, rail),
          eye: last.eye.clone().lerp(eye, u),
          pitch: mix(last.pitch ?? 0, motion.pitch ?? 0),
          roll: mix(last.roll ?? 0, motion.roll ?? 0),
          spin: mix(last.spin, motion.spin),
          wheelAngle: mix(last.wheelAngle, motion.wheelAngle),
          steering: mix(last.steering, motion.steering),
          speed: mix(last.speed, motion.speed),
          braking: motion.braking,
        });
      }
    }
    while (this.frames.length > 20 * fps) this.frames.shift();
  }
  sample(seconds: number) {
    if (!this.ready) return;
    const index = Math.floor(seconds * fps) % this.frames.length;
    return this.frames[index];
  }
}

const site = places[3];
const center = new T.Vector3(site.x - 0.502, height(site.x, site.z) + 5.115, site.z);

// A short coastal establishing sequence for visitors arriving by map.
export function islandFilmView(camera: T.PerspectiveCamera, t: number) {
  const u = (t % 6) / 6;
  switch (Math.floor(t / 6) % 3) {
    case 0:
      // Keep the entire lantern in the wide screen as the lens tracks
      // around the point. The market opens up behind the tower.
      camera.position.set(-59 + u * 8, 14 + u * 3, -2 + u * 7);
      camera.lookAt(-28, 10.4, -23);
      break;
    case 1:
      camera.position.set(68 - 21 * u, 9 + 3 * u, 123);
      camera.lookAt(42, 3, 92);
      break;
    default:
      camera.position.set(-16 - u * 4, 10 + u * 5, 43 - u * 16);
      camera.lookAt(7, 2, 23 - u * 8);
  }
}

export function driveIn(scene: T.Scene, k: Palette, mobile: boolean) {
  const reel = new DriveReel();
  const lens = new T.PerspectiveCamera(40, 15.86 / 7.509, 0.15, 510);
  const film = new T.ShaderMaterial({
    uniforms: { image: { value: null as T.Texture | null }, frame: { value: 0 } },
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;
      uniform sampler2D image;
      uniform float frame;
      void main(){
        vec3 c=texture2D(image,st).rgb;
        vec2 edge=st-.5;
        float grain=fract(sin(dot(floor(st*vec2(1080.,512.)),vec2(12.9898,78.233))+frame)*43758.5453);
        c=c*vec3(1.09,1.,.92)*(1.06-.57*dot(edge,edge)) + vec3(.012,.009,.012)*grain;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const screen = new T.Mesh(k.plane, film);
  screen.position.copy(center);
  screen.scale.set(15.86, 7.509, 1);
  screen.rotation.y = -Math.PI / 2;
  screen.visible = false;
  scene.add(screen);
  let target: T.WebGLRenderTarget | undefined,
    start = 0,
    last = -1;
  return {
    reel,
    // Frame the entire marquee in landscape and portrait, leaving the
    // convertible and the road in the foreground.
    view(camera: T.PerspectiveCamera) {
      const distance = 18;
      camera.position.set(center.x - distance, center.y, center.z);
      camera.lookAt(center.x, center.y, center.z);
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(6.72, 9.32 / camera.aspect) / distance));
      camera.updateProjectionMatrix();
    },
    project(
      renderer: T.WebGLRenderer,
      time: number,
      playing: boolean,
      stage: (lens: T.PerspectiveCamera, shot?: Shot) => void
    ) {
      if (!playing) {
        screen.visible = false;
        last = -1;
        return;
      }
      if (last < 0) start = time;
      const age = time - start,
        frame = Math.floor(age * fps);
      if (frame === last) return;
      last = frame;
      const shot = reel.sample(age);
      if (shot) {
        lens.position.copy(shot.eye);
        lens.lookAt(shot.x, height(shot.x, shot.z) + 1.92, shot.z);
      } else islandFilmView(lens, age);

      // Render only while seated. Keep the projection itself out of the
      // second pass, including on a replay of the cinema approach.
      target ??= new T.WebGLRenderTarget(mobile ? 768 : 1152, mobile ? 364 : 546);
      const oldTarget = renderer.getRenderTarget();
      const shadows = renderer.shadowMap.autoUpdate;
      screen.visible = false;
      try {
        stage(lens, shot);
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(target);
        renderer.render(scene, lens);
      } finally {
        renderer.setRenderTarget(oldTarget);
        renderer.shadowMap.autoUpdate = shadows;
      }
      film.uniforms.image.value = target.texture;
      film.uniforms.frame.value = frame;
      screen.visible = true;
    },
    dispose() {
      target?.dispose();
    },
  };
}
