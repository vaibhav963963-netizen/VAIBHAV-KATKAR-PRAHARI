"""EXR to finished picture, through the same film curve the live machine uses (src/stage/material.ts).
python grade.py in.exr out.png [exposure]"""
import sys
import bpy
import numpy as np
from PIL import Image


def load(p):
    im = bpy.data.images.load(p)
    w, h = im.size
    a = np.zeros(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(h, w, 4)[::-1, :, :3]


def film(x):
    x = np.maximum(x, 0)
    return np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1)


if __name__ == "__main__":
    a = load(sys.argv[1]) * float(sys.argv[3] if len(sys.argv) > 3 else .8)
    v = film(a)
    v = np.where(v < .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)
    v += (np.random.default_rng(1).random(v.shape) - .5) / 255
    Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)).save(sys.argv[2])
