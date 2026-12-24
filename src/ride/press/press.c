// Turns a WebP picture into ready-made graphics-memory blocks: decode, mip chain, then BC7 (computers) or ASTC 4x4 (phones).
// Everything happens in plain memory, so what reaches the graphics chip does not depend on the browser's own picture decoding.
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include "webp/decode.h"
typedef float v4 __attribute__((vector_size(16)));
typedef int32_t i4 __attribute__((vector_size(16)));
#define EXPORT(n) __attribute__((export_name(n)))
static inline float sum(v4 a) { return a[0] + a[1] + a[2] + a[3]; }
static inline float dot(v4 a, v4 b) { return sum(a * b); }
static inline v4 clamp(v4 a) { v4 z = {0, 0, 0, 0}, m = {255, 255, 255, 255}; i4 l = a < z, h = a > m; a = (v4)((i4)a & ~l); return (v4)(((i4)m & h) | ((i4)a & ~h)); }
static inline int near(float x, int top) { int i = (int)(x + .5f); return x < 0 ? 0 : i > top ? top : i; }

static uint8_t trit[243];
static uint8_t near192[256], near48[256], real192[192], real48[48];
static uint16_t lin[256]; static uint8_t back[4097];
static int ready;
static const uint8_t W12[12] = {0, 5, 11, 17, 23, 28, 36, 41, 47, 53, 59, 64}, S12[12] = {0, 4, 8, 2, 6, 10, 11, 7, 3, 9, 5, 1};
static const uint8_t B4[16] = {0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64}, B2[4] = {0, 21, 43, 64};
static uint8_t A16[16], A8[8];
static const uint8_t A4[4] = {0, 21, 43, 64};

static void setup(void) {
  if (ready) return; ready = 1;
  memset(trit, 0, sizeof trit); uint8_t got[243] = {0};
  for (int t = 0; t < 256; t++) {
    int c, t0, t1, t2, t3, t4;
    if (((t >> 2) & 7) == 7) { c = ((t >> 5) << 2) | (t & 3); t4 = t3 = 2; } else { c = t & 31; if (((t >> 5) & 3) == 3) { t4 = 2; t3 = t >> 7; } else { t4 = t >> 7; t3 = (t >> 5) & 3; } }
    if ((c & 3) == 3) { t2 = 2; t1 = c >> 4; t0 = (((c >> 3) & 1) << 1) | (((c >> 2) & 1) & ~((c >> 3) & 1)); }
    else if (((c >> 2) & 3) == 3) { t2 = 2; t1 = 2; t0 = c & 3; }
    else { t2 = c >> 4; t1 = (c >> 2) & 3; t0 = (((c >> 1) & 1) << 1) | ((c & 1) & ~((c >> 1) & 1)); }
    int k = t0 + 3 * (t1 + 3 * (t2 + 3 * (t3 + 3 * t4)));
    if (!got[k]) { got[k] = 1; trit[k] = t; }
  }
  for (int v = 0; v < 192; v++) { int m = v & 63, d = v >> 6, a = (m & 1) ? 511 : 0, h = m >> 1, b = (h << 4) | (h >> 4), t = d * 5 + b; t ^= a; real192[v] = (a & 128) | (t >> 2); }
  for (int v = 0; v < 48; v++) { int m = v & 15, d = v >> 4, a = (m & 1) ? 511 : 0, h = m >> 1, b = (h << 6) | h, t = d * 22 + b; t ^= a; real48[v] = (a & 128) | (t >> 2); }
  for (int x = 0; x < 256; x++) { int e = 999; for (int v = 0; v < 192; v++) { int d = abs(real192[v] - x); if (d < e) { e = d; near192[x] = v; } } e = 999; for (int v = 0; v < 48; v++) { int d = abs(real48[v] - x); if (d < e) { e = d; near48[x] = v; } } }
  for (int i = 0; i < 16; i++) { int w = (i << 2) | (i >> 2); A16[i] = w > 32 ? w + 1 : w; }
  for (int i = 0; i < 8; i++) { int w = (i << 3) | i; A8[i] = w > 32 ? w + 1 : w; }
  for (int i = 0; i < 256; i++) { float c = i / 255.f; lin[i] = (uint16_t)((c <= .04045f ? c / 12.92f : powf((c + .055f) / 1.055f, 2.4f)) * 65535.f + .5f); }
  for (int i = 0; i <= 4096; i++) { float c = i / 4096.f; c = c <= .0031308f ? c * 12.92f : 1.055f * powf(c, 1 / 2.4f) - .055f; back[i] = (uint8_t)(c * 255.f + .5f); }
}

