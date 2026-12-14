import * as T from "three";
import { distance, height, places, spawn } from "./map";
import type { Palette } from "./shapes";

type Shot = typeof spawn & { eye: T.Vector3; rail: number; time: number };

// Keep only the last stretch of driving. A cut skips time spent parked,
// walking or fast-travelling. No canvas captures, files or browser storage.
export class DriveReel {
  private frames: Shot[] = [];
  get ready() {
    return this.frames.length >= 36;
  }
  record(time: number, car: typeof spawn, rail: number, eye: T.Vector3) {
    const last = this.frames[this.frames.length - 1];
    if (last && (time - last.time < 1 / 24 || distance(last, car) < 0.06)) return;
    this.frames.push({ ...car, eye: eye.clone(), rail, time });
    if (this.frames.length > 360) this.frames.shift();
  }
  sample(seconds: number) {
    if (!this.ready) return;
    const index = Math.floor(seconds * 18) % this.frames.length;
    return this.frames[index];
  }
}

const site = places[3];
const center = new T.Vector3(site.x - 0.502, height(site.x, site.z) + 5.115, site.z);

// A short coastal establishing sequence for visitors arriving by map.
function coast(camera: T.PerspectiveCamera, t: number) {
  const u = (t % 6) / 6;
  switch (Math.floor(t / 6) % 3) {
    case 0:
      camera.position.set(-55 + u * 9, 11 + u * 3, -8 - u * 6);
      camera.lookAt(-28, 6, -23);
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
      camera.position.set(center.x - distance, center.y - 1.87, center.z);
      camera.lookAt(center.x, center.y - 0.67, center.z);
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
        frame = Math.floor(age * 18);
      if (frame === last) return;
      last = frame;
      const shot = reel.sample(age);
      if (shot) {
        lens.position.copy(shot.eye);
        lens.lookAt(shot.x, height(shot.x, shot.z) + 1.92, shot.z);
      } else coast(lens, age);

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
