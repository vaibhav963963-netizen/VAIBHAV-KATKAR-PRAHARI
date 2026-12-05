/* The five projects as things he makes, and the hatch in the deck they stand on. Screens show real captures of the projects, from public/media. */
import * as THREE from 'three';
import { along, canvas, daylight, glow, HATCH, Kit, TAU, Thing, type Mat } from './forge';
import { FILM } from './material';
import { slab } from './mechanisms';

type V3 = [number, number, number];
const FACING: V3 = [Math.PI / 2, 0, 0];
const load = (f: string) => { const i = new Image(); i.decoding = 'async'; i.src = `/media/${f}.webp`; return i.decode().then(() => i); };
/** Several captures in one map, each with the place it got: x, y, width, height, 0 to 1. A picture is cropped from its top to fit. */
async function sheet(w: number, h: number, list: [file: string, x: number, y: number, w: number, h: number][]) {
  const im = await Promise.all(list.map((l) => load(l[0])));
  const map = canvas(w, h, (c) => im.forEach((i, n) => { const [, x, y, bw, bh] = list[n], k = Math.min(i.width / bw, i.height / bh); c.drawImage(i, (i.width - bw * k) / 2, 0, bw * k, bh * k, x, y, bw, bh); }));
  return { map, uv: (n: number): [number, number, number, number] => { const [, x, y, bw, bh] = list[n]; return [x / w, y / h, bw / w, bh / h]; } };
}

/** AI Shorts Studio with CineForge: frames of real films on a curved strip, over the desk they are cut on. */
async function studio() {
  const shots = ['studio/shot1', 'studio/cf-paper-atlas', 'studio/shot3', 'studio/shot5', 'studio/cf-tall-tale', 'studio/shot6', 'studio/cf-night-file'], s = await sheet(1890, 1200, [...shots.map((f, i): [string, number, number, number, number] => [f, i * 270, 0, 270, 480]), ['studio/ui-library', 0, 480, 1152, 720]]);
  const k = new Kit(), n = shots.length; k.box(2.5, 1.6, 0.12, 'frame', { at: [0, -0.2, 0] }); k.box(2.62, 0.09, 0.2, 'armour', { at: [0, 0.62, 0.02] }); k.box(2.62, 0.09, 0.2, 'armour', { at: [0, -1.02, 0.02], with: true }); for (const m of [-1, 1]) k.box(0.09, 1.6, 0.2, 'armour', { at: [1.28 * m, -0.2, 0.02], with: true }); k.screen(2.42, 1.52, s.uv(n), { at: [0, -0.2, 0.066] });
  // the strip
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 0.4, R = 1.75, at: V3 = [Math.sin(a) * R, 1.18, -0.5 + Math.cos(a) * R * 0.62], rot: V3 = [0, a * 0.85, 0], z = (dx: number, dy: number, dz: number): V3 => [at[0] + dx * Math.cos(rot[1]) + dz * Math.sin(rot[1]), at[1] + dy, at[2] - dx * Math.sin(rot[1]) + dz * Math.cos(rot[1])];
    k.box(0.6, 1.12, 0.05, 'rubber', { at, rot }); k.screen(0.5, 0.86, s.uv(i), { at: z(0, 0, 0.031), rot }); for (const m of [-1, 1]) for (let j = 0; j < 4; j++) k.box(0.07, 0.05, 0.012, 'lamp', { at: z(-0.21 + j * 0.14, 0.495 * m, 0.028), rot, with: true }, 0.3);
    for (let j = 0; j < 5; j++) k.box(0.022, 0.022, 0.022, 'lamp', { at: z((j - 2) * 0.13, 0.72 + ((i * 7 + j * 5) % 4) * 0.07, ((i + j) % 3) * 0.12), with: true, go: ['bob', 0, 0.14, 0, ((i * 3 + j) % 7) / 7] }); // light still settling
  }
  // the timeline in front, and the two reels
  k.box(2.7, 0.07, 0.5, 'dark', { at: [0, -1.22, 0.42] }); const col: Mat[] = ['brass', 'bone', 'crimson', 'steel', 'copper']; let x = -1.28; for (let i = 0; i < 9; i++) { const w = 0.16 + ((i * 5) % 4) * 0.055; k.box(w - 0.025, 0.05, 0.13, col[i % 5], { at: [x + w / 2, -1.165, 0.3], with: i % 3 > 0 }); k.box(w * 0.7, 0.04, 0.08, i % 2 ? 'cool' : 'steel', { at: [x + w / 2, -1.165, 0.5], with: true }); x += w + 0.025; }
  k.box(0.02, 0.1, 0.46, 'lamp', { at: [-1.2, -1.13, 0.42], go: ['bob', 2.3, 0, 0] });
  for (const m of [-1, 1]) { const at: V3 = [1.66 * m, -0.1, 0.02], spin: ['z', number] = ['z', -0.9]; k.ring(0.44, 0.07, 0.1, 'steel', { at, rot: FACING, spin }); for (let j = 0; j < 3; j++) k.part(new THREE.BoxGeometry(0.8, 0.09, 0.05).rotateZ((j * Math.PI) / 3), 'brass', { at, spin, with: true }); k.rod(0.1, 0.16, 'dark', { at, rot: FACING, with: true }); k.ring(0.36, 0.14, 0.06, 'rubber', { at, rot: FACING, with: true }); }
  return k.build(s.map);
}