typedef struct { uint64_t a, b; int at; } Bits;
static inline void put(Bits *o, uint64_t v, int n) { if (o->at < 64) { o->a |= v << o->at; if (o->at + n > 64) o->b |= v >> (64 - o->at); } else o->b |= v << (o->at - 64); o->at += n; }

// The straight line through sixteen colours that they stray from least. `keep` blanks the channels that travel separately.
static void line(const v4 *p, v4 keep, v4 *e0, v4 *e1) {
  v4 mean = {0}, lo = p[0], hi = p[0];
  for (int i = 0; i < 16; i++) { mean += p[i]; i4 l = p[i] < lo, h = p[i] > hi; lo = (v4)(((i4)p[i] & l) | ((i4)lo & ~l)); hi = (v4)(((i4)p[i] & h) | ((i4)hi & ~h)); }
  mean = mean * (1 / 16.f);
  v4 c0 = {0}, c1 = {0}, c2 = {0}, c3 = {0};
  for (int i = 0; i < 16; i++) { v4 d = (p[i] - mean) * keep; c0 += d * d[0]; c1 += d * d[1]; c2 += d * d[2]; c3 += d * d[3]; }
  v4 a = c0; float best = c0[0]; if (c1[1] > best) { best = c1[1]; a = c1; } if (c2[2] > best) { best = c2[2]; a = c2; } if (c3[3] > best) { best = c3[3]; a = c3; }
  if (best < .01f) { *e0 = mean; *e1 = mean; return; }
  for (int k = 0; k < 4; k++) { v4 n = c0 * a[0] + c1 * a[1] + c2 * a[2] + c3 * a[3]; float l = dot(n, n); if (l < 1e-9f) break; a = n * (1.f / sqrtf(l)); }
  a = a * (1.f / sqrtf(dot(a, a) + 1e-12f));
  float from = 1e9f, to = -1e9f;
  for (int i = 0; i < 16; i++) { float t = dot(p[i] - mean, a); if (t < from) from = t; if (t > to) to = t; }
  *e0 = clamp(mean + a * from); *e1 = clamp(mean + a * to);
}
// Picks the nearest of n steps for each pixel; returns the squared error. ch masks which channels are judged.
static float pick(const v4 *p, v4 a, v4 b, v4 ch, const uint8_t *w, int n, uint8_t *out) {
  v4 d = (b - a) * ch; float l = dot(d, d), s = l > 0 ? (n - 1) / l : 0, err = 0;
  v4 step[16]; for (int k = 0; k < n; k++) step[k] = a + (b - a) * (w[k] / 64.f);
  for (int i = 0; i < 16; i++) {
    int k = near(dot((p[i] - a), d) * s, n - 1); v4 r = (p[i] - step[k]) * ch; float e = dot(r, r);
    out[i] = k; err += e;
  }
  return err;
}
// Given the chosen steps, the ends that fit best (least squares).
static void fit(const v4 *p, const uint8_t *w, const uint8_t *k, v4 *a, v4 *b) {
  float aa = 0, ab = 0, bb = 0; v4 pa = {0}, pb = {0};
  for (int i = 0; i < 16; i++) { float t = w[k[i]] / 64.f, s = 1 - t; aa += s * s; ab += s * t; bb += t * t; pa += p[i] * s; pb += p[i] * t; }
  float det = aa * bb - ab * ab; if (det < 1e-4f) return; det = 1 / det;
  *a = clamp((pa * bb - pb * ab) * det); *b = clamp((pb * aa - pa * ab) * det);
}

static const v4 ALL = {1, 1, 1, 1}, RGB = {1, 1, 1, 0}, ALPHA = {0, 0, 0, 1};

