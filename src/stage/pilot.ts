/* Pilot mode: the deck rebuilt in live 3D so a camera can move round him, and a gait that plants each foot where it falls.
   The deck follows art/deck.py, the script that ray-traced the picture: 6 m slabs, the worn ring at 11.5 and 12.6, the two approach bars,
   the far kerb with its rail. Blender's (x, y, z) is three's (x, -z, y). The sky is the same panorama his reflections use. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SCALE, type Pose } from './guardian';
import { FILM, u } from './material';
import { STANCE, YAW } from './motion';
import { sign } from './gallery';

const D = Math.PI / 180, clamp = THREE.MathUtils.clamp, mix = (a: number, b: number, k: number) => a + (b - a) * k;
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
/** Where his hips may go: the whole slab deck (x -54..54, z -36..54), less room for his feet and the far rail. */
export const RADIUS = 66;

const LIGHT = /* glsl */ `uniform vec3 uSH[9]; uniform vec3 uSun, uSunCol; ${FILM}
vec3 sky(vec3 n) { return max(uSH[0] + uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x + uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[6] * (3. * n.z * n.z - 1.) + uSH[7] * n.x * n.z + uSH[8] * (n.x * n.x - n.y * n.y), 0.); }
vec3 shade(vec3 a, vec3 n, float s) { return film(a * (uSunCol * max(dot(n, uSun), 0.) * s * .3183 + sky(n) * 1.5)); }`; // the same light the robot takes (material.ts)

const floorMaterial = () => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: { uSH: u.uSH, uSun: u.uSun, uSunCol: u.uSunCol, uExposure: u.uExposure },
  vertexShader: `precision highp float; in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `precision highp float; in vec3 vP; ${LIGHT} out vec4 o;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float band(float v, float c, float w) { return 1. - smoothstep(w - .02, w + .02, abs(v - c)); }
