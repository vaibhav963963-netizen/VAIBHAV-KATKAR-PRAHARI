/* Six machines, one for each group of technologies, about 2.8 wide and high around their own middle. `tech` ties a part to a row of the list in content/skills.ts. */
import * as THREE from 'three';
import { along, canvas, Kit, TAU, type Mat } from './forge';

type V3 = [number, number, number];
const round = (n: number, f: (a: number, i: number) => void) => { for (let i = 0; i < n; i++) f((i / n) * TAU, i); };
/** A slab with round corners, like a phone. */
export function slab(w: number, h: number, d: number, r = 0.2) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2, q = Math.PI / 2; s.absarc(x - r, -y + r, r, -q, 0, false); s.absarc(x - r, y - r, r, 0, q, false); s.absarc(-x + r, y - r, r, q, 2 * q, false); s.absarc(-x + r, -y + r, r, 2 * q, 3 * q, false); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -d / 2);
}

/** Frontend: an interface panel, put together from its own pieces. */
function panel() {
  const map = canvas(1024, 768, (c, b) => {
    b(0, 0, 640, 384, '#e9e5dc', 0); b(36, 34, 250, 44, '#1b2730'); b(36, 100, 410, 20, '#8d989d'); b(36, 134, 340, 20, '#8d989d'); b(36, 190, 170, 58, '#a5322a'); b(230, 190, 170, 58, '#c9c5bb'); b(470, 34, 134, 214, '#c7a164'); b(36, 286, 568, 62, '#d4d0c6'); // a page
    b(640, 0, 384, 384, '#16222b', 0); [120, 210, 160, 270, 190, 300].forEach((v, i) => b(672 + i * 56, 350 - v, 36, v, i === 5 ? '#d6a765' : '#5f8299', 6)); // a chart
    b(0, 384, 384, 384, '#223440', 0); for (let i = 0; i < 4; i++) { b(34, 420 + i * 82, 54, 54, i === 1 ? '#d6a765' : '#4c6a7d', 27); b(108, 428 + i * 82, 220 - i * 22, 14, '#c9d2d6'); b(108, 452 + i * 82, 150, 10, '#6f8592'); } // a list
    b(384, 384, 640, 384, '#16242e', 0); c.save(); c.translate(704, 576); c.strokeStyle = '#e5c38c'; c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, 0, 150, 60, (i * Math.PI) / 3, 0, TAU); c.stroke(); } c.restore(); // a 3D view
  });
  const k = new Kit(); k.box(2.7, 1.9, 0.1, 'frame'); for (const s of [-1, 1]) { k.box(0.1, 2.06, 0.22, 'armour', { at: [1.4 * s, 0, 0.04] }); k.box(2.9, 0.1, 0.22, 'armour', { at: [0, 1.0 * s, 0.04] }); }
  for (let i = 0; i < 4; i++) k.rod(0.07, 0.28, 'brass', { at: [i % 2 ? 1.4 : -1.4, i > 1 ? 1.0 : -1.0, 0.04], rot: [Math.PI / 2, 0, 0], with: i > 0 });
  const card = (w: number, h: number, x: number, y: number, z: number, uv: [number, number, number, number], tech: number) => { const go: ['open', number, number, number] = ['open', x * 0.1, y * 0.1, z]; k.box(w, h, 0.07, 'dark', { at: [x, y, 0.12], go, tech }); k.screen(w - 0.07, h - 0.07, uv, { at: [x, y, 0.162], go, tech }); };
  card(1.5, 1.0, -0.5, 0.4, 0.42, [0, 0, 0.625, 0.5], 1); card(0.88, 0.9, 0.82, 0.42, 0.22, [0.625, 0, 0.375, 0.5], 2); card(0.78, 0.66, -0.86, -0.55, 0.2, [0, 0.5, 0.375, 0.5], 3); card(1.5, 0.66, 0.42, -0.55, 0.5, [0.375, 0.5, 0.625, 0.5], 6);
  k.box(2.7, 0.26, 0.12, 'frame', { at: [0, -1.17, 0.08] }); k.box(1.5, 0.05, 0.06, 'steel', { at: [-0.4, -1.17, 0.18], tech: 4 }); k.rod(0.085, 0.14, 'crimson', { at: [-0.9, -1.17, 0.26], rot: [Math.PI / 2, 0, 0], tech: 4, go: ['bob', 1, 0, 0] });
  for (let i = 0; i < 5; i++) k.box(0.16, 0.12, 0.1, i === 2 ? 'lamp' : 'bone', { at: [0.6 + i * 0.2, -1.17, 0.2], tech: 5, with: i > 0 }, 0.3);
  k.box(0.5, 0.5, 0.22, 'armour', { at: [0, 0.1, -0.2] }); k.rod(0.22, 0.24, 'steel', { at: [0, 0.1, -0.36], rot: [Math.PI / 2, 0, 0], spin: ['z', 0.8] }); return k.build(map);
}