static v4 end7(v4 e, int q[4], int *bit, int full) {     // seven bits and one shared low bit
  float best = 1e18f; v4 got = e;
  for (int s = 0; s < 2; s++) { if (full && !s) continue; v4 r; int t[4]; float x = 0; for (int c = 0; c < 4; c++) { t[c] = near((e[c] - s) * .5f, 127); r[c] = t[c] * 2 + s; x += (r[c] - e[c]) * (r[c] - e[c]); } if (x < best) { best = x; got = r; *bit = s; memcpy(q, t, 16); } }
  return got;
}
static void bc7(const v4 *p, int solid, uint64_t *out) {
  v4 e0, e1; line(p, ALL, &e0, &e1);
  int q0[4], q1[4], s0, s1, b0[4], b1[4], t0, t1; uint8_t k[16], kb[16]; float err = 1e18f;
  for (int turn = 0; turn < 3; turn++) {
    v4 r0 = end7(e0, q0, &s0, solid), r1 = end7(e1, q1, &s1, solid); float e = pick(p, r0, r1, ALL, B4, 16, k);
    if (e < err) { err = e; memcpy(b0, q0, 16); memcpy(b1, q1, 16); t0 = s0; t1 = s1; memcpy(kb, k, 16); } else if (turn) break;
    if (err < 16) break;
    fit(p, B4, k, &e0, &e1);
  }
  Bits o = {0};
  if (!solid && err > 96) {     // see-through edges: let the alpha go its own way (mode 5)
    v4 c0, c1; line(p, RGB, &c0, &c1); float a0 = 255, a1 = 0, ce; int r0[4], r1[4]; uint8_t kc[16], ka[16];
    for (int i = 0; i < 16; i++) { float a = p[i][3]; if (a < a0) a0 = a; if (a > a1) a1 = a; }
    for (int turn = 0; ; turn++) { v4 x, y; for (int c = 0; c < 3; c++) { r0[c] = near(c0[c] * 127 / 255, 127); r1[c] = near(c1[c] * 127 / 255, 127); x[c] = (r0[c] << 1) | (r0[c] >> 6); y[c] = (r1[c] << 1) | (r1[c] >> 6); } x[3] = y[3] = 0; ce = pick(p, x, y, RGB, B2, 4, kc); if (turn) break; fit(p, B2, kc, &c0, &c1); }
    int A0 = near(a0, 255), A1 = near(a1, 255); v4 x = {0, 0, 0, A0}, y = {0, 0, 0, A1}; ce += pick(p, x, y, ALPHA, B2, 4, ka);
    if (ce < err) {
      if (kc[0] > 1) { for (int c = 0; c < 3; c++) { int t = r0[c]; r0[c] = r1[c]; r1[c] = t; } for (int i = 0; i < 16; i++) kc[i] = 3 - kc[i]; }
      if (ka[0] > 1) { int t = A0; A0 = A1; A1 = t; for (int i = 0; i < 16; i++) ka[i] = 3 - ka[i]; }
      put(&o, 32, 6); put(&o, 0, 2); for (int c = 0; c < 3; c++) { put(&o, r0[c], 7); put(&o, r1[c], 7); } put(&o, A0, 8); put(&o, A1, 8);
      for (int i = 0; i < 16; i++) put(&o, kc[i], i ? 2 : 1); for (int i = 0; i < 16; i++) put(&o, ka[i], i ? 2 : 1);
      out[0] = o.a; out[1] = o.b; return;
    }
  }
  if (kb[0] > 7) { for (int c = 0; c < 4; c++) { int t = b0[c]; b0[c] = b1[c]; b1[c] = t; } int t = t0; t0 = t1; t1 = t; for (int i = 0; i < 16; i++) kb[i] = 15 - kb[i]; }
  put(&o, 64, 7); for (int c = 0; c < 4; c++) { put(&o, b0[c], 7); put(&o, b1[c], 7); } put(&o, t0, 1); put(&o, t1, 1);
  for (int i = 0; i < 16; i++) put(&o, kb[i], i ? 4 : 3);
  out[0] = o.a; out[1] = o.b;
}

