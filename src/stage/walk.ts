/* Walking, planned one footprint at a time and played by the scrollbar: any moment of it can be shown, forwards or backwards. A planted foot never moves: the hips are carried along a curve that keeps its speed
   from step to step, and the legs are solved to wherever the feet really are. */
import { SCALE, type Pose } from './guardian';
import { at, curve, STANCE, YAW, type Track } from './motion';

const ss = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
interface Spot { x: number; yaw: number; st: number } // st 1: the resting stance, 0: mid-stride
interface Foot { x: number; z: number; yaw: number; y: number; pitch: number }
interface Plan { steps: Step[]; body: [Track, Track, Track]; end: number }
interface Step { foot: 0 | 1; t0: number; from: Foot; to: Foot }
const D = Math.PI / 180, SWING = 0.5, EVERY = 0.53, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), ease = (u: number) => u * u * u * (u * (u * 6 - 15) + 10), mix = (a: number, b: number, k: number) => a + (b - a) * k;
const REST_AT = [[1.1 + STANCE.fLx!, STANCE.fLz! - 0.04, STANCE.fLyaw!], [-1.1 + STANCE.fRx!, STANCE.fRz! - 0.04, STANCE.fRyaw!]];
function print(s: Spot, foot: 0 | 1): Foot {
  const m = foot ? -1 : 1, [rx, rz, ry] = REST_AT[foot], lx = mix(m * 0.66, rx, s.st), lz = mix(0, rz, s.st), c = Math.cos(s.yaw * D), n = Math.sin(s.yaw * D);
  return { x: s.x / SCALE + lx * c + lz * n, z: -lx * n + lz * c, yaw: s.yaw + mix(m * 5, ry, s.st), y: 0, pitch: 0 };
}

function plan(from: Spot, g: Spot): Plan {
  const d = g.x - from.x, n = clamp(Math.round(Math.abs(d) / SCALE / 2.0), 1, 12), face = d < 0 ? -74 : 74, first = (d < 0 ? 1 : 0) as 0 | 1;
  const spots: Spot[] = [from]; for (let j = 1; j < n; j++) spots.push({ x: from.x + (d * j) / n, yaw: j === 1 ? mix(from.yaw, face, 0.66) : face, st: 0 }); spots.push({ ...g }, { ...g });
  const feet = [print(from, 0), print(from, 1)], T = [0], X = [from.x], Y = [from.yaw], Z = [from.st], steps: Step[] = [];
  for (let j = 1; j < spots.length; j++) {
    const foot = ((first + j - 1) % 2) as 0 | 1, to = print(spots[j], foot), t0 = 0.04 + (j - 1) * EVERY; steps.push({ foot, t0, from: feet[foot], to }); feet[foot] = to;
    const a = spots[j - 1], b = spots[j], k = j === spots.length - 1 ? 1 : 0.5; T.push(t0 + SWING); X.push(mix(a.x, b.x, k)); Y.push(mix(a.yaw, b.yaw, k)); Z.push(mix(a.st, b.st, k));
  }
  const no = T.map(() => false); return { steps, body: [curve(T, X, no), curve(T, Y, no), curve(T, Z, no)], end: T[T.length - 1] };
}

