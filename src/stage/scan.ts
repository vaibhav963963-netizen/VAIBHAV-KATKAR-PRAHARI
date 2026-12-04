/* Him, in particles. They leave the port in the robot's palm, fly out in a loose cone and settle into his photograph: one square
   per picture cell, its size is the brightness and its distance the real relief. It stands still and faces you. Later the same particles become the words. */
import * as THREE from 'three';

const { clamp, smoothstep: ss } = THREE.MathUtils, DUST = 750;
/** Seconds after he has arrived. */
export const T = { hand: 0.02, a: 1.0, b: 3.6, whole: 5.1, look: 5.5, morph: 7.4, done: 9.0, end: 10 } as const;

const blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
export class Scan {
  readonly group = new THREE.Group(); /** Where in its time it is. The scrollbar decides. */ s = 0;
  /** Middle of the portrait's lower edge, and its height. */ readonly at = new THREE.Vector3(); tall = 11;
  /** Where the pointer touches it, if it does. */ readonly touch = new THREE.Vector3(); touching = false;
  private u = { uAt: { value: this.at }, uTall: { value: 11 }, uS: { value: 0 }, uT: { value: 0 }, uMorph: { value: 0 }, uGone: { value: 0 }, uPx: { value: 1000 }, uCell: { value: 0.004 }, uFrom: { value: new THREE.Vector3() }, uTouch: { value: new THREE.Vector4(0, 0, 0, 0) } };
  private pts: THREE.Points | null = null; private loading = false; private aimed = false; private clock = 0; private was = new THREE.Vector3();
  constructor() { this.group.visible = false; }
  /** Fetched when the section comes near, not before. */
  prepare() {
    if (this.loading) return; this.loading = true; const im = new Image(); im.decoding = 'async'; im.src = '/media/hologram.webp';
    im.decode().then(() => {
      const w = im.width, h = im.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h).data, P: number[] = [], L: number[] = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; if (d[k + 2] < 128) continue; const foot = Math.min(1, (h - j) / (h * 0.2)); if (Math.random() > foot * 1.25) continue; P.push((i + 0.5 - w / 2) / h, 1 - (j + 0.5) / h, (d[k + 1] / 255 - 0.5) * 0.2); L.push((d[k] / 255) * (0.35 + 0.65 * foot)); }
      for (let i = 0; i < DUST; i++) { P.push((Math.random() - 0.5) * 1.5, Math.random() * 1.08 - 0.02, (Math.random() - 0.6) * 0.5); L.push(-0.25 - Math.random() * 0.75); } // a few that never arrive
      const n = L.length, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('lum', new THREE.BufferAttribute(new Float32Array(L), 1)); g.setAttribute('seed', new THREE.BufferAttribute(Float32Array.from({ length: n }, () => Math.random()), 1)); g.setAttribute('goal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.u.uCell.value = 1 / h;
      this.pts = new THREE.Points(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...blend, uniforms: this.u, vertexShader: `precision highp float; in vec3 position, goal; in float lum, seed; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uAt, uFrom; uniform vec4 uTouch; uniform float uTall, uS, uT, uMorph, uGone, uPx, uCell; out vec4 vC;
float smoo(float k) { return k * k * k * (k * (k * 6. - 15.) + 10.); }
vec3 rnd(float s) { return fract(sin(s * vec3(127.1, 311.7, 74.7)) * 43758.5453) * 2. - 1.; }
void main() {
  vec3 r = rnd(seed + 1.7), r2 = rnd(seed * 3.1 + 5.2), p = position; bool dust = lum < 0.;
  vec3 w = uAt + p * uTall; if (dust) w += vec3(sin(uT * .35 + seed * 40.), cos(uT * .3 + seed * 70.), sin(uT * .4 + seed * 20.)) * .35;
  // the pointer pushes them aside, they swirl back
  vec2 m = w.xy - uTouch.xy; float f = exp(-dot(m, m) / .8) * uTouch.w; vec2 o = normalize(m + 1e-4); w.xy += (o * .5 + vec2(-o.y, o.x) * .4) * f; w.z += f * (.6 + r.z * .6);
  // out of the palm: fast at first and tight, then wider, then each finds its place, head first
  float start = ${T.a.toFixed(2)} + mix(1. - position.y, seed, .5) * ${(T.b - T.a).toFixed(2)}, k = clamp((uS - start) / (1.15 + .35 * r.x * r.x), 0., 1.), out1 = 1. - pow(1. - k, 2.6);
  vec3 d = w - uFrom, side = r * vec3(.8, 1., .9) * (.2 * length(d)), mid = uFrom + d * .42 + side + vec3(0., .5, 1.2); vec3 fly = mix(mix(uFrom + r2 * .10, mid, out1), mix(mid, w, out1), out1);
  float air = k * (1. - k) * 4.; fly += sin(vec3(uT * 3.1 + seed * 50., uT * 2.7 + seed * 80., uT * 3.4 + seed * 30.)) * .14 * air; w = mix(fly, w, smoothstep(.97, 1., k));
  // and into the words
  float g = smoo(clamp(uMorph * 1.8 - (1. - position.y) * .3 - seed * .5, 0., 1.)), arc = g * (1. - g) * 4.; w = mix(w, goal, g) + (r * .7 + vec3(0., .4, .8)) * arc;
  float settled = smoothstep(.8, 1., k) * (1. - smoothstep(0., .15, g)), tw = fract(seed * 17.31), l = abs(lum);
  vec3 col = mix(vec3(.36, .54, 1.), vec3(.94, .97, 1.), clamp(.12 + l * .62 + (tw - .5) * .6, 0., 1.)); col *= mix(1.05, .42 + .72 * l, settled); col += .14 * sin(uT * (1.5 + tw * 2.) + seed * 90.) * l * settled;
  vC = vec4(col, (1. - uGone) * (dust ? mix(.9, .15 + .5 * l, smoothstep(.8, 1., k)) * (1. - smoothstep(0., .2, uMorph)) : 1.)); vec4 v = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v; if (k <= 0.) gl_Position = vec4(2., 2., 2., 1.);
  float cell = uCell * uTall * mix(.62, dust ? .75 : mix(.30, 1.02, sqrt(l)), settled); gl_PointSize = max(1.2, uPx * mix(cell, .022, g) / -v.z); }`,
        fragmentShader: 'precision highp float; in vec4 vC; out vec4 o; void main() { vec2 q = abs(gl_PointCoord * 2. - 1.); float e = max(q.x, q.y); vec3 c = vC.rgb * (1.12 - .3 * e); o = vec4(c * vC.a, vC.a); }' }));
      this.pts.frustumCulled = false; this.pts.renderOrder = 5; this.group.add(this.pts);
    }).catch(() => { this.loading = false; });
  }
  /** World positions the portrait comes apart into. Called once the words have been measured. */
  aim(f: Float32Array) {
    if (!this.pts) return; const g = this.pts.geometry.getAttribute('goal') as THREE.BufferAttribute, n = f.length / 3; this.aimed = n > 0;
    for (let i = 0; i < g.count; i++) { const j = n ? Math.floor(Math.random() * n) : 0; if (n) g.setXYZ(i, f[j * 3], f[j * 3 + 1], f[j * 3 + 2]); } g.needsUpdate = true;
  }
  get needsAim() { return !!this.pts && this.s > T.morph - 0.1 && !this.aimed; }
  /** from: the port in his palm. px: pixels per unit at one unit's distance. */
  update(dt: number, from: THREE.Vector3, px: number) {
    const s = this.s, U = this.u; if (s < T.morph - 0.3) this.aimed = false; this.group.visible = s > T.a && s < T.done + 0.4; if (!this.group.visible) return; this.clock += dt;
    U.uS.value = s; U.uT.value = this.clock; U.uTall.value = this.tall; U.uPx.value = px; U.uFrom.value.copy(from); U.uMorph.value = clamp((s - T.morph) / (T.done - T.morph - 0.2), 0, 1); U.uGone.value = ss(s, T.done - 0.45, T.done + 0.3);
    const k = Math.min(1, dt * 6), t = U.uTouch.value; if (this.touching) { if (t.w < 0.02) this.was.copy(this.touch); this.was.lerp(this.touch, Math.min(1, dt * 12)); } t.set(this.was.x, this.was.y, this.was.z, t.w + ((this.touching ? 1 : 0) - t.w) * k);
  }
}
/** Points on the letters of an element, in window pixels. Measured from the page itself, so it is right at any size. */
export function letters(root: HTMLElement, most = 5200) {
  const box = root.getBoundingClientRect(), c = document.createElement('canvas'), k = box.width > 500 ? 1 : 1.5; c.width = Math.ceil(box.width * k); c.height = Math.ceil(box.height * k); if (!c.width || !c.height) return [];
  const x = c.getContext('2d', { willReadFrequently: true })!, r = document.createRange(), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); x.scale(k, k); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; const one = getComputedStyle(root.querySelector('dl')!).display === 'grid'; // small screens show one row at a time
  for (let n = w.nextNode(); n; n = w.nextNode()) { const el = n.parentElement!, st = getComputedStyle(el); if (!el.getClientRects().length || (one && el.closest('dl > div:not(.now)'))) continue; x.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; const a = x.measureText('Hg'), up = a.fontBoundingBoxAscent, full = up + a.fontBoundingBoxDescent; for (const m of n.textContent!.matchAll(/\S+/g)) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = r.getBoundingClientRect(); x.fillText(m[0], q.left - box.left, q.top - box.top + (q.height - full) / 2 + up); } }
  const d = x.getImageData(0, 0, c.width, c.height).data, hit: [number, number][] = []; for (let i = 3; i < d.length; i += 4) if (d[i] > 120) { const j = (i - 3) / 4; hit.push([box.left + (j % c.width) / k, box.top + Math.floor(j / c.width) / k]); }
  return Array.from({ length: Math.min(most, hit.length) }, () => hit[Math.floor(Math.random() * hit.length)]);
}
