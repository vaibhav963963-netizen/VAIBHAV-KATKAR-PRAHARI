/* Things he makes. Each is one mesh of many separate parts. A single number says how much of it exists: the laser goes from part to part,
   draws its edges in the air, and the part flies in, turns and locks. Run the number backwards and it comes apart again. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FILM, u as body } from './material';

const { clamp } = THREE.MathUtils;
export const TAU = Math.PI * 2;
export type Mat = 'armour' | 'bone' | 'crimson' | 'frame' | 'steel' | 'dark' | 'brass' | 'rubber' | 'copper' | 'glass' | 'lamp' | 'cool' | 'screen';
type V3 = [number, number, number];
// colour, roughness, metalness. From 'lamp' on they glow, and the fourth number is how much
const MATS: [Mat, number, number, number, number, number][] = [
  ['armour', 0.118, 0.165, 0.212, 0.34, 0.45], ['bone', 0.42, 0.39, 0.335, 0.46, 0.05], ['crimson', 0.33, 0.022, 0.016, 0.34, 0.25], ['frame', 0.055, 0.06, 0.067, 0.46, 0.75], ['steel', 0.52, 0.52, 0.515, 0.24, 1],
  ['dark', 0.13, 0.132, 0.138, 0.3, 0.95], ['brass', 0.56, 0.35, 0.13, 0.28, 1], ['rubber', 0.016, 0.016, 0.018, 0.6, 0], ['copper', 0.62, 0.27, 0.15, 0.3, 1], ['glass', 0.03, 0.04, 0.05, 0.08, 0.3],
  ['lamp', 1, 0.5, 0.15, 1.25, 0], ['cool', 0.5, 0.76, 1, 1.0, 0], ['screen', 1, 1, 1, 1.35, 0],
];
const GLOW = 10, SCREEN = 12;

export interface PartOptions {
  at?: V3; rot?: V3;
  /** Which technology of the group it stands for, from 1. */ tech?: number;
  /** Turns about its own x, y or z axis, or with a capital letter about the middle of the whole thing. */ spin?: ['x' | 'y' | 'z' | 'X' | 'Y' | 'Z', number];
  /** Where it goes and how: 'open' once everything is built, 'loop' over and over, 'bob' back and forth. The last number is a head start, 0 to 1. */ go?: ['open' | 'loop' | 'bob', number, number, number, number?];
  /** Arrives together with the part before it. */ with?: boolean;
  /** The laser draws no edges for it. */ plain?: boolean;
}

/** Collects parts into one geometry. */
export class Kit {
  private P: number[] = []; private N: number[] = []; private U: number[] = []; private C: number[] = []; private M: number[] = []; private G: number[] = [];
  private L: number[] = []; private LC: number[] = []; private order = -1; private spots: THREE.Vector3[] = [];

