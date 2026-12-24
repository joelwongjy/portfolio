import json, os
import numpy as np
D = os.path.dirname(os.path.abspath(__file__))
PUB = D + "/../../public/people"
META = {c["name"]: c for c in json.load(open(D + "/raw/meta.json"))}

def load(name):
    v = np.fromfile(f"{D}/raw/{name}.v", np.uint8).reshape(-1, 28)
    f = np.fromfile(f"{D}/raw/{name}.i", np.uint32).reshape(-1, 3).astype(int)
    s = v[:, :6].copy().view(np.int16).astype(float) * 2.2 / 32767
    n = v[:, 8:12].copy().view(np.int8)
    uv = v[:, 12:16].copy().view(np.uint16) / 65535
    w = np.zeros((len(v), 23)); 
    for k in range(4): np.add.at(w, (np.arange(len(v)), v[:, 16 + k]), v[:, 20 + k] / 255)
    return dict(p=s, n=n[:, :3] / 127, tag=n[:, 3].astype(int), uv=uv, w=w / w.sum(1, keepdims=True), x=v[:, 24:28] / 255, f=f)

def pose(name, key): return np.array(META[name]["poses"][key]).reshape(23, 3, 4)
def blend(w, m): return np.einsum("ij,jkl->ikl", w, m)
def skin(p, w, m):
    b = blend(w, m); return np.einsum("ikl,il->ik", b[:, :, :3], p) + b[:, :, 3]
def unskin(q, w, m):
    b = blend(w, m); return np.linalg.solve(b[:, :, :3], (q - b[:, :, 3])[..., None])[..., 0]

def image(path):
    import bpy
    im = bpy.data.images.load(path); a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a)
    im.colorspace_settings.name = "Non-Color"; im.pixels.foreach_get(a)
    h = im.size[1]; a = a.reshape(h, im.size[0], 4)[::-1]; bpy.data.images.remove(im); return a
def sample(im, uv):
    h, w = im.shape[:2]; x = np.clip(uv[:, 0] * w - .5, 0, w - 1.001); y = np.clip(uv[:, 1] * h - .5, 0, h - 1.001)
    i, j = x.astype(int), y.astype(int); a, b = (x - i)[:, None], (y - j)[:, None]
    return (im[j, i] * (1 - a) + im[j, i + 1] * a) * (1 - b) + (im[j + 1, i] * (1 - a) + im[j + 1, i + 1] * a) * b
