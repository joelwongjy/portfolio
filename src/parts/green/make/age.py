"""Ages a sheet of flat printed designs cell by cell: age.py in.webp cells.json out.webp"""
import json
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, cells, out = sys.argv[1:4]
img = np.asarray(Image.open(src).convert("RGB"), np.float32) / 255
at = json.load(open(cells))
S = at.pop("size")
r = np.random.default_rng(9)
PAINTED = "wagon end balloons letters bin price scroll lemon nuts tap plaque street bridge yard beds".split()
PAPER = "board map bucket menuA menuB pondcard".split()
CLOTH = "banner flag red green claret crimson navy canvas charcoal linen sack".split()


def cloud(h, w, lo, hi, fall=1.0, sx=1.0, sy=1.0):
    n = max(h, w)
    f = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n * sx, np.fft.fftfreq(n) * n * sy))
    k = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1) ** (1 + fall / 2), 0)
    v = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * k).real[:h, :w]
    return (v - v.mean()) / v.std()


step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lum = lambda c: (c * np.float32([0.3, 0.59, 0.11])).sum(-1, keepdims=True)


def clean(c):
    """Pulls each flat area back to one colour, so the new wear replaces the old blotches."""
    q = np.asarray(Image.fromarray((c * 255).astype(np.uint8)).quantize(20, kmeans=3).convert("RGB"), np.float32) / 255
    flat = np.abs(nd.maximum_filter(q, (5, 5, 1)) - nd.minimum_filter(q, (5, 5, 1))).max(-1) < 0.04
    o = c.copy()
    for col in np.unique((q * 255).astype(int).reshape(-1, 3), axis=0) / 255:
        m = (np.abs(q - col).max(-1) < 0.01) & flat
        if m.sum() > 40:
            mean = np.median(c[m], 0)
            near = m & (np.abs(c - mean).max(-1) < 0.1)
            o[near] = c[near] * 0.3 + mean * 0.7
    return o


for name, (x, y, w, h) in at.items():
    c = clean(img[y:y + h, x:x + w])
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    side = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy))
    k = min(w, h) / 256
    big, mid, fine, long = cloud(h, w, 1, 7), cloud(h, w, 4, 60, 0.8), cloud(h, w, 30, 400, 0.5), cloud(h, w, 1, 300, 0.7, 0.14, 1.4)
    if name in PAINTED:
        c = c * (1 + 0.03 * long + 0.03 * fine)[..., None]
        ink = np.abs(c - np.median(c.reshape(-1, 3), 0)).max(-1)[..., None] > 0.16
        base = np.median(c.reshape(-1, 3), 0)
        thin = np.clip(0.1 + 0.09 * long + 0.05 * mid, 0, 0.3)[..., None]
        c = np.where(ink, c * (1 - thin) + base * thin, c)
        pale = 1 - 0.6 * step(0.5, 0.75, base.mean())
        sun = np.clip(0.1 + 0.07 * big + 0.1 * (1 - yy / h), 0, 0.34)[..., None] * pale
        c = c * (1 - sun) + (lum(c) * 0.55 + c * 0.45 + 0.05) * sun
        c *= 1 - (0.2 * np.exp(-side / (9 * k)) * (1 + 0.4 * mid).clip(0, 2))[..., None] * 0.8
        c *= 1 - (step(0.4, 1.8, cloud(h, w, 2, 200, 0.6, 1.3, 0.09)) * 0.13 * pale * (0.4 + 0.6 * yy / h))[..., None]
        lift = fine * 0.55 + mid * 0.8
        chip, bare = step(2.15, 2.4, lift + 2.1 * np.exp(-side / (4 * k)) - 0.5), step(2.6, 2.8, lift + 2.1 * np.exp(-side / (4 * k)) - 0.5)
        prime, deep = np.float32([0.66, 0.6, 0.48]), np.float32([0.25, 0.19, 0.14])
        c = c * (1 - 0.8 * chip[..., None]) + (0.5 * prime + 0.5 * c * 1.2) * 0.8 * chip[..., None]
        c = c * (1 - 0.8 * bare[..., None]) + deep * 0.8 * bare[..., None]
        for _ in range(int(w * h / 26000)):
            a, l, px, py = r.uniform(-0.6, 0.6), r.uniform(12, 60) * k, r.uniform(0, w), r.uniform(0, h)
            u, v = (xx - px) * np.cos(a) + (yy - py) * np.sin(a), -(xx - px) * np.sin(a) + (yy - py) * np.cos(a) + 1.2 * np.sin(xx * 0.05)
            c += (0.09 * r.uniform(0.3, 1) * (np.abs(u) < l) * np.exp(-v * v * 1.6) * (fine > -0.6))[..., None]
    elif name in PAPER:
        light = lum(c)
        c = c * (1 - 0.1 * step(0.2, 0.7, 1 - light)) + 0.1 * step(0.2, 0.7, 1 - light) * np.float32([0.62, 0.55, 0.45])
        tan = np.clip(0.2 + 0.1 * big + 0.05 * mid + 0.5 * np.exp(-side / (13 * k)) * (1 + 0.35 * mid), 0, 0.85)[..., None]
        c *= 1 - tan * np.float32([0.07, 0.17, 0.36])
        for line, axis, size in () if name == "bucket" else ((h / 2, yy, h), (w / 2, xx, w)):
            d = axis - line * (1 + r.uniform(-0.02, 0.02)) - 0.8 * mid
            c *= 1 - (0.13 * np.exp(-((d - 1.6) / 1.5) ** 2) * (1 + 0.3 * fine))[..., None]
            c += (0.09 * np.exp(-((d + 1) / 1.1) ** 2) * (1 + 0.5 * fine))[..., None]
        for _ in range(26):
            px, py, s = r.uniform(0, w), r.uniform(0, h), r.uniform(0.7, 2.6) * k
            c *= 1 - (0.22 * np.exp(-((xx - px) ** 2 + (yy - py) ** 2) / (2 * s * s)))[..., None] * np.float32([0.5, 0.8, 1])
        c *= (1 + 0.015 * fine)[..., None]
    elif name in CLOTH:
        c *= (1 + 0.025 * cloud(h, w, 2, 400, 0.4, 0.1, 1) + 0.025 * cloud(h, w, 2, 400, 0.4, 1, 0.1))[..., None]
        sun = np.clip(0.14 + 0.08 * big, 0, 0.35)[..., None]
        c = c * (1 - sun) + (lum(c) * 0.4 + c * 0.6 + 0.05) * sun
        stripe = np.abs(np.diff(nd.gaussian_filter1d(c.mean(-1), 1, axis=1), axis=1, prepend=c[:, :1].mean(-1)))
        if name in ("red", "green", "claret"):
            c *= 1 - (0.16 * step(0.03, 0.08, stripe))[..., None]
        hem = np.exp(-((side - 7 * k) / (1.1 * k)) ** 2)
        c *= 1 - 0.14 * (hem * (0.6 + 0.4 * np.sign(np.sin((xx + yy) * 1.1 / k))))[..., None]
        c *= 1 - (0.1 * np.exp(-side / (4 * k)))[..., None]
    elif name == "today":
        c = c * (1 + 0.05 * long)[..., None] + (np.clip(0.035 + 0.03 * cloud(h, w, 1, 30, 1, 0.5, 1.6), 0, 0.1))[..., None]
        c *= 1 - (0.2 * np.exp(-side / (12 * k)))[..., None]
    img[y:y + h, x:x + w] = c
Image.fromarray((img.clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(out, quality=80, method=6)
