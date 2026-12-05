import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { u } from './material';

/** Everything the machine can do, as one flat record. Lengths are in its own units (it is about 9.5 tall), angles in degrees.
    x is its left, y up, z forward. Feet and planted hands are goals: the limbs are solved to reach them, so contact is real. */
export const REST = {
  // hips, as an offset from standing
  hx: 0, hy: 0, hz: 0, hPitch: 0, hYaw: 0, hRoll: 0,
  waistPitch: 0, waistYaw: 0, waistRoll: 0, chestPitch: 0, chestYaw: 0, chestRoll: 0,
  headPitch: 0, headYaw: 0, headRoll: 0, // pitch is measured against the horizon, the neck works it out
  // feet, as an offset from standing. Positive pitch lifts the heel and rolls over the toe, negative lifts the toe
  fLx: 0, fLy: 0, fLz: 0, fLpitch: 0, fLyaw: 0, fRx: 0, fRy: 0, fRz: 0, fRpitch: 0, fRyaw: 0, kneeL: 4, kneeR: 4,
  // arms by joint angle
  armL: 4, armR: 4, outL: 9, outR: 9, twistL: 0, twistR: 0, elbowL: 14, elbowR: 14, wristL: 0, wristR: 0, palmL: 0, palmR: 0, shrugL: 0, shrugR: 0,
  // or by a fist planted somewhere: weight, then position of the knuckles
  plantL: 0, pLx: 1.5, pLy: 0, pLz: 1, plantR: 0, pRx: -1.5, pRy: 0, pRz: 1, tuckL: 0.25, tuckR: 0.25,
  curlL: 0.3, curlR: 0.3, // 0 open hand, 1 fist
  slabs: 0, slabIn: 0, slabDrop: 0, slabTilt: 0, // the gate it carries: raised and spread, closed behind the head, dropped on its rails, tipped forward
  pauldrons: 0, pecs: 0, shutter: 0, gauntletL: 0, gauntletR: 0,
  spreadL: 0, spreadR: 0, // fingers apart
  // face: lids 0 open to 1 shut, brows raised or lowered and tilted, cheek guards apart, chin guard down
  lids: 0, browL: 0, browR: 0, frown: 0, cheeks: 0, chin: 0,
  lantern: 1, eyes: 1, breath: 1,
};
export type Pose = typeof REST;
export type PoseKey = keyof Pose;

const D = THREE.MathUtils.DEG2RAD, { clamp } = THREE.MathUtils;
export const SCALE = 1.4;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), E = new THREE.Euler();
const X = V(1), ball = V(0, -0.34, 0.46), heel = V(0, -0.5, -0.68), KNUCKLE = 0.97;
const euler = (q: THREE.Quaternion, x: number, y: number, z: number) => q.setFromEuler(E.set(x * D, y * D, z * D, 'YXZ'));
const flip = (q: THREE.Quaternion) => q.set(q.x, -q.y, -q.z, q.w); // the same turn seen in a mirror

interface Spring { x: number; v: number; k: number; c: number }
const spring = (hz: number, damp: number): Spring => { const w = hz * Math.PI * 2; return { x: 0, v: 0, k: w * w, c: 2 * damp * w }; };

/** Two-bone solve. d1, d2 are the bones at rest, hinge bends about local X. Returns the root turn and the hinge angle. */
const sv = V(), sAxis = V(), sN = V(), tAxis = V(), tN = V(), mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), tmp = V(), tmp2 = V();
function solve(goal: THREE.Vector3, d1: THREE.Vector3, d2: THREE.Vector3, pole: THREE.Vector3, sign: 1 | -1, out: THREE.Quaternion) {
  const a = d1.length(), b = d2.length(), max = (a + b) * 0.998, soft = 0.12;
  let d = goal.length(); if (d > max - soft) d = max - soft * Math.exp(-(d - (max - soft)) / soft); // eases into a straight limb instead of snapping
  d = Math.max(d, Math.abs(a - b) + 0.35);
  const bend = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  sv.copy(d2).applyAxisAngle(X, bend * sign).add(d1).normalize();
  sAxis.copy(X).addScaledVector(sv, -X.dot(sv)).normalize(); sN.crossVectors(sv, sAxis);
  const t = tmp.copy(goal).normalize();
  if (sign > 0) tAxis.crossVectors(pole, t); else tAxis.crossVectors(t, pole);
  tAxis.normalize(); tN.crossVectors(t, tAxis);
  mA.makeBasis(sv, sAxis, sN).transpose(); mB.makeBasis(t, tAxis, tN);
  out.setFromRotationMatrix(mB.multiply(mA));
  return bend * sign;
}

