/* How he moves. Nothing here starts and stops on a key: the landing is a set of poses joined by curves that keep their
   speed through every pose, and the whole upper body then follows those curves on springs, so weight arrives late and settles.
   Outside the landing there are no clips at all. A scene names a pose, and the same springs carry him into it. */
import * as THREE from 'three';
import { REST, type Pose, type PoseKey } from './guardian';

const { clamp, smoothstep } = THREE.MathUtils;
const both = (o: Record<string, number>): Partial<Pose> => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => [[k + 'L', v], [k + 'R', v]]));

/* ---------------- poses ---------------- */
/** Feet stay where the landing put them: left a little ahead, weight on the right. */
export const STANCE: Partial<Pose> = { fLx: 0.24, fLz: 1.2, fLyaw: 12, fRx: -0.2, fRz: -0.36, fRyaw: -16, fLy: 0, fRy: 0, fLpitch: 0, fRpitch: 0, kneeL: 10, kneeR: 14, hy: -0.3, hx: -0.1, hz: 0.42, hYaw: -4, hRoll: 1.2 };
export const HOME: Pose = { ...REST, ...STANCE, waistRoll: -1, chestRoll: -1, chestYaw: 5, chestPitch: -2, armL: 5, outL: 15, elbowL: 24, armR: 1, outR: 14, elbowR: 20, curlL: 0.64, curlR: 0.72, slabs: 1, pauldrons: 0.55 };
export const POSES = {
  home: {},
  // the right forearm has become a tool: it points at the work in front of it
  forge: { armR: -30, outR: 26, elbowR: 62, twistR: -34, wristR: 0, palmR: 0, curlR: 0.7, shrugR: 5, chestYaw: -10, chestPitch: 1, armL: 8, outL: 17, elbowL: 34, curlL: 0.75, slabs: 0.9, pauldrons: 0.8 },
  forgeNear: { armR: -34, outR: 16, elbowR: 46, twistR: -14, shrugR: 4, chestYaw: -6, chestPitch: 3, armL: 8, outL: 15, elbowL: 30, curlL: 0.75, slabs: 0.85 },
  // the open right hand: light out of the palm, down at the deck. Then water held between the fingers
  cast: { armR: -50, outR: 24, elbowR: 20, palmR: -52, wristR: -50, curlR: 0.05, spreadR: 1, shrugR: 5, chestYaw: -12, chestPitch: 3, armL: 10, outL: 17, elbowL: 32, curlL: 0.75, gauntletR: 1, slabs: 0.95 },
  castNear: { armR: -44, outR: 12, elbowR: 48, palmR: -84, wristR: 8, curlR: 0.06, spreadR: 1, shrugR: 5, chestYaw: -6, chestPitch: 4, armL: 10, outL: 14, elbowL: 30, curlL: 0.75, gauntletR: 1, slabs: 0.85 },
  cupNear: { armR: -34, outR: 10, elbowR: 62, palmR: 78, wristR: -8, curlR: 0.22, spreadR: 1, shrugR: 3, chestYaw: -6, armL: 8, outL: 14, elbowL: 30, curlL: 0.7, slabs: 0.85 },
  cup: { armR: -30, outR: 34, elbowR: 52, palmR: 78, wristR: -10, curlR: 0.22, spreadR: 1, shrugR: 3, chestYaw: -8, armL: 8, outL: 16, elbowL: 30, curlL: 0.7, slabs: 0.95 },
  // Works: the right hand goes up and out toward the screen his back plates are making
  summon: { armR: -78, outR: 46, elbowR: 22, palmR: -30, wristR: -24, curlR: 0.05, spreadR: 1, shrugR: 8, chestYaw: -12, chestPitch: -2, armL: 8, outL: 17, elbowL: 30, curlL: 0.7, slabs: 1 },
  // pilot mode, F: forearms up across the chest, armour closed, while his back plates stand round him as a shield
  guard: { armL: -50, outL: 16, elbowL: 112, armR: -50, outR: 16, elbowR: 112, curlL: 1, curlR: 1, gauntletL: 1.1, gauntletR: 1.1, pauldrons: 1.25, shrugL: 6, shrugR: 6, chestPitch: 5, waistPitch: 3, frown: 0.7, cheeks: 0.6 },
  greet: { armR: -24, outR: 26, elbowR: 86, palmR: 40, wristR: -6, curlR: 0.06, shrugR: 3, chestYaw: 8, hx: 0.05, slabs: 1.06 },
  // the portrait: the arm goes out, palm forward, fingers apart, and it pours out of his hand. Afterwards he offers it to you
  point: { armL: -66, outL: 12, elbowL: 26, palmL: -52, wristL: -56, curlL: 0.04, spreadL: 1, shrugL: 5, chestYaw: 16, chestPitch: 0, armR: 10, outR: 15, elbowR: 30, curlR: 0.75, gauntletL: 1, slabs: 0.85 },
  offer: { armL: -30, outL: 34, elbowL: 48, palmL: 62, wristL: 0, curlL: 0.1, spreadL: 0.5, shrugL: 2, chestYaw: 4, armR: 4, outR: 14, elbowR: 24 },
  // the same on a screen held upright, where there is no room beside him: elbow in, palm down, and it falls from his hand in front of him
  pointNear: { armL: -46, outL: 14, elbowL: 52, palmL: -84, wristL: 8, curlL: 0.06, spreadL: 1, shrugL: 5, chestYaw: 8, chestPitch: 3, armR: 10, outR: 13, elbowR: 30, curlR: 0.75, gauntletL: 1, slabs: 0.8 },
  offerNear: { armL: -14, outL: 22, elbowL: 72, palmL: 62, wristL: 0, curlL: 0.12, spreadL: 0.5, shrugL: 2, chestYaw: 2, armR: 4, outR: 12, elbowR: 24, slabs: 0.9 },
} satisfies Record<string, Partial<Pose>>;
export type PoseName = keyof typeof POSES;