  part(geo: THREE.BufferGeometry, mat: Mat, o: PartOptions = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, at = o.at ?? [0, 0, 0], id = MATS.findIndex((m) => m[0] === mat), mode = o.go ? ['', 'open', 'loop', 'bob'].indexOf(o.go[0]) : 0, axis = o.spin ? 'xyzXYZ'.indexOf(o.spin[0]) + 1 : 0;
    if (!o.with || this.order < 0) { this.order++; this.spots.push(new THREE.Vector3(...at)); }
    if (o.rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)));
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.U.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0);
      this.C.push(at[0], at[1], at[2], this.order); this.M.push(id, axis, o.spin?.[1] ?? 0, o.tech ?? 0); this.G.push(o.go?.[1] ?? 0, o.go?.[2] ?? 0, o.go?.[3] ?? 0, mode + (o.go?.[4] ?? 0) * 0.98);
    }
    if (!o.plain && id < GLOW) {
      const e = new THREE.EdgesGeometry(g, 42).getAttribute('position'), m = Math.min(e.count, 220);
      for (let i = 0; i < m; i++) { this.L.push(e.getX(i) + at[0], e.getY(i) + at[1], e.getZ(i) + at[2]); this.LC.push(this.order + (i / m) * 0.8); }
    }
    return this;
  }
  box(w: number, h: number, d: number, mat: Mat, o?: PartOptions, r = 0.14) { return this.part(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * r), mat, o); }
  /** A turned part: radius and height, bottom to top. */
  turn(pts: [number, number][], mat: Mat, o?: PartOptions, n = 28) { return this.part(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat, o); }
  rod(r: number, h: number, mat: Mat, o?: PartOptions, n = 18) { const c = Math.min(r, h) * 0.18; return this.turn([[0, -h / 2], [r - c, -h / 2], [r, -h / 2 + c], [r, h / 2 - c], [r - c, h / 2], [0, h / 2]], mat, o, n); }
  ring(r: number, w: number, h: number, mat: Mat, o?: PartOptions, n = 40) { const c = Math.min(w, h) * 0.2; return this.turn([[r - w, -h / 2 + c], [r - w + c, -h / 2], [r - c, -h / 2], [r, -h / 2 + c], [r, h / 2 - c], [r - c, h / 2], [r - w + c, h / 2], [r - w, h / 2 - c], [r - w, -h / 2 + c]], mat, o, n); }
  ball(r: number, mat: Mat, o?: PartOptions) { return this.part(new THREE.SphereGeometry(r, 18, 12), mat, { plain: true, ...o }); }
  /** A pipe through these corners, with a real bend at each. */
  pipe(pts: V3[], r: number, mat: Mat, o?: PartOptions) {
    const v = pts.map((p) => new THREE.Vector3(...p)), path = new THREE.CurvePath<THREE.Vector3>(), bend = r * 2.2; let a = v[0];
    for (let i = 1; i < v.length; i++) {
      const b = v[i], last = i === v.length - 1, e = last ? b : b.clone().addScaledVector(b.clone().sub(v[i - 1]).normalize(), -bend); path.add(new THREE.LineCurve3(a.clone(), e));
      if (!last) { const s = b.clone().addScaledVector(v[i + 1].clone().sub(b).normalize(), bend); path.add(new THREE.QuadraticBezierCurve3(e.clone(), b.clone(), s)); a = s; }
    }
    const c = new THREE.Box3().setFromPoints(v).getCenter(new THREE.Vector3()), g = new THREE.TubeGeometry(path, v.length * 9, r, 10).translate(-c.x, -c.y, -c.z); return this.part(g, mat, { at: [c.x, c.y, c.z], plain: true, ...o });
  }
  /** A glowing picture, cut from the map: x, y, width and height from the top left, 0 to 1. */
  screen(w: number, h: number, uv: [number, number, number, number], o?: PartOptions) {
    const g = new THREE.PlaneGeometry(w, h), t = g.getAttribute('uv'); for (let i = 0; i < t.count; i++) t.setXY(i, uv[0] + t.getX(i) * uv[2], 1 - (uv[1] + (1 - t.getY(i)) * uv[3])); return this.part(g, 'screen', { with: true, ...o });
  }
  build(map?: THREE.Texture) {
    const g = new THREE.BufferGeometry(), l = new THREE.BufferGeometry(), put = (to: THREE.BufferGeometry, k: string, a: number[], n: number) => to.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n));
    put(g, 'position', this.P, 3); put(g, 'normal', this.N, 3); put(g, 'uv', this.U, 2); put(g, 'aC', this.C, 4); put(g, 'aM', this.M, 4); put(g, 'aG', this.G, 4); put(l, 'position', this.L, 3); put(l, 'aO', this.LC, 1);
    return new Thing(g, l, this.spots, map);
  }
}
/** The turn that lays something built along y along this direction instead. */
export const along = (d: THREE.Vector3): V3 => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); return [e.x, e.y, e.z]; };
/** A picture drawn here: plain interface shapes, or real screenshots put side by side. */
export function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D, box: (x: number, y: number, w: number, h: number, col: string, r?: number) => void) => void) {
  const e = document.createElement('canvas'); e.width = w; e.height = h; const c = e.getContext('2d')!; draw(c, (x, y, bw, bh, col, r = 10) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, bw, bh, r); c.fill(); });
  const t = new THREE.CanvasTexture(e); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
}

