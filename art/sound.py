"""Every sound on the site, synthesised here from noise and sines. No recordings, no film audio.
python sound.py <public/media dir>   needs numpy, scipy and ffmpeg. The landing track starts when the clip does (START in motion.ts)."""
import os
import subprocess
import sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

R = 48000
OUT = sys.argv[1]
rng = np.random.default_rng(7)
START, HIT, FIST, STEP, SET = 2.6, 5.25, 5.37, 8.47, 9.05
N = int(R * 8.8)


def noise(n): return rng.normal(size=n)
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, "high", fs=R, output="sos"), x)
    if hi: x = sosfilt(butter(o, hi, "low", fs=R, output="sos"), x)
    return x
def curve(pts, n): return np.interp(np.arange(n) / R, [p[0] for p in pts], [p[1] for p in pts])
def decay(n, a, d): t = np.arange(n) / R; return np.minimum(1, t / a) * np.exp(-t / d)
def sweep(f): return np.sin(2 * np.pi * np.cumsum(f) / R)
def norm(x): return x / (np.abs(x).max() + 1e-9)


def put(mix, x, at, gain, pan=0.0):
    i = int(at * R); x = x[:mix.shape[1] - i] * gain
    mix[0, i:i + len(x)] += x * np.cos((pan + 1) * np.pi / 4) * 1.4; mix[1, i:i + len(x)] += x * np.sin((pan + 1) * np.pi / 4) * 1.4


def moving(bands, env, n):
    """Noise whose brightness follows a curve: crossfaded filters, so it stays smooth."""
    w = noise(n); out = np.zeros(n); c = np.array([b for b in bands], float); pos = np.interp(env, np.linspace(0, 1, len(c)), np.arange(len(c)))
    for i, b in enumerate(c): out += filt(w, b * .45, b * 1.9) * np.clip(1 - np.abs(pos - i), 0, 1)
    return out


def clank(f, n, d):
    """Struck steel: partials that are not harmonics, each dying at its own rate."""
    t = np.arange(n) / R; x = sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t / (d / (1 + i * .55))) for i, (r, a, p) in enumerate(((1, 1, 0), (1.59, .7, 1), (2.41, .5, 2), (3.17, .38, .4), (4.52, .25, 1.7), (6.1, .16, 2.2))))
    return x * np.minimum(1, t / .0008) + filt(noise(n), 1500, 7000) * np.exp(-t / .012) * .5


def motor(n, f0, f1):
    t = np.arange(n) / n; f = f0 + (f1 - f0) * (t * t * (3 - 2 * t)); e = np.sin(np.pi * t) ** .6
    return (sweep(f) * .5 + sweep(f * 2.01) * .28 + sweep(f * 3.98) * .12 + filt(noise(n), 900, 3800) * .10) * e


def hit(k):
    n = int(R * 2.4); t = np.arange(n) / R
    sub = sweep(34 + 62 * np.exp(-t / .055)) * np.exp(-t / .55) * np.minimum(1, t / .002)
    body = filt(noise(n), 60, 420) * decay(n, .001, .12) * 3.0
    crack = filt(noise(n), 1200, 9000) * decay(n, .0005, .022) * 1.2
    grit = filt(noise(n), 600, 5200) * (rng.random(n) > .9975).astype(float)
    grit = fftconvolve(grit, np.exp(-np.arange(900) / 130) * noise(900))[:n] * decay(n, .06, .45) * .9
    return np.tanh((sub * 1.25 + body * .55 + crack * .5) * 1.3) * k + grit * .35 * k


mix = np.zeros((2, N)); T = lambda t: t - START
# coming down: air and jets, opening up and getting brighter until the drop
env = curve([(0, .2), (T(3.2), .7), (T(3.6), .95), (T(4.0), .7), (T(4.85), .68), (T(5.0), 1), (T(5.2), .8), (T(5.25), 0)], N)
vol = curve([(0, .0), (T(2.8), .25), (T(3.2), .75), (T(3.6), 1), (T(4.0), .62), (T(4.5), .56), (T(4.88), .62), (T(4.96), 1.25), (T(5.16), .9), (T(5.23), .05), (T(5.25), 0)], N)
jet = norm(moving([90, 180, 380, 800, 1700, 3000], env, N)) * vol
rumble = norm(filt(noise(N), 28, 95)) * vol ** 1.2
tear = norm(filt(noise(N), 2500, 7000)) * np.clip(filt(noise(N), None, 22) * 60, 0, 1) * vol ** 2
whine = sweep(curve([(0, 620), (T(3.0), 760), (T(3.6), 980), (T(4.1), 840), (T(4.88), 860), (T(5.0), 1500), (T(5.25), 300)], N)) * vol ** 1.5
for x, g, p in ((jet, .42, -.25), (norm(moving([90, 180, 380, 800, 1700, 3000], env, N)) * vol, .42, .4), (rumble, .5, 0), (tear, .06, .2), (whine, .020, .1)): put(mix, x, 0, g, p)
for at, p in ((3.5, -.2), (3.62, .1), (3.74, .3)): put(mix, clank(310 + 70 * p, int(R * .6), .12), T(at), .06, p)     # the gate on his back opening
put(mix, motor(int(R * .55), 120, 260), T(3.45), .07)
# contact
put(mix, hit(.8), T(HIT), .62, .25)
put(mix, hit(1.0), T(FIST), .95, -.05)
put(mix, clank(148, int(R * 2.2), .55), T(FIST), .10, -.1); put(mix, clank(223, int(R * 1.6), .35), T(FIST) + .012, .06, .2)
skid = filt(noise(int(R * .9)), 500, 3600) * np.interp(np.arange(int(R * .9)), [0, 900, R * .9], [0, 1, 0]) ** 2
put(mix, norm(skid), T(HIT) + .03, .09, .2)
for i in range(16): put(mix, clank(rng.uniform(1600, 4200), int(R * .12), .015), T(FIST) + .25 + rng.random() ** 1.4 * 1.5, rng.uniform(.008, .03), rng.uniform(-.8, .8))     # crumbs landing
# getting up: long, smooth, heavy
put(mix, motor(int(R * 1.15), 58, 112), T(6.70), .15, -.1); put(mix, motor(int(R * .95), 88, 150), T(7.20), .10, .15); put(mix, motor(int(R * .7), 130, 92), T(7.75), .07, 0)
hiss = filt(noise(int(R * .8)), 2600, 9000) * decay(int(R * .8), .03, .22); put(mix, norm(hiss), T(6.65), .05, -.3); put(mix, norm(hiss), T(8.70), .045, .3)
put(mix, hit(.45), T(STEP), .42, -.1)
for i, (at, f) in enumerate(((8.9, 420), (9.02, 365), (9.13, 300), (9.3, 250))): put(mix, clank(f, int(R * .5), .07), T(at), .055, (-.3, .3, -.15, .1)[i])
put(mix, motor(int(R * .7), 150, 225), T(8.85), .05)
# open air: a short slap from the mountains, not a hall
ir = np.zeros((2, int(R * 1.9)))
for c in range(2):
    for d, g in ((.31, .20), (.47, .15), (.74, .10), (1.12, .06)): ir[c, int((d + c * .013) * R)] = g
    ir[c] = filt(ir[c], None, 1500) * 2 + filt(noise(ir.shape[1]), 150, 1900) * np.exp(-np.arange(ir.shape[1]) / (R * .28)) * .0035