/** VAI-4: a phone from its pieces, with the conversations that wait for an answer standing beside it. */
async function assistant() {
  const s = await sheet(1440, 1558, [['vai/home', 0, 0, 720, 1558], ['vai/chats', 720, 0, 720, 1558]]), k = new Kit(), front: ['open', number, number, number] = ['open', 0, 0, 0.1];
  k.part(slab(1.36, 2.86, 0.06), 'armour', { at: [0, 0, -0.16] }); k.box(0.5, 0.5, 0.07, 'dark', { at: [-0.34, 1.0, -0.24] }); for (const [x, y] of [[-0.46, 1.1], [-0.22, 0.9]]) k.rod(0.1, 0.1, 'glass', { at: [x, y, -0.29], rot: FACING, with: true }); k.box(0.8, 1.4, 0.07, 'bone', { at: [0.16, -0.3, -0.08] }); k.box(0.34, 2.4, 0.04, 'copper', { at: [-0.42, 0, -0.08] });
  for (let i = 0; i < 6; i++) k.box(0.24, 0.24, 0.05, i % 3 === 1 ? 'steel' : 'rubber', { at: [-0.42, 0.95 - i * 0.38, -0.04], with: i % 2 === 1 }); for (const m of [-1, 1]) { k.box(0.06, 2.6, 0.2, 'steel', { at: [0.69 * m, 0, 0], with: m > 0 }); k.box(1.1, 0.06, 0.2, 'steel', { at: [0, 1.43 * m, 0], with: true }); } k.box(0.04, 0.36, 0.1, 'brass', { at: [0.74, 0.5, 0] });
  k.part(slab(1.34, 2.84, 0.03), 'rubber', { at: [0, 0, 0.08], go: front }); k.screen(1.24, 2.68, s.uv(0), { at: [0, 0, 0.122], go: front });
  // three rows of the real conversation list, lifted out
  const [ux, uy, uw, uh] = s.uv(1); [[0.95, 0.75, 0.5, 0.25], [-1.0, 0.1, 0.42, 0.35], [0.98, -0.62, 0.34, 0.648]].forEach(([x, y, z, v], i) => { const go: ['bob', number, number, number, number] = ['bob', 0, 0.07, 0, i / 3]; k.box(1.1, 0.27, 0.05, 'dark', { at: [x, y, z], go }, 0.4); k.screen(1.04, 0.2, [ux + uw * 0.064, uy + uh * v, uw * 0.872, uh * 0.078], { at: [x, y, z + 0.028], go }); k.rod(0.012, 0.4, 'brass', { at: [x * 0.78, y, z * 0.5], rot: along(new THREE.Vector3(x * 0.4, 0, z)), with: true, plain: true }, 8); });
  return k.build(s.map);
}