static void trits(Bits *o, const uint8_t *v, int n, int bits) {     // ASTC packs numbers below 3·2^b five at a time
  static const uint8_t from[5] = {0, 2, 4, 5, 7}, wide[5] = {2, 2, 1, 2, 1};
  for (int i = 0; i < n; i += 5) { int k = 0, m = 1; for (int j = 0; j < 5; j++, m *= 3) k += m * (i + j < n ? v[i + j] >> bits : 0); int t = trit[k]; for (int j = 0; j < 5 && i + j < n; j++) { put(o, v[i + j] & ((1 << bits) - 1), bits); put(o, (t >> from[j]) & ((1 << wide[j]) - 1), wide[j]); } }
}
static uint64_t mirror(uint64_t v) { v = __builtin_bswap64(v); v = ((v >> 4) & 0x0f0f0f0f0f0f0f0full) | ((v & 0x0f0f0f0f0f0f0f0full) << 4); v = ((v >> 2) & 0x3333333333333333ull) | ((v & 0x3333333333333333ull) << 2); return ((v >> 1) & 0x5555555555555555ull) | ((v & 0x5555555555555555ull) << 1); }
typedef struct { int mode, n, qmax; const uint8_t *w; const uint8_t *near, *real; } Way;
static v4 snap(v4 e, const Way *y, uint8_t q[4]) { v4 r; for (int c = 0; c < 4; c++) { int x = near(e[c], 255); if (y->near) { q[c] = y->near[x]; r[c] = y->real[q[c]]; } else { q[c] = x; r[c] = x; } } return r; }
static float tryway(const v4 *p, v4 e0, v4 e1, const Way *y, uint8_t b0[4], uint8_t b1[4], uint8_t kb[16]) {
  float err = 1e18f; uint8_t q0[4], q1[4], k[16];
  for (int turn = 0; turn < 3; turn++) { v4 r0 = snap(e0, y, q0), r1 = snap(e1, y, q1); float e = pick(p, r0, r1, ALL, y->w, y->n, k); if (e < err) { err = e; memcpy(b0, q0, 4); memcpy(b1, q1, 4); memcpy(kb, k, 16); } else if (turn) break; if (err < 16) break; fit(p, y->w, k, &e0, &e1); }
  return err;
}
static void astc(const v4 *p, int solid, uint64_t *out) {
  const Way w12 = {593, 12, 255, W12, 0, 0}, w16 = {578, 16, 191, A16, near192, real192}, s16 = {578, 16, 47, A16, near48, real48}, s8 = {83, 8, 191, A8, near192, real192};
  v4 e0, e1; line(p, ALL, &e0, &e1); uint8_t a[4], b[4], k[16], a2[4], b2[4], k2[16]; const Way *y; float err;
  if (solid) { y = &w12; err = tryway(p, e0, e1, y, a, b, k); if (err > 64) { float e = tryway(p, e0, e1, &w16, a2, b2, k2); if (e < err) { err = e; y = &w16; memcpy(a, a2, 4); memcpy(b, b2, 4); memcpy(k, k2, 16); } } }
  else { y = &s8; err = tryway(p, e0, e1, y, a, b, k); if (err > 64) { float e = tryway(p, e0, e1, &s16, a2, b2, k2); if (e < err) { err = e; y = &s16; memcpy(a, a2, 4); memcpy(b, b2, 4); memcpy(k, k2, 16); } } }
  Bits o = {0}, t = {0};
  if (!solid && err > 96) {     // two sets of steps, one for colour and one for alpha
    v4 c0, c1; line(p, RGB, &c0, &c1); float lo = 255, hi = 0, e; for (int i = 0; i < 16; i++) { float x = p[i][3]; if (x < lo) lo = x; if (x > hi) hi = x; }
    uint8_t q0[4], q1[4], kc[16], ka[16]; v4 r0, r1;
    for (int turn = 0; ; turn++) { c0[3] = lo; c1[3] = hi; r0 = snap(c0, &s16, q0); r1 = snap(c1, &s16, q1); e = pick(p, r0, r1, RGB, A4, 4, kc); if (turn) break; fit(p, A4, kc, &c0, &c1); }
    e += pick(p, r0, r1, ALPHA, A4, 4, ka);
    if (e < err) {
      int flip = r1[0] + r1[1] + r1[2] < r0[0] + r0[1] + r0[2]; uint8_t v[8]; for (int c = 0; c < 4; c++) { v[c * 2] = flip ? q1[c] : q0[c]; v[c * 2 + 1] = flip ? q0[c] : q1[c]; }
      put(&o, 1090, 11); put(&o, 0, 2); put(&o, 12, 4); trits(&o, v, 8, 4);
      for (int i = 0; i < 16; i++) { put(&t, flip ? 3 - kc[i] : kc[i], 2); put(&t, flip ? 3 - ka[i] : ka[i], 2); }
      o.b |= 0; o.at = 128 - 64 - 2; put(&o, 3, 2); out[0] = o.a; out[1] = o.b | mirror(t.a); return;
    }
  }
  int s0 = 0, s1 = 0; for (int c = 0; c < 3; c++) { s0 += y->real ? y->real[a[c]] : a[c]; s1 += y->real ? y->real[b[c]] : b[c]; }
  int flip = s1 < s0, n = solid ? 6 : 8; uint8_t v[8]; for (int c = 0; c < 4; c++) { v[c * 2] = flip ? b[c] : a[c]; v[c * 2 + 1] = flip ? a[c] : b[c]; }
  if (flip) for (int i = 0; i < 16; i++) k[i] = y->n - 1 - k[i];
  put(&o, y->mode, 11); put(&o, 0, 2); put(&o, solid ? 8 : 12, 4);
  if (y->qmax == 255) for (int i = 0; i < n; i++) put(&o, v[i], 8); else trits(&o, v, n, y->qmax == 191 ? 6 : 4);
  if (y->n == 12) { uint8_t z[16]; for (int i = 0; i < 16; i++) z[i] = S12[k[i]]; trits(&t, z, 16, 2); } else for (int i = 0; i < 16; i++) put(&t, k[i], y->n == 16 ? 4 : 3);
  out[0] = o.a | mirror(t.b); out[1] = o.b | mirror(t.a);
}