void main() {
  vec2 q = vec2(vP.x, -vP.z), d = abs(fract(q / 6. + .5) - .5) * 6., fw = fwidth(q); // the slabs, and the joints between them, kept a few cm and never wider than a pixel's worth
  float jw = max(fw.x, fw.y), joint = (1. - smoothstep(.03, .03 + jw * 1.5, min(d.x, d.y))) * clamp(.05 / jw, .25, 1.), cell = h(floor(q / 6.) + 3.);
  float stain = fbm(q * .21), gk = 1. - smoothstep(.04, .2, jw), fk = 1. - smoothstep(.006, .03, jw), grain = mix(.5, fbm(q * 2.7), gk), fine = mix(.5, vn(q * 19.), fk);
  vec3 a = vec3(.205, .207, .209) * (.78 + .4 * stain) * (.9 + .18 * grain) * (.94 + .1 * fine) * (.93 + .14 * cell);
  float r = length(q), ring = max(band(r, 11.5, .34), band(r, 12.6, .07)) * step(1.6, abs(q.y));
  float bars = band(abs(q.x), 17.5, 3.2) * max(band(q.y, 0., .30), band(abs(q.y), .95, .10));
  float worn = mix(.8, .1, clamp((fbm(q * 1.3) - .42) / .14, 0., 1.));
  a = mix(a, vec3(.46, .43, .37), max(ring, bars) * worn); a *= 1. - .72 * joint;
  o = vec4(shade(a, vec3(0, 1, 0), 1.), 1.);
}`,
});
const solidMaterial = (albedo: number) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: { uSH: u.uSH, uSun: u.uSun, uSunCol: u.uSunCol, uExposure: u.uExposure, uA: { value: albedo } },
  vertexShader: `precision highp float; in vec3 position, normal; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vN; void main() { vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`,
  fragmentShader: `precision highp float; in vec3 vN; uniform float uA; ${LIGHT} out vec4 o; void main() { o = vec4(shade(vec3(uA), normalize(vN), 1.), 1.); }`,
});
/** The panorama the reflections use, at infinity. Below the horizon it fades to the haze, because the deck is real now. */
const skyMaterial = (t: THREE.Texture) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: { t: { value: t } }, side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: `precision highp float; in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`,
  fragmentShader: `precision highp float; in vec3 vD; uniform sampler2D t; out vec4 o;
void main() { vec3 n = normalize(vD); float x = atan(n.x, -n.z) / 6.2831853 + .5, v = asin(clamp(n.y, -1., 1.)) / 3.1415927 + .5; // the picture's horizon sits at v .48, its deck starts at .465
  vec3 c = textureLod(t, vec2(x, max(v, .47)), 0.).rgb, hz = textureLod(t, vec2(x, .474), 5.).rgb; // below that, the haze over the sea far down, blurred so nothing streaks
  o = vec4(mix(c, mix(hz, hz * .7, clamp((.47 - v) * 9., 0., 1.)), smoothstep(.476, .462, v)), 1.); }`,
});

/* ---------------- the range: real mountains in front of the panorama's soft ones, sharp at any size ---------------- */
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const ridged = (x: number, y: number) => { let a = 0.55, s = 0, w = 1; for (let o = 0; o < 6; o++) { const n = 1 - Math.abs(vnoise(x, y) * 2 - 1), r = n * n * w; s += r * a; w = clamp(r * 1.6, 0, 1); x = x * 2.03 + 11.3; y = y * 2.03 + 7.1; a *= 0.5; } return s; };
/** Height of the range at an azimuth (radians, 0 = straight out over the far kerb) and a distance from the viewer. */
export function ground(az: number, r: number) {
  const A = az / D, edge = ss(A, -88, -62) * (1 - ss(A, 38, 60)), far = ss(r, 430, 900), peaks = ridged(A * 0.055, r * 0.0045) * (0.35 + 0.65 * vnoise(A * 0.02 + 3, 1.7));
  const shelf = ss(r, 400, 520) * 34; // the foothill the sign stands on
  return -70 + edge * (shelf + far * peaks * 330 + vnoise(A * 0.3, r * 0.02) * 14 * far);
}
const rangeMaterial = () => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: { uSH: u.uSH, uSun: u.uSun, uSunCol: u.uSunCol, uExposure: u.uExposure },
  vertexShader: `precision highp float; in vec3 position, normal; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vN, vL; void main() { vN = normal; vL = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`,
  fragmentShader: `precision highp float; in vec3 vN, vL; ${LIGHT} out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() { vec3 n = normalize(vN); float d = length(vL.xz), y = vL.y, g = h(floor(vL.xz * .35));
  float snow = smoothstep(.55, .8, n.y) * smoothstep(60., 140., y + g * 30.); // snow only where it can lie: high, and not on the cliffs
  vec3 rock = mix(vec3(.13, .125, .12), vec3(.2, .19, .17), g), a = mix(rock, vec3(.78, .8, .83), snow);
  vec3 c = shade(a, n, 1.), haze = vec3(.56, .62, .69);
  float f = clamp(1. - exp(-(d - 380.) / 1300.), 0., .7) + smoothstep(-20., -70., y) * .8; // air between, and the mist the base stands in
  o = vec4(mix(c, haze, clamp(f, 0., 1.)), 1.); }`,
});
function range() {
  const cols = 300, rows = 90, P: number[] = [], I: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const az = (-90 + (i / cols) * 152) * D, r = 400 + (j / rows) ** 1.4 * 600; P.push(Math.sin(az) * r, ground(az, r), -Math.cos(az) * r);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, rangeMaterial()); m.renderOrder = -2.8; m.frustumCulled = false; return m;
}

/** The deck: one round platform, its kerb and rail running all the way round, and the sky. Built once on first use. */
export function world(sky: THREE.Texture) {
  const g = new THREE.Group(), R = RADIUS + 6;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 128).rotateX(-Math.PI / 2), floorMaterial()); floor.renderOrder = -2;
  const kerb: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(R, R - 2, 2.33, 128, 1, true).translate(0, -1.17, 0), new THREE.TorusGeometry(R + 0.45, 0.5, 8, 160).rotateX(Math.PI / 2).translate(0, 0.25, 0)], steel: THREE.BufferGeometry[] = [];
  const posts = 72; for (let n = 0; n < posts; n++) { const a = (n / posts) * Math.PI * 2; steel.push(new THREE.BoxGeometry(0.07, 1.25, 0.07).translate(Math.sin(a) * (R + 0.45), 1.1, Math.cos(a) * (R + 0.45))); }
  for (const y of [1.15, 1.72]) steel.push(new THREE.TorusGeometry(R + 0.45, 0.045, 6, 200).rotateX(Math.PI / 2).translate(0, y, 0));
  const k = new THREE.Mesh(mergeGeometries(kerb.map((b) => b.toNonIndexed())), solidMaterial(0.2)), s = new THREE.Mesh(mergeGeometries(steel.map((b) => b.toNonIndexed())), solidMaterial(0.11)); k.renderOrder = s.renderOrder = -2;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), skyMaterial(sky)); dome.renderOrder = -3; dome.frustumCulled = false; dome.add(range(), sign(ground));
  g.add(dome, floor, k, s); g.userData.dome = dome; return g;
}

/* ---------------- the gait ---------------- */
const REST = [[1.1 + STANCE.fLx!, STANCE.fLz! - 0.04, STANCE.fLyaw!], [-1.1 + STANCE.fRx!, STANCE.fRz! - 0.04, STANCE.fRyaw!]];
interface Foot { x: number; z: number; yaw: number; y: number }
interface Swing { t: number; dur: number; from: Foot; h: number; lead: number }
const ease = (v: number) => v * v * v * (v * (v * 6 - 15) + 10), ss = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const WALK = 5.4, RUN = 13;
/** One step's length, in the world, walking and running: the story's own walk takes 2.8. Each foot is in the air for this part of a whole cycle. */
const STEP = [2.9, 4.8], AIR = [0.4, 0.5];

/** Moves him over the deck in real time. Feet are planted in the world and only move when a step takes them: the hips are carried,
    the legs are solved to wherever the feet really are. Same conventions as walk.ts: feet in his own units, hips in the world's. */
export class Gait {
  x = 0; z = 0; yaw = YAW; vx = 0; vz = 0; private yawV = 0; private turning = false; /* first person: small looks move the eyes, only a real turn moves the feet */ y = 0; vy = 0; air = false; /** 1 standing, 0 in full stride. */ st = 1; jet = 0; crouch = 0; private squat = 0; private land = 0;
  readonly exact: Partial<Pose> = {}; readonly sway: Partial<Pose> = {}; readonly bob: Partial<Pose> = {};
  onStep: (foot: 0 | 1) => void = () => {}; onLand: () => void = () => {}; private phase = 0; private cycling = false; private next: 0 | 1 = 0;
  private feet: Foot[] = [{ x: 0, z: 0, yaw: 0, y: 0 }, { x: 0, z: 0, yaw: 0, y: 0 }]; private sw: (Swing | null)[] = [null, null]; private pitch = [0, 0];
  get speed() { return Math.hypot(this.vx, this.vz); }
  get stepping() { return !!(this.sw[0] || this.sw[1]); }

  place(x: number, z: number, yaw: number) { Object.assign(this, { x, z, yaw, yawV: 0, vx: 0, vz: 0, y: 0, vy: 0, air: false, st: 1, jet: 0, crouch: 0, squat: 0, land: 0 }); this.sw = [null, null]; this.cycling = false; for (const i of [0, 1] as const) Object.assign(this.feet[i], this.spot(i, 1, 0)); this.pitch = [0, 0]; }
  /** Where a foot belongs now: under the hips in his stance, carried ahead by the speed. */
  private spot(i: 0 | 1, st: number, lead: number): Foot {
    const m = i ? -1 : 1, [rx, rz, ry] = REST[i], lx = mix(m * 0.74, rx, st), lz = mix(0, rz, st), c = Math.cos(this.yaw * D), n = Math.sin(this.yaw * D);
    return { x: (this.x + this.vx * lead) / SCALE + lx * c + lz * n, z: (this.z + this.vz * lead) / SCALE - lx * n + lz * c, yaw: this.yaw + mix(m * 5, ry, st), y: 0 };
  }
  /** A planted foot that has ended up under the other leg, or turned far from the way he faces: it must step now. */
  private tangled(i: 0 | 1) {
    const f = this.feet[i], m = i ? -1 : 1, c = Math.cos(this.yaw * D), n = Math.sin(this.yaw * D), dx = f.x - this.x / SCALE, dz = f.z - this.z / SCALE, lx = dx * c - dz * n;
    return m * lx < 0.45 || Math.abs(wrap(f.yaw - this.yaw)) > 28;
  }
  hop() { if (this.air || this.squat > 0) return false; this.squat = 0.2; return true; }

  /** ix, iz: where the pilot wants to go, in the world, length up to 1. */
  update(dt: number, ix: number, iz: number, run: boolean, faceTo: number | null = null) {
    const want = Math.min(1, Math.hypot(ix, iz)), top = run ? RUN : WALK;
    // a heavy machine turns before it goes: speed waits for the body to face the way
    let face = 1; if (want > 0.05) { const goal = Math.atan2(ix, iz) / D, d = wrap(goal - this.yaw), top = mix(75, run ? 140 : 105, clamp(this.speed / WALK, 0, 1)) * (this.air ? 0.4 : 1), wantW = clamp(d * 5, -top, top); this.yawV += (wantW - this.yawV) * (1 - Math.exp(-dt * 6)); face = Math.max(0, Math.cos(wrap(goal - this.yaw) * D)) ** 3; }
    else if (faceTo !== null && !this.air && (Math.abs(wrap(faceTo - this.yaw)) > 25 || this.turning)) { const d = wrap(faceTo - this.yaw); this.turning = Math.abs(d) > 3; this.yawV += (clamp(d * 5, -75, 75) - this.yawV) * (1 - Math.exp(-dt * 6)); }
    else this.yawV *= Math.exp(-dt * 8);
    this.yaw = wrap(this.yaw + this.yawV * dt);
    const k = want > 0.05 ? (top * face) / Math.hypot(ix, iz) : 0, tx = ix * k * want, tz = iz * k * want, grip = this.air ? 0.6 : want > 0.05 ? (run ? 3.2 : 3) : 4;
    this.vx += (tx - this.vx) * (1 - Math.exp(-dt * grip)); this.vz += (tz - this.vz) * (1 - Math.exp(-dt * grip));
    this.x += this.vx * dt; this.z += this.vz * dt;
    { const r = Math.hypot(this.x, this.z); if (r > RADIUS) { const nx = this.x / r, nz = this.z / r, out = this.vx * nx + this.vz * nz; this.x = nx * RADIUS; this.z = nz * RADIUS; if (out > 0) { this.vx -= out * nx; this.vz -= out * nz; } } } // the rail is a wall he slides along
    // the hop: a crouch, the jets, the air, and the weight coming down
    if (this.squat > 0) { this.squat -= dt; this.crouch = Math.min(1, this.crouch + dt * 7); if (this.squat <= 0) { this.air = true; this.vy = 15.5; this.sw = [null, null]; } }
    else if (this.air) { this.vy -= 30 * dt; this.y += this.vy * dt; this.crouch = Math.max(0, this.crouch - dt * 6); if (this.y <= 0 && this.vy < 0) { this.y = 0; this.vy = 0; this.air = false; this.land = 1; this.onLand(); for (const i of [0, 1] as const) Object.assign(this.feet[i], this.spot(i, 0.6, 0)); } }
    else { this.land = Math.max(0, this.land - dt * 2.4); this.crouch = Math.max(0, this.crouch - dt * 3); }
    this.jet = this.air ? (this.vy > 0 ? 1 : 0.45) : this.squat > 0 ? 0.3 : 0;

    const speed = this.speed, go = clamp(speed / WALK, 0, 1), runK = clamp((speed - WALK) / (RUN - WALK), 0, 1);
    const step = mix(STEP[0], STEP[1], runK), cycle = clamp((2 * step) / Math.max(speed, 0.1), mix(0.7, 0.6, runK), 1.5), // never a slow, lurching stride while he speeds up
      air = mix(AIR[0], AIR[1], runK), SW = clamp(air * cycle, 0.26, 0.62), stance = cycle * (1 - air);
    this.st += (1 - go - this.st) * (1 - Math.exp(-dt * 6));
    if (this.air) { this.cycling = false; for (const i of [0, 1] as const) { const f = this.feet[i], s = this.spot(i, 0.55, 0); f.x = s.x; f.z = s.z; f.yaw = s.yaw; f.y = 0.45; } }
    else {
      for (const i of [0, 1] as const) { // a foot in the air aims for where the hips will be half a stance after it lands; a foot on the ground does not move
        const w = this.sw[i]; if (!w) continue; w.t += dt; const v = Math.min(1, w.t / w.dur), to = this.spot(i, this.st, Math.max(0, w.dur - w.t) + w.lead), e = ease(v), f = this.feet[i];
        f.x = mix(w.from.x, to.x, e); f.z = mix(w.from.z, to.z, e); { const m = i ? -1 : 1, c = Math.cos(this.yaw * D), n = Math.sin(this.yaw * D), dx = f.x - this.x / SCALE, dz = f.z - this.z / SCALE, lx = dx * c - dz * n, push = Math.max(0, 0.6 - m * lx) * Math.sin(Math.PI * v); f.x += m * push * c; f.z -= m * push * n; } f.yaw = w.from.yaw + wrap(to.yaw - w.from.yaw) * e; f.y = w.h * Math.sin(Math.PI * v) ** 1.3;
        if (v >= 1) { this.sw[i] = null; f.y = 0; this.onStep(i); }
      }
      for (const i of [0, 1] as const) if (!this.sw[i]) { const f = this.feet[i], d = wrap(f.yaw - this.yaw), lim = 22; if (Math.abs(d) > lim) f.yaw = wrap(f.yaw + (Math.sign(d) * lim - d) * Math.min(1, dt * 10)); }
      const err = (i: 0 | 1) => { const s = this.spot(i, this.st, 0), f = this.feet[i]; return Math.hypot(s.x - f.x, s.z - f.z) + Math.abs(wrap(s.yaw - f.yaw)) / 40; };
      if (speed > 0.6) { // walking: a steady beat, left on the whole cycle, right on the half
        // strict left, right, left: one beat every half cycle, and the beat always goes to the foot that did not step last
        if (!this.cycling) { this.cycling = true; this.phase = 0.5; if (!this.stepping) this.next = err(0) >= err(1) ? 0 : 1; }
        this.phase += dt / cycle; const swinging = this.stepping;
        if (this.phase >= 0.5 && !swinging) { this.phase = 0; const i = this.next; this.sw[i] = { t: 0, dur: SW, from: { ...this.feet[i] }, h: mix(0.55, 0.8, runK), lead: Math.min(stance / 2, 0.3) }; this.next = (1 - i) as 0 | 1; }
      } else { // stopping or turning on the spot: a foot steps only when it is out of place, one at a time, and never while the other is still swinging
        this.cycling = false; const thr = Math.abs(this.yawV) > 20 ? 0.12 : 0.22, need = (i: 0 | 1) => err(i) > thr || this.tangled(i);
        if (!this.stepping && (need(0) || need(1))) { const i = need(this.next) || err(this.next) > 0.06 ? this.next : ((1 - this.next) as 0 | 1); // the foot whose turn it is goes first
          this.sw[i] = { t: 0, dur: Math.abs(this.yawV) > 30 ? 0.3 : 0.38, from: { ...this.feet[i] }, h: Math.min(0.45, 0.2 + err(i) * 0.3), lead: 0 }; this.next = (1 - i) as 0 | 1; }
      }
    }
    // what the legs and hips do with that, as walk.ts does it
    const c = Math.cos(this.yaw * D), n = Math.sin(this.yaw * D), e = this.exact, z = [0, 0], b = this.bob, w = this.sway; let lift = 0, side = 0;
    for (const i of [0, 1] as const) {
      const f = this.feet[i], s = i ? 'R' : 'L', m = i ? -1 : 1, dx = f.x - this.x / SCALE, dz = f.z - this.z / SCALE, lx = dx * c - dz * n, lz = dx * n + dz * c, sw = this.sw[i], v = sw ? Math.min(1, sw.t / sw.dur) : 1; z[i] = lz;
      if (sw) { lift = Math.max(lift, Math.sin(Math.PI * v)); side = i ? 1 : -1; }
      const heel = clamp((-lz - 0.75) * 24, 0, 34) * (1 - this.st), aim = this.air ? 18 : !sw ? heel : v < 0.4 ? mix(heel, 40, v / 0.4) : mix(40, -14, clamp((v - 0.4) / 0.35, 0, 1)) * (1 - ss(v, 0.88, 1)); this.pitch[i] += (aim - this.pitch[i]) * Math.min(1, dt * 22);
      e[`f${s}x`] = lx - m * 1.1; e[`f${s}y`] = f.y; e[`f${s}z`] = lz + 0.04; e[`f${s}yaw`] = wrap(f.yaw - this.yaw); e[`f${s}pitch`] = this.pitch[i];
    }
    const g = 1 - this.st, gap = clamp(z[0] - z[1] - this.st * 1.56, -2.2, 2.2), swing = 8 + runK * 9, down = this.crouch * 0.95 + this.land * 0.75;
    b.hy = -0.035 * Math.min(4, gap * gap) - down; b.hx = side * -0.13 * lift; b.hRoll = side * 1.8 * lift; b.hz = -down * 0.25;
    w.hx = 0.1 * g; w.hz = -0.42 * g; w.hYaw = -gap * 2.4; w.chestYaw = gap * 4.2; w.armL = gap * swing + g * 2; w.armR = -gap * swing + g * 2; w.elbowL = g * (10 + runK * 30) - gap * 4; w.elbowR = g * (10 + runK * 30) + gap * 4;
    w.hPitch = g * 5 + runK * 7 + down * 9; w.waistPitch = g * 4 + runK * 4 + down * 6; w.chestPitch = g * 3 + runK * 3; w.outL = w.outR = -g * 3 + (this.air ? 14 : 0) + down * 6;
  }
}
