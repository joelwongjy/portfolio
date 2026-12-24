"""Small tiling surfaces shared by everything: poplin, twill, vinyl grain, moulded plastic, rib knit, skin, and one sheet of dust and scuffs. RG normal, B tone."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
N = 512; g = np.random.default_rng(11); y, x = np.mgrid[0:N, 0:N] / N; TAU = 2 * np.pi
f = np.hypot(*np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N))
def band(c, w, seed=None): r = np.real(np.fft.ifft2(np.fft.fft2((g if seed is None else np.random.default_rng(seed)).normal(size=(N, N))) * np.exp(-((np.log(f + 1e-3) - np.log(c)) / w) ** 2))); return r / r.std()
def cells(n, seed, jit=.8):
    r = np.random.default_rng(seed); p = (np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing="ij"), -1) + .5 + (r.random((n, n, 2)) - .5) * jit) / n; a = np.full((N, N), 9.); b = np.full((N, N), 9.); ci, cj = (y * n).astype(int), (x * n).astype(int)
    for di in (-2, -1, 0, 1, 2):
        for dj in (-2, -1, 0, 1, 2): i, j = ci + di, cj + dj; q = p[i % n, j % n]; d = np.hypot(y - q[..., 0] - np.floor(i / n), x - q[..., 1] - np.floor(j / n)); b = np.minimum(b, np.maximum(d, a)); a = np.minimum(a, d)
    return a * n, b * n
def layer(h, slope, tone):
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; k = slope / np.percentile(np.hypot(gx, gy), 90); gx, gy = gx * k, gy * k; s = 1 / np.sqrt(1 + gx ** 2 + gy ** 2); return np.stack([.5 - gx * s * .5, .5 - gy * s * .5, np.clip(.5 + tone, 0, 1)], -1)


def weave(n, twill=False):
    wx, wy = band(3, .9) * .10, band(3, .9) * .10; u, v = (x * n + wx), (y * n + wy); i, j = np.floor(u).astype(int), np.floor(v).astype(int); su = 1 + .16 * np.clip(np.random.default_rng(1).normal(size=n), -1.5, 1.5)[i % n]; sv = 1 + .16 * np.clip(np.random.default_rng(2).normal(size=n), -1.5, 1.5)[j % n]; a, b = np.abs((u % 1) - .5) * 2, np.abs((v % 1) - .5) * 2
    over = ((i + j) % 3 != 0) if twill else ((i + j) % 2 == 0); warp = np.sqrt(np.clip(1 - a ** 2, 0, 1)) * (.62 + .38 * np.cos((v % 1 - .5) * np.pi)) * su; weft = np.sqrt(np.clip(1 - b ** 2, 0, 1)) * (.62 + .38 * np.cos((u % 1 - .5) * np.pi)) * sv; h = np.where(over, warp + .35, weft); return h
def blur(h, k): return np.real(np.fft.ifft2(np.fft.fft2(h) * np.exp(-(f / k) ** 2)))


def main():
    L = []
    h = blur(weave(48), 150); L.append(layer(h, .55, (h - h.mean()) * .28 + band(5, 1.0) * .018))
    h = blur(weave(48, True), 150); L.append(layer(h, .60, (h - h.mean()) * .30 + band(5, 1.0) * .022))
    a, b = cells(26, 4); c, d = cells(52, 5); h = np.clip((b - a) * 2.2, 0, 1) ** .6 + .35 * np.clip((d - c) * 2, 0, 1) ** .6 + .06 * band(60, .5); L.append(layer(blur(h, 170), .42, (np.clip((b - a) * 2.2, 0, 1) - .75) * .25))
    h = band(70, .45) + .4 * band(24, .4); L.append(layer(h, .22, band(6, 1.) * .02))
    u = (x * 24) % 1; k = np.abs(((y * 42 + np.abs(u - .5) * 1.1) % 1) - .5) * 2; h = np.sin(u * np.pi) ** .7 + .35 * k * np.sin(u * np.pi); L.append(layer(blur(h, 170), .75, (np.sin(u * np.pi) - .64) * .34))
    a, b = cells(34, 7, 1.); h = np.clip((b - a) * 1.8, 0, 1) ** .7 + .25 * band(90, .5); L.append(layer(blur(h, 190), .30, (np.clip((b - a) * 1.8, 0, 1) - .7) * .10))
    # dust in soft drifts, fine scratches, blotches
    dust = np.clip(.5 + .16 * band(3, .7, 21) + .12 * band(14, .8, 22) + .07 * band(80, .7, 23), 0, 1); scr = np.zeros((N, N)); r = np.random.default_rng(31)
    for _ in range(150):
        p = r.random(2); an = r.normal(0, .5) + (np.pi / 2 if r.random() < .3 else 0); ln = r.uniform(.03, .22); t = np.linspace(0, ln, 400); bend = r.normal(0, 1.2); q = p[:, None] + np.stack([np.sin(an + bend * t) * t, np.cos(an + bend * t) * t]); s = r.uniform(.25, 1) * np.sin(np.linspace(0, np.pi, 400)) ** .5; i = (q * N).astype(int) % N; np.maximum.at(scr, (i[0], i[1]), s)
    L.append(np.stack([dust, np.clip(blur(scr, 230) * 1.5, 0, 1), np.clip(.5 + .17 * band(5, 1.1, 24) + .05 * band(50, .8, 25), 0, 1)], -1))
    a = np.concatenate(L).astype(np.float32); import bpy; im = bpy.data.images.new("o", N, a.shape[0], alpha=False); im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_set(np.concatenate([a[::-1], np.ones(a.shape[:2] + (1,))], 2).astype(np.float32).ravel()); im.filepath_raw = os.environ["RIDER_WORK"] + "/detail.png"; im.file_format = "PNG"; im.save()


if __name__ == "__main__": main()
