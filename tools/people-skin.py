import sys
from pathlib import Path
from PIL import Image, ImageFilter

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
for name in ["f001", "f003", "f006", "f012", "f013", "f019"]:
    mask = Image.open(SRC / f"{name}.m.webp").convert("RGB")
    w, h = mask.size
    skin = Image.open(OUT / f"{name}.webp").convert("RGB").resize((w, h), Image.BOX)
    m, s = mask.load(), skin.load()
    x0, x1, y0, y1 = int(w * 0.17), int(w * 0.43), int(h * 0.2), int(h * 0.62)
    hit = Image.new("L", (w, h))
    q = hit.load()
    for y in range(y0, y1):
        for x in range(x0, x1):
            r, g, b = s[x, y]
            if r > 78 and 1.14 < r / (g + 1) < 1.75 and 1.08 < g / (b + 1) < 1.9 and r - b > 34:
                q[x, y] = 255
    hit = hit.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(3))
    q, n = hit.load(), 0
    for y in range(y0, y1):
        for x in range(x0, x1):
            if q[x, y] and m[x, y][0] > 20:
                m[x, y] = (0, m[x, y][1], m[x, y][2])
                n += 1
    mask.save(OUT / f"{name}.m.webp", quality=92, method=6)
    print(name, n)