const VERT = /* glsl */ `precision highp float; in vec3 position, normal; in vec2 uv; in vec4 aC, aM, aG;
uniform mat4 viewMatrix, projectionMatrix, modelMatrix; uniform float uB, uN, uT, uOpen, uTech, uHot, uAct;
const vec4 M[${MATS.length}] = vec4[${MATS.length}](${MATS.map((m) => `vec4(${m.slice(1, 5).map((v) => (v as number).toFixed(3)).join(',')})`).join(',')});
const float K[${MATS.length}] = float[${MATS.length}](${MATS.map((m) => m[5].toFixed(2)).join(',')});
out vec3 vP, vN; out vec2 vUv; flat out vec4 vM; flat out vec3 vK;
mat3 turn(float a, int x) { float c = cos(a), s = sin(a); return x == 1 ? mat3(1., 0., 0., 0., c, s, 0., -s, c) : x == 2 ? mat3(c, 0., -s, 0., 1., 0., s, 0., c) : mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
float h(float x) { return fract(sin(x * 127.1 + 3.7) * 43758.5); }
void main() {
  float o = aC.w, head = uB * (uN + 3.), k = clamp((head - o - .35) / 2.2, 0., 1.), e = 1. - pow(1. - k, 3.), past = e + sin(k * 3.1416) * .07 * k;
  vec3 p = position, n = normal, c = aC.xyz; int ax = int(aM.y + .5); float mine = uTech > .5 && abs(uTech - aM.w) < .5 ? 1. : 0.;
  if (ax > 0 && ax < 4) { mat3 r = turn(uT * aM.z, ax); p = r * p; n = r * n; }
  int go = int(aG.w); float ph = fract(aG.w) / .98;
  if (go == 1) c += aG.xyz * (uOpen + mine * .5);
  else if (go == 2) { float f = fract(uT * .32 + ph); c += aG.xyz * f; p *= smoothstep(0., .12, f) * smoothstep(1., .88, f) * uOpen; }
  else if (go == 3) c += aG.xyz * (sin(uT * 1.1 + ph * 6.283) * .5 + .5) * uOpen;
  if (ax > 3) { mat3 r = turn(uT * aM.z, ax - 3); p = r * p; n = r * n; c = r * c; }
  // it arrives from outside, turning, and goes a hair past its place
  vec3 far = normalize(aC.xyz + vec3(h(o) - .5, h(o + 9.) - .2, h(o + 5.) + .2) * .9) * (1.1 + h(o + 2.));
  mat3 r = turn((1. - past) * (2. + 2. * h(o + 7.)) * (h(o) > .5 ? 1. : -1.), 1 + int(h(o + 3.) * 2.99)); p = r * p * smoothstep(0., .3, k) * (1. + mine * .06); n = r * n; c += far * (1. - past);
  vec4 w = modelMatrix * vec4(p + c, 1.); int id = int(aM.x + .5); vP = w.xyz; vN = mat3(modelMatrix) * n; vUv = uv; vM = M[id]; vK = vec3(K[id], float(id), exp(-max(0., head - o - 2.2) * .9) * step(.001, k) * uHot + mine * .16);
  gl_Position = projectionMatrix * viewMatrix * w; if (k <= 0.) gl_Position = vec4(2., 2., 2., 1.);
}`;
/** Under the deck a thing is only seen through the hatch. uFloor: the middle of the hatch and its radius. */
export const HATCH = 'void hatch(vec3 p, vec3 eye, vec3 f) { if (f.z > 0. && p.y < 0.) { vec3 d = p - eye; vec2 q = eye.xz - d.xz * (eye.y / d.y) - f.xy; if (dot(q, q) > f.z * f.z) discard; } }';
const FRAG = /* glsl */ `precision highp float; precision mediump samplerCube; in vec3 vP, vN; in vec2 vUv; flat in vec4 vM; flat in vec3 vK;
uniform vec3 cameraPosition, uSun, uSunCol, uFloor; uniform vec3 uSH[9]; uniform samplerCube uEnv; uniform sampler2D uMap; uniform float uPower, uT; ${FILM} ${HATCH} out vec4 o;
void main() {
  hatch(vP, cameraPosition, uFloor);
  if (vK.y > ${SCREEN - 0.5}) { vec3 c = texture(uMap, vUv).rgb; o = vec4(c * smoothstep(0., .6, uPower) + .012, 1.); return; }
  vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
  if (vK.y > ${GLOW - 0.5}) { o = vec4(film(vM.rgb * vM.a * (.25 + .75 * uPower) * (.72 + .5 * dot(N, V)) + vK.z), 1.); return; }
  vec3 dx = dFdx(N), dy = dFdy(N); float rough = sqrt(vM.a * vM.a + min(.14, .3 * (dot(dx, dx) + dot(dy, dy)))), metal = vK.x; vec3 F0 = mix(vec3(.04), vM.rgb, metal), diff = vM.rgb * (1. - metal);
  float nv = max(dot(N, V), .04), nl = dot(N, uSun); vec3 R = reflect(-V, N), H = normalize(V + uSun), n = N;
  vec3 sky = max(uSH[0] + uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x + uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[6] * (3. * n.z * n.z - 1.) + uSH[7] * n.x * n.z + uSH[8] * (n.x * n.x - n.y * n.y), 0.);
  vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a4 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; vec2 ab = vec2(-1.04, 1.04) * a4 + r.zw;
  vec3 c = diff * sky * 1.4 + textureLod(uEnv, R, rough * 6.).rgb * (F0 * ab.x + ab.y);
  if (nl > 0.) { float a = rough * rough, nh = max(dot(N, H), 0.), vh = max(dot(V, H), 0.), k = nh * nh * (a * a - 1.) + 1., D = a * a / (3.1416 * k * k), Vis = .5 / mix(2. * nl * nv, nl + nv, a); c += (diff * .3183 + min(D * Vis, 18.) * (F0 + (1. - F0) * exp2((-5.55473 * vh - 6.98316) * vh))) * uSunCol * nl; }
  c += vec3(1., .46, .16) * vK.z * (1.1 + 1.5 * pow(1. - nv, 2.)); // still hot from the laser
  o = vec4(film(c), 1.);
}`;
/** The light of the deck, the same that falls on him. */
export const daylight = () => ({ uSH: body.uSH, uEnv: body.uEnv, uSun: body.uSun, uSunCol: body.uSunCol, uExposure: body.uExposure });
export const glow = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const blank = new THREE.DataTexture(new Uint8Array([20, 24, 28, 255]), 1, 1); blank.needsUpdate = true;

