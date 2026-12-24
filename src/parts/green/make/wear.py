"""Bakes public/green/wear.webp: r flakes ready to lift (u ** 6 of an even field, so a threshold is a coverage), g mottling, b runs. Takes the PaintedMetal010 wear map and road/grit.webp."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

old, grit, out = sys.argv[1:4]
N, r = 1024, np.random.default_rng(5)
a = np.asarray(Image.open(old).convert("RGB"), np.float32) / 255
g = np.asarray(Image.open(grit).convert("RGBA").resize((N, N), Image.LANCZOS), np.float32)[..., 2] / 255


def cloud(lo, hi, fall=1.0):
    f = np.hypot(*np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N))
    k = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1) ** (1 + fall / 2), 0)
    v = np.fft.ifft2(np.fft.fft2(r.normal(size=(N, N))) * k).real
    return v / v.std()


def even(v):
    o = np.empty(v.size, np.float32)
    o[np.argsort(v, None)] = np.linspace(0, 1, v.size)
    return o.reshape(v.shape)


C = 118
p = (np.stack(np.meshgrid(np.arange(C), np.arange(C)), -1).reshape(-1, 2) + r.random((C * C, 2))) * N / C
wrap = np.concatenate([p + [i * N, j * N] for i in (-1, 0, 1) for j in (-1, 0, 1)])
yx = np.stack(np.meshgrid(np.arange(N), np.arange(N)), -1).reshape(-1, 2) + np.stack([cloud(20, 200), cloud(20, 200)], -1).reshape(-1, 2) * 1.6
near = cKDTree(wrap).query(yx)[1] % (C * C)
soft = cloud(7, 80, 0.8) + 0.45 * cloud(40, 300, 0.6) + 0.5 * (g - g.mean()) / g.std()
flake = (np.bincount(near, soft.ravel(), C * C) / np.maximum(np.bincount(near, minlength=C * C), 1))[near].reshape(N, N)
u = even(nd.gaussian_filter(flake * 0.8 + soft * 0.3, 0.6, mode="wrap"))

hole = nd.gaussian_filter((a[..., 0] > 0.04).astype(np.float32), 3, mode="wrap") > 0.02
keep = (~hole).astype(np.float32)
fill = nd.gaussian_filter(a[..., 1] * keep, 60, mode="wrap") / nd.gaussian_filter(keep, 60, mode="wrap")
m = np.where(hole, fill, a[..., 1])
m = (m - m.mean()) / m.std() + 1.3 * cloud(2, 160)
m = np.clip(0.337 + m / m.std() * 0.085, 0, 1)
Image.fromarray((np.stack([u**6, m, a[..., 2]], -1) * 255 + 0.5).astype(np.uint8)).save(out, quality=82, method=6)