export class Guardian {
  readonly root = new THREE.Group();
  readonly joints: Record<string, THREE.Object3D> = {};
  private home: Record<string, THREE.Vector3> = {};
  readonly pose: Pose = { ...REST };
  /** Per-finger curl, so a hand closes one finger after another. Filled by the performer. */
  readonly fingers = { L: [0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0] };
  /** World positions the floor needs for contact shadows: feet, knees, hips, hands, chest. */
  readonly contacts = u.uBodies.value;
  readonly chestWorld = V(); readonly headWorld = V();
  /** Everything welded into one mesh, posed on the GPU from a small texture of joint matrices. */
  readonly mesh: THREE.Mesh; readonly shade: THREE.Mesh; private bones: THREE.Object3D[] = []; private rows: Float32Array; private tex: THREE.DataTexture;
  /** Whole-body placement for flight, in world units and radians, turning about the hips. */
  readonly at = V(); readonly turn = new THREE.Euler(0, 0, 0, 'YXZ');
  /** 0 a hand, 1 the engraving tool. */ tool = 0; /** The laser is on. */ hot = 0; private spin = 0;
  private sp = { slabPitch: spring(1.5, 0.28), slabY: spring(3.1, 0.22), pad: spring(4.2, 0.24), skirtL: spring(1.9, 0.3), skirtR: spring(1.9, 0.3), nod: spring(2.4, 0.42), sway: spring(1.3, 0.35) };
  private was = V(); private vel = V(); private acc = V(); private cold = true;
  /** The six plates of the back, lifted off to make one screen (Works). 0-2 are slab0L-2L, 3-5 slab0R-2R. k: 0 on his back, 1 in place.
      to: where each one goes, as a world matrix; via: the point its flight curves round, so each comes in from its own side. */
  readonly panel = { k: new Float32Array(6), to: Array.from({ length: 6 }, () => new THREE.Matrix4()), via: Array.from({ length: 6 }, () => V()) };
  private boxes: { c: THREE.Vector3; s: THREE.Vector3 }[] = [];
  /** The plate's own size and middle, in its joint's space. */
  slabBox(n: number) {
    if (!this.boxes[n]) { const b = new THREE.Box3(); for (const { g } of this.joints[`slab${n % 3}${n < 3 ? 'L' : 'R'}`].userData.geo as { g: THREE.BufferGeometry }[]) { g.computeBoundingBox(); b.union(g.boundingBox!); } this.boxes[n] = { c: b.getCenter(V()), s: b.getSize(V()) }; }
    return this.boxes[n];
  }
  private a0 = V(); private a1 = V(); private s0 = V(); private s1 = V(); private q0 = Q(); private q1b = Q(); private qr = Q(); private mid = V();
  /** Moves each lifted plate from where his back holds it to its place in the screen, along a curve, turning as it goes. */
  private lift() {
    const P = this.panel;
    for (let n = 0; n < 6; n++) {
      const k = P.k[n]; if (k <= 0) continue; const j = this.joints[`slab${n % 3}${n < 3 ? 'L' : 'R'}`], e = k * k * k * (k * (k * 6 - 15) + 10), f = 1 - e;
      j.matrixWorld.decompose(this.a0, this.q0, this.s0); P.to[n].decompose(this.a1, this.q1b, this.s1);
      this.mid.copy(this.a0).multiplyScalar(f * f).addScaledVector(P.via[n], 2 * f * e).addScaledVector(this.a1, e * e);
      this.q0.slerp(this.q1b, e).premultiply(this.qr.setFromAxisAngle(tmp.set(0, 0, 1), Math.sin(e * Math.PI) * (n < 3 ? -0.5 : 0.5)));
      j.matrixWorld.compose(this.mid, this.q0, this.s0.lerp(this.s1, e));
    }
  }

