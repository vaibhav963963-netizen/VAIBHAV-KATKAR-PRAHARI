import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Effects } from './effects';
import { Bench, Laser } from './forge';
import { Guardian, SCALE } from './guardian';
import light from './light.json';
import { deckMaterial, depthMaterial, preMaterial, skinMaterial, SUN, u } from './material';
import { Body, FIST, fly, HIT, SLAM, START, type Cue, type PoseName } from './motion';
import { MAKERS } from './mechanisms';
import { Platform, Water, WORKS } from './projects';
import { letters, Scan, T } from './scan';
import { CAM, crop, frameFor } from './view';
import { Walk } from './walk';

export interface StageOptions { reduced: boolean; onProgress(f: number): void; onCue?(c: Cue | 'start'): void; onEnd?(): void; /** The laser, with every picture: see beamSound. */ onBeam?(power: number, burning: boolean, made: boolean, palm: boolean): void }
const { clamp, lerp } = THREE.MathUtils, D = Math.PI / 180;
/** Where the sections are, in screens scrolled since About stuck to the top. len: About lets go. Skills and Works: where each sticks and lets go. */
export interface Marks { len: number; skills: [number, number]; works: [number, number] | null }

/** Draws one thing: the machine, over the picture of the deck, at the screen's own resolution. */
export class Stage {
  readonly r: THREE.WebGLRenderer; readonly body = new Body(); g!: Guardian; readonly fx = new Effects(); readonly walk = new Walk(); readonly scan = new Scan(); readonly skills = new Bench(MAKERS); readonly works = new Bench(WORKS); readonly laser = new Laser(); readonly plat = new Platform();
  private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(); private sun = new THREE.OrthographicCamera(-12.5, 12.5, 12.5, -12.5, 1, 90); private shadowScene = new THREE.Scene(); private shadowRT: THREE.WebGLRenderTarget; private deck: THREE.Mesh;
  private raf = 0; private prev = 0; private clock = 0; private w = 0; private h = 0; private ratio = 1; private ro: ResizeObserver; private trauma = 0; private gone = false;
  private words: HTMLElement | null = null; private lens = new THREE.Vector3(); private told = false; /** The person has turned into words. */ onProfile: (v: boolean) => void = () => {}; private base: PoseName = 'home';
  private mouse = { x: 0, y: 0, t: -99, on: false }; private frames: number[] = []; private checks = 0;
  private nozzles = Array.from({ length: 6 }, (_, i) => ({ p: new THREE.Vector3(), d: new THREE.Vector3(), s: i < 2 ? 0.8 : 1 }));

