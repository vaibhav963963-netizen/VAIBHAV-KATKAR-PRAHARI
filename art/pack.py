"""Turns the renders into what the site loads.  python pack.py <asset dir> <render dir> <project dir> [models|deck]"""
import json
import os
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import film, load

A, R, P = sys.argv[1:4]
what = sys.argv[4] if len(sys.argv) > 4 else "models deck"
EXPOSURE = .68
save = lambda a, p, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(p, quality=q, method=6)

if "models" in what:
    Image.open(f"{R}/occlusion.png").convert("RGB").save(f"{P}/public/models/occlusion.webp", quality=90, method=6)
    # paint relief and scratches for the machine, from the photographed worn floor
    n = np.asarray(Image.open(f"{A}/concrete_floor_worn_001_nor_gl.jpg").convert("RGB").resize((1024, 1024), Image.LANCZOS), np.float32) / 255
    d = np.asarray(Image.open(f"{A}/concrete_floor_worn_001_Diffuse.jpg").convert("L").resize((1024, 1024), Image.LANCZOS), np.float32) / 255
    d = .5 + (d - d.mean()) / d.std() * .085
    n = .5 + (n - n.reshape(-1, 3).mean(0)) * 1.3
    save(np.stack([n[..., 0], n[..., 1], d], -1), f"{P}/public/models/paint.webp", 88)
    e = load(f"{R}/env.exr")
    h, w = e.shape[:2]
    e = np.minimum(e, 4.0)
    rng = float(e.max())
    save(np.sqrt(e / rng), f"{P}/public/models/around.webp", 92)
    # nine numbers per colour that give the sky's light on a surface facing any way
    v, u_ = np.meshgrid((np.arange(h) + .5) / h, (np.arange(w) + .5) / w, indexing="ij")
    el, az = (.5 - v) * np.pi, (u_ - .5) * 2 * np.pi
    D = np.stack([np.cos(el) * np.sin(az), np.sin(el), -np.cos(el) * np.cos(az)], -1)[::4, ::4].reshape(-1, 3)
    W = (np.cos(el) * (np.pi / h) * (2 * np.pi / w) * 16)[::4, ::4].reshape(-1)
    L = e.reshape(h // 4, 4, w // 4, 4, 3).mean((1, 3)).reshape(-1, 3)
    N = np.random.default_rng(0).normal(size=(700, 3))
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    E = (np.maximum(N @ D.T, 0) * W) @ L / np.pi
    x, y, z = N.T
    B = np.stack([np.ones_like(x), y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y], -1)
    sh = np.linalg.lstsq(B, E, rcond=None)[0]
    json.dump({"range": round(rng, 4), "sh": [[round(float(c), 5) for c in r] for r in sh]}, open(f"{P}/src/stage/light.json", "w"))
    print("range", rng, "up", E[y > .95].mean(0), "down", E[y < -.95].mean(0))
if "deck" in what:
    for name, sizes in (("wide", (3840, 2560, 1600)), ("tall", (1500, 900))):
        if not os.path.exists(f"{R}/{name}.exr"):
            continue
        a = film(load(f"{R}/{name}.exr") * EXPOSURE)
        a = np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
        a += (np.random.default_rng(1).random(a.shape) - .5) * 1.2 / 255
        im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
        for s in sizes:
            o = im if s == im.width else im.resize((s, round(s * im.height / im.width)), Image.LANCZOS)
            f = f"{P}/public/media/deck-{name}-{s}.webp"
            o.save(f, quality=84, method=6)
            print(f, o.size, os.path.getsize(f) // 1024, "KB")