/** Backend: pipes, valves and gauges, with something always on its way through. */
function pipes() {
  const k = new Kit(), facing: V3 = [Math.PI / 2, 0, 0]; k.rod(0.34, 1.7, 'armour'); for (const y of [-0.82, 0.82]) k.ring(0.42, 0.14, 0.12, 'brass', { at: [0, y, 0] }); for (const y of [0.28, -0.28]) k.ring(0.37, 0.05, 0.07, 'steel', { at: [0, y, 0], with: y < 0 }); k.ring(0.365, 0.05, 0.1, 'lamp', { with: true });
  const run = (pts: V3[], r: number, m: Mat, tech: number) => {
    const v = pts.map((p) => new THREE.Vector3(...p)); k.pipe(pts, r, m, { tech });
    for (const [a, b] of [[0, 1], [v.length - 1, v.length - 2]]) k.ring(r * 1.7, r * 0.75, 0.08, 'steel', { at: pts[a], rot: along(v[b].clone().sub(v[a])), tech, with: true });
    for (let i = 1; i < v.length; i++) { const d = v[i].clone().sub(v[i - 1]); k.ring(r * 1.24, r * 0.2, 0.09, 'lamp', { at: pts[i - 1], rot: along(d), go: ['loop', d.x, d.y, d.z, (i * 0.31) % 1], with: true, tech }); }
  };
  run([[0.3, 0.5, 0], [1.2, 0.5, 0], [1.2, -0.3, 0], [1.2, -0.3, 0.6]], 0.12, 'copper', 1); run([[-0.3, 0.5, 0.05], [-1.2, 0.5, 0.05], [-1.2, 1.05, 0.05], [-0.5, 1.05, 0.05]], 0.1, 'steel', 2); run([[-0.3, -0.45, 0], [-1.1, -0.45, 0], [-1.1, -0.45, 0.7], [-1.1, 0.25, 0.7]], 0.12, 'copper', 3);
  run([[0.3, -0.55, 0.1], [0.8, -0.55, 0.1], [0.8, -1.1, 0.1], [-0.6, -1.1, 0.1]], 0.1, 'steel', 4); run([[0, 0.1, 0.32], [0, 0.1, 0.85], [0.62, 0.1, 0.85], [0.62, 0.85, 0.85]], 0.08, 'brass', 5); run([[0, 0.9, 0], [0, 1.25, 0], [0.95, 1.25, 0], [0.95, 1.25, -0.4]], 0.09, 'dark', 6);
  const wheel = (at: V3, tech: number, r = 0.22) => { const o = { at, spin: ['z', 0.9] as ['z', number], tech, plain: true }; k.part(new THREE.TorusGeometry(r, 0.035, 10, 28), 'crimson', o); for (let i = 0; i < 3; i++) k.part(new THREE.BoxGeometry(r * 2, 0.04, 0.03).rotateZ((i * Math.PI) / 3), 'crimson', { ...o, with: true }); };
  wheel([1.2, 0.1, 0.2], 1, 0.26); wheel([-0.75, 0.5, 0.28], 2); wheel([-1.1, -0.1, 0.92], 3); wheel([0.1, -1.1, 0.34], 4);
  for (const [x, y, z, t] of [[1.2, -0.3, 0.72, 1], [-1.1, 0.42, 0.7, 3], [0.62, 1.02, 0.85, 5]] as const) { k.turn([[0, -0.16], [0.18, -0.14], [0.22, 0], [0.18, 0.14], [0, 0.16]], 'armour', { at: [x, y, z], rot: facing, tech: t }); k.rod(0.14, 0.02, 'lamp', { at: [x, y, z + 0.16], rot: facing, tech: t, with: true }); } return k.build();
}