/* ---------------- curves ---------------- */
/** 'hit' arrives at full speed and stops dead, the way a foot meets concrete. 'cut' leaves a pose as if from rest. */
type Key = [t: number, pose: Partial<Pose>, how?: 'hit'];
export interface Track { t: number[]; v: number[]; in: number[]; out: number[] }
export function curve(t: number[], v: number[], hit: boolean[]): Track {
  const n = t.length, d = t.slice(1).map((x, i) => (v[i + 1] - v[i]) / (x - t[i])), m = v.map((_, i) => {
    if (!i || i === n - 1 || d[i - 1] * d[i] <= 0) return 0; // turning points rest, everything else keeps moving
    const a = t[i] - t[i - 1], b = t[i + 1] - t[i], w1 = 2 * b + a, w2 = b + 2 * a; return (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  });
  return { t, v, in: m.map((x, i) => (hit[i] ? d[i - 1] * 2.1 : x)), out: m.map((x, i) => (hit[i] ? 0 : x)) };
}
export function at(k: Track, t: number) {
  const n = k.t.length; if (t <= k.t[0]) return k.v[0]; if (t >= k.t[n - 1]) return k.v[n - 1];
  let i = 1; while (k.t[i] < t) i++;
  const h = k.t[i] - k.t[i - 1], s = (t - k.t[i - 1]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * k.v[i - 1] + (s3 - 2 * s2 + s) * h * k.out[i - 1] + (3 * s2 - 2 * s3) * k.v[i] + (s3 - s2) * h * k.in[i];
}

/* ---------------- the landing ---------------- */
export const YAW = -6, START = 2.6, HOVER = 3.8, SLAM = 4.95, HIT = 5.25, FIST = HIT + 0.12, UP = 8.95, DUR = 10.15;
/** Where he is over the deck, and how he is turned: down out of the sky on his boosters, a second's hover, then the slam. */
const PATH: [t: number, x: number, y: number, z: number, pitch: number, yaw: number, roll: number, jet: number][] = [
  [START, 0, 58, -3.4, 1, YAW, 0, 0.9],
  [3.0, 0, 30, -3.4, 0, YAW, 0, 1.1],
  [3.4, 0, 11.5, -3.4, -2, YAW, 0, 1.5],
  [HOVER, 0, 3.2, -3.4, -3, YAW, 0, 1.45],
  [4.1, 0, 2.45, -3.4, -2, YAW, 0, 1.15],
  [4.5, 0, 2.85, -3.4, -2, YAW, 0, 1.05],
  [SLAM - 0.14, 0, 2.7, -3.4, -3, YAW, 0, 1.1],
  [SLAM + 0.06, 0, 4.9, -2.6, 5, YAW, 0, 2.0],
  [HIT, 0, 0, -0.7, 4, YAW, 0, 0.3],
  [HIT + 0.4, 0, 0, 0, 0, YAW, 0, 0],
];
const path = [1, 2, 3, 4, 5, 6, 7].map((c) => curve(PATH.map((p) => p[0]), PATH.map((p) => p[c]), PATH.map((p) => p[0] === HIT && (c === 2 || c === 3))));
/** Riding the boosters: upright, legs long, toes down, arms a little out with the palms pushing at the ground. */
const ride = { hPitch: 0, hYaw: 0, hRoll: 0, hx: 0, hy: 0.12, hz: 0, waistPitch: -2, waistYaw: 0, chestPitch: -5, chestYaw: 0, headPitch: 22, headYaw: 0, fLx: -0.25, fLy: 0.1, fLz: -0.1, fLpitch: 36, fRx: 0.25, fRy: 0.2, fRz: -0.2, fRpitch: 38, kneeL: 5, kneeR: 5, ...both({ arm: 8, out: 27, elbow: 12, curl: 0.1, shrug: 2, palm: 0, wrist: -34, gauntlet: 0.7 }), slabs: 0.95, slabTilt: -4, slabDrop: 0, pauldrons: 0.7, plantR: 0, pRx: -0.95, pRy: 0, pRz: 1.75, breath: 0, frown: 0.6 };
const KEYS: Key[] = [
  [START, ride],
  // settles on the thrust, then small corrections while he looks down at the spot
  [HOVER, { ...both({ arm: 4, out: 33, elbow: 18 }), fLy: 0.22, fRy: 0.32, headPitch: 28, slabs: 1.15 }],
  [4.35, { ...both({ arm: 8, out: 27, elbow: 11 }), fLy: 0.1, fRy: 0.2, headPitch: 32, slabs: 1.0 }],
  [SLAM - 0.08, { ...both({ arm: 7, out: 28, elbow: 13 }), curlL: 0.1, curlR: 0.1, wristL: -34, wristR: -34, chestYaw: 0, hYaw: 0, waistPitch: -2, chestPitch: -5, fLx: -0.25, fLy: 0.1, fLz: -0.1, fLpitch: 36, fRx: 0.25, fRy: 0.2, fRz: -0.2, fRpitch: 38, slabs: 1.05, kneeL: 5, plantR: 0 }],
  // all at once: fist back, left foot reaching for the ground
  [SLAM + 0.13, { armR: -108, outR: 34, elbowR: 80, curlR: 1, armL: 26, outL: 38, elbowL: 24, wristL: 0, wristR: 0, chestYaw: -9, hYaw: 3, waistPitch: 7, chestPitch: 4, slabs: 0.7, fLx: 0.15, fLy: 0.5, fLz: 1.05, fLpitch: -8, fRx: -0.1, fRy: 0.95, fRz: -1.1, fRpitch: 42, headPitch: 32 }],
  [HIT, { fLx: 0.24, fLy: 0, fLz: 1.2, fLpitch: 0, hy: -0.42, hPitch: 10, waistPitch: 11, chestPitch: 7, kneeL: 14 }, 'hit'],
  [HIT, { armR: -84, outR: 16, elbowR: 46, fRy: 0.26, fRz: -1.6, fRpitch: 50, chestYaw: -4, hYaw: 2, armL: 34, outL: 36, elbowL: 22, plantR: 0, headPitch: 32 }],
  [HIT + 0.07, { fRx: -0.14, fRy: 0, fRz: -1.95, fRpitch: 62 }, 'hit'],
  [FIST, { plantR: 1, pRx: -0.95, pRy: 0, pRz: 1.75 }, 'hit'],
  [FIST + 0.04, { hy: -2.66, hPitch: 32, waistPitch: 19, chestPitch: 16, hRoll: 1, waistRoll: 1.5, chestRoll: 2, chestYaw: 7, hYaw: 0, hz: 0.05, headPitch: 38, armL: 52, outL: 30, elbowL: 20, curlL: 0.7, slabDrop: 0.95, slabs: 0.35, kneeR: 10, gauntletR: 1.1, chin: 0.4 }],
  [FIST + 0.24, { hy: -2.96, hPitch: 35, waistPitch: 22, chestPitch: 19, armL: 60, outL: 26, slabDrop: 0.7 }],
  [FIST + 0.85, { hy: -2.74, hPitch: 32, waistPitch: 19, chestPitch: 16, armL: 52, outL: 29, slabDrop: 0.12, gauntletR: 0.1, gauntletL: 0.4 }],
  // holds, breathing once. Then the head comes up first
  [6.50, { headPitch: 30, headYaw: 0, hy: -2.78, armL: 55, elbowL: 20, plantR: 1, frown: 0.8, slabs: 0.3, hz: 0.05, hRoll: 1, waistRoll: 1.5, chestRoll: 2, chestYaw: 7 }],
  // rises in one long push: arm, then hips, then spine
  [7.05, { hy: -2.35, hz: 0.28, hPitch: 30, waistPitch: 14, chestPitch: 11, chestRoll: 1, waistRoll: 1, headPitch: 22, armL: 36, outL: 28, elbowL: 34, plantR: 0.92, fRpitch: 62, fRy: 0, fRz: -1.95, fRx: -0.14 }],
  [7.60, { hy: -1.5, hz: 0.66, hx: 0.2, hPitch: 24, hRoll: -1, waistRoll: 0, chestRoll: 0, chestYaw: 5, waistPitch: 9, chestPitch: 5, headPitch: 16, plantR: 0, armR: -16, outR: 17, elbowR: 42, armL: 8, outL: 25, elbowL: 42, gauntletL: 0, gauntletR: 0, fRy: 0.06, fRz: -1.8, fRpitch: 60 }],
  [8.05, { hy: -0.78, hz: 0.72, hx: 0.22, hPitch: 14, hRoll: -1.2, fRx: -0.1, fRy: 0.36, fRz: -0.95, fRpitch: 34, armR: 14, outR: 18, elbowR: 32, armL: -8, outL: 17, elbowL: 38, waistPitch: 4, chestPitch: 2 }],
  [8.47, { fRx: -0.2, fRy: 0, fRz: -0.36, fRpitch: 0, fRyaw: -16, hy: -0.44, hz: 0.42, hx: 0.08, hPitch: 6, hRoll: 0, curlR: 0.9, curlL: 0.8 }],
  [UP, { hy: -0.05, hz: 0.14, hx: -0.06, hPitch: -2, waistPitch: -4, chestPitch: -8, fLz: 1.2, fLy: 0, slabs: 0.5, slabDrop: 0, pauldrons: 1, ...both({ shrug: 4, arm: 12, out: 24, elbow: 24 }), headPitch: 8, chin: 0, frown: 0.5, breath: 0 }],
  [9.70, { slabs: 1.06, shrugL: 0, shrugR: 0 }],
  [DUR, { ...HOME }],
];
/** The front foot is planted a stride ahead and stays there, so home is measured from it. */
const tracks = (() => {
  const acc = new Map<PoseKey, { t: number[]; v: number[]; h: boolean[] }>();
  for (const [t, p, how] of [...KEYS].sort((a, b) => a[0] - b[0])) for (const [c, v] of Object.entries(p) as [PoseKey, number][]) { const k = acc.get(c) ?? { t: [], v: [], h: [] }; if (k.t[k.t.length - 1] === t) { k.v[k.v.length - 1] = v; k.h[k.h.length - 1] = how === 'hit'; } else { k.t.push(t); k.v.push(v); k.h.push(how === 'hit'); } acc.set(c, k); }
  return new Map([...acc].map(([c, k]) => [c, curve(k.t, k.v, k.h)]));
})();
export const fly = (t: number) => path.map((c) => at(c, t));
export type Cue = 'impact' | 'fist' | 'step' | 'settle';
export const CUES: [number, Cue][] = [[HIT, 'impact'], [FIST, 'fist'], [8.47, 'step'], [9.05, 'settle']];

/* ---------------- springs ---------------- */
/** Follow a moving target with inertia. f in hertz, z damping (under 1 swings past a little), r how eagerly it answers. */
class Follow {
  y: Float64Array; v: Float64Array; x: Float64Array;
  constructor(n: number) { this.y = new Float64Array(n); this.v = new Float64Array(n); this.x = new Float64Array(n); }
  set(i: number, x: number) { this.y[i] = this.x[i] = x; this.v[i] = 0; }
  step(i: number, x: number, f: number, z: number, r: number, dt: number) {
    const w = 2 * Math.PI * f, k1 = z / (Math.PI * f), k2 = 1 / (w * w), k3 = (r * z) / w, dx = (x - this.x[i]) / dt; this.x[i] = x;
    const s = Math.max(k2, dt * dt * 0.6 + dt * k1 * 0.5, dt * k1); this.y[i] += this.v[i] * dt; this.v[i] += (dt * (x + k3 * dx - this.y[i] - k1 * this.v[i])) / s; return this.y[i];
  }
}
/** Speed, damping, eagerness per part. Further from the hips means slower to arrive and looser. */
const FEEL: [RegExp, number, number, number][] = [
  [/^f[LR]|^knee|^plant|^p[LR][xyz]/, 1.6, 1, 0], [/^h/, 0.85, 0.95, 0.2], [/^waist/, 0.95, 0.85, 0.3], [/^chest/, 1.0, 0.78, 0.3], [/^head/, 1.25, 0.9, 0.5],
  [/^(shrug|tuck)/, 1.2, 0.75, 0.3], [/^(arm|out)/, 0.95, 0.72, 0.2], [/^twist/, 0.9, 0.8, 0], [/^elbow/, 0.86, 0.68, 0], [/^(wrist|palm)/, 0.95, 0.62, 0], [/^(curl|spread)/, 1.6, 0.8, 0],
  [/^slab/, 0.8, 0.66, 0], [/^(pauldrons|pecs|shutter|gauntlet)/, 1.15, 0.7, 0], [/^(lids)/, 9, 1, 1], [/^(brow|frown|cheeks|chin)/, 2.6, 0.7, 0], [/^(lantern|eyes|breath)/, 1.2, 1, 0],
];
const NAMES = Object.keys(REST) as PoseKey[], feel = NAMES.map((n) => FEEL.find((f) => f[0].test(n))!), firm = NAMES.map((n) => /^f[LR]|^knee|^plant|^p[LR][xyz]|^h[xyzPYR]|^lids/.test(n));
const wave = (t: number, s: number) => Math.sin(t * 0.61 + s) * 0.5 + Math.sin(t * 0.37 + s * 2.3) * 0.32 + Math.sin(t * 1.13 + s * 4.1) * 0.18;

export class Body {
  /** Seconds into the landing, or -1 when he is simply standing there. */
  t = -1; pose: PoseName = 'home'; /** Where he should look, in degrees from straight ahead: x to his left, y down. Null lets him look around. */
  look: { x: number; y: number } | null = null; private heed = { x: 0, y: 0 };
  onCue: (c: Cue) => void = () => {}; onEnd: () => void = () => {};
  private f = new Follow(NAMES.length); private cue = 0; private ease = 1; private clock = 0;
  private gaze = new Follow(8); private spot = { x: 0, y: 0, until: 0 }; private blink = { at: 2.5, t: 9 }; private lift = 0; private fidget = { at: 4, kind: 0 };
  readonly eyes = new THREE.Vector2(); /** Feet and sway while he stands or walks, from walk.ts. */ feet: Partial<Pose> | null = null; sway: Partial<Pose> = {}; bob: Partial<Pose> = {};
  constructor() { this.rest(); }
  rest() { const p = HOME; NAMES.forEach((n, i) => this.f.set(i, p[n])); }
  land() { this.t = START; this.cue = 0; this.ease = 0; NAMES.forEach((n, i) => { const k = tracks.get(n); this.f.set(i, k ? at(k, START) : HOME[n]); }); for (let i = 0; i < 8; i++) this.gaze.set(i, 0); }
  skip() { if (this.t < 0) return; this.t = -1; this.ease = 1; this.rest(); }
  get flying() { return this.t >= 0 && this.t < HIT; }

  update(dt: number, out: Pose, fingers: { L: number[]; R: number[] }) {
    const steps = Math.max(1, Math.ceil(dt / 0.0085)), h = dt / steps;
    for (let s = 0; s < steps; s++) this.tick(h, out);
    for (const s of ['L', 'R'] as const) for (let i = 0; i < 5; i++) fingers[s][i] = clamp(out[`curl${s}`] + wave(this.clock * 0.9, i * 1.1 + (s === 'L' ? 7 : 0)) * 0.07 * out.breath, 0, 1.02);
  }
  private tick(dt: number, out: Pose) {
    this.clock += dt; const c = this.clock, clip = this.t >= 0;
    if (clip) { this.t += dt; while (this.cue < CUES.length && CUES[this.cue][0] <= this.t) this.onCue(CUES[this.cue++][1]); if (this.t >= DUR) { this.t = -1; this.onEnd(); } }
    const t = this.t, want = { ...HOME, ...POSES[this.pose] } as Pose; if (this.pose === 'home' && !clip) this.idle(want, c);
    if (!clip) { for (const k in this.sway) want[k as PoseKey] += this.sway[k as PoseKey]!; if (this.feet) Object.assign(want, this.feet); }
    // the landing's last second hands over to the springs without a seam
    const own = t < 0 ? 0 : 1 - smoothstep(t, UP, DUR); this.ease += (1 - own - this.ease) * Math.min(1, dt * 4);
    for (let i = 0; i < NAMES.length; i++) {
      const n = NAMES[i], k = tracks.get(n); let x = want[n];
      if (t >= 0 && k) { const v = at(k, t); x = v + (x - v) * (1 - own); }
      const [, f, z, r] = feel[i];
      // while he flies and lands, hips, feet and fist are exact and the rest trails them closely
      if (own > 0 && firm[i]) { this.f.v[i] = (x - this.f.y[i]) / dt; this.f.set(i, x); out[n] = x; } else out[n] = this.f.step(i, x, f * (1 + own * 2.1), z * (1 - own * 0.18), r + own * 0.6, dt);
    }
    if (!clip && this.feet) { for (const k in this.feet) { const i = NAMES.indexOf(k as PoseKey), v = this.feet[k as PoseKey]!; this.f.set(i, v); out[k as PoseKey] = v; } for (const k in this.bob) out[k as PoseKey] += this.bob[k as PoseKey]!; }
    this.face(dt, c, out, t);
  }
  /** Small honest life: breath, weight going from leg to leg, hands and armour settling. */
  private idle(p: Pose, c: number) {
    const w = wave(c * 0.55, 0);
    p.hx += w * 0.17; p.hRoll -= w * 1.5; p.hy += -Math.abs(w) * 0.05; p.waistRoll += w * 1.1; p.chestRoll += w * 1.2; p.hYaw += wave(c * 0.4, 3) * 1.8; p.chestYaw += wave(c * 0.45, 5) * 3; p.hPitch += wave(c * 0.5, 9) * 0.7;
    p.armL += wave(c * 0.6, 1) * 3; p.armR += wave(c * 0.6, 2) * 3; p.elbowL += wave(c * 0.7, 4) * 5; p.elbowR += wave(c * 0.7, 6) * 5; p.outL += w * 1.5; p.outR -= w * 1.5; p.palmL += wave(c * 0.5, 8) * 6; p.palmR += wave(c * 0.5, 11) * 6;
    if (c > this.fidget.at) { this.fidget.kind = (this.fidget.kind + 1 + Math.floor(Math.random() * 3)) % 4; this.fidget.at = c + 6 + Math.random() * 5; }
    const left = this.fidget.at - c, k = this.fidget.kind; // a couple of seconds of something, then quiet again
    if (left < 2.2) { if (k === 0) { p.curlR = 0.9; } else if (k === 1) { p.shrugL = p.shrugR = 4; p.pauldrons = 1.15; p.chestPitch -= 4; } else if (k === 2) { p.slabs = 0.86; p.slabDrop = 0.06; } else { p.curlL = 0.9; } } // small things only: no arm comes up, so nothing reads as a wave
  }
  /** Eyes go first, the head follows, the chest last and least. */
  private face(dt: number, c: number, out: Pose, t: number) {
    const awake = t < 0 ? 1 : smoothstep(t, 6.25, 9.15), g = this.gaze;
    let x = 0, y = 0;
    if (this.look) { x = this.look.x; y = this.look.y; } else { if (c > this.spot.until) { const back = Math.random() < 0.5; this.spot = { x: back ? 4 : (Math.random() - 0.5) * 52, y: back ? 8 : Math.random() * 16 - 2, until: c + 1.8 + Math.random() * 3 }; } x = this.spot.x; y = this.spot.y; }
    x = clamp(x, -62, 62); y = clamp(y, -24, 40);
    const near = 1 - Math.exp(-dt * 13); this.heed.x += (x - this.heed.x) * near; this.heed.y += (y - this.heed.y) * near; // a heavy head gathers speed, it never snaps
    const ex = g.step(0, x, 5.5, 0.9, 0.6, dt), ey = g.step(1, y, 5.5, 0.9, 0.6, dt), hx = g.step(2, this.heed.x * 0.74, 1.5, 0.82, 0.15, dt), hy = g.step(3, this.heed.y * 0.8, 1.5, 0.82, 0.15, dt), cx = g.step(4, x * 0.2, 0.75, 0.85, 0, dt), cy = g.step(5, y * 0.12, 0.75, 0.85, 0, dt);
    const bodyYaw = out.hYaw + out.waistYaw + out.chestYaw; out.chestYaw += cx * awake; out.chestPitch += cy * awake; out.headPitch += (hy - out.headPitch) * awake; out.headYaw += (hx - bodyYaw * 0.8) * awake; out.headRoll += (-hx * 0.09 + g.v[2] * -0.012) * awake; // tips its head as it turns
    this.eyes.set(clamp((ex - hx - cx) / 22, -1, 1) * awake, clamp(-(ey - hy) / 16, -1, 1) * awake);
    const turn = Math.abs(g.v[0]) + Math.abs(g.v[1]); // quick looks raise the brows and often bring a blink
    this.lift += (clamp(turn / 160, 0, 1) - this.lift) * Math.min(1, dt * (turn / 160 > this.lift ? 14 : 2));
    out.browL += (this.lift * 0.9 + clamp(ex / 60, -0.4, 0.6) + clamp(-ey / 30, -0.5, 0.5)) * awake; out.browR += (this.lift * 0.9 + clamp(-ex / 60, -0.4, 0.6) + clamp(-ey / 30, -0.5, 0.5)) * awake; out.cheeks += this.lift * 0.35 * awake; out.chin += this.lift * 0.3 * awake;
    if (c > this.blink.at || (turn > 260 && this.blink.t > 1.4)) { this.blink.t = 0; this.blink.at = c + 2.4 + Math.random() * 4; }
    this.blink.t += dt; const b = this.blink.t; out.lids = clamp(out.lids + (b < 0.07 ? b / 0.07 : b < 0.1 ? 1 : b < 0.24 ? 1 - (b - 0.1) / 0.14 : 0) + (1 - awake) * (t > FIST && t < 6.7 ? 0.25 : 0), 0, 1);
  }
}