/** WatchTogether: three screens in one room, joined by what travels between them. */
async function together() {
  const s = await sheet(1600, 1800, [['watch/room-host', 0, 0, 1600, 900], ['watch/room-guest', 0, 900, 800, 450], ['watch/lobby', 800, 900, 800, 450]]), k = new Kit(), hub = new THREE.Vector3(0, -1.28, 0.7);
  k.turn([[0, -0.12], [0.5, -0.12], [0.56, -0.04], [0.5, 0.06], [0.3, 0.1], [0, 0.1]], 'armour', { at: [0, -1.38, 0.7] }); k.ring(0.42, 0.04, 0.05, 'lamp', { at: [0, -1.29, 0.7], with: true }); k.ring(0.3, 0.06, 0.08, 'brass', { at: [0, -1.25, 0.7], spin: ['y', 1] });
  const one = (x: number, y: number, z: number, yaw: number, w: number, n: number) => {
    const h = (w * 9) / 16, q = (dx: number, dy: number, dz: number): V3 => [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), y + dy, z - dx * Math.sin(yaw) + dz * Math.cos(yaw)], rot: V3 = [0, yaw, 0];
    k.box(w + 0.1, h + 0.1, 0.08, 'frame', { at: [x, y, z], rot }); k.screen(w, h, s.uv(n), { at: q(0, 0, 0.043), rot }); k.box(w + 0.14, 0.05, 0.14, 'armour', { at: q(0, h / 2 + 0.06, 0), rot }); k.box(w + 0.14, 0.05, 0.14, 'armour', { at: q(0, -h / 2 - 0.06, 0), rot, with: true }); k.box(0.1, 0.02, 0.03, 'lamp', { at: q(0, -h / 2 - 0.06, 0.075), rot, with: true });
    k.box(w * 0.4, h * 0.4, 0.14, 'dark', { at: q(0, 0, -0.09), rot }); const foot = new THREE.Vector3(...q(0, -h / 2 - 0.1, 0.02)), d = foot.clone().sub(hub), m = hub.clone().addScaledVector(d, 0.5); k.rod(0.028, d.length(), 'copper', { at: [m.x, m.y, m.z], rot: along(d), plain: true }, 10);
    for (let j = 0; j < 3; j++) k.ball(0.05, j ? 'cool' : 'lamp', { at: [hub.x, hub.y, hub.z], go: ['loop', d.x, d.y, d.z, j / 3 + n * 0.11], with: true });
  };
  one(0, 0.72, -0.35, 0, 2.5, 0); one(-1.12, -0.5, 0.3, 0.5, 1.5, 1); one(1.12, -0.5, 0.3, -0.5, 1.5, 2);
  const a = new THREE.Vector3(-0.42, -0.5, 0.72), b = new THREE.Vector3(0.42, -0.5, 0.72); k.rod(0.018, 0.84, 'brass', { at: [0, -0.5, 0.72], rot: along(b.clone().sub(a)), plain: true }, 8); k.ball(0.045, 'lamp', { at: [a.x, a.y, a.z], go: ['loop', 0.84, 0, 0, 0.2], with: true }); return k.build(s.map);
}

/** KalyanSevak Jyotish: an orrery that unfolds around the app. */
async function orrery() {
  const s = await sheet(585, 1200, [['jyotish/home', 0, 0, 585, 1200]]), k = new Kit(); k.turn([[0, -0.1], [0.55, -0.1], [0.62, -0.03], [0.4, 0.05], [0.12, 0.12], [0.1, 0.4], [0, 0.4]], 'brass', { at: [0, -1.5, 0] });
  k.part(slab(0.86, 1.72, 0.06, 0.13), 'bone', { at: [0, 0, 0] }); k.part(slab(0.82, 1.68, 0.02, 0.12), 'rubber', { at: [0, 0, 0.05] }); k.screen(0.78, 1.6, s.uv(0), { at: [0, 0, 0.084] });
  const ring = (r: number, w: number, m: Mat, rot: V3, v: number) => k.ring(r, w, 0.07, m, { rot, spin: ['Y', v] }, 64); ring(1.5, 0.07, 'brass', [0, 0, 0.42], 0.22); ring(1.38, 0.06, 'copper', [0.5, 0, -0.5], -0.3); ring(1.27, 0.05, 'steel', [1.25, 0, 0.2], 0.4);
  k.ring(1.72, 0.13, 0.05, 'crimson', { rot: [0.12, 0, 0.1], spin: ['Y', -0.1] }, 72); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, at: V3 = [Math.cos(a) * 1.655, Math.sin(a + 1.2) * 0.0 + Math.cos(a) * 0.166 + Math.sin(a) * -0.2, Math.sin(a) * 1.655]; k.box(0.05, 0.11, 0.17, i % 3 ? 'bone' : 'lamp', { at, rot: [0, -a + Math.PI / 2, 0], spin: ['Y', -0.1], with: i % 2 === 1 }); }
  const P: [number, Mat, number, number][] = [[0.15, 'lamp', 1.2, 0.5], [0.09, 'bone', 1.36, -0.7], [0.1, 'crimson', 1.5, 0.35], [0.08, 'steel', 1.1, 0.9], [0.13, 'brass', 1.62, 0.26], [0.09, 'copper', 1.45, -0.42], [0.11, 'armour', 1.7, 0.2]];
  P.forEach(([r, m, d, v], i) => { const a = i * 2.4, at: V3 = [Math.cos(a) * d, (i - 3) * 0.24, Math.sin(a) * d]; k.ball(r, m, { at, spin: ['Y', v] }); if (i === 4) k.ring(r * 1.9, r * 0.5, 0.02, 'bone', { at, rot: [0.4, 0, 0.3], spin: ['Y', v], with: true }); }); return k.build(s.map);
}

