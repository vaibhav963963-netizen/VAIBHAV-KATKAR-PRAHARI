"""The portrait as data for the particle hologram: brightness, depth and outline, one small picture. The face is never altered.
python hologram.py <depth-anything-v2-small.onnx> <cut-out portrait.webp> <public/media>   The photo never leaves this machine."""
import sys
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter
M, P, O = sys.argv[1:4]
src = Image.open(P).convert("RGBA")
w, h = src.size
a = src.getchannel("A")
flat = Image.new("RGB", src.size, (70, 74, 80))
flat.paste(src, (0, 0), a)
x = np.asarray(flat.resize((14 * 40, 14 * 50), Image.LANCZOS), np.float32) / 255
x = ((x - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None].astype(np.float32)
ss = ort.InferenceSession(M, providers=["CPUExecutionProvider"])
d = ss.run(None, {ss.get_inputs()[0].name: x})[0].squeeze()
W = 232
H = round(W * h / w)
A = np.asarray(a.resize((W, H), Image.LANCZOS), np.float32) / 255
d = np.asarray(Image.fromarray(d).resize((W, H), Image.BICUBIC))
lo, hi = np.percentile(d[A > .9], [2, 99.6])
d = np.clip((d - lo) / (hi - lo), 0, 1)
# brightness: the photograph, with local contrast so hair, eyes and lapels keep their drawing when they become dots
g = Image.fromarray((np.asarray(flat, np.float32) @ [.2126, .7152, .0722]).astype(np.uint8))
f = lambda r: np.asarray(g.filter(ImageFilter.GaussianBlur(r)).resize((W, H), Image.LANCZOS), np.float32) / 255
fine, mid, wide = f(.6), f(9), f(60)
l = np.clip(fine + (fine - mid) * .95 + (mid - wide) * .28, 0, 1)
lo, hi = np.percentile(l[A > .9], [1, 99.2])
l = np.clip((l - lo) / (hi - lo), 0, 1) ** .78
keep = round(H * .8)        # the rest would only be jacket
Image.fromarray((np.dstack([l, d, A])[:keep] * 255).astype(np.uint8)).save(f"{O}/hologram.webp", lossless=True, quality=100, method=6)
print(W, keep)