/** AI: layers of nodes on their own rings, joined by rods, with signals running from one side to the other. */
function network() {
  const k = new Kit(), L = [3, 5, 5, 3], R = [0.6, 0.92, 0.92, 0.6], spin: ['X', number] = ['X', 0.16], at = (l: number, i: number): V3 => { const a = (i / L[l]) * TAU + l * 0.5; return [-1.35 + l * 0.9, Math.sin(a) * R[l], Math.cos(a) * R[l]]; };
  L.forEach((n, l) => { k.ring(R[l] + 0.05, 0.1, 0.07, l % 3 ? 'armour' : 'brass', { at: [-1.35 + l * 0.9, 0, 0], rot: [0, 0, Math.PI / 2], spin }); for (let i = 0; i < n; i++) { const tech = ((l + i) % 6) + 1; k.ball(0.15, 'steel', { at: at(l, i), spin, tech, with: i % 2 === 1 }); k.ring(0.175, 0.04, 0.05, 'lamp', { at: at(l, i), rot: [0, 0, Math.PI / 2], spin, tech, with: true }); } });
  for (let l = 0; l < 3; l++) for (let i = 0; i < L[l]; i++) for (let j = 0; j < 2; j++) {
    const a = new THREE.Vector3(...at(l, i)), d = new THREE.Vector3(...at(l + 1, (i + j + l) % L[l + 1])).sub(a), m = a.clone().addScaledVector(d, 0.5), tech = ((l + i) % 6) + 1;
    k.rod(0.018, d.length(), 'copper', { at: [m.x, m.y, m.z], rot: along(d), spin, tech, with: j > 0, plain: true }, 8); if (!j) k.ball(0.045, 'cool', { at: [a.x, a.y, a.z], go: ['loop', d.x, d.y, d.z, (l * 0.33 + i * 0.17) % 1], spin, with: true, tech });
  }
  k.rod(0.07, 3.1, 'dark', { rot: [0, 0, Math.PI / 2] }); k.ball(0.27, 'lamp'); k.ring(0.4, 0.07, 0.09, 'steel', { spin: ['x', 1.1] }); k.ring(0.5, 0.06, 0.07, 'brass', { rot: [1.2, 0, 0.4], spin: ['z', -0.8] }); return k.build();
}

/** Database: platters turning on one shaft, in segments, with an arm that reads them. */
function core() {
  const k = new Kit(); k.rod(0.13, 2.7, 'steel'); for (const s of [-1, 1]) { k.turn([[0, -0.11], [0.95, -0.11], [1.02, -0.05], [1.02, 0.05], [0.9, 0.11], [0, 0.11]], 'armour', { at: [0, 1.22 * s, 0] }); k.ring(0.72, 0.08, 0.06, 'brass', { at: [0, 1.09 * s, 0], with: true }); }
  for (let l = 0; l < 5; l++) {
    const y = -0.84 + l * 0.42, spin: ['Y', number] = ['Y', l % 2 ? -0.35 : 0.35], tech = l + 1; k.ring(0.5, 0.32, 0.06, 'dark', { at: [0, y, 0], spin, tech });
    round(6, (a, i) => {
      const a0 = a + 0.06, a1 = a + TAU / 6 - 0.06, mid = (a0 + a1) / 2, out = i === l ? 0.3 : 0, go: ['open', number, number, number] = ['open', Math.cos(mid) * out, 0, -Math.sin(mid) * out], s = new THREE.Shape(); s.absarc(0, 0, 1.12, a0, a1, false); s.absarc(0, 0, 0.54, a1, a0, true);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -0.075).rotateX(-Math.PI / 2);
      k.part(g, (i + l) % 6 === 0 ? 'crimson' : i % 2 ? 'steel' : 'armour', { at: [0, y, 0], spin, tech, with: i % 3 > 0, go }); k.box(0.16, 0.04, 0.03, i === l ? 'lamp' : 'cool', { at: [Math.cos(mid) * 1.145, y, -Math.sin(mid) * 1.145], rot: [0, mid + Math.PI / 2, 0], spin, tech, with: true, go });
    });
  }
  k.rod(0.06, 2.4, 'brass', { at: [1.32, 0, 0.45] }); k.box(0.7, 0.07, 0.1, 'bone', { at: [1.05, -0.6, 0.42], go: ['bob', 0, 1.2, 0] }); k.box(0.16, 0.2, 0.2, 'crimson', { at: [1.32, -0.6, 0.45], go: ['bob', 0, 1.2, 0], with: true }); return k.build();
}