export class Walk {
  x = 0; yaw = YAW; /** 1 in his resting stance, 0 in full stride. */ st = 1;
  onStep: (foot: 0 | 1) => void = () => {};
  private legs: Plan[] = []; private key = ''; private feet = [print({ x: 0, yaw: YAW, st: 1 }, 0), print({ x: 0, yaw: YAW, st: 1 }, 1)]; private pitch = [0, 0]; private down = -1;
  /** Exact: where the feet are, seen from the hips. */ readonly exact: Partial<Pose> = {}; /** Added to what the springs reach for. */ readonly sway: Partial<Pose> = {}; /** Added after the springs, because it is weight and not intention. */ readonly bob: Partial<Pose> = {};
  /** From the middle of the deck to each of these places in turn. */
  route(to: [x: number, yaw: number][]) { const k = to.map(([x, y]) => `${x.toFixed(2)},${y}`).join(); if (k === this.key) return; this.key = k; const s: Spot[] = [{ x: 0, yaw: YAW, st: 1 }, ...to.map(([x, yaw]) => ({ x, yaw, st: 1 }))]; this.legs = to.map((_, i) => plan(s[i], s[i + 1])); }
  /** The nearest moment ahead with both feet on the ground, so that he never waits on one leg. */
  rest(leg: number, u: number, way: number) { const p = this.legs[leg]; if (!p || u <= 0 || u >= 1) return u; const t = u * p.end, ends = [0, ...p.steps.map((s) => s.t0 + SWING + (EVERY - SWING) / 2)]; ends[ends.length - 1] = p.end; return (way > 0 ? ends.find((e) => e >= t - 0.02) ?? p.end : [...ends].reverse().find((e) => e <= t + 0.02) ?? 0) / p.end; }
  /** u from 0 to 1 along one leg of the route. */
  show(leg: number, u: number, dt: number) {
    const p = this.legs[leg], t = clamp(u, 0, 1) * p.end; this.x = at(p.body[0], t); this.yaw = at(p.body[1], t); this.st = at(p.body[2], t);
    const c = Math.cos(this.yaw * D), n = Math.sin(this.yaw * D), e = this.exact, z = [0, 0], b = this.bob, w = this.sway; let lift = 0, side = 0, down = leg * 100;
    for (const i of [0, 1] as const) {
      const mine = p.steps.filter((s) => s.foot === i), now = [...mine].reverse().find((s) => t > s.t0), v = now ? clamp((t - now.t0) / SWING, 0, 1) : 1, f = this.feet[i], a = now ? now.from : mine[0].from, g = now ? now.to : a, k = ease(v);
      f.x = mix(a.x, g.x, k); f.z = mix(a.z, g.z, k); f.yaw = mix(a.yaw, g.yaw, k); f.y = v < 1 ? 0.62 * Math.sin(Math.PI * v) ** 1.3 : 0; if (v < 1) { lift = Math.sin(Math.PI * v); side = i ? 1 : -1; } down += mine.filter((s) => t >= s.t0 + SWING).length;
      const s = i ? 'R' : 'L', m = i ? -1 : 1, dx = f.x - this.x / SCALE, lx = dx * c - f.z * n, lz = dx * n + f.z * c; z[i] = lz;
      // heel leaves the ground as the hips pass over, toes come up before it lands
      const heel = clamp((-lz - 0.75) * 24, 0, 34) * (1 - this.st), want = v >= 1 ? heel : v < 0.4 ? mix(heel, 40, v / 0.4) : mix(40, -14, clamp((v - 0.4) / 0.35, 0, 1)) * (1 - ss(v, 0.88, 1)); this.pitch[i] += (want - this.pitch[i]) * Math.min(1, dt * 22);
      e[`f${s}x`] = lx - m * 1.1; e[`f${s}y`] = f.y; e[`f${s}z`] = lz + 0.04; e[`f${s}yaw`] = f.yaw - this.yaw; e[`f${s}pitch`] = this.pitch[i];
      if (this.down >= 0 && down > this.down && v >= 1 && now && t - now.t0 < SWING + 0.2 && Math.floor(down / 100) === Math.floor(this.down / 100)) { this.down = down; this.onStep(i); }
    }
    this.down = down; const g = 1 - this.st, gap = z[0] - z[1] - this.st * 1.56; b.hy = -0.035 * Math.min(4, gap * gap); b.hx = side * -0.13 * lift; b.hRoll = side * 1.8 * lift;
    w.hx = 0.1 * g; w.hz = -0.42 * g; w.hYaw = -gap * 2.4; w.chestYaw = gap * 4.2; w.armL = gap * 8 + g * 2; w.armR = -gap * 8 + g * 2; w.elbowL = g * 10 - gap * 4; w.elbowR = g * 10 + gap * 4; w.hPitch = g * 5; w.waistPitch = g * 4; w.chestPitch = g * 3; w.outL = w.outR = -g * 3;
  }
}
