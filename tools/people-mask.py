import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC = Path(sys.argv[1])
for path in sorted(SRC.glob("*.m.webp")):
    mask = np.asarray(Image.open(path).convert("RGB")).copy()
    wide, n = int(mask.shape[1] * 0.6), 0
    part = mask[:, :wide]
    full = part.max(2) > 100
    gaps, count = nd.label(nd.binary_fill_holes(nd.binary_closing(np.pad(part[..., 1] > 100, 8, mode="edge"), iterations=5)[8:-8, 8:-8]) & ~full)
    for i, size in enumerate(np.bincount(gaps.ravel())[1:], 1):
        if 3 < size < 420:
            part[gaps == i] = (0, 255, 0)
            n += int(size)
    if n:
        Image.fromarray(mask).save(path, quality=92, method=6)
        print(path.name, n)
