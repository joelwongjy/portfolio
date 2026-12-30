// Cloth in small steps (XPBD): woven strain along warp and weft, soft shear, dihedral bending, body contact with friction, self contact, sewing and wind.
// clang -O3 -march=native -ffast-math -shared -o drape.dylib drape.c
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef float f; typedef struct { f x, y, z; } v3;
static inline v3 add(v3 a, v3 b) { return (v3){a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline v3 sub(v3 a, v3 b) { return (v3){a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline v3 mul(v3 a, f k) { return (v3){a.x * k, a.y * k, a.z * k}; }
static inline f dot(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline v3 cross(v3 a, v3 b) { return (v3){a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline f len(v3 a) { return sqrtf(dot(a, a)); }
#define CELL(x) ((int)floorf((x) / cell))
static unsigned hash(int x, int y, int z, unsigned m) { return ((unsigned)(x * 73856093) ^ (unsigned)(y * 19349663) ^ (unsigned)(z * 83492791)) & m; }

static v3 nearest(v3 p, v3 a, v3 b, v3 c) {
  v3 ab = sub(b, a), ac = sub(c, a), ap = sub(p, a); f d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
  v3 bp = sub(p, b); f d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b;
  f vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return add(a, mul(ab, d1 / (d1 - d3)));
  v3 cp = sub(p, c); f d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
  f vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return add(a, mul(ac, d2 / (d2 - d6)));
  f va = d3 * d6 - d5 * d4; if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) return add(b, mul(sub(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6))));
  f k = 1 / (va + vb + vc); return add(a, add(mul(ab, vb * k), mul(ac, vc * k)));
}

typedef struct { int frames, subs, keys, nv, nt, ne, npair, npin, bv, bt; f fps, warp, shear, bend, damp, thick, friction, self, mass, sewfrom, sewto; } Set;

// body: keys x bv positions; when: key times in frames; grav, wind: per frame; out: positions of the last `keep` samples
void drape(const Set *S, v3 *x, const int *tri, const f *dm /* inverse rest 2x2 */, const f *area, const int *bendv, const f *rest, const int *pairs, const int *pins, const v3 *pinat, const v3 *body, const f *when, const int *btri, const f *bfric, const f *grav, const v3 *wind, const f *im0, int every, v3 *anim, const f *bthick) {
  int n = S->nv, C = 6; v3 *p = malloc(n * sizeof(v3)), *v = calloc(n, sizeof(v3)), *b0 = malloc(S->bv * sizeof(v3)), *b1 = malloc(S->bv * sizeof(v3)), *b = malloc(S->bv * sizeof(v3)); int *cand = malloc(n * C * sizeof(int)); f *im = malloc(n * sizeof(f)); memcpy(im, im0, n * sizeof(f));
  unsigned M = (1u << 17) - 1; int *headB = malloc((M + 2) * sizeof(int)), *listB = NULL, *headS = malloc((M + 2) * sizeof(int)), *listS = malloc(n * sizeof(int)), *near = malloc(n * 48 * sizeof(int)), *nn = malloc(n * sizeof(int)); int capB = 0;
  v3 *x0 = malloc(n * sizeof(v3)); memcpy(x0, x, n * sizeof(v3)); int shot = 0; unsigned rng = 7;
  // rest-shape neighbours are skipped in self contact by pattern distance, passed through x0's own layout after sewing
  for (int fr = 0; fr < S->frames; fr++) {
    int k = 0; while (k < S->keys - 2 && when[k + 1] <= fr) k++;
    for (int e = 0; e < 2; e++) { f t = (fr + e - when[k]) / (when[k + 1] - when[k]); int kk = k; if (t > 1 && k < S->keys - 2) { kk = k + 1; t = (fr + e - when[kk]) / (when[kk + 1] - when[kk]); } t = t < 0 ? 0 : t > 1 ? 1 : t; v3 *o = e ? b1 : b0; for (int i = 0; i < S->bv; i++) o[i] = add(mul(body[kk * S->bv + i], 1 - t), mul(body[(kk + 1) * S->bv + i], t)); }
    // candidate body triangles for every particle
    f cell = .03f, reach = .024f; int total = 0;
    for (int pass = 0; pass < 2; pass++) {
      if (!pass) memset(headB, 0, (M + 2) * sizeof(int));
      for (int i = 0; i < S->bt; i++) { v3 a = b1[btri[i * 3]], q = b1[btri[i * 3 + 1]], c = b1[btri[i * 3 + 2]]; int lo[3], hi[3]; for (int j = 0; j < 3; j++) { f A = ((f *)&a)[j], B = ((f *)&q)[j], D = ((f *)&c)[j]; lo[j] = CELL(fminf(A, fminf(B, D)) - reach); hi[j] = CELL(fmaxf(A, fmaxf(B, D)) + reach); }
        for (int X = lo[0]; X <= hi[0]; X++) for (int Y = lo[1]; Y <= hi[1]; Y++) for (int Z = lo[2]; Z <= hi[2]; Z++) { unsigned h = hash(X, Y, Z, M); if (!pass) headB[h + 1]++; else listB[headB[h]++] = i; } }
      if (!pass) { for (unsigned h = 0; h <= M; h++) headB[h + 1] += headB[h]; total = headB[M + 1]; if (total > capB) { capB = total * 3 / 2; listB = realloc(listB, capB * sizeof(int)); } }
      else { for (unsigned h = M + 1; h > 0; h--) headB[h] = headB[h - 1]; headB[0] = 0; }
    }
    for (int i = 0; i < n; i++) { f best[6]; for (int c = 0; c < C; c++) { cand[i * C + c] = -1; best[c] = 1e9; } v3 q = add(x[i], mul(v[i], .5f / S->fps)); unsigned h = hash(CELL(q.x), CELL(q.y), CELL(q.z), M);
      for (int j = headB[h]; j < headB[h + 1]; j++) { int t = listB[j], dup = 0; for (int c = 0; c < C; c++) dup |= cand[i * C + c] == t; if (dup) continue; v3 a = nearest(q, b1[btri[t * 3]], b1[btri[t * 3 + 1]], b1[btri[t * 3 + 2]]); f d = len(sub(a, q)); if (d > .05f) continue; for (int c = 0; c < C; c++) if (d < best[c]) { for (int z = C - 1; z > c; z--) { best[z] = best[z - 1]; cand[i * C + z] = cand[i * C + z - 1]; } best[c] = d; cand[i * C + c] = t; break; } } }
    // self contact pairs, refreshed every frame
    memset(nn, 0, n * sizeof(int));
    if (S->self > 0) { f R = S->self * 1.7f; cell = R; memset(headS, 0, (M + 2) * sizeof(int)); for (int i = 0; i < n; i++) headS[hash(CELL(x[i].x), CELL(x[i].y), CELL(x[i].z), M) + 1]++; for (unsigned h = 0; h <= M; h++) headS[h + 1] += headS[h]; int *fill = malloc((M + 1) * sizeof(int)); memcpy(fill, headS, (M + 1) * sizeof(int)); for (int i = 0; i < n; i++) listS[fill[hash(CELL(x[i].x), CELL(x[i].y), CELL(x[i].z), M)]++] = i; free(fill);
      for (int i = 0; i < n; i++) { int X = CELL(x[i].x), Y = CELL(x[i].y), Z = CELL(x[i].z); for (int d = 0; d < 27; d++) { unsigned h = hash(X + d % 3 - 1, Y + d / 3 % 3 - 1, Z + d / 9 - 1, M); for (int j = headS[h]; j < headS[h + 1]; j++) { int o = listS[j]; if (o <= i || nn[i] >= 48) continue; v3 e = sub(x[o], x[i]); if (dot(e, e) < R * R) { v3 r = sub(((v3 *)rest)[o], ((v3 *)rest)[i]); if (dot(r, r) > S->self * S->self * 5.0f) near[i * 48 + nn[i]++] = o; } } } } }
    f dt = 1 / (S->fps * S->subs), idt2 = 1 / (dt * dt); v3 w = wind[fr];
    for (int s = 0; s < S->subs; s++) {
      f a0 = (f)s / S->subs, a1 = (f)(s + 1) / S->subs; for (int i = 0; i < S->bv; i++) b[i] = add(mul(b0[i], 1 - a1), mul(b1[i], a1));
      // aerodynamic push on every triangle
      if (dot(w, w) > 0) for (int t = 0; t < S->nt; t++) { int i = tri[t * 3], j = tri[t * 3 + 1], k2 = tri[t * 3 + 2]; v3 nr = cross(sub(x[j], x[i]), sub(x[k2], x[i])); f l = len(nr) + 1e-12f; v3 vel = mul(add(v[i], add(v[j], v[k2])), 1 / 3.f), rel = sub(w, vel); f swirl = 1 + .55f * sinf(x[i].x * 9 + fr * .31f) * sinf(x[i].y * 11 - fr * .23f); f q = .5f * 1.2f * dot(rel, nr) / l * .5f * l * swirl; f sp = len(rel); v3 F = mul(nr, q / l * sp * dt / (S->mass * area[t] + 1e-9f) / 1.0f); if (im[i] > 0) v[i] = add(v[i], mul(F, .33f)); if (im[j] > 0) v[j] = add(v[j], mul(F, .33f)); if (im[k2] > 0) v[k2] = add(v[k2], mul(F, .33f)); }
      f dk = 1 - S->damp * dt; for (int i = 0; i < n; i++) { p[i] = x[i]; if (im[i] == 0) continue; v[i].y -= 9.81f * grav[fr] * dt; v[i] = mul(v[i], dk); f sp = len(v[i]); if (sp > 6) v[i] = mul(v[i], 6 / sp); x[i] = add(x[i], mul(v[i], dt)); }
      if (S->npin) { f t; int kk = 0; f now = fr + a1; while (kk < S->keys - 2 && when[kk + 1] <= now) kk++; t = (now - when[kk]) / (when[kk + 1] - when[kk]); t = t < 0 ? 0 : t > 1 ? 1 : t; for (int i = 0; i < S->npin; i++) { v3 g = add(mul(pinat[kk * S->npin + i], 1 - t), mul(pinat[(kk + 1) * S->npin + i], t)); f soft = fr < 14 ? .02f + .98f * powf(fr / 14.f, 4) : 1; x[pins[i]] = add(x[pins[i]], mul(sub(g, x[pins[i]]), soft)); } }
      for (int i = 0; i < S->npair; i++) { int a = pairs[i * 2], c = pairs[i * 2 + 1]; f k3 = fr < S->sewto ? .02f + .5f * powf(fr / S->sewto, 2) : .5f; v3 d = mul(sub(x[c], x[a]), k3); f l = len(d), m = .0025f; if (l > m) d = mul(d, m / l); if (im[a] > 0) x[a] = add(x[a], d); if (im[c] > 0) x[c] = sub(x[c], d); }
      for (int t = 0; t < S->nt; t++) {
        int i = tri[t * 3], j = tri[t * 3 + 1], k2 = tri[t * 3 + 2]; const f *D = dm + t * 4; f ws = im[i], wj = im[j], wk = im[k2];
        for (int c = 0; c < 3; c++) {
          v3 e1 = sub(x[j], x[i]), e2 = sub(x[k2], x[i]), U = add(mul(e1, D[0]), mul(e2, D[2])), W = add(mul(e1, D[1]), mul(e2, D[3])); f con, al; v3 gj, gk;
          if (c < 2) { v3 q = c ? W : U; f l = len(q); con = l - 1; if (con < 0) con *= .9f; v3 u = mul(q, 1 / (l + 1e-9f)); gj = mul(u, D[c]); gk = mul(u, D[2 + c]); al = 1 / S->warp; }
          else { con = dot(U, W); gj = add(mul(W, D[0]), mul(U, D[1])); gk = add(mul(W, D[2]), mul(U, D[3])); al = 1 / S->shear; }
          v3 gi = mul(add(gj, gk), -1); f den = ws * dot(gi, gi) + wj * dot(gj, gj) + wk * dot(gk, gk) + al * idt2 / area[t]; if (den < 1e-9f) continue; f la = -con / den; x[i] = add(x[i], mul(gi, la * ws)); x[j] = add(x[j], mul(gj, la * wj)); x[k2] = add(x[k2], mul(gk, la * wk));
        }
      }
      for (int e = 0; e < S->ne; e++) { // dihedral bending about edge a-b with wings c, d
        int A = bendv[e * 4], B = bendv[e * 4 + 1], Q = bendv[e * 4 + 2], D = bendv[e * 4 + 3]; v3 p2 = sub(x[B], x[A]), p3 = sub(x[Q], x[A]), p4 = sub(x[D], x[A]), n1 = cross(p2, p3), n2 = cross(p2, p4); f l1 = len(n1), l2 = len(n2); if (l1 < 1e-9f || l2 < 1e-9f) continue; n1 = mul(n1, 1 / l1); n2 = mul(n2, 1 / l2); f d = dot(n1, n2); d = d < -1 ? -1 : d > 1 ? 1 : d; f si = sqrtf(1 - d * d); if (si < 1e-4f) continue;
        v3 q3 = mul(add(cross(p2, n2), mul(cross(n1, p2), d)), 1 / l1), q4 = mul(add(cross(p2, n1), mul(cross(n2, p2), d)), 1 / l2), q2 = sub(mul(add(cross(p3, n2), mul(cross(n1, p3), d)), -1 / l1), mul(add(cross(p4, n1), mul(cross(n2, p4), d)), 1 / l2)), q1 = mul(add(q2, add(q3, q4)), -1);
        f sum = im[A] * dot(q1, q1) + im[B] * dot(q2, q2) + im[Q] * dot(q3, q3) + im[D] * dot(q4, q4) + idt2 / S->bend * si * si; if (sum < 1e-9f) continue; f la = -(acosf(d) - 3.14159265f) * si / sum; la = la > 1e3f ? 1e3f : la < -1e3f ? -1e3f : la; x[A] = add(x[A], mul(q1, la * im[A])); x[B] = add(x[B], mul(q2, la * im[B])); x[Q] = add(x[Q], mul(q3, la * im[Q])); x[D] = add(x[D], mul(q4, la * im[D])); }
      if (S->self > 0 && s % 2 == 0) for (int i = 0; i < n; i++) for (int j = 0; j < nn[i]; j++) { int o = near[i * 48 + j]; v3 e = sub(x[o], x[i]); f l = len(e), w2 = im[i] + im[o]; if (l >= S->self || w2 == 0 || l < 1e-8f) continue; v3 u = mul(e, (S->self - l) / l / w2 * .7f); x[i] = sub(x[i], mul(u, im[i])); x[o] = add(x[o], mul(u, im[o])); v3 vi = sub(x[i], p[i]), vo = sub(x[o], p[o]), av = mul(add(vi, vo), .5f); if (im[i] > 0) x[i] = add(x[i], mul(sub(av, vi), .15f)); if (im[o] > 0) x[o] = add(x[o], mul(sub(av, vo), .15f)); }
      for (int i = 0; i < n; i++) if (im[i] > 0) for (int c = 0; c < C; c++) { int t = cand[i * C + c]; if (t < 0) break; int A = btri[t * 3], B = btri[t * 3 + 1], D = btri[t * 3 + 2]; v3 nr = cross(sub(b[B], b[A]), sub(b[D], b[A])); f l = len(nr); if (l < 1e-12f) continue; nr = mul(nr, 1 / l); v3 q = nearest(x[i], b[A], b[B], b[D]), e = sub(x[i], q); f h = dot(e, nr), d = len(e), th = S->thick * bthick[t]; if (d > .03f) continue; f push; v3 dir; if (h >= 0) { if (d >= th) continue; dir = d > 1e-6f ? mul(e, 1 / d) : nr; push = th - d; } else { if (d > .026f || -h < d * .6f) continue; dir = nr; push = th - h; } if (push > .004f) push = .004f; x[i] = add(x[i], mul(dir, push));
        // friction against the moving skin
        f u1 = 1 / 3.f; v3 mv = add(mul(sub(b1[A], b0[A]), u1), add(mul(sub(b1[B], b0[B]), u1), mul(sub(b1[D], b0[D]), u1))); mv = mul(mv, 1.f / S->subs); v3 r = sub(sub(x[i], p[i]), mv); r = sub(r, mul(dir, dot(r, dir))); f rl = len(r), mu = S->friction * bfric[t] * (push + 2e-5f); if (rl > 1e-9f) x[i] = sub(x[i], mul(r, rl < mu ? 1 : mu / rl)); }
      for (int i = 0; i < n; i++) v[i] = mul(sub(x[i], p[i]), 1 / dt);
    }
    if (every && fr % every == every - 1) memcpy(anim + n * shot++, x, n * sizeof(v3));
  }
  free(p); free(v); free(b0); free(b1); free(b); free(cand); free(headB); free(listB); free(headS); free(listS); free(near); free(nn); free(x0); free(im);
}