mix = mix + np.stack([fftconvolve(mix[c], ir[c])[:N] for c in range(2)])
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.97) * .95) * .92
mix[:, -int(R * .3):] *= np.linspace(1, 0, int(R * .3))


def save(name, x, br):
    p = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(R), "-ac", str(x.shape[0]), "-i", "-", "-c:a", "libmp3lame", "-b:a", br, os.path.join(OUT, name)], input=x.T.astype(np.float32).tobytes())
    print(name, os.path.getsize(os.path.join(OUT, name)) // 1024, "KB", p.returncode)


save("landing.mp3", mix, "160k")
m = np.zeros((2, int(R * 1.1)))     # changing pose: one soft motor and a latch
put(m, motor(int(R * .75), 96, 168), 0, .5, -.1); put(m, motor(int(R * .6), 190, 240), .08, .18, .2); put(m, clank(330, int(R * .4), .05), .72, .3, 0)
save("move.mp3", norm(m) * .5, "96k")
n = R * 8; w = np.stack([filt(noise(n + R), 60, 420) for _ in range(2)]); g = .6 + .4 * np.sin(np.arange(n + R) / R * 2 * np.pi / 8); w *= g
f = np.linspace(0, 1, R); w[:, :R] = w[:, :R] * np.sqrt(f) + w[:, n:n + R] * np.sqrt(1 - f)
save("wind.mp3", norm(w[:, :n]) * .25, "64k")

# the laser: it lights, it burns for as long as the beam is there, and what it made locks together
L = R * 2; t = np.arange(L) / R
def around(lo, hi):     # noise that repeats after two seconds without a seam
    f = np.fft.rfftfreq(L, 1 / R); return norm(np.fft.irfft(np.fft.rfft(noise(L)) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), L))
def beam(side):         # whole cycles in two seconds, so the tones meet their own start
    hum = sum(a * np.sin(2 * np.pi * f * t + side * p + .5 * np.sin(2 * np.pi * 3 * t)) for f, a, p in ((110, .55, .2), (110.5, .45, .5), (220, .30, .9), (331, .16, 1.4), (662, .05, 2)))
    thin = np.sin(2 * np.pi * 1760 * t + 3 * np.sin(2 * np.pi * 5.5 * t)) * .030 + np.sin(2 * np.pi * 2637 * t + 2 * np.sin(2 * np.pi * 8 * t) + side) * .014
    crackle = around(1800, 7500); gate = np.clip(around(1, 24) * 2.2, 0, 1) ** 1.5
    return hum * (1 + .10 * around(1, 14)) * .5 + thin + around(1400, 5200) * .12 + crackle * gate * .34
b = np.stack([beam(0), beam(1)]); save("laser.mp3", np.concatenate([b, b[:, :R // 2]], 1) / np.abs(b).max() * .6, "112k")     # half a second more than the loop, see sound.ts
n = int(R * .7); s = np.arange(n) / R; m = np.zeros((2, n))
put(m, sweep(180 + 1500 * np.exp(-s / .07)) * decay(n, .002, .10), 0, .5); put(m, sweep(90 + 130 * np.exp(-s / .05)) * decay(n, .002, .16), 0, .6)
put(m, filt(noise(n), 1600, 8500) * decay(n, .001, .05), 0, .22, -.2); put(m, filt(noise(n), 900, 5000) * decay(n, .04, .16), 0, .07, .3)
m[:, -2400:] *= np.linspace(1, 0, 2400); save("laser-on.mp3", norm(m) * .6, "96k")
n = int(R * 1.1); m = np.zeros((2, n)); put(m, clank(392, int(R * .9), .16), 0, .30, -.15); put(m, clank(587, int(R * .9), .20), .07, .20, .15); put(m, filt(noise(int(R * .6)), 2600, 9000) * decay(int(R * .6), .01, .12), .02, .05)
m[:, -2400:] *= np.linspace(1, 0, 2400); save("laser-off.mp3", norm(m) * .5, "96k")