export class Thing {
  readonly group = new THREE.Group(); /** How much of it exists, 0 to 1. */ b = 0; /** Opened and powered, 0 to 1. */ open = 0; /** The part the reader points at, from 1. */ tech = 0; /** The reader is touching it. */ act = 0;
  readonly u; private t = 0; private n: number; private fresh = true;
  constructor(g: THREE.BufferGeometry, l: THREE.BufferGeometry, private spots: THREE.Vector3[], map?: THREE.Texture) {
    this.n = spots.length; this.u = { ...daylight(), uB: { value: 0 }, uN: { value: this.n }, uT: { value: 0 }, uOpen: { value: 0 }, uTech: { value: 0 }, uHot: { value: 0 }, uAct: { value: 0 }, uPower: { value: 0 }, uMap: { value: map ?? (blank as THREE.Texture) }, uFloor: { value: new THREE.Vector3() } };
    const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }));
    const e = new THREE.LineSegments(l, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...glow, uniforms: this.u,
      vertexShader: 'precision highp float; in vec3 position; in float aO; uniform mat4 viewMatrix, projectionMatrix, modelMatrix; uniform float uB, uN; out float vA; void main() { float a = uB * (uN + 3.) - aO + .55; vA = smoothstep(0., .12, a) * (1. - smoothstep(1.6, 2.9, a)); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); if (vA < .004) gl_Position = vec4(2., 2., 2., 1.); }',
      fragmentShader: 'precision highp float; in float vA; uniform float uHot; out vec4 o; void main() { float a = vA * uHot; o = vec4(vec3(1., .72, .42) * a, a * .35); }' }));
    m.frustumCulled = e.frustumCulled = false; m.renderOrder = 0; e.renderOrder = 5; this.group.add(m, e); this.group.visible = false;
  }
  /** Where the laser is working now, in the world. */
  focus(out: THREE.Vector3) { const h = clamp(this.b * (this.n + 3) - 0.6, 0, this.n - 1), i = Math.floor(h), f = h - i; out.copy(this.spots[i]).lerp(this.spots[Math.min(this.n - 1, i + 1)], f * f * (3 - 2 * f)); return this.group.localToWorld(out); }
  get working() { return this.b > 0.004 && this.b < (this.n + 0.5) / (this.n + 3); }
  update(dt: number, hot: number) {
    this.group.visible = this.b > 0.002 || this.fresh; this.fresh = false; /* one empty frame sends it to the graphics card before it is needed */ if (!this.group.visible) { this.open = 0; return; }
    const U = this.u, done = this.b > 0.97; U.uAct.value += (this.act - U.uAct.value) * Math.min(1, dt * 5); this.t += dt * (1 + U.uAct.value * 2.2); this.open += ((done ? 1 : 0) - this.open) * (1 - Math.exp(-dt * (done ? 2.6 : 9)));
    U.uB.value = this.b; U.uT.value = this.t; U.uOpen.value = this.open; U.uTech.value = this.tech; U.uHot.value = hot; U.uPower.value = clamp(this.b * 1.6 - 0.55, 0, 1);
  }
}