static void shrink(const uint8_t *a, int w, int h, uint8_t *b, int srgb) {
  int W = w > 1 ? w / 2 : 1, H = h > 1 ? h / 2 : 1;
  for (int y = 0; y < H; y++) { const uint8_t *r = a + (size_t)y * 2 * w * 4, *s = h > 1 ? r + w * 4 : r; int o = w > 1 ? 4 : 0;
    for (int x = 0; x < W; x++, b += 4) { const uint8_t *p = r + x * 8, *q = s + x * 8;
      for (int c = 0; c < 4; c++) b[c] = srgb && c < 3 ? back[(lin[p[c]] + lin[p[c + o]] + lin[q[c]] + lin[q[c + o]] + 32) >> 6] : (p[c] + p[c + o] + q[c] + q[c + o] + 2) >> 2; } }
}
static uint32_t info[80];
// kind 0 leaves it as plain pixels, 1 is BC7, 2 is ASTC. `plan` is null for an ordinary picture. Otherwise the file holds grey planes one under
// another and plan says for each channel which plane it is (-1 a constant, -2 what is left of a unit normal), then the darkest and brightest value of each.
// Returns a table: width, height, levels, bytes in all, address, one pixel, the mean, whether solid, then per level its width, height, offset and size.
EXPORT("make") uint32_t *make(const uint8_t *file, int len, int kind, int srgb, int flip, int skip, const int32_t *plan) {
  setup(); memset(info, 0, sizeof info);
  int w, h, see = 0; WebPBitstreamFeatures f; if (WebPGetFeatures(file, len, &f) != VP8_STATUS_OK) return 0; w = f.width; h = f.height;
  uint8_t *px;
  if (plan) {
    int n = 0; for (int c = 0; c < 4; c++) if (plan[c] >= n) n = plan[c] + 1; h /= n;
    int cw = (w + 1) / 2, ch = (h * n + 1) / 2; size_t ys = (size_t)w * h * n, cs = (size_t)cw * ch;
    uint8_t *y = malloc(ys + cs * 2); if (!y) return 0;
    if (!WebPDecodeYUVInto(file, len, y, ys, w, y + ys, cs, cw, y + ys + cs, cs, cw)) { free(y); return 0; }
    px = malloc((size_t)w * h * 4 * 4 / 3 + 1024); if (!px) { free(y); return 0; }
    for (int c = 0; c < 4; c++) { int lo = plan[4 + c], hi = plan[8 + c]; size_t m = (size_t)w * h;
      if (plan[c] >= 0) { uint8_t t[256]; for (int i = 0; i < 256; i++) { float v = (i - 16) / 219.f; v = v < 0 ? 0 : v > 1 ? 1 : v; v = lo + (hi - lo) * v + .5f; t[i] = (uint8_t)(v < 0 ? 0 : v > 255 ? 255 : v); } const uint8_t *s = y + plan[c] * m; for (size_t i = 0; i < m; i++) px[i * 4 + c] = t[s[i]]; if (c == 3) see = 1; }
      else if (plan[c] == -1) for (size_t i = 0; i < m; i++) px[i * 4 + c] = lo; }
    if (plan[2] == -2) for (size_t i = 0, m = (size_t)w * h; i < m; i++) { float a = px[i * 4] / 127.5f - 1, b = px[i * 4 + 1] / 127.5f - 1, d = 1 - a * a - b * b; px[i * 4 + 2] = (uint8_t)(((d > 0 ? sqrtf(d) : 0) + 1) * 127.5f + .5f); }
    free(y);
  } else {
    px = malloc((size_t)w * h * 4 * 4 / 3 + 1024); if (!px) return 0; see = f.has_alpha;
    if (!WebPDecodeRGBAInto(file, len, px, (size_t)w * h * 4, w * 4)) { free(px); return 0; }
  }
  if (flip) { uint8_t *t = malloc(w * 4); for (int y = 0; y < h / 2; y++) { memcpy(t, px + (size_t)y * w * 4, w * 4); memcpy(px + (size_t)y * w * 4, px + (size_t)(h - 1 - y) * w * 4, w * 4); memcpy(px + (size_t)(h - 1 - y) * w * 4, t, w * 4); } free(t); }
  while (skip-- > 0) { shrink(px, w, h, px, srgb); w = w > 1 ? w / 2 : 1; h = h > 1 ? h / 2 : 1; }
  int levels = 0; uint32_t size = 0; for (int a = w, b = h; ; a = a > 1 ? a / 2 : 1, b = b > 1 ? b / 2 : 1) { uint32_t *r = info + 8 + levels++ * 4; r[0] = a; r[1] = b; r[2] = size; r[3] = kind ? ((a + 3) / 4) * ((b + 3) / 4) * 16 : a * b * 4; size += r[3]; if (a == 1 && b == 1) break; }
  uint8_t *out = kind ? malloc(size) : px, *lv = px; if (!out) { free(px); return 0; }
  int solid = 1; if (see) for (int i = 0; i < w * h; i++) if (px[i * 4 + 3] != 255) { solid = 0; break; }
  int cx = w / 4 + 1, cy = h / 4 + 1; memcpy(info + 5, px + ((size_t)cy * w + cx) * 4, 4);
  for (int l = 0; l < levels; l++) { uint32_t *r = info + 8 + l * 4; int a = r[0], b = r[1]; uint8_t *next = kind ? lv + (size_t)a * b * 4 : out + (l + 1 < levels ? r[6] : 0);
    if (l + 1 < levels) shrink(lv, a, b, next, srgb); else memcpy(info + 6, lv, 4);
    if (kind) { uint64_t *o = (uint64_t *)(out + r[2]); v4 p[16];
      for (int y = 0; y < b; y += 4) for (int x = 0; x < a; x += 4, o += 2) { for (int j = 0; j < 4; j++) { const uint8_t *s = lv + (size_t)(y + j < b ? y + j : b - 1) * a * 4; for (int i = 0; i < 4; i++) { const uint8_t *q = s + (x + i < a ? x + i : a - 1) * 4; p[j * 4 + i] = (v4){q[0], q[1], q[2], q[3]}; } } if (kind == 1) bc7(p, solid, o); else astc(p, solid, o); } }
    lv = next; }
  if (kind) free(px);
  info[0] = w; info[1] = h; info[2] = levels; info[3] = size; info[4] = (uint32_t)(uintptr_t)out; info[7] = solid; return info;
}
EXPORT("take") void *take(uint32_t n) { return malloc(n); }
EXPORT("give") void give(void *p) { free(p); }
