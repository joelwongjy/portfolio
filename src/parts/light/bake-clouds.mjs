import { chromium } from "playwright-core";
import sharp from "sharp";

const W = 4096, H = 1024, TILE = 256;
const frag = `#version 300 es
precision highp float; out vec4 o; uniform vec2 at;
const vec3 SUN = normalize(vec3(cos(0.436), sin(0.436), 0.));
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 hash3(vec3 p) { uvec3 q = uvec3(ivec3(p) + 4096) * uvec3(1597334673u, 3812015801u, 2798796415u); uint n = q.x ^ q.y ^ q.z; return vec3(n * 1597334673u, n * 3812015801u, n * 2798796415u) / 4294967295.; }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define N(a) hash3(i + a).x
  return mix(mix(mix(N(vec3(0,0,0)), N(vec3(1,0,0)), f.x), mix(N(vec3(0,1,0)), N(vec3(1,1,0)), f.x), f.y), mix(mix(N(vec3(0,0,1)), N(vec3(1,0,1)), f.x), mix(N(vec3(0,1,1)), N(vec3(1,1,1)), f.x), f.y), f.z); }
float puff(vec3 x) { vec3 i = floor(x), f = fract(x); float d = 1.; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) { vec3 g = vec3(a, b, c), r = g + hash3(i + g) - f; d = min(d, dot(r, r)); } return 1. - sqrt(d); }
const float LOW = 1000., TOP = 1760.;
float shape(vec3 p) {
  vec2 q = p.xz / vec2(620., 760.) + 5.3;
  float c = noise(vec3(q * .55, 3.)) * .54 + noise(vec3(q * 1.35, 9.)) * .26 + noise(vec3(q * 3.1, 5.)) * .15 + noise(vec3(q * 7., 2.)) * .05;
  float big = noise(vec3(q * .16, 21.));
  return smoothstep(.515, .8, c + (big - .5) * .46 - .22 * smoothstep(2600., 1100., length(p.xz)));
}
float density(vec3 p, bool fine) {
  float h = (p.y - LOW) / (TOP - LOW); if (h < 0. || h > 1.) return 0.;
  float c = shape(p); if (c <= .001) return 0.;
  float roof = .16 + .62 * c + .22 * (noise(p / 260.) - .4), body = smoothstep(0., .035, h) * (1. - smoothstep(roof * .3, roof, h));
  float d = c * body; if (d <= .001) return 0.;
  vec3 q = p / 190.;
  float lump = puff(q) * .55 + puff(q * 2.1 + 7.) * .3 + (fine ? puff(q * 4.6 + 3.) * .15 + noise(q * 9.) * .06 : .08);
  d = d * 1.5 - (1. - lump) * (1.12 - .1 * h);
  if (fine) d -= (1. - puff(q * 9.3 + 1.)) * .2 + noise(q * 21.) * .1 + noise(q * 47.) * .05;
  return clamp(d * 2.1, 0., 1.);
}
float jitter(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float veil(vec3 d) {
  vec2 p = d.xz / (d.y + .06) * 1.15; p = mat2(.86, .5, -.5, .86) * p;
  vec2 w = vec2(noise(vec3(p * .7, 1.)), noise(vec3(p * .7, 8.))) - .5; p += w * 1.5;
  p += (vec2(noise(vec3(p * 2.6, 12.)), noise(vec3(p * 2.6, 17.))) - .5) * .07 + (vec2(noise(vec3(p * 7., 31.)), noise(vec3(p * 7., 37.))) - .5) * .035;
  vec2 q = vec2(p.x * .62, p.y * 1.9); float s = 0., g = .5;
  for (int i = 0; i < 7; i++) { s += noise(vec3(q, 3. + float(i))) * g; q = mat2(.96, .28, -.28, .96) * q * vec2(2.08, 1.96) + 3.7; g *= .52; }
  return pow(smoothstep(.43, .86, s), 1.25) * smoothstep(.36, .62, noise(vec3(p * .42 + 4.2, 6.))) * smoothstep(.1, .3, d.y) * .54;
}
void main() {
  vec2 uv = (gl_FragCoord.xy + at) / vec2(${W}., ${H}.);
  float a = uv.x * 6.2831853, e = uv.y * 1.5707963;
  vec3 d = vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a));
  if (d.y < .025) { o = vec4(0.); return; }
  float R = 60000., b = R * d.y, t0 = -b + sqrt(b * b + 2. * R * LOW + LOW * LOW), t1 = -b + sqrt(b * b + 2. * R * TOP + TOP * TOP);
  float n = 150., s = clamp((t1 - t0) / n, 6., 60.), t = t0 + s * jitter(gl_FragCoord.xy + at), T = 1., L = 0., A = 0.;
  float cosS = dot(d, SUN), phase = mix(.62, 1.5, pow(max(cosS, 0.), 3.));
  for (int i = 0; i < 420 && t < t1 && T > .01; i++) {
    vec3 p = d * t; p.y += dot(p.xz, p.xz) / (2. * R);
    float k = density(p, true);
    if (k > .003) {
      float deep = 0., g = 26.;
      for (int j = 0; j < 7; j++) { deep += density(p + SUN * g, j < 2) * g; g *= 1.62; }
      float h = (p.y - LOW) / (TOP - LOW), sun = exp(-deep * .013) * .86 + exp(-deep * .0028) * .34;
      float powder = 1. - .55 * exp(-k * 7.), light = sun * phase * powder + .2 + .22 * h;
      float ext = k * s * .04, step1 = 1. - exp(-ext);
      L += T * step1 * light; A += T * step1; T *= exp(-ext);
    }
    t += s;
  }
  float far = smoothstep(.025, .075, d.y);
  A *= far; float v = veil(d) * (1. - A), all = A + v;
  o = vec4(clamp((L / max(A / max(far, 1e-3), 1e-3) / 1.45 * A + .8 * v) / max(all, 1e-3), 0., 1.), all, 0., 1.);
}`;
const b = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage();
const parts = await p.evaluate(async ({ frag, W, H, TILE }) => {
  const c = new OffscreenCanvas(TILE, TILE), g = c.getContext("webgl2"), prog = g.createProgram();
  for (const [k, src] of [[g.VERTEX_SHADER, "#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}"], [g.FRAGMENT_SHADER, frag]]) { const s = g.createShader(k); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); g.attachShader(prog, s); }
  g.linkProgram(prog); g.useProgram(prog); g.viewport(0, 0, TILE, TILE);
  const u = g.getUniformLocation(prog, "at"), all = new Uint8Array(W * H * 2), px = new Uint8Array(TILE * TILE * 4);
  for (let y = 0; y < H; y += TILE) for (let x = 0; x < W; x += TILE) {
    g.uniform2f(u, x, y); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, TILE, TILE, g.RGBA, g.UNSIGNED_BYTE, px);
    for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { const k = (j * TILE + i) * 4, o = ((y + j) * W + x + i) * 2; all[o] = px[k]; all[o + 1] = px[k + 1]; }
  }
  let s = ""; for (let i = 0; i < all.length; i += 32768) s += String.fromCharCode(...all.subarray(i, i + 32768));
  return btoa(s);
}, { frag, W, H, TILE });
await b.close();
const raw = Buffer.from(parts, "base64"), out = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (y * W + x) * 2, t = ((H - 1 - y) * W + x) * 3; out[t] = raw[s]; out[t + 1] = raw[s + 1]; out[t + 2] = raw[s + 1]; }
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 86, smartSubsample: true }).toFile("public/light/clouds.webp").then((r) => console.log(Math.round(r.size / 1024) + "K"));
const prev = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i++) { const l = out[i * 3] / 255, a = out[i * 3 + 1] / 255; for (let c = 0; c < 3; c++) prev[i * 3 + c] = 255 * ([0.3, 0.52, 0.8][c] * (1 - a) + a * Math.min(1, [0.42, 0.48, 0.58][c] + l * [0.75, 0.62, 0.45][c])); }
await sharp(prev, { raw: { width: W, height: H, channels: 3 } }).resize(2048).jpeg({ quality: 90 }).toFile(process.argv[2] ?? "shots/hero/clouds.jpg");
