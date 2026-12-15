import * as T from "three";
import { randomSequence } from "./map";

// The sky changes on game time. Pausing to read the portfolio pauses the show.
export const dayLength = 360;
export function blueHour(time: number) {
  const t = time % dayLength;
  return T.MathUtils.smoothstep(t, 105, 226) * (1 - T.MathUtils.smoothstep(t, 282, 360));
}

// A single set of points for the trails above the lagoon. Each burst has a
// different centre, spread and start time. Drag slows the stars as they fall.
export function nightShow(scene: T.Scene) {
  const random = randomSequence(1789);
  const centre: number[] = [],
    velocity: number[] = [],
    paint: number[] = [],
    timing: number[] = [];
  for (const [start, x, y, z, r, tint] of [
    [230, 484, 46, -54, 14, "#ffc174"],
    [233, 521, 51, -66, 17, "#72e5ff"],
    [238, 493, 39, -47, 15, "#ffc174"],
    [239, 524, 56, -46, 13, "#fc857d"],
    [245, 538, 46, -53, 18, "#8fd6ff"],
    [248, 507, 51, -56, 17, "#ffc174"],
    [253, 485, 39, -58, 13, "#ff908e"],
    [253.7, 518, 45, -57, 15, "#74e9ff"],
    [254.3, 496, 60, -48, 21, "#ffe29c"],
    [263, 501, 46, -48, 21, "#ffc770"],
    [264.3, 466, 43, -66, 13, "#fda67b"],
    [264.3, 538, 47, -53, 13, "#8fdfff"],
    [266.7, 511, 51, -54, 19, "#ff9791"],
    [267, 484, 50, -49, 17, "#ffd890"],
    [267.6, 502, 62, -53, 22, "#fff0bd"],
  ] as const) {
    const color = new T.Color(tint);
    for (let i = 0; i < 96; i++) {
      const a = i * 2.39996,
        v = (i + 0.5) / 48 - 1,
        u = Math.sqrt(1 - v * v);
      const speed = r * (0.72 + random() * 0.37),
        life = 1.74 + random() * 1.23;
      for (let j = 0; j < 8; j++) {
        centre.push(x, y, z);
        velocity.push(speed * u * Math.cos(a), speed * v, speed * u * Math.sin(a));
        timing.push(start, j / 8, life);
        paint.push(color.r, color.g, color.b);
      }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [key, values] of Object.entries({ position: centre, velocity, paint, timing }))
    geo.setAttribute(key, new T.Float32BufferAttribute(values, 3));
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
    attribute vec3 velocity, paint, timing;
    uniform float clock;
    varying vec3 tint;
    void main(){
      float t=clock-timing.x-timing.y*.33;
      if(t<0.||t>timing.z){
        gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
      }
      vec3 p=position+velocity*(1.-exp(-1.4*t));
      p.y-=3.22*t*t;
      p.x+=t*t*.66;
      vec4 view=modelViewMatrix*vec4(p,1.);
      float power=(1.-smoothstep(.25,timing.z,t))*(1.-timing.y);
      tint=paint*power*1.42*(.85+.15*cos(t*13.+timing.z*6.));
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp((294.+526.*power)/max(1.,-view.z),1.5,12.);
    }`,
    fragmentShader: `
    varying vec3 tint;
    void main(){
      float radius=length(gl_PointCoord-.5);
      gl_FragColor=vec4(tint,1.-smoothstep(.04,.5,radius));
      #include <colorspace_fragment>
    }`,
  });
  const stars = new T.Points(geo, material);
  stars.position.x = -88;
  stars.name = "Lagoon night show";
  scene.add(stars);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  return (time: number, x: number) => {
    const t = time % dayLength;
    material.uniforms.clock.value = t;
    stars.visible = !reduced.matches && x > 0 && t >= 230 && t < 271;
  };
}