  constructor(readonly canvas: HTMLCanvasElement, private shell: HTMLElement, private opt: StageOptions) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', stencil: false });
    this.r.setClearColor(0, 0); this.r.autoClear = false; this.r.info.autoReset = false;
    this.r.toneMapping = THREE.NoToneMapping; this.r.outputColorSpace = THREE.LinearSRGBColorSpace; // the shaders finish their own colour
    this.cam.position.set(...CAM); this.cam.matrixAutoUpdate = false; this.cam.updateMatrix(); this.cam.updateMatrixWorld();
    const s = matchMedia('(max-width: 760px)').matches ? 1024 : 2048; u.uTexel.value = 1 / s;
    this.shadowRT = new THREE.WebGLRenderTarget(s, s, { depthBuffer: true, type: THREE.UnsignedByteType, format: THREE.RedFormat }); const d = new THREE.DepthTexture(s, s, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.shadowRT.depthTexture = d; u.uShadow.value = d;
    this.deck = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), deckMaterial()); this.deck.frustumCulled = false; this.deck.renderOrder = 1; this.deck.position.y = 0.012;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas);
    canvas.addEventListener('webglcontextlost', this.lost); addEventListener('pointermove', this.move, { passive: true }); document.documentElement.addEventListener('pointerleave', this.leave);
  }
  private lost = (e: Event) => { e.preventDefault(); this.pause(); this.canvas.dispatchEvent(new Event('stage-lost')); };
  private move = (e: PointerEvent) => { this.mouse = { x: e.clientX, y: e.clientY, t: this.clock, on: true }; };
  private leave = () => { this.mouse.on = false; };

  async load() {
    const parts = [0, 0, 0, 0], tell = (i: number, f: number) => { parts[i] = f; this.opt.onProgress(parts[0] * 0.7 + (parts[1] + parts[2] + parts[3]) * 0.1); };
    const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tx = new THREE.TextureLoader();
    const pic = (f: string, i: number) => tx.loadAsync(`/models/${f}.webp`).then((t) => { t.colorSpace = THREE.NoColorSpace; tell(i, 1); return t; });
    const [gltf, ao, detail, env] = await Promise.all([gl.loadAsync('/models/guardian.glb', (e) => tell(0, e.total ? e.loaded / e.total : 0.5)), pic('occlusion', 1), pic('paint', 2), pic('around', 3)]);
    if (this.gone) return;
    ao.flipY = false; ao.anisotropy = 4; u.uAO.value = ao; detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.anisotropy = 4; u.uDetail.value = detail;
    light.sh.forEach((c, i) => u.uSH.value[i].fromArray(c)); u.uEnv.value = this.surround(env);
    this.g = new Guardian(gltf.scene, skinMaterial(), depthMaterial());
    const pre = new THREE.Mesh(this.g.mesh.geometry, preMaterial()); pre.frustumCulled = false; pre.renderOrder = -1; pre.name = 'pre'; this.scene.add(pre, this.deck, this.g.mesh, this.fx.group, this.scan.group, this.skills.group, this.works.group, this.laser.group, this.plat.group); this.shadowScene.add(this.g.shade); this.g.mesh.renderOrder = 0;
    this.resize(); await this.r.compileAsync(this.scene, this.cam); this.frame(0); this.fx.add({ x: 0, y: -50, z: 0 }, [0, 0, 0], 0.1, 1, 1, 0.1, 0, 1); this.fx.flight(0, 0.5, this.nozzles, this.g.at); this.frame(0.001); this.fx.clear(); this.fx.flight(0, 0, this.nozzles, this.g.at); this.frame(0.001);
  }
  /** The ray-traced surroundings as a cube, blurrier per level, for reflections at any roughness. */
  private surround(t: THREE.Texture) {
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: { t: { value: t } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; uniform sampler2D t; void main() { vec3 n = normalize(d); vec2 q = vec2(atan(n.x, -n.z) / 6.2831853 + .5, asin(n.y) / 3.1415927 + .5); vec3 c = textureLod(t, q, 0.).rgb; gl_FragColor = vec4(c * c * ${light.range.toFixed(4)}, 1.); }` });
    const s = new THREE.Scene().add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m)); new THREE.CubeCamera(0.1, 10, rt).update(this.r, s); m.dispose(); t.dispose(); return rt.texture;
  }

  resize() {
    const b = this.canvas.getBoundingClientRect(), w = this.canvas.clientWidth || b.width, h = this.canvas.clientHeight || b.height; if (!w || !h) return; this.w = w; this.h = h;
    const full = Math.min(devicePixelRatio || 1, 2), most = Math.sqrt(4.2e6 / (w * h)); this.r.setPixelRatio(Math.min(full, most) * this.ratio); this.r.setSize(w, h, false);
    const c = crop(frameFor(w, h), w, h); this.cam.projectionMatrix.makePerspective(c.x0 * 2, c.x1 * 2, c.y1 * 2, c.y0 * 2, 2, 2400); this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert();
    if (!this.raf && this.g) this.frame(0.001);
  }
  /** Degrees from straight ahead to whatever is under the pointer, seen from his head. */
  private aim() {
    const m = this.mouse; if (!m.on || this.clock - m.t > 5) return null;
    const c = crop(frameFor(this.w, this.h), this.w, this.h), gap = 14, h = this.g.headWorld, x = CAM[0] + lerp(c.x0, c.x1, m.x / this.w) * gap - h.x, y = CAM[1] + lerp(c.y1, c.y0, m.y / this.h) * gap - h.y, z = CAM[2] - gap - h.z;
    return this.toward(x, y, z);
  }
  private toward(x: number, y: number, z: number) { return { x: Math.atan2(x, z) / D - this.g.turn.y / D, y: -Math.atan2(y, Math.hypot(x, z)) / D }; }

  /** The About section, in screens scrolled: 0 when it sticks, len when it lets go. Every moment of it belongs to a place on the page, so it
      goes as fast as the reader, stops with them, and runs backwards when they go back. */
  identify(y: number, marks: Marks, words: HTMLElement | null) {
    const len = marks.len; this.marks = marks;
    if (y !== this.raw) { this.way = y > this.raw ? 1 : -1; this.still0 = this.clock; } this.raw = y; this.len = len; this.words = words; if (y > -0.95 && y < len + 0.9) this.scan.prepare();
    if (this.opt.reduced && this.g) { const s = marks.skills, was = this.y; this.y = y > -0.5 && y < len + 0.5 ? len - 0.05 : y >= len + 0.5 && y < s[1] + 0.5 ? (s[0] + s[1]) / 2 : -2; if (Math.abs(was - this.y) > 0.01) this.settle(); }
  }
  /** Without motion: straight to how it ends. */
  private settle() { this.skills.onReady = () => this.settle(); this.frame(0.001); for (let i = 0; i < 240; i++) this.body.update(1 / 60, this.g.pose, this.g.fingers); for (let i = 0; i < 3; i++) this.frame(0.001); }
  private marks: Marks = { len: 2, skills: [3, 6], works: null }; private chosen = -1; private shown = -1; private heat = 0; private zoom = 0; private zooming = false; private on = { skills: false, works: false };
  /** The technology group to build, or -1. */ choose(i: number) { this.chosen = i; if (this.opt.reduced && this.g) this.settle(); }
  /** Light up the part that stands for one technology of the group, from 1. 0 for none. */ point(tech: number) { const t = this.skills.now; if (t) t.tech = tech; }
  /** The project to build, or -1. */ show(i: number) { this.shown = i; }
  /** The reader's pointer or keyboard focus is on the project. */ touch(v: boolean) { const t = this.works.now; if (t) t.act = v ? 1 : 0; }
  /** Closer, until it fills the window. */ enter() { this.zooming = true; return new Promise<void>((r) => setTimeout(r, 760)); }
  private raw = -2; private y = -2; private len = 2; private way = 1; private still0 = 0;
  /** Where he stands and where the portrait appears. Upright screens have it in front of him, where the words will be. */
  private place() {
    const c = crop(frameFor(this.w, this.h), this.w, this.h), far = CAM[2], tall = frameFor(this.w, this.h).file === 'tall', px = (f: number, z = 0) => lerp(c.x0, c.x1, f) * (far - z), py = (f: number, z: number) => CAM[1] + lerp(c.y1, c.y0, f) * (far - z), high = (f: number, z: number) => f * (c.y1 - c.y0) * (far - z);
    if (tall) return { x: px(this.w / this.h < 0.62 ? 0.36 : 0.3), yaw: 26, hx: px(0.56, 7), hy: py(0.985, 7), hz: 7, size: high(Math.min(0.47, (this.w / this.h) * 1.04), 7), near: true };
    const wide = (c.x1 - c.x0) * far, at = Math.max(0.2, 5.5 / wide); return { x: px(at), yaw: 34, hx: px(Math.min(0.72, Math.max(0.66, at + 12.5 / wide)), 2), hy: py(0.99, 2), hz: 2, size: high(Math.min(0.87, (this.w / this.h) * 0.56), 2), near: false };
  }
  /** Where he stands to build the machines of the skills and the projects, and where they appear. */
  private bench() {
    const c = crop(frameFor(this.w, this.h), this.w, this.h), far = CAM[2], tall = frameFor(this.w, this.h).file === 'tall', px = (f: number, z = 0) => CAM[0] + lerp(c.x0, c.x1, f) * (far - z), py = (f: number, z: number) => CAM[1] + lerp(c.y1, c.y0, f) * (far - z), wide = c.x1 - c.x0, high = c.y1 - c.y0;
    if (tall) { const z = 7.5, s = Math.min(wide * 0.34, high * 0.2) * (far - z) / 3; return { near: true, sx: px(0.62), sy: -14, mx: px(0.3, z), my: py(0.5, z), mz: z, ms: s, wx: px(0.53), wy: 14, ox: px(0.5, 7.6), oz: 7.6, os: Math.min(wide * 0.25, high * 0.08) * (far - 7.6) }; }
    const z = 3, text = Math.min(0.42, 620 / this.w), s = Math.min(0.116 * wide, 0.19 * high) * (far - z) / 1.5; return { near: false, sx: px(Math.max(0.81, 1 - 5.9 / (wide * far))), sy: -18, mx: px(lerp(text, 0.81, Math.min(0.27, 0.205 + 0.15 * Math.max(0, this.w / this.h - 1.33))), z), my: py(0.36, z), mz: z, ms: s * 0.94, wx: px(Math.min(0.5, 0.35 + 0.085 * (this.w / this.h))), wy: -20, ox: px(0.205, 3.2), oz: 3.2, os: Math.min(wide * 0.098, high * 0.172) * (far - 3.2) };
  }
  private direct(dt: number) {
    const b = this.body, w = this.walk, q = this.scan, p = this.place(), m = this.marks, L = m.len, M = THREE.MathUtils.mapLinear, f = this.bench(), [s0, s1] = m.skills, W = m.works, still = this.opt.reduced;
    w.route([[p.x, p.yaw], [f.sx, f.sy], [f.wx, f.wy]]); w.onStep = (i) => { const v = new THREE.Vector3(); this.g.joints[i ? 'footR' : 'footL'].getWorldPosition(v); this.fx.scuff(v); };
    // he walks while one section gives way to the next, so he is in place when it sticks
    const legs: [number, number][] = [[-0.94, -0.06], [L - 0.02, L + 0.92]]; if (W) legs.push([s1 + 0.04, W[0] - 0.04]); const A = legs[0], over = W ? W[1] + 1.02 : s1 + 1.02; let to = clamp(this.raw, -2, over + 1);
    if (this.clock - this.still0 > 0.14) legs.forEach(([a, e], i) => { if (to > a && to < e) to = lerp(a, e, w.rest(i, (to - a) / (e - a), this.way)); });
    if (!still) { const d = to - this.y, most = dt * Math.max(4.5, Math.abs(d) * 6); this.y += clamp(d * (1 - Math.exp(-dt * 9)), -most, most); } const y = this.y, away = y > over;
    let leg = 0; legs.forEach(([a], i) => { if (y > a) leg = i; }); w.show(away ? 0 : leg, away ? 0 : (y - legs[leg][0]) / (legs[leg][1] - legs[leg][0]), dt);
    const map: [number, number][] = [[-0.12, 0], [0.06, T.a], [0.72, T.whole], [1.0, T.morph], [1.45, T.end]]; let k = y >= 1.45 ? T.end : 0; for (let i = 1; i < map.length; i++) if (y >= map[i - 1][0] && y < map[i][0]) k = M(y, map[i - 1][0], map[i][0], map[i - 1][1], map[i][1]); q.s = k; q.at.set(p.hx, p.hy, p.hz); q.tall = p.size;
    const inSkills = y > s0 - 0.3 && y < s1 + 0.04, inWorks = !!W && y > W[0] - 0.14 && !away; this.on = { skills: inSkills, works: inWorks };
    b.pose = inSkills ? (f.near ? 'forgeNear' : 'forge') : inWorks ? (this.works.at === 4 && this.shown === 4 ? (f.near ? 'cupNear' : 'cup') : f.near ? 'castNear' : 'cast') : y < A[0] || away ? this.base : k <= 0.02 || leg > 0 ? 'home' : k > T.whole - 0.3 ? (p.near ? 'offerNear' : 'offer') : p.near ? 'pointNear' : 'point'; b.feet = w.exact; b.sway = w.sway; b.bob = w.bob;
    if (q.needsAim) { const pts = this.words ? letters(this.words) : [], c = crop(frameFor(this.w, this.h), this.w, this.h), r = this.canvas.getBoundingClientRect(), z = 2, f = new Float32Array(pts.length * 3); pts.forEach(([x, v], i) => f.set([CAM[0] + lerp(c.x0, c.x1, (x - r.left) / this.w) * (CAM[2] - z), CAM[1] + lerp(c.y1, c.y0, (v - r.top) / this.h) * (CAM[2] - z), z], i * 3)); if (pts.length) q.aim(f); }
    const told = k > T.done - 0.55; if (told !== this.told) { this.told = told; this.onProfile(told); }
    const g = this.g; g.tool = still ? +inSkills : clamp(g.tool + (inSkills ? dt / 1.1 : -dt / 0.5), 0, 1);
    // machines are made ready one at a time while nothing moves, so that none of them costs a frame later
    if (!still && this.clock > this.ready && y > -1.5 && Math.abs(to - y) < 0.01) { this.ready = this.clock + 0.5; if (!this.skills.prepare() && W && this.y > L) this.works.prepare(); }
  }
  private ready = 3;
  /** After he has moved: the light, and what it makes. */
  private make(dt: number) {
    const f = this.bench(), J = this.g.joints, l = this.laser, t = this.clock, P = this.plat, still = this.opt.reduced, tilt = this.mouse.on ? (this.mouse.x / this.w - 0.5) * 0.5 : 0; let beam = 0;
    const a = this.skills.step(this.on.skills && this.g.tool > 0.94 ? this.chosen : -1, dt, this.heat, still), m = this.skills.now;
    if (m) { m.group.position.set(f.mx, f.my + Math.sin(t * 0.7) * 0.06, f.mz); m.group.scale.setScalar(f.ms); m.group.rotation.set(0.14, -0.28 + Math.sin(t * 0.35) * 0.16 + tilt, 0); m.group.updateMatrixWorld(); if (a) { beam = 1; m.focus(l.to); } }
    if (this.on.skills) J.lens.localToWorld(l.from.set(0, -0.17, 0));
    // the deck: first the circle, then it opens, then things come out of the light above it
    P.at.set(f.ox, 0, f.oz); P.r = f.os * 1.42; const on = this.on.works, w0 = P.ring; P.ring = clamp(P.ring + (on ? dt / 1.15 : P.open > 0 ? 0 : -dt / 0.4), 0, 1); const o0 = P.open; P.open = clamp(P.open + (on && P.ring >= 1 ? dt / 0.95 : -dt / 0.45), 0, 1); if (!o0 && P.open > 0) this.trauma = Math.max(this.trauma, 0.34); P.update(dt);
    const c = this.works.step(on && P.open > 0.8 ? this.shown : -1, dt, this.heat, still), o = this.works.now, wet = o instanceof Water;
    if (on) J.handR.localToWorld(l.from.set(-0.2, -0.4, -0.02));
    if (o) {
      const G = o.group, hold = wet; const os = f.os * (f.near ? 0.94 : [0.8, 1, 0.74, 0.76, 1][this.works.at] ?? 1); G.position.set(f.ox, P.top + os * (wet ? 1.75 : 1.62) + Math.sin(t * 0.8) * 0.05, f.oz); G.scale.setScalar(os); if (hold) { J.handR.localToWorld(G.position.set(-0.35, -0.6, 0)); const r = f.near ? 1.15 : f.os * 0.46; G.position.y += r * 1.35; G.position.z += 0.4; G.scale.setScalar(r); }
      G.rotation.set(0.05, 0.2 + Math.sin(t * 0.4) * 0.16 + tilt + o.u.uAct.value * Math.sin(t * 1.3) * 0.35, 0); const near = this.zoom * this.zoom * (3 - 2 * this.zoom); if (near > 0) { this.lens.set(CAM[0] + (crop(frameFor(this.w, this.h), this.w, this.h).x0 + crop(frameFor(this.w, this.h), this.w, this.h).x1) * 5.5, CAM[1] + 0.6, CAM[2] - 11); G.position.lerp(this.lens, near); G.rotation.y *= 1 - near; } G.updateMatrixWorld();
      if (c) { beam = 1; o.focus(l.to); if (hold) l.from.copy(l.to).add(this.lens.set(0, -f.os * 0.5, 0)); }
      if (wet && this.mouse.on) { const v = crop(frameFor(this.w, this.h), this.w, this.h), gap = CAM[2] - G.position.z, d = this.lens.set(CAM[0] + lerp(v.x0, v.x1, (this.mouse.x + 16) / this.w) * gap, CAM[1] + lerp(v.y1, v.y0, (this.mouse.y + 16) / this.h) * gap, G.position.z).sub(G.position).divideScalar(G.scale.x * 1.22), r = d.x * d.x + d.y * d.y; if (r < 1 && t - this.mouse.t < 0.1) { d.z = Math.sqrt(1 - r); (o as Water).poke(d.applyQuaternion(G.quaternion.clone().invert())); } }
    }
    if (on && P.ring < 1 && P.ring > 0) { beam = 1; P.head(l.to); if (P.ring > w0 && Math.random() < dt * 26) this.fx.add(l.to, [(Math.random() - 0.5) * 1.5, 1.2, (Math.random() - 0.5) * 1.5], 1.1, 0.15, 0.8, 0.2, 1, 1.6); }
    this.heat += (beam - this.heat) * (1 - Math.exp(-dt * (beam ? 14 : 5))); l.power = beam ? this.heat : Math.max(0, l.power - dt * 7); this.g.hot = this.on.skills ? this.heat : 0; l.update(dt, f.near ? 0.7 : on ? 1.5 : 1);
    if (!still) this.opt.onBeam?.(l.power, beam > 0, (this.on.skills && !!m && m.b > 0.6 && this.skills.at === this.chosen) || (on && (o ? o.b > 0.6 && this.works.at === this.shown : P.ring >= 1)), on);
    this.zoom = clamp(this.zoom + (this.zooming ? dt / 0.72 : -1), 0, 1);
  }
  private gaze() {
    const h = this.g.headWorld, k = this.scan.s, q = this.scan, c = crop(frameFor(this.w, this.h), this.w, this.h), m = this.mouse, gap = CAM[2] - q.at.z;
    q.touch.set(CAM[0] + lerp(c.x0, c.x1, (m.x + 16) / this.w) * gap, CAM[1] + lerp(c.y1, c.y0, (m.y + 16) / this.h) * gap, q.at.z); q.touching = m.on && this.clock - m.t < 2.5 && k > T.whole - 0.3 && k < T.morph + 0.2;
    const f = this.bench(), made = this.on.skills ? this.skills.now : this.on.works ? this.works.now : null, busy = this.laser.power > 0.1;
    if ((this.on.skills || this.on.works) && (busy || (made && made.b < 1))) { const l = this.laser.to; return this.toward(lerp(l.x, this.on.skills ? f.mx : f.ox, 0.5) - h.x, l.y - h.y, l.z - h.z); } // his eyes are on the work
    const going = this.walk.st < 0.7; if (going) return { x: clamp(-this.walk.yaw * 0.35, -30, 30), y: 4 };
    if (k > 0.3 && k < T.look && this.y < this.len) return this.toward(q.at.x - h.x, q.at.y + q.tall * 0.68 - h.y, q.at.z - h.z); // the person in the air
    if (k >= T.look && k < T.end) return this.toward(CAM[0] - h.x, CAM[1] + 2 - h.y, CAM[2] - h.z); // then you
    return this.aim();
  }

  land() { this.base = this.body.pose = 'home'; this.raw = this.y = -2; this.fx.clear(); this.body.land(); this.g.reset(); this.opt.onCue?.('start'); this.start(); }
  skip() { if (this.body.t < 0) return; this.body.skip(); this.fx.clear(); this.g.reset(); this.trauma = 0; }
  setPose(p: PoseName) { this.base = p; this.body.pose = p; if (this.opt.reduced && this.g) this.settle(); }
  get landing() { return this.body.t >= 0; }

  private cue = (c: Cue) => {
    const J = this.g.joints, p = new THREE.Vector3();
    if (c === 'impact') { J.footL.getWorldPosition(p); this.fx.burst(p, 0.55); this.trauma = 0.6; }
    if (c === 'fist') { J.handR.getWorldPosition(p); this.fx.burst(p, 1); this.trauma = 1; }
    if (c === 'step') { J.footR.getWorldPosition(p); this.fx.burst(p, 0.16); this.trauma = Math.max(this.trauma, 0.22); }
    this.opt.onCue?.(c);
  };

  /** One step of the world and one picture of it. */
  frame(dt: number) {
    const g = this.g, b = this.body; if (!g) return; this.clock += dt; b.onCue = this.cue; b.onEnd = () => this.opt.onEnd?.();
    if (b.t < 0) this.direct(dt); b.look = b.t >= 0 ? (b.t < FIST ? null : this.aim()) : this.gaze(); b.update(Math.max(dt, 1e-4), g.pose, g.fingers);
    const [x, y, z, pitch, yaw, roll, jet] = b.t >= 0 ? fly(b.t) : [this.walk.x, 0, 0, 0, this.walk.yaw, 0, 0]; g.at.set(x, y, z); g.turn.set(pitch * D, yaw * D, roll * D);
    u.uGaze.value.copy(b.eyes); 
    g.apply(this.clock, dt);
    const J = g.joints; for (let i = 0; i < 6; i++) { // calves, back, palms
      const n = this.nozzles[i], s = i % 2 ? -1 : 1, j = i < 2 ? J[s > 0 ? 'shinL' : 'shinR'] : i < 4 ? J.chest : J[s > 0 ? 'handL' : 'handR'];
      if (i < 2) n.p.set(0, -2.1, -0.64); else if (i < 4) n.p.set(0.25 * s, -0.2, -0.55); else n.p.set(-0.12, -0.42, 0);
      j.localToWorld(n.p); if (i < 4) n.d.set(0, -1, 0).transformDirection(j.matrixWorld); else n.d.set(0.16 * s, -1, 0.05).normalize(); n.s = i < 2 ? 0.75 : i < 4 ? 0.95 : 0.5 * clamp((SLAM - b.t) * 9, 0, 1);
    }
    this.fx.flight(dt, b.t >= 0 ? jet * clamp((HIT + 0.15 - b.t) * 5, 0, 1) : 0, this.nozzles, g.at); this.fx.update(dt); this.lens.set(-0.2, -0.4, -0.02); J.handL.localToWorld(this.lens); { const v = crop(frameFor(this.w, this.h), this.w, this.h); this.scan.update(dt, this.lens, this.canvas.height / (v.y1 - v.y0)); }
    this.make(dt); this.shadow(); const r = this.r; r.setRenderTarget(null); r.clear(); r.render(this.scene, this.cam); r.info.reset();
    // the blow moves picture and machine together, so they can never slide apart
    this.trauma = Math.max(0, this.trauma - dt * 1.25); const k = this.trauma ** 2, t = this.clock;
    const closer = this.zoom * this.zoom * 0.5; this.shell.style.transform = k > 0.002 || closer > 0 ? `translate3d(${(Math.sin(t * 71) + Math.sin(t * 43 + 1)) * k * 5}px, ${(Math.sin(t * 83 + 2) + Math.sin(t * 57)) * k * 8}px, 0) scale(${1 + k * 0.016 + closer})` : '';
  }
  private shadow() {
    const g = this.g, c = this.sun, t = g.at, y = t.y + 6.8; c.position.set(t.x + SUN.x * 40, y + SUN.y * 40, t.z + SUN.z * 40); c.lookAt(t.x, y, t.z); c.updateMatrixWorld(); c.updateProjectionMatrix();
    u.uShadowMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5 - 0.0012, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const r = this.r; r.setRenderTarget(this.shadowRT); r.clear(); r.render(this.shadowScene, c);
    const on = t.y < 60, L = t.y / SUN.y, d = this.deck; d.visible = on; // the patch of deck the shadow can reach
    d.position.x = t.x - SUN.x * (L + 11); d.position.z = t.z - SUN.z * (L + 11); d.scale.set(38, 1, 30); (d.material as THREE.RawShaderMaterial).uniforms.uLift.value = Math.min(7, t.y * 0.35);
  }

  start() { if (this.raf || this.gone || !this.g) return; if (Math.abs(this.raw - this.y) > 1.2) this.y = this.raw; /* he was out of sight */ this.prev = 0; this.frames = []; const loop = (n: number) => { this.raf = requestAnimationFrame(loop); const dt = this.prev ? clamp((n - this.prev) / 1000, 0, 0.05) : 0.008; if (this.prev) this.pace(n - this.prev); this.prev = n; this.frame(dt); }; this.raf = requestAnimationFrame(loop); }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0; this.opt.onBeam?.(0, false, false, false); this.zoom = 0; this.zooming = false; this.shell.style.transform = ''; }
  get running() { return !!this.raf; }
  /** Smooth first, sharp second: if frames miss this display's own rhythm, give up a tenth of the pixels per side, and never more than a quarter. */
  private pace(ms: number) {
    if (ms > 200) return; this.frames.push(ms); if (this.frames.length < 90) return;
    const f = [...this.frames].sort((a, b) => a - b), beat = Math.max(6, f[6]), mid = f[45]; this.frames = []; if (++this.checks < 2) return; if ((mid > beat * 1.3 || mid > 20) && this.ratio > 0.76) { this.ratio = Math.max(0.75, this.ratio - 0.1); this.resize(); this.checks = 1; }
  }
  stats() { return { w: this.canvas.width, h: this.canvas.height, ratio: this.ratio, t: this.body.t, tris: (this.g.mesh.geometry.index!.count / 3) | 0, shade: (this.g.shade.geometry.index!.count / 3) | 0 }; }
  /** Look-dev: freeze the landing at a moment, or stand in a pose. */
  still(t: number, pose: PoseName = 'home') {
    this.pause(); this.fx.clear(); this.base = this.body.pose = pose; if (t >= 0) { this.land(); this.pause(); for (let x = START; x < t; x += 1 / 120) this.frame(1 / 120); } else { this.body.rest(); for (let i = 0; i < 360; i++) { this.body.update(1 / 60, this.g.pose, this.g.fingers); } this.frame(1 / 60); } this.shell.style.transform = '';
  }
  dispose() { this.gone = true; this.pause(); this.ro.disconnect(); removeEventListener('pointermove', this.move); document.documentElement.removeEventListener('pointerleave', this.leave); this.canvas.removeEventListener('webglcontextlost', this.lost); this.r.dispose(); }
}
export { SCALE };