/** Mobile: a phone as its separate components, which close into one and come apart again. */
function phone() {
  const map = canvas(512, 1024, (c, b) => {
    const g = c.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#1d3545'); g.addColorStop(1, '#0b1116'); c.fillStyle = g; c.fillRect(0, 0, 512, 1024); b(40, 90, 210, 36, '#efece5'); b(40, 146, 330, 18, '#8fa3ae'); b(40, 210, 432, 210, '#d6a765', 34); b(76, 250, 180, 26, '#2a1e0c'); b(76, 296, 260, 16, '#6b5128'); b(76, 350, 120, 38, '#2a1e0c', 19);
    for (let i = 0; i < 3; i++) { b(40, 452 + i * 126, 432, 104, '#25404f', 26); b(64, 474 + i * 126, 60, 60, i ? '#567c90' : '#a5322a', 30); b(146, 482 + i * 126, 220 - i * 30, 18, '#dfe6e8'); b(146, 512 + i * 126, 150, 13, '#7d95a1'); } b(176, 968, 160, 10, '#efece5', 5); b(206, 26, 100, 26, '#05080a', 13);
  });
  const k = new Kit(), z = (n: number): ['bob', number, number, number] => ['bob', 0, 0, n], back = z(-0.5), mid = z(-0.2), front = z(0.45), facing: V3 = [Math.PI / 2, 0, 0];
  k.part(slab(1.36, 2.7, 0.07), 'armour', { at: [0, 0, -0.24], go: back }); k.box(0.5, 0.5, 0.06, 'dark', { at: [-0.34, 0.95, -0.32], go: back }); for (const [x, y] of [[-0.46, 1.06], [-0.22, 0.84]]) k.rod(0.1, 0.08, 'glass', { at: [x, y, -0.37], rot: facing, go: back, with: true });
  k.box(0.78, 1.3, 0.1, 'bone', { at: [0.18, -0.3, -0.12], go: mid, tech: 4 }); k.box(0.78, 0.12, 0.11, 'brass', { at: [0.18, 0.28, -0.12], go: mid, tech: 4, with: true }); k.box(0.34, 2.3, 0.05, 'copper', { at: [-0.42, -0.05, -0.12], go: mid, tech: 2 });
  for (let i = 0; i < 5; i++) k.box(i % 2 ? 0.22 : 0.26, i % 2 ? 0.2 : 0.3, 0.07, i === 2 ? 'steel' : 'rubber', { at: [-0.42, 0.84 - i * 0.42, -0.07], go: mid, tech: 2, with: i % 2 === 1 }); k.box(0.7, 0.5, 0.06, 'dark', { at: [0.2, 0.82, -0.1], go: mid, tech: 3 }); k.box(0.3, 0.3, 0.06, 'steel', { at: [0.2, 0.82, -0.05], go: mid, tech: 3, with: true }); k.box(0.16, 0.16, 0.03, 'lamp', { at: [0.2, 0.82, -0.01], go: mid, tech: 3, with: true });
  for (const s of [-1, 1]) { k.box(0.07, 2.4, 0.2, 'steel', { at: [0.68 * s, 0, 0.04], with: s > 0 }); k.box(1.1, 0.07, 0.2, 'steel', { at: [0, 1.35 * s, 0.04], with: true }); } k.box(0.04, 0.34, 0.1, 'brass', { at: [0.735, 0.5, 0.04] });
  k.part(slab(1.32, 2.66, 0.03), 'rubber', { at: [0, 0, 0.14], go: front, tech: 1 }); k.screen(1.24, 2.52, [0, 0, 1, 1], { at: [0, 0, 0.182], go: front, tech: 1 }); return k.build(map);
}

