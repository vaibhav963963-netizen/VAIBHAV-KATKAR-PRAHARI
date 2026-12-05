import * as THREE from 'three';
import { FILM, SUN, u } from './material';

/* Jets, and the dust the deck gives back. One pool of soft sprites, moved entirely on the GPU. */
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const premultiplied = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

/** A lump of smoke with its own relief, drawn once. rg slope, b density. */
function puff() {
  const n = 128, d = new Uint8Array(n * n * 4), g = Array.from({ length: 4 }, () => Float32Array.from({ length: 1024 }, () => Math.random())), h = new Float32Array(n * n);
  const val = (o: number, x: number, y: number, p: number) => { const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, e = y - yi, s = f * f * (3 - 2 * f), t = e * e * (3 - 2 * e), q = (a: number, b: number) => g[o][(((yi + b) % p) * 31 + ((xi + a) % p) * 7) % 1024]; return (q(0, 0) * (1 - s) + q(1, 0) * s) * (1 - t) + (q(0, 1) * (1 - s) + q(1, 1) * s) * t; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0, a = 0.5; for (let o = 0; o < 4; o++) { const f = 4 * 2 ** o; v += a * val(o, (x / n) * f, (y / n) * f, f); a *= 0.5; } const r = Math.hypot(x / n - 0.5, y / n - 0.5) * 2; h[y * n + x] = Math.max(0, Math.min(1, (1 - r) * 1.5 + (v - 0.5) * 1.5)) * Math.min(1, Math.max(0, (1 - r) * 5)); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, at = (a: number, b: number) => h[Math.min(n - 1, Math.max(0, b)) * n + Math.min(n - 1, Math.max(0, a))]; d[i * 4] = 128 + (at(x - 2, y) - at(x + 2, y)) * 220; d[i * 4 + 1] = 128 + (at(x, y - 2) - at(x, y + 2)) * 220; d[i * 4 + 2] = h[i] * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export class Effects {
  readonly group = new THREE.Group(); readonly time = { value: 0 };
  private n = 260; private i = 0; private until = 0; private P: THREE.InstancedBufferAttribute; private V: THREE.InstancedBufferAttribute; private A: THREE.InstancedBufferAttribute; private C: THREE.InstancedBufferAttribute; private smoke: THREE.Mesh; private jets: THREE.Mesh; private jp: THREE.InstancedBufferAttribute; private jd: THREE.InstancedBufferAttribute; private wash = 0;
  constructor() {
    const g = quad(), mk = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(this.n * n), n).setUsage(THREE.DynamicDrawUsage);
    this.P = mk(4); this.V = mk(4); this.A = mk(4); this.C = mk(4); for (let i = 0; i < this.n; i++) { this.P.setW(i, -99); this.V.setW(i, 0.01); }
    g.setAttribute('iP', this.P); g.setAttribute('iV', this.V); g.setAttribute('iA', this.A); g.setAttribute('iC', this.C); g.instanceCount = this.n;
    this.smoke = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...premultiplied, uniforms: { uT: this.time, uPuff: { value: puff() }, uSun: { value: SUN }, uExposure: u.uExposure },
      vertexShader: `precision highp float; in vec3 position; in vec4 iP, iV, iA, iC; uniform mat4 viewMatrix, projectionMatrix; uniform float uT; out vec2 vUv; out vec4 vC; out vec2 vR;
void main() { float a = uT - iP.w, k = a / iV.w; if (k < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float d = iC.y; vec3 p = iP.xyz + iV.xyz * (d > 0. ? (1. - exp(-d * a)) / d : a) + vec3(.5, 0., -.1) * a * a * .12 * iC.z; p.y -= iC.x * a * a * .5; if (iC.x > 0.) p.y = max(p.y, .04);
  float s = mix(iA.x, iA.y, 1. - exp(-3.2 * k)), r = iA.w + k * (iA.w - 3.) * .35; vR = vec2(cos(r), sin(r)); vec2 q = mat2(vR.x, vR.y, -vR.y, vR.x) * position.xy;
  vec4 v = viewMatrix * vec4(p, 1.); v.xy += q * s; v.z += s * .35; vUv = position.xy * .5 + .5; vC = vec4(iC.w, 0., 0., iA.z * smoothstep(0., .06, k) * pow(1. - k, 1.4)); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `precision highp float; in vec2 vUv, vR; in vec4 vC; uniform sampler2D uPuff; uniform vec3 uSun; ${FILM} out vec4 o;
void main() { vec3 t = texture(uPuff, vUv).rgb; float a = t.b * vC.a; if (a < .004) discard; vec2 n = (t.rg - .5) * 2.; n = mat2(vR.x, vR.y, -vR.y, vR.x) * n; float l = clamp(.5 + dot(vec3(n, .5), uSun) * .75, 0., 1.);
  vec3 dust = mix(vec3(.20, .205, .215), vec3(.86, .74, .60), l), vap = mix(vec3(.62, .70, .80), vec3(1.5, 1.42, 1.32), l), chip = vec3(.10, .095, .09) * (.6 + l); vec3 c = vC.x < .5 ? dust : vC.x < 1.5 ? vap : chip; o = vec4(film(c) * a, a); }` }));
    const j = quad(); this.jp = new THREE.InstancedBufferAttribute(new Float32Array(24), 4).setUsage(THREE.DynamicDrawUsage); this.jd = new THREE.InstancedBufferAttribute(new Float32Array(18), 3).setUsage(THREE.DynamicDrawUsage); j.setAttribute('iP', this.jp); j.setAttribute('iD', this.jd); j.instanceCount = 6;
    this.jets = new THREE.Mesh(j, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...premultiplied, uniforms: { uT: this.time, uJet: u.uJet },
      vertexShader: `precision highp float; in vec3 position; in vec4 iP; in vec3 iD; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 cameraPosition; uniform float uJet; out vec2 q; out float vS;
void main() { float L = (1.2 + 5.2 * uJet) * iP.w, W = 1.15 * iP.w; vec3 s = normalize(cross(iD, cameraPosition - iP.xyz)); q = vec2(position.x, position.y * .5 + .5); vS = iP.x; gl_Position = projectionMatrix * viewMatrix * vec4(iP.xyz + iD * (q.y * L - .5 * iP.w) + s * position.x * W, 1.); }`,
      fragmentShader: `precision highp float; in vec2 q; in float vS; uniform float uT, uJet; out vec4 o;
float h(float x) { return fract(sin(x * 91.7) * 4371.3); } float n(float x) { float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }
void main() { float y = q.y - .08, f = n(uT * 31. + vS) * .25 + .85, r = abs(q.x + (n(y * 7. - uT * 26.) - .5) * .12 * y); if (y < 0.) y = -y * 4.;
  float w = mix(.30, .10, smoothstep(0., .9, y)), core = exp(-r * r / (w * w * .28)) * pow(max(0., 1. - y), 1.6), halo = exp(-r * r * 9.) * exp(-y * 5.5) * (1. - y);
  float dia = .75 + .25 * cos(y * 46. - uT * 3.); vec3 c = vec3(.80, .90, 1.) * core * dia * 1.5 + vec3(1., .55, .22) * (core * .5 * y * 2. + halo * .42); c *= min(1., uJet) * f * smoothstep(1., .85, abs(q.x)); o = vec4(min(c, 1.2), max(c.r, c.b) * .25); }` }));
    this.smoke.frustumCulled = this.jets.frustumCulled = false; this.jets.renderOrder = 3; this.smoke.renderOrder = 4; this.group.add(this.smoke, this.jets);
  }
  /** kind 0 dust, 1 vapour, 2 chips of concrete */
  add(p: THREE.Vector3Like, v: [number, number, number], life: number, s0: number, s1: number, alpha: number, kind: number, drag: number, grav = 0, wind = 1) {
    const i = this.i; this.i = (i + 1) % this.n; this.P.setXYZW(i, p.x, p.y, p.z, this.time.value); this.V.setXYZW(i, v[0], v[1], v[2], life); this.A.setXYZW(i, s0, s1, alpha, rnd(0, 6.28)); this.C.setXYZW(i, grav, drag, wind, kind);
    for (const a of [this.P, this.V, this.A, this.C]) a.needsUpdate = true; this.until = Math.max(this.until, this.time.value + life);
  }
  burst(p: THREE.Vector3Like, k: number) {
    const n = Math.round(46 * k);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd(-0.1, 0.1), s = rnd(15, 25) * (0.5 + k * 0.5), y = rnd(0.2, 2.2); this.add({ x: p.x + Math.cos(a) * 1.1, y: 0.35, z: p.z + Math.sin(a) * 1.1 }, [Math.cos(a) * s, y, Math.sin(a) * s * 0.8], rnd(1.5, 2.9), rnd(0.5, 0.9), rnd(2.0, 3.6) * (0.5 + 0.5 * k), rnd(0.28, 0.5), 0, rnd(2.3, 3.4), 0, 1.4); }
    for (let i = 0; i < 12 * k; i++) this.add({ x: p.x + rnd(-1, 1), y: 0.5, z: p.z + rnd(-1, 0.6) }, [rnd(-3, 3), rnd(3, 7), rnd(-3, 1)], rnd(1.6, 3), 0.8, rnd(2.4, 3.8), 0.26, 0, 2, 0, 1.6);
    for (let i = 0; i < 26 * k; i++) { const a = rnd(0, 6.28), s = rnd(4, 15); this.add({ x: p.x + Math.cos(a) * 0.7, y: 0.1, z: p.z + Math.sin(a) * 0.7 }, [Math.cos(a) * s, rnd(5, 15), Math.sin(a) * s], rnd(0.9, 1.6), rnd(0.05, 0.16), 0.05, 1, 2, 0.1, 24, 0); }
  }
  /** What a walking foot lifts: low, thin and gone in a second. */
  scuff(p: THREE.Vector3Like) { for (let i = 0; i < 7; i++) { const a = rnd(0, 6.28), s = rnd(2, 5); this.add({ x: p.x + Math.cos(a) * 0.9, y: 0.12, z: p.z + Math.sin(a) * 0.9 }, [Math.cos(a) * s, rnd(0.1, 0.5), Math.sin(a) * s], rnd(0.6, 1.1), 0.2, rnd(0.5, 0.9), 0.1, 0, 3); } }
  /** nozzles: position and direction in the world. near: how close he is to the deck. */
  flight(dt: number, jet: number, nozzles: { p: THREE.Vector3; d: THREE.Vector3; s: number }[], at: THREE.Vector3) {
    u.uJet.value = jet; this.jets.visible = jet > 0.02;
    if (!this.jets.visible) return;
    nozzles.forEach((n, i) => { this.jp.setXYZW(i, n.p.x, n.p.y, n.p.z, n.s); this.jd.setXYZ(i, n.d.x, n.d.y, n.d.z); }); this.jp.needsUpdate = this.jd.needsUpdate = true;
    if (at.y < 34) { this.wash += dt * 64 * jet * (1 - at.y / 34); while (this.wash > 1) { this.wash--; const a = rnd(0, 6.28), r = rnd(1, 4), s = rnd(9, 17); this.add({ x: at.x + Math.cos(a) * r, y: 0.3, z: at.z + Math.sin(a) * r }, [Math.cos(a) * s, rnd(0, 1.2), Math.sin(a) * s], rnd(0.9, 1.6), 0.5, rnd(1.8, 3), 0.2, 0, 2.2); } }
  }
  update(dt: number) { this.time.value += dt; this.smoke.visible = this.time.value < this.until; }
  clear() { this.until = 0; this.smoke.visible = false; for (let i = 0; i < this.n; i++) this.P.setW(i, -99); this.P.needsUpdate = true; }
}