  constructor(scene: THREE.Object3D, skin: THREE.Material, depth: THREE.Material) {
    scene.updateMatrixWorld(true);
    const own = new Map<THREE.Object3D, { g: THREE.BufferGeometry; shade: boolean }[]>();
    scene.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const j = m.parent!, M = m.matrix, shade = /^shade_/.test(m.name), g = new THREE.BufferGeometry(), src = m.geometry;
      for (const k of ['position', 'normal', 'uv', 'color']) { const at = src.getAttribute(k); if (!at) continue; const f = new Float32Array(at.count * (k === 'uv' ? 2 : 3)), n = f.length / at.count; for (let i = 0; i < at.count; i++) for (let c = 0; c < n; c++) f[i * n + c] = at.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(f, n)); }
      g.setIndex(src.index); g.applyMatrix4(M); const l = own.get(j) ?? []; l.push({ g, shade }); own.set(j, l);
    });
    own.forEach((l, j) => { j.userData.geo = l; });
    const pelvis = scene.getObjectByName('pelvis')!; scene.traverse((o) => { o.userData = { geo: o.userData.geo }; });
    pelvis.traverse((o) => { [...o.children].forEach((c) => { if ((c as THREE.Mesh).isMesh || /^(m|shade)_/.test(c.name)) o.remove(c); }); });
    this.root.add(pelvis);
    this.port();
    // the right side is the left side, mirrored
    for (const n of ['thighL', 'clavL', 'slab0L', 'slab1L', 'slab2L']) {
      const left = this.root.getObjectByName(n)!, mirror = new THREE.Group(), copy = left.clone(true), geo = new Map<string, unknown>(); left.traverse((o) => geo.set(o.name, o.userData.geo));
      copy.traverse((o) => { o.userData.geo = geo.get(o.name); o.userData.flip = true; o.name = o.name.replace(/L$/, 'R').replace(/^(pauldron|gauntlet)(\w)$/, '$1$2R'); });
      mirror.scale.x = -1; mirror.add(copy); left.parent!.add(mirror);
    }
    this.tooling();
    for (const side of ['L', 'R']) for (const f of ['f00', 'f10', 'f20', 'f30', 't0']) this.root.getObjectByName(f + side)!.scale.setScalar(f === 't0' ? 1.08 : 1.17);
    this.root.traverse((o) => { if (o.name) { const n = /^(pauldron|gauntlet)[A-Z]$/.test(o.name) ? `${o.name}L` : o.name; this.joints[n] = o; this.home[n] = o.position.clone(); } if (o.userData.geo) this.bones.push(o); });
    this.rows = new Float32Array(this.bones.length * 12); this.tex = new THREE.DataTexture(this.rows, 3, this.bones.length, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; u.uBones.value = this.tex;
    this.mesh = new THREE.Mesh(this.weld(false), skin); this.shade = new THREE.Mesh(this.weld(true), depth); this.mesh.frustumCulled = this.shade.frustumCulled = false;
    this.root.matrixAutoUpdate = false;
  }
  /** A port in each palm: a steel collar, a brass ring and a warm lens. The particles of the About section come out of the left one. */
  private port() {
    const turn = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(-0.125, -0.4, -0.02), make = (shade: boolean, id: number, pts: [number, number][]) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 30).toNonIndexed(); g.applyMatrix4(turn); g.computeVertexNormals(); const n = g.getAttribute('position').count, c = new Float32Array(n * 3), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { c[i * 3] = id / 15; uv[i * 2] = 0.004; uv[i * 2 + 1] = 0.996; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex([...Array(n).keys()]); return { g, shade }; };
    const geo = this.root.getObjectByName('handL')!.userData.geo as { g: THREE.BufferGeometry; shade: boolean }[];
    geo.push(make(false, 5, [[0.165, -0.04], [0.165, 0.035], [0.145, 0.055], [0.125, 0.055], [0.115, 0.03]]), make(false, 6, [[0.118, 0.03], [0.112, 0.048], [0.094, 0.048], [0.088, 0.02]]), make(false, 8, [[0.09, 0.02], [0.06, 0.036], [0.03, 0.042], [0, 0.044]]));
  }
  /** What the right forearm hides: coils and pistons under the plates, and an engraving tool where the hand was. Local y runs from the elbow to the fingers, downwards. */
  private tooling() {
    const fore = this.root.getObjectByName('foreR')!, lathe = (pts: [number, number][], y = 0, n = 28) => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), n).translate(0, y, 0), box = (w: number, h: number, d: number, x: number, y: number, z: number) => new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.16).translate(x, y, z), around = (n: number, f: (a: number) => THREE.BufferGeometry) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));
    const joint = (name: string, y: number, parts: [number, THREE.BufferGeometry][], parent: THREE.Object3D = fore) => {
      const j = new THREE.Group(); j.name = name; j.position.y = y; j.userData.flip = true;
      j.userData.geo = parts.map(([id, g0]) => { const g = g0.index ? g0.toNonIndexed() : g0, n = g.getAttribute('position').count, c = new Float32Array(n * 3), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { c[i * 3] = id / 15; uv[i * 2] = 0.004; uv[i * 2 + 1] = 0.996; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex([...Array(n).keys()]); return { g, shade: false }; });
      const solid = parts.filter(([id]) => id !== 8).map(([, g]) => { const c = (g.index ? g.toNonIndexed() : g.clone()); c.setIndex([...Array(c.getAttribute('position').count).keys()]); return { g: c, shade: true }; }); j.userData.geo.push(...solid); parent.add(j); return j;
    };
    const ring = (r: number, h: number, w = 0.05): [number, number][] => [[r - w, -h / 2], [r, -h / 2 + 0.012], [r, h / 2 - 0.012], [r - w, h / 2], [r - w, -h / 2]];
    joint('coil', -0.84, [...Array.from({ length: 7 }, (_, i): [number, THREE.BufferGeometry] => [i % 3 === 1 ? 6 : 4, lathe(ring(0.3, 0.07), 0.45 - i * 0.15).scale(1, 1, 1.22).translate(0.075, 0, 0)]), ...[-1, 1].flatMap((m): [number, THREE.BufferGeometry][] => [[4, lathe([[0, -0.5], [0.035, -0.5], [0.035, 0.5], [0, 0.5]], 0, 12).translate(0.3, 0, 0.2 * m)], [5, lathe([[0, -0.1], [0.06, -0.1], [0.06, 0.36], [0, 0.36]], 0, 12).translate(0.3, 0, 0.2 * m)]])]);
    const collar = joint('collar', -1.5, [[5, lathe(ring(0.29, 0.2, 0.12))], [6, lathe(ring(0.302, 0.035, 0.04), -0.07)], ...around(8, (a) => box(0.06, 0.13, 0.05, 0, 0.0, 0.29).rotateY(a)).map((g): [number, THREE.BufferGeometry] => [4, g])]); void collar;
    const barrel = joint('barrel', -0.5, [[5, lathe([[0, -0.62], [0.12, -0.62], [0.135, -0.6], [0.135, -0.28], [0.175, -0.24], [0.175, 0.42], [0.2, 0.46], [0.2, 0.56], [0, 0.56]])], ...[0, 1, 2, 3].map((i): [number, THREE.BufferGeometry] => [i === 3 ? 6 : 4, lathe(ring(0.19, 0.035, 0.05), 0.3 - i * 0.14)]), [8, lathe(ring(0.142, 0.03, 0.03), -0.4)]]);
    joint('lens', -0.62, [[4, lathe([[0.05, -0.16], [0.07, -0.17], [0.1, -0.06], [0.125, 0], [0, 0]])], [6, lathe(ring(0.118, 0.03, 0.03), -0.03)], [8, lathe([[0, -0.175], [0.03, -0.17], [0.052, -0.155], [0.052, -0.12], [0, -0.12]])]], barrel);
    for (let i = 0; i < 3; i++) { const h = joint(`rail${i}`, -0.1, [], barrel); h.rotation.y = (i / 3) * Math.PI * 2; h.userData.geo = undefined; h.userData.arm = joint(`blade${i}`, 0, [[0, box(0.1, 0.62, 0.05, 0, -0.34, 0.215)], [5, box(0.06, 0.74, 0.05, 0, -0.38, 0.18)], [4, lathe([[0, -0.05], [0.04, -0.05], [0.04, 0.05], [0, 0.05]], 0, 12).rotateZ(Math.PI / 2).translate(0, 0, 0.2)], [8, box(0.022, 0.34, 0.012, 0, -0.36, 0.243)]], h); }
  }
  /** One buffer for the whole body. Parts nearest the viewer go first, so hidden pixels are skipped before they are shaded. */
  private weld(shade: boolean) {
    const front = /^(pec|sternum|faceplate|jamb|brow|head|pauldron|gauntlet|skirt|toe|hand|f\d|t\d)/, order = this.bones.map((b, i) => ({ b, i })).sort((a, b) => +front.test(b.b.name) - +front.test(a.b.name));
    const hand = /^(hand|f\d|t\d)/; // bare metal between the plates, so a hand reads as a hand from the palm side too
    const list = order.flatMap(({ b, i }) => (b.userData.geo as { g: THREE.BufferGeometry; shade: boolean }[]).filter((x) => x.shade === shade).map((x) => ({ g: x.g, i, flip: !!b.userData.flip, hand: hand.test(b.name) })));
    let nv = 0, ni = 0; for (const x of list) { nv += x.g.getAttribute('position').count; ni += x.g.index!.count; }
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Uint16Array(nv * 2), T = new Float32Array(nv), G = new Uint8Array(nv * 4), I = new Uint32Array(ni); let v = 0, q = 0;
    for (const { g, i, flip, hand: bare } of list) {
      const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv'), c = g.getAttribute('color'), ix = g.index!;
      P.set(p.array as Float32Array, v * 3);
      for (let k = 0; k < p.count; k++) {
        T[v + k] = i; if (shade) continue;
        N[(v + k) * 4] = n.getX(k) * 127; N[(v + k) * 4 + 1] = n.getY(k) * 127; N[(v + k) * 4 + 2] = n.getZ(k) * 127;
        U[(v + k) * 2] = clamp(t.getX(k), 0, 1) * 65535; U[(v + k) * 2 + 1] = clamp(t.getY(k), 0, 1) * 65535;
        const id = Math.round(c.getX(k) * 15); G[(v + k) * 4] = bare && id === 3 ? 10 : id; G[(v + k) * 4 + 1] = c.getY(k) > 0.5 ? 1 : 0; G[(v + k) * 4 + 2] = i;
      }
      for (let k = 0; k < ix.count; k += 3) { I[q++] = v + ix.getX(k); I[q++] = v + ix.getX(k + (flip ? 2 : 1)); I[q++] = v + ix.getX(k + (flip ? 1 : 2)); }
      v += p.count;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    if (shade) g.setAttribute('tag', new THREE.BufferAttribute(T, 1)); else { g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('tag', new THREE.BufferAttribute(G, 4)); }
    return g;
  }

  private rot(n: string, x: number, y = 0, z = 0) { this.joints[n]?.rotation.set(x * D, y * D, z * D); }
  private off(n: string, x: number, y: number, z: number) { const j = this.joints[n], h = this.home[n]; if (j) j.position.set(h.x + x, h.y + y, h.z + z); }
  private step(s: Spring, force: number, dt: number, lim: number) { s.v += (force - s.k * s.x - s.c * s.v) * dt; s.x = clamp(s.x + s.v * dt, -lim, lim); }
  /** Forget motion history, for cuts and teleports. */
  reset() { this.cold = true; for (const s of Object.values(this.sp)) { s.x = 0; s.v = 0; } }

  private P = V(); private qP = Q(); private qW = Q(); private qC = Q(); private pC = V(); private q1 = Q(); private q2 = Q(); private q3 = Q(); private g = V(); private pole = V();

  apply(time: number, dt: number) {
    const p = this.pose, h = this.home, b = p.breath, br = Math.sin(time * 0.55) * b, sway = Math.sin(time * 0.31 + 1) * b, drift = Math.sin(time * 0.17) * b, S = this.sp;
    // ---- weight, carried from the last frame ----
    if (dt > 0) {
      const n = Math.min(12, Math.max(1, Math.round(dt / 0.008))), st = dt / n, a = this.acc, k = 1 / SCALE;
      for (let i = 0; i < n; i++) {
        this.step(S.slabPitch, a.z * 2.1 * k, st, 13); this.step(S.slabY, -a.y * 0.011 * k, st, 0.13); this.step(S.pad, -a.y * 0.012 * k, st, 0.09);
        this.step(S.skirtL, a.z * 2.6 * k, st, 20); this.step(S.skirtR, a.z * 2.3 * k, st, 20); this.step(S.nod, -a.y * 0.55 * k, st, 7); this.step(S.sway, -a.x * 1.2 * k, st, 7);
      }
    }
    // ---- hips and spine ----
    const J = this.joints, hips = J.pelvis;
    this.P.set(p.hx + drift * 0.02, h.pelvis.y + p.hy + br * 0.008, h.pelvis.z + p.hz); hips.position.copy(this.P);
    euler(this.qP, p.hPitch, p.hYaw, p.hRoll); hips.quaternion.copy(this.qP);
    euler(J.waist.quaternion, p.waistPitch + br * 0.2, p.waistYaw + sway * 0.35, p.waistRoll);
    euler(J.chest.quaternion, p.chestPitch - br * 0.55, p.chestYaw + sway * 0.25, p.chestRoll + S.sway.x * 0.15);
    const lean = p.hPitch + p.waistPitch + p.chestPitch;
    euler(J.head.quaternion, clamp(p.headPitch - lean, -46, 40) + br * 0.35 + S.nod.x, clamp(p.headYaw, -62, 62) - sway * 0.6, p.headRoll - (p.hRoll + p.waistRoll + p.chestRoll) * 0.6);
    this.off('faceplate', 0, -0.05 * p.chin, 0.03 * p.chin); this.rot('faceplate', 5 * p.chin);
    for (const [s, m] of [['L', 1], ['R', -1]] as const) {
      this.off(`lid${s}`, 0, -0.118 * p.lids, 0);
      this.off(`brow${s}`, 0, 0.034 * p[`brow${s}`], 0.012 * p[`brow${s}`]); this.rot(`brow${s}`, 0, 0, m * (11 * p.frown + 4 * p[`brow${s}`]));
      this.off(`jamb${s}`, m * 0.045 * p.cheeks, 0, 0.02 * p.cheeks); this.rot(`jamb${s}`, 0, m * 5 * p.cheeks, 0);
    }
    this.off('sternum', 0, 0.62 * p.shutter, 0.1 * Math.min(1, p.shutter * 3)); this.rot('sternum', -7 * p.shutter);
    this.rot('pecL', 0, 34 * p.pecs, 0); this.rot('pecR', 0, -34 * p.pecs, 0);
    this.off('pecL', 0.05 * p.pecs, 0, 0.1 * p.pecs); this.off('pecR', -0.05 * p.pecs, 0, 0.1 * p.pecs);
    // ---- legs: the foot goal decides, the hip and knee follow ----
    for (const [s, m] of [['L', 1], ['R', -1]] as const) {
      const pitch = p[`f${s}pitch`], yaw = p[`f${s}yaw`], piv = pitch >= 0 ? ball : heel, g = this.g;
      const qF = euler(this.q3, pitch, yaw, 0);
      tmp2.copy(piv).multiplyScalar(-1).applyQuaternion(qF); // roll about the ball or the heel, whichever is on the ground
      g.copy(piv).applyAxisAngle(V(0, 1, 0), yaw * D).add(tmp2);
      g.x += m * 1.1 + p[`f${s}x`]; g.y += 0.5 + p[`f${s}y`] + Math.max(0, pitch) * 0.0016; g.z += -0.04 + p[`f${s}z`];
      g.sub(this.P).applyQuaternion(this.q1.copy(this.qP).invert()); g.x *= m; g.sub(h.thighL);
      const splay = p[`knee${s}`] * D;
      this.pole.set(Math.sin(splay) * m, 0, Math.cos(splay)).applyQuaternion(this.q1); this.pole.x *= m;
      const thigh = J['thigh' + s], shin = J['shin' + s], bend = solve(g, h.shinL, h.footL, this.pole, 1, thigh.quaternion);
      shin.quaternion.setFromAxisAngle(X, bend);
      // foot keeps its own orientation in the world
      this.q2.copy(this.qP).invert().multiply(qF); if (m < 0) flip(this.q2);
      J['foot' + s].quaternion.copy(this.q1.copy(thigh.quaternion).multiply(shin.quaternion).invert()).multiply(this.q2);
      this.rot('toe' + s, pitch > 0 ? -Math.min(pitch, 62) : 0);
      // skirt plate is pushed forward by the thigh under it, and swings when nothing holds it
      const fwd = Math.atan2(tmp.copy(h.shinL).applyQuaternion(thigh.quaternion).z, -tmp.y) / D;
      this.rot('skirt' + s, Math.min(-5 - br * 0.4 + S[`skirt${s}`].x, -(fwd - 8) * 0.92));
    }
    // ---- arms ----
    this.qW.copy(this.qP).multiply(J.waist.quaternion); this.qC.copy(this.qW).multiply(J.chest.quaternion);
    this.pC.copy(h.chest).applyQuaternion(this.qW).add(tmp.copy(h.waist).applyQuaternion(this.qP)).add(this.P);
    for (const [s, m] of [['L', 1], ['R', -1]] as const) {
      const arm = p[`arm${s}`], out = p[`out${s}`], q = p.pauldrons, gnt = p[`gauntlet${s}`], w = p[`plant${s}`], bounce = S.pad.x;
      const clav = J['clav' + s], upper = J['upper' + s], fore = J['fore' + s], hand = J['hand' + s];
      euler(clav.quaternion, p[`shrug${s}`] * 0.5, 0, Math.max(0, out - 12) * 0.22 + br * 0.4 + p[`shrug${s}`]);
      E.set(arm * D, p[`twist${s}`] * D, out * D, 'XYZ'); upper.quaternion.setFromEuler(E);
      fore.rotation.set(-p[`elbow${s}`] * D, 0, -2 * D); hand.rotation.set(p[`wrist${s}`] * D, p[`palm${s}`] * D, 0);
      if (w > 0.001) {
        this.q1.copy(this.qC).invert();
        const g = this.g.set(p[`p${s}x`], p[`p${s}y`] + KNUCKLE, p[`p${s}z`]).sub(this.pC).applyQuaternion(this.q1); g.x *= m;
        g.sub(h.clavL).applyQuaternion(this.q2.copy(clav.quaternion).invert()).sub(h.upperL);
        this.pole.set(m * (0.35 + p[`tuck${s}`]), 0.25, -1).applyQuaternion(this.q1); this.pole.x *= m; this.pole.applyQuaternion(this.q2).normalize();
        const bend = solve(g, h.foreL, h.handL, this.pole, -1, this.q3); upper.quaternion.slerp(this.q3, w);
        fore.quaternion.slerp(this.q2.setFromAxisAngle(X, bend), w);
        this.q2.copy(this.qC).invert().multiply(euler(this.q3, 6, m * 14, 0)); if (m < 0) flip(this.q2); // knuckles down
        this.q1.copy(clav.quaternion).multiply(upper.quaternion).multiply(fore.quaternion).invert().multiply(this.q2); hand.quaternion.slerp(this.q1, w);
      }
      // layered shoulder: each tier takes a larger share of the upper arm's turn
      const u = this.q1; (['A', 'B', 'C'] as const).forEach((t, i) => { const j = J[`pauldron${t}${s}`]; if (!j) return; u.identity().slerp(upper.quaternion, [0.16, 0.36, 0.6][i]); j.quaternion.copy(u); const d = [0.09, 0, -0.07][i]; this.off(`pauldron${t}${s}`, [0.04, 0.05, 0.03][i] * q, d * q + bounce * [1, 0.6, 0.3][i], 0); });
      this.off(`gauntletF${s}`, 0.07 * gnt, -0.1 * gnt, 0.13 * gnt); this.rot(`gauntletF${s}`, 0, -9 * gnt); this.off(`gauntletB${s}`, 0.07 * gnt, 0.1 * gnt, -0.13 * gnt); this.rot(`gauntletB${s}`, 0, 9 * gnt);
      const f = this.fingers[s];
      for (let i = 0; i < 4; i++) { const k = f[i + 1]; this.rot(`f${i}0${s}`, (1.5 - i) * (3 - 11 * p[`spread${s}`]) * (1 - k), 0, -(2 + 74 * k)); this.rot(`f${i}1${s}`, 0, 0, -(4 + 88 * k)); this.rot(`f${i}2${s}`, 0, 0, -(3 + 58 * k)); }
      const th = f[0] * f[0]; this.rot(`t0${s}`, 8 * f[0], -72 * th, -10 - 14 * f[0]); this.rot(`t1${s}`, 10 * f[0], -34 * th, 0); this.rot(`t2${s}`, 6 * f[0], -44 * th, 0); // across the front of the fist
      [[0.36, 1.12], [1.02, 0.64], [1.66, 0.12]].forEach(([dx, dy], i) => { // lift first, then spread
        const t = clamp(p.slabs * 1.5 - i * 0.12, 0, 1.3), up = THREE.MathUtils.smootherstep(t, 0, 0.62), sp = THREE.MathUtils.smootherstep(t, 0.34, 1) + Math.max(0, t - 1.02) * 0.6, close = THREE.MathUtils.smootherstep(p.slabIn * 1.3 - i * 0.15, 0, 1);
        this.off(`slab${i}${s}`, dx * sp - 0.25 * close, dy * up + (1.75 - i * 0.12) * close - p.slabDrop * (0.35 + i * 0.12) + S.slabY.x * (1 + i * 0.35), 0);
        this.rot(`slab${i}${s}`, p.slabTilt + S.slabPitch.x * (0.7 + i * 0.25), 0, -(2 + i * 3) * sp);
      });
    }
    { // the right hand folds away, the plates run back to the elbow and the tool comes out
      const k = this.tool, ss = (a: number, b: number) => THREE.MathUtils.smootherstep(k, a, b), open = ss(0, 0.42), gone = ss(0.2, 0.56), out = ss(0.42, 0.86), bloom = ss(0.74, 1), w = Math.max(0, 1 - gone * 0.995), hand = J.handR;
      for (const [n, m] of [['gauntletFR', -1], ['gauntletBR', 1]] as const) { const j = J[n]; j.position.y += 0.62 * open; j.position.x += 0.14 * open; j.position.z += -m * -0.1 * Math.sin(open * Math.PI) ; j.rotation.x += m * 0.16 * Math.sin(open * Math.PI); }
      hand.rotation.y += ss(0, 0.5) * Math.PI; hand.position.y = h.handR.y + gone * 0.9; hand.scale.setScalar(w); if (k > 0.001) for (let i = 0; i < 4; i++) for (let q = 0; q < 3; q++) J[`f${i}${q}R`].rotation.z = THREE.MathUtils.lerp(J[`f${i}${q}R`].rotation.z, -[76, 92, 61][q] * D, ss(0, 0.25));
      this.off('coil', 0, 0, 0); J.coil.scale.set(0.9 + 0.1 * open, 1, 0.9 + 0.1 * open); this.spin += dt * (0.4 + 5.5 * this.hot) * out; J.collar.rotation.y = this.spin * -0.6 + ss(0.3, 1) * 4; this.off('collar', 0, -0.2 * out + 0.25 * (1 - gone), 0); J.collar.scale.setScalar(0.7 + 0.3 * gone);
      this.off('barrel', 0, -1.62 * out, 0); J.barrel.rotation.y = ss(0.42, 1) * 5; J.barrel.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * out)); for (let i = 0; i < 3; i++) { J[`rail${i}`].rotation.y = (i / 3) * Math.PI * 2 + this.spin; J[`blade${i}`].rotation.x = -0.2 * bloom - 0.07 * this.hot; }
    }
    u.uLantern.value = p.lantern * (0.94 + 0.06 * Math.sin(time * 1.7)); u.uEyes.value = p.eyes;
    // ---- what the rest of the scene needs to know ----
    const c = h.pelvis.y; // turn about the hips
    this.root.matrix.makeRotationFromEuler(this.turn); tmp.set(0, -c, 0).applyMatrix4(this.root.matrix); this.root.matrix.setPosition(tmp.x * SCALE + this.at.x, (tmp.y + c) * SCALE + this.at.y, tmp.z * SCALE + this.at.z).scale(tmp2.setScalar(SCALE));
    this.root.updateMatrixWorld(true); this.lift();
    for (let i = 0, k = 0; i < this.bones.length; i++) { const e = this.bones[i].matrixWorld.elements, r = this.rows; for (let j = 0; j < 3; j++) { r[k++] = e[j]; r[k++] = e[4 + j]; r[k++] = e[8 + j]; r[k++] = e[12 + j]; } }
    this.tex.needsUpdate = true;
    const W = (n: string, y = 0) => J[n].localToWorld(tmp.set(0, y, 0));
    ['footL', 'footR'].forEach((n, i) => { W(n, -0.32); this.contacts[i].set(tmp.x, tmp.y, tmp.z + 0.1, 0.8); });
    ['shinL', 'shinR'].forEach((n, i) => { W(n); this.contacts[i + 2].set(tmp.x, tmp.y, tmp.z, 0.75); });
    W('pelvis'); this.contacts[4].set(tmp.x, tmp.y, tmp.z, 1.7);
    ['handL', 'handR'].forEach((n, i) => { W(n, -0.55); this.contacts[i + 5].set(tmp.x, tmp.y, tmp.z, 0.62); });
    W('chest', 1.1); this.chestWorld.copy(tmp); W('head', 0.5); this.headWorld.copy(tmp);
    if (dt > 0) { // acceleration of the torso, smoothed over a couple of frames
      if (this.cold) { this.was.copy(this.chestWorld); this.vel.set(0, 0, 0); this.acc.set(0, 0, 0); this.cold = false; } else {
        tmp.copy(this.chestWorld).sub(this.was).divideScalar(dt); tmp2.copy(tmp).sub(this.vel).divideScalar(dt).clampLength(0, 260); this.acc.lerp(tmp2, 0.45); this.vel.copy(tmp); this.was.copy(this.chestWorld);
      }
    }
  }
}