/** The light itself: a thin core with a soft edge, a hot point where it lands, and sparks. */
export class Laser {
  readonly group = new THREE.Group(); readonly from = new THREE.Vector3(); readonly to = new THREE.Vector3(); /** 0 to 1. */ power = 0;
  private u = { uA: { value: this.from }, uB: { value: this.to }, uP: { value: 0 }, uT: { value: 0 }, uWide: { value: 1 } };
  constructor() {
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.instanceCount = 43; // the beam, two glows, forty sparks
    q.setAttribute('i', new THREE.InstancedBufferAttribute(Float32Array.from({ length: 43 }, (_, i) => i), 1));
    const m = new THREE.Mesh(q, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...glow, uniforms: this.u,
      vertexShader: `precision highp float; in vec3 position; in float i; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 cameraPosition, uA, uB; uniform float uP, uT, uWide; out vec3 q; flat out float k;
vec3 r(float s) { return fract(sin(s * vec3(127.1, 311.7, 74.7)) * 43758.5453) * 2. - 1.; }
void main() {
  q = vec3(position.xy, 1.); k = i;
  if (i < .5) { vec3 d = uB - uA, s = normalize(cross(d, cameraPosition - uA)); gl_Position = projectionMatrix * viewMatrix * vec4(mix(uA, uB, position.y * .5 + .5) + s * position.x * .2 * uWide, 1.); }
  else {
    vec3 c = i < 1.5 ? uA : uB; float z = i < 1.5 ? .42 : .62 + .1 * sin(uT * 47.);
    if (i > 2.5) { float l = .35 + .3 * fract(i * .37), a = fract(uT / l + i * .618), n = floor(uT / l + i * .618); vec3 v = normalize(r(i + n * 7.) + vec3(0., .5, .5) + normalize(uA - uB) * .7) * (2.2 + 2. * fract(i * .77)); c += v * a * l; c.y -= 4.5 * a * a * l * l; z = .035 * (1. - a); q.z = 1. - a; }
    vec4 v = viewMatrix * vec4(c, 1.); v.xy += position.xy * z * uWide; v.z += .25; gl_Position = projectionMatrix * v;
  }
  if (uP < .01) gl_Position = vec4(2., 2., 2., 1.);
}`,
      fragmentShader: `precision highp float; in vec3 q; flat in float k; uniform float uP, uT; out vec4 o;
void main() {
  float a; vec3 c;
  if (k < .5) { float x = abs(q.x); a = (exp(-x * x * 260.) * 1.2 + exp(-x * x * 26.) * .3 * (.85 + .15 * sin(q.y * 60. - uT * 90.))) * (1. - smoothstep(.75, 1., x)); c = mix(vec3(1., .5, .18), vec3(1., .95, .86), exp(-x * x * 300.)); }
  else { float d = length(q.xy); if (d > 1.) discard; if (k > 2.5) { a = (1. - d) * 1.6; c = vec3(1., .74, .4); } else { a = (exp(-d * d * 60.) * 1.3 + exp(-d * 6.5) * .6) * (1. - d); c = mix(vec3(1., .5, .18), vec3(1., .95, .86), exp(-d * d * 60.)); } }
  a *= uP; o = vec4(min(c * a, 1.1), min(.55, a * .4));
}` }));
    m.frustumCulled = false; m.renderOrder = 6; this.group.add(m); this.group.visible = false;
  }
  update(dt: number, wide = 1) { this.u.uT.value = (this.u.uT.value + dt) % 60; this.u.uP.value = this.power; this.u.uWide.value = wide; this.group.visible = this.power > 0.01; }
}

/** The things of one section. Only one exists at a time: the old one comes apart before the next is begun. */
export class Bench {
  readonly group = new THREE.Group(); at = -1; /** One of them has just become ready. */ onReady = () => {}; private things: (Thing | null)[]; private asked: boolean[];
  constructor(private makers: (() => Thing | Promise<Thing>)[]) { this.things = makers.map(() => null); this.asked = makers.map(() => false); }
  /** Get the next one ready. Says false when there is nothing left to do. */
  prepare(i = this.asked.indexOf(false)) { if (i < 0 || this.asked[i]) return i >= 0; this.asked[i] = true; void Promise.resolve(this.makers[i]()).then((t) => { this.things[i] = t; this.group.add(t.group); this.onReady(); }, () => { this.asked[i] = false; }); return true; }
  get now() { return this.at < 0 ? null : this.things[this.at]; }
  /** Returns true while something is being put together. */
  step(want: number, dt: number, hot: number, quick = false) {
    if (want >= 0) this.prepare(want); let t = this.now, making = false;
    if (this.at !== want) { if (t) t.b = quick ? 0 : Math.max(0, t.b - dt / 0.42); if (!t || t.b <= 0) { this.at = want; t = this.now; } } else if (t && t.b < 1) { t.b = quick ? 1 : Math.min(1, t.b + dt / 1.7); making = t.working; if (quick) t.open = 1; }
    for (const x of this.things) x?.update(dt, x === t ? hot : 0); return making;
  }
}
