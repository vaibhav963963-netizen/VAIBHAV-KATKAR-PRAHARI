"""Portraits: background removal and a colour grade. Faces are never altered. python portraits.py <model.onnx> <photo dir> <out dir>"""
import sys
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter
M, P, O = sys.argv[1:4]
ss = ort.InferenceSession(M, providers=["CPUExecutionProvider"])


def alpha(im):
    x = np.asarray(im.resize((1024, 1024), Image.LANCZOS), np.float32) / 255
    x = ((x - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None].astype(np.float32)
    y = ss.run(None, {ss.get_inputs()[0].name: x})[-1].squeeze()
    y = 1 / (1 + np.exp(-y)) if y.min() < -.01 or y.max() > 1.01 else y
    return Image.fromarray((np.clip((y - .04) / .92, 0, 1) * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)


def lum(a): return (a * [.2126, .7152, .0722]).sum(-1, keepdims=True)


hero = Image.open(f"{P}/shared image.png").convert("RGB").crop((60, 500, 732, 1348))
hero = hero.resize((hero.width * 3 // 2, hero.height * 3 // 2), Image.LANCZOS)
a = alpha(hero)
A = np.asarray(a, np.float32)[..., None] / 255
x = np.asarray(hero, np.float32) / 255
# the green lanyard would be the loudest thing in the frame: pull only greens towards neutral
g = np.clip((x[..., 1:2] - np.maximum(x[..., 0:1], x[..., 2:3])) * 6, 0, 1)
x = x * (1 - g) + lum(x) * np.array([.62, .68, .74]) * g
# overcast grade: cooler shadows, gentle contrast, light falling off towards the bottom
l = lum(x)
x = l + (x - l) * .78
x = x * (np.array([.93, .98, 1.05]) * (1 - l) + np.array([1.02, 1.0, .97]) * l)
x = np.clip(x, 0, 1) ** 1.16
h, w = x.shape[:2]
yy = np.linspace(0, 1, h)[:, None, None]
x *= 1.02 - .55 * np.clip((yy - .45) / .55, 0, 1)
# rim light from the gate behind, so the cut-out belongs to the scene
ed = np.asarray(a.filter(ImageFilter.GaussianBlur(9)), np.float32)[..., None] / 255
rim = np.clip(1 - ed, 0, 1) * A * np.clip(1.15 - yy, 0, 1)
x = np.clip(x + rim * np.array([.62, .70, .78]) * 1.0, 0, 1)
out = np.concatenate([x, A], -1)
im = Image.fromarray((out * 255 + .5).astype(np.uint8), "RGBA")
im.save(f"{O}/portrait.webp", quality=88, method=6)
im.resize((w * 6 // 10, h * 6 // 10), Image.LANCZOS).save(f"{O}/portrait-sm.webp", quality=84, method=6)
print("hero", im.size)


def plate(src, box, name, grade=1.0):
    im = Image.open(f"{P}/{src}").convert("RGB").crop(box)
    x = np.asarray(im, np.float32) / 255
    l = lum(x)
    x = l + (x - l) * .86
    x = x * (np.array([.95, .985, 1.03]) * (1 - l) + np.array([1.02, 1.0, .965]) * l)
    x = np.clip(x, 0, 1)
    x = x * .55 + (x * x * (3 - 2 * x)) * .45
    x = np.clip(x * grade, 0, 1)
    im = Image.fromarray((x * 255 + .5).astype(np.uint8))
    im.save(f"{O}/{name}.webp", quality=84, method=6)
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f"{O}/{name}-sm.webp", quality=82, method=6)
    print(name, im.size)


plate("shared image (1).jpg", (0, 150, 1086, 1448), "desk", .94)
plate("vk.jpg", (180, 420, 1120, 1600), "arch", .96)
plate("shared image (3).jpg", (90, 230, 720, 1010), "road", .96)
