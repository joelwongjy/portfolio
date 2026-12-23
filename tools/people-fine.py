import json, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageStat

RAW, OUT = sys.argv[1:3]
CAST = "f001 f002 f003 f006 f008 f012 f013 f015 f019 f022 f202 m001 m002 m004 m006 m007 m012 m015 m017 m019 m026 m027 m110 m204 m300 cf001 cf011 cm001 cm012".split()
BOX = (0.18, 0.05, 0.82, 0.562)

def linear(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

def bake(name):
    head = Image.open(f"{RAW}/{name}_head_color.tga").convert("RGB")
    w, h = head.size
    head.crop((int(w * BOX[0]), int(h * BOX[1]), int(w * BOX[2]), int(h * BOX[3]))).resize((640, 512), Image.LANCZOS).save(f"{OUT}/{name}.f.webp", quality=84, method=6)
    bumps = [Image.open(f"{RAW}/{name}_{k}_normal.tga").convert("RGB") for k in ("body", "head")]
    plane = Image.new("L", (960, 1152), 128)
    for i in range(2):
        plane.paste(bumps[0].getchannel(i).resize((576, 576), Image.LANCZOS), (0, 576 * i))
        plane.paste(bumps[1].getchannel(i).resize((384, 384), Image.LANCZOS), (576, 576 * i))
    plane.save(f"{OUT}/{name}.n.webp", quality=80, method=6)
    neck = head.crop((int(w * 0.46), int(h * 0.6), int(w * 0.54), int(h * 0.655)))
    mid = ImageStat.Stat(neck).median
    return name, [round(linear(v), 4) for v in mid]

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    with ProcessPoolExecutor(6) as pool:
        print(json.dumps(dict(pool.map(bake, CAST))))