/** WaterPaper: water without a glass. Waves run over it, the pointer sends more. */
class Water extends Thing {
  private w; private hit = new THREE.Vector4(0, 0, 1, 0); private age = 9;
  constructor() {
    const P: number[] = [], D: number[] = [], add = (g: THREE.BufferGeometry, d: [number, number, number, number]) => { const q = g.getAttribute('position'); for (let i = 0; i < q.count; i++) { P.push(q.getX(i), q.getY(i), q.getZ(i)); D.push(...d); } };
    add(new THREE.IcosahedronGeometry(1, 34), [0, 0, 0, 1]); for (let i = 0; i < 16; i++) add(new THREE.IcosahedronGeometry(1, 5), [i + 1, Math.random() * TAU, (Math.random() - 0.5) * 1.5, 0.03 + Math.random() * 0.06]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(D), 4)); const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); l.setAttribute('aO', new THREE.BufferAttribute(new Float32Array(1), 1));
    super(g, l, Array.from({ length: 8 }, (_, i) => new THREE.Vector3(Math.sin(i * 2) * 0.5, -0.6 + i * 0.15, Math.cos(i * 2) * 0.5))); this.w = { uB: { value: 0 }, uT: { value: 0 }, uHit: { value: this.hit }, uAge: { value: 9 }, uAct: this.u.uAct, uFloor: this.u.uFloor, ...daylight() };
    (this.group.children[0] as THREE.Mesh).material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.w, vertexShader: `precision highp float; in vec3 position; in vec4 aD; uniform mat4 viewMatrix, projectionMatrix, modelMatrix; uniform float uB, uT, uAge, uAct; uniform vec4 uHit; out vec3 vP, vN, vQ; out float vR;
float wave(vec3 p) {
  float a = (.030 + .035 * uAct) + .16 * (1. - uB), w = sin(p.x * 3.1 + uT * 1.5 + sin(p.y * 2.3 - uT * .9)) + sin(p.y * 3.9 - uT * 1.3 + p.z * 2.1) * .8 + sin(p.z * 5.3 + uT * 2.1 + p.x * 2.7) * .45 + sin((p.x + p.y - p.z) * 8.5 - uT * 3.) * .16, d = acos(clamp(dot(p, uHit.xyz), -1., 1.)), f = d - uAge * 1.9;
  return a * w + uHit.w * .11 * exp(-uAge * 1.1) * cos(f * 13.) * exp(-f * f * 7.);
}
void main() {
  vec3 c = vec3(0.), p = position; float r = 1.22 * smoothstep(0., 1., uB);
  if (aD.x > .5) { float t = uT * (.35 + .04 * aD.x) + aD.y, far = mix(3.2, 1.55 + .2 * sin(uT * .8 + aD.x), smoothstep(0., .8, uB)); c = vec3(cos(t) * far, aD.z + .2 * sin(uT + aD.y), sin(t) * far); r = aD.w * smoothstep(0., .25, uB); p *= 1. + .12 * sin(uT * 3. + aD.y + p.yzx * 2.); vN = normalize(position); }
  else { vec3 n = normalize(p), t = normalize(cross(n, vec3(.3, .9, .2))), b = cross(n, t); float e = .02, h0 = wave(n); vN = normalize(n - t * (wave(normalize(n + t * e)) - h0) / e - b * (wave(normalize(n + b * e)) - h0) / e); p = n * (1. + h0); }
  vec4 w = modelMatrix * vec4(c + p * r, 1.); vP = w.xyz; vQ = c + p * r; vR = r; vN = mat3(modelMatrix) * vN; gl_Position = projectionMatrix * viewMatrix * w; if (uB <= .002) gl_Position = vec4(2., 2., 2., 1.);
}`, fragmentShader: `precision highp float; precision mediump samplerCube; in vec3 vP, vN, vQ; in float vR; uniform vec3 cameraPosition, uSun, uSunCol, uFloor; uniform samplerCube uEnv; uniform float uT; ${FILM} ${HATCH} out vec4 o;
void main() {
  hatch(vP, cameraPosition, uFloor); vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float nv = clamp(dot(N, V), 0., 1.), F = .02 + .98 * pow(1. - nv, 5.); vec3 in1 = refract(-V, N, .75), R = reflect(-V, N);
  // what is behind, upside down, as a ball of water shows it, and bluer the more water the light came through
  vec3 far = normalize(in1 + refract(in1, -normalize(N + in1 * 1.4), 1.2) * .6), back = textureLod(uEnv, far, 1.2).rgb, deep = exp(-vec3(1.15, .34, .12) * nv * 1.7 * min(1., vR)); vec3 c = back * deep * 1.1 + vec3(.004, .035, .06) * nv;
  float through = pow(max(dot(in1, uSun), 0.), 6.), ca = sin(vQ.x * 9. + uT * 1.7 + sin(vQ.y * 7. - uT)) * sin(vQ.y * 8. - uT * 1.4 + sin(vQ.z * 9.)); c += uSunCol * vec3(.12, .34, .42) * (through * .35 + pow(max(ca, 0.), 3.) * .10 * nv);
  c = mix(c, textureLod(uEnv, R, .4).rgb, F); vec3 H = normalize(V + uSun); c += uSunCol * pow(max(dot(N, H), 0.), 700.) * 9. + uSunCol * pow(max(dot(N, H), 0.), 60.) * .05; o = vec4(film(c), 1.);
}` }); this.group.children[1].visible = false;
  }
  /** A ripple from this side of the ball. */
  poke(d: THREE.Vector3) { if (this.age < 0.22) return; this.age = 0; this.hit.set(d.x, d.y, d.z, 1); }
  override update(dt: number, hot: number) { super.update(dt, hot); this.age += dt; this.w.uB.value = this.b; this.w.uT.value += dt * (1 + this.u.uAct.value * 0.6); this.w.uAge.value = this.age; }
}
/** In the order of content/projects.ts. */
export const WORKS: (() => Promise<Thing>)[] = [studio, assistant, together, orrery, async () => new Water()];
export { Water };

