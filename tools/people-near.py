import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image
from scipy import ndimage as nd

RAW, SRC, OUT = sys.argv[1:4]
CAST = "f001 f002 f003 f006 f008 f012 f013 f015 f019 f022 f202 m001 m002 m004 m006 m007 m012 m015 m017 m019 m026 m027 m110 m204 m300 cf001 cf011 cm001 cm012".split()
SIDE, LOW, FOLD = 2048, 768, 1024
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)

def linear(im):
    v = np.asarray(im, np.float32) / 255
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)

def grow(im, side):
    return np.asarray(Image.fromarray(im.astype(np.float32), "F").resize((side, side), Image.BICUBIC))

def cavity(bump):
    x, y = [np.asarray(bump.getchannel(i), np.float32) / 127.5 - 1.004 for i in (0, 1)]
    x, y = [np.where(np.abs(v) < 0.012, 0, v) for v in (x, y)]
    fy, fx = np.meshgrid(np.fft.fftfreq(SIDE) * 2 * np.pi, np.fft.rfftfreq(SIDE) * 2 * np.pi, indexing="ij")
    field = 1j * fx * np.fft.rfft2(x) + 1j * fy * np.fft.rfft2(y)
    square = fx * fx + fy * fy
    square[0, 0] = 1
    tall = np.fft.irfft2(field / square, s=(SIDE, SIDE)).astype(np.float32)
    return sum(k * np.tanh((tall - nd.gaussian_filter(tall, w)) / (w * 0.42)) for w, k in ((4, 0.3), (14, 0.45), (40, 0.4)))

def bake(name):
    raw = Image.open(f"{RAW}/{name}_body_color.tga").convert("RGB")
    now = Image.open(f"{SRC}/{name}.webp").convert("RGB").crop((0, 0, LOW, LOW))
    mask = np.asarray(Image.open(f"{SRC}/{name}.m.webp").convert("RGB").resize((1280, 768), Image.BILINEAR).crop((0, 0, LOW, LOW)), np.float32).max(2) / 255
    high, small, kept = linear(raw), linear(raw.resize((LOW, LOW), Image.LANCZOS)), linear(now)
    a, b = np.sqrt(small + 0.0004), np.sqrt(kept + 0.0004)
    off = nd.gaussian_filter(np.abs(a - b).max(2), 1.8)
    lost = nd.binary_closing(nd.binary_opening(off > 0.034, iterations=1), iterations=14, border_value=0)
    lost = nd.binary_dilation(nd.binary_fill_holes(lost), iterations=9)
    base = grow(kept.dot(LUMA), SIDE)
    alive = nd.gaussian_filter(((np.asarray(raw).max(2) > 5) & (base > 0.0012)).astype(np.float32), 1).clip(0, 1)
    gain = np.log2((high.dot(LUMA) + 0.003) / (base.clip(0) + 0.003))
    broad = nd.gaussian_filter(gain, 7)
    trust = grow(1 - nd.gaussian_filter(lost.astype(np.float32), 2.5), SIDE).clip(0, 1) * (1 - ((np.abs(nd.gaussian_filter(broad, 10)) - 0.12) / 0.15).clip(0, 1))
    gain = nd.gaussian_filter(gain - broad, 0.45)
    gain = np.sign(gain) * (np.abs(gain) - 0.035).clip(0) * 1.15 * trust
    bump = Image.open(f"{RAW}/{name}_body_normal.tga").convert("RGB")
    gain = (gain + cavity(bump) * grow(0.4 + 0.6 * mask, SIDE).clip(0, 1)) * alive
    Image.fromarray(((0.5 + gain / 3).clip(0, 1) * 255 + 0.5).astype(np.uint8), "L").save(f"{OUT}/{name}.d.avif", quality=44, speed=3)
    plane = Image.new("L", (FOLD, FOLD * 2), 128)
    for i in range(2):
        plane.paste(bump.getchannel(i).resize((FOLD, FOLD), Image.LANCZOS), (0, FOLD * i))
    plane.save(f"{OUT}/{name}.b.avif", quality=58, speed=3)
    return name, round(float(lost.mean()), 4)

if __name__ == "__main__":
    with ProcessPoolExecutor(5) as pool:
        for row in pool.map(bake, sys.argv[4:] or CAST):
            print(*row, flush=True)