/** DevOps: a small plant. Boxes come in on a line, go through the gate, and the towers are lit. */
function plant() {
  const k = new Kit(); k.box(3.0, 0.12, 2.0, 'frame', { at: [0, -0.95, 0] }, 0.3); k.box(2.8, 0.05, 1.8, 'armour', { at: [0, -0.87, 0], with: true }, 0.3);
  const tower = (x: number, z: number, n: number, tech: number) => {
    const h = n * 0.34 + 0.1; for (const s of [-1, 1]) k.box(0.1, h, 0.1, 'steel', { at: [x + 0.3 * s, -0.84 + h / 2, z - 0.26], tech, with: s > 0 });
    for (let i = 0; i < n; i++) { const y = -0.65 + i * 0.34; k.box(0.64, 0.27, 0.56, i === n - 1 ? 'crimson' : 'dark', { at: [x, y, z], tech }, 0.12); for (let j = 0; j < 4; j++) k.box(0.05, 0.05, 0.03, j === (i + tech) % 4 ? 'lamp' : 'cool', { at: [x - 0.2 + j * 0.1, y + 0.05, z + 0.285], tech, with: true }); k.box(0.46, 0.025, 0.03, 'steel', { at: [x, y - 0.06, z + 0.285], tech, with: true }); }
    k.rod(0.018, 0.4, 'steel', { at: [x + 0.2, -0.84 + n * 0.34 + 0.2, z - 0.2], tech, with: true }, 8); k.ball(0.045, 'lamp', { at: [x + 0.2, -0.84 + n * 0.34 + 0.42, z - 0.2], tech, with: true });
  };
  tower(-0.95, -0.45, 4, 1); tower(0, -0.5, 6, 2); tower(0.95, -0.45, 5, 3); for (const [x, y] of [[-0.95, 0.12], [0, 0.46]]) { k.box(0.5, 0.05, 0.16, 'brass', { at: [x + 0.475, y, -0.45] }); k.ball(0.04, 'cool', { at: [x + 0.24, y + 0.06, -0.45], go: ['loop', 0.48, 0, 0, 0.3], with: true }); }
  k.box(2.7, 0.07, 0.42, 'rubber', { at: [0, -0.78, 0.55], tech: 4 }); for (let i = 0; i < 9; i++) k.rod(0.045, 0.46, 'steel', { at: [-1.28 + i * 0.32, -0.76, 0.55], rot: [Math.PI / 2, 0, 0], with: i > 0, tech: 4, spin: ['z', -3], plain: true }, 10);
  for (const s of [-1, 1]) k.box(0.09, 0.56, 0.1, 'steel', { at: [0, -0.5, 0.55 + 0.3 * s], with: s > 0, tech: 4 }); k.box(0.2, 0.12, 0.78, 'armour', { at: [0, -0.2, 0.55], tech: 4 }); k.box(0.05, 0.04, 0.5, 'lamp', { at: [0, -0.28, 0.55], tech: 4, with: true });
  for (let i = 0; i < 3; i++) k.box(0.28, 0.24, 0.3, i % 2 ? 'bone' : 'copper', { at: [-1.3, -0.6, 0.55], go: ['loop', 2.6, 0, 0, i / 3], with: i > 0, tech: 4, plain: true }); return k.build();
}

/** In the order of the groups in content/skills.ts. */
export const MAKERS = [panel, pipes, network, core, phone, plant];