/** The place they stand on: a circle burnt into the deck, which then opens, and a stand that comes up through it. */
export class Platform {
  readonly group = new THREE.Group(); readonly at = new THREE.Vector3(); r = 3; /** How much of the circle is drawn. */ ring = 0; /** How far the hatch is open. */ open = 0; private lift = 0;
  private u = { uC: { value: new THREE.Vector3(0, 0, 3) }, uRing: { value: 0 }, uOpen: { value: 0 }, uHot: { value: 1 }, ...daylight() }; private disc: THREE.Mesh; readonly stand: Thing;
  constructor() {
    this.disc = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5).rotateX(-Math.PI / 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...glow, uniforms: this.u, vertexShader: 'precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix, modelMatrix; out vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `precision highp float; in vec3 vP; uniform vec3 cameraPosition, uC, uSun, uSunCol; uniform float uRing, uOpen, uHot; ${FILM} out vec4 o; const float T = 6.2831853;
void main() {
  vec2 p = (vP.xz - uC.xy) / uC.z; float r = length(p), a = fract(atan(p.y, p.x) / T + .75), px = fwidth(r), drawn = smoothstep(0., .004, uRing - a), d = abs(r - 1.); vec4 c = vec4(0.);
  if (r < 1. && uRing > .9) { // eight plates and what is under them
    float solid = smoothstep(.9, 1., uRing), s = T / 8., q = mod(atan(p.y, p.x) + uOpen * 1.1, s) - s * .5, edge = r * cos(q) - uOpen * .97, side = abs(abs(q) - s * .5) * r; vec3 plate = vec3(.052, .058, .066) * (1.1 + .5 * sin(floor((atan(p.y, p.x) + uOpen * 1.1) / s) * 2.4)) * uSunCol * .32; plate *= smoothstep(.0, .02, side) * .8 + .2; plate += uSunCol * .05 * smoothstep(.03, .0, abs(edge - .03)) * step(.01, uOpen);
    if (edge < 0. && uOpen > .004) { // straight down into the shaft, for real
      vec3 D = normalize(vP - cameraPosition); vec2 e = D.xz / uC.z; float A = dot(e, e), B = dot(p, e), t = (-B + sqrt(max(B * B + A * (1. - r * r), 0.))) / A, y = t * D.y; vec2 w = p + e * t; float ang = atan(w.y, w.x); vec3 wall = vec3(.02, .023, .028) * (.6 + .4 * step(.12, abs(fract(ang * 24. / T) - .5))) * exp(y * .35); for (int i = 0; i < 3; i++) { float h = y + .45 + float(i) * 1.05; wall += vec3(1., .46, .14) * (exp(-h * h * 900.) * 1.4 + exp(-abs(h) * 4.5) * .07); } plate = wall; }
    c = vec4(film(plate) * solid, solid); }
  float line = smoothstep(.018 + px, .018, d) * drawn, head = uRing < .999 ? exp(-abs(uRing - a) * 22.) * drawn : 0., halo = exp(-d * 16.) * drawn; vec3 hot = mix(vec3(.62, .34, .10), vec3(1., .80, .52), clamp(head + uHot * .35, 0., 1.)); float warm = halo * (.10 + .55 * head + .2 * uHot) * smoothstep(1.25, 1.05, r);
  c.rgb = c.rgb * (1. - line) + hot * line + vec3(1., .46, .14) * warm; c.a = max(c.a, line) + warm * .2; o = min(c, 1.);
}` })); this.disc.renderOrder = 0.5; this.disc.frustumCulled = false;
    const k = new Kit(); k.turn([[0, -3], [0.5, -3], [0.5, -0.5], [0.72, -0.36], [0.8, -0.2], [0.8, -0.06], [0.76, 0], [0, 0]], 'armour', { plain: true }, 56).ring(0.815, 0.03, 0.05, 'lamp', { at: [0, -0.13, 0], with: true }, 56).ring(0.6, 0.05, 0.03, 'brass', { with: true }, 56).ring(0.3, 0.04, 0.03, 'steel', { with: true }, 40); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.box(0.1, 0.6, 0.12, 'steel', { at: [Math.cos(a) * 0.54, -0.75, Math.sin(a) * 0.54], rot: [0, -a, 0], with: true }); }
    this.stand = k.build(); this.group.add(this.disc, this.stand.group); this.group.visible = false;
  }
  /** The point the laser is at while it draws the circle. */
  head(out: THREE.Vector3) { const a = (this.ring - 0.75) * TAU; return out.set(this.at.x + Math.cos(a) * this.r, 0.03, this.at.z + Math.sin(a) * this.r); }
  /** Where a thing would rest. */ get top() { return -1.4 + this.lift * (1.4 + 0.12 * this.r); }
  update(dt: number) {
    this.group.visible = this.ring > 0.002; if (!this.group.visible) { this.lift = 0; return; } const want = this.open > 0.6 ? 1 : 0; this.lift += (want - this.lift) * (1 - Math.exp(-dt * (want ? 3.4 : 7)));
    this.u.uC.value.set(this.at.x, this.at.z, this.r); this.u.uRing.value = this.ring; this.u.uOpen.value = this.open; this.u.uHot.value += ((this.open > 0.02 ? 0.15 : 1) - this.u.uHot.value) * Math.min(1, dt * 1.5); this.disc.position.set(this.at.x, 0.014, this.at.z); this.disc.scale.setScalar(this.r);
    const s = this.stand; s.b = this.open > 0.02 ? 1 : 0; s.u.uFloor.value.set(this.at.x, this.at.z, this.r * 0.985); s.group.position.set(this.at.x, this.top, this.at.z); s.group.scale.setScalar(this.r); s.update(dt, 0);
  }
}
