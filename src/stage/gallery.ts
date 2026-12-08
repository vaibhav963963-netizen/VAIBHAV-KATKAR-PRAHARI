/* Pilot mode, round the deck: his photographs hang in the air past the rail in thin tech frames (cut corner, ticks, "///" label, no glow),
   and his name stands on the mountainside like a hill sign. The frames notice the robot: walk up to one and it comes down to meet him. */
import * as THREE from 'three';

const PHOTOS = 9, RING = 80, HIGH = 13, LOW = 9, NEAR = 22, /** the gallery's middle, facing away from the mountains, and the gap between frames */ MID = 25 * Math.PI / 180, GAP = 13.5 * Math.PI / 180;
const ink = '#0a1420', line = '#d7dee5', accent = '#f2c14e';

/** One frame, drawn once: the photograph whole, a dark mount, a thin outline with its top right corner cut, corner ticks and labels. */
function frame(img: HTMLImageElement, n: number) {
  const pad = 46, top = 64, bottom = 70, iw = 760, ih = Math.round((iw * img.height) / img.width), W = iw + pad * 2, H = ih + top + bottom;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!, cut = 54;
  const shape = () => { x.beginPath(); x.moveTo(6, 6); x.lineTo(W - cut, 6); x.lineTo(W - 6, cut); x.lineTo(W - 6, H - 6); x.lineTo(6, H - 6); x.closePath(); };
  shape(); x.fillStyle = 'rgba(10,20,32,0.82)'; x.fill();
  x.drawImage(img, pad, top, iw, ih);
  x.strokeStyle = line; x.lineWidth = 3; shape(); x.stroke();
  x.lineWidth = 1.5; x.strokeStyle = 'rgba(215,222,229,0.55)'; x.strokeRect(pad - 10, top - 10, iw + 20, ih + 20);
  x.strokeStyle = line; x.lineWidth = 5; // corner ticks on the mount
  for (const [a, b, sx, sy] of [[pad - 10, top - 10, 1, 1], [pad + iw + 10, top + ih + 10, -1, -1], [pad - 10, top + ih + 10, 1, -1]] as const) { x.beginPath(); x.moveTo(a, b + sy * 34); x.lineTo(a, b); x.lineTo(a + sx * 34, b); x.stroke(); }
  x.font = '600 30px "Barlow Condensed", "Arial Narrow", sans-serif'; x.textBaseline = 'middle';
  x.fillStyle = accent; x.fillText('///', pad, top / 2 + 2); x.fillStyle = line; x.fillText(`FRAME ${String(n).padStart(2, '0')}`, pad + 44, top / 2 + 2);
  x.fillStyle = accent; x.beginPath(); x.arc(pad + 6, H - bottom / 2, 6, 0, Math.PI * 2); x.fill();
  x.fillStyle = line; x.fillText('VAIBHAV KATKAR', pad + 22, H - bottom / 2 + 1);
  x.textAlign = 'right'; x.fillStyle = 'rgba(215,222,229,0.6)'; x.fillText(`${String(n).padStart(2, '0')} / ${String(PHOTOS).padStart(2, '0')}`, W - pad, H - bottom / 2 + 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return { t, aspect: W / H };
}

/** His name on the mountain: tall white capitals standing along the foothill slope, each a little off true, as a hill sign is.
    ground(az, r) is the terrain's height there; the sign rides the sky dome with the range, so it stays put however far he walks. */
export function sign(ground: (az: number, r: number) => number) {
  const g = new THREE.Group(), word = 'VAIBHAV KATKAR', D2R = Math.PI / 180, R = 470, from = -40, to = -6, step = (to - from) / (word.length - 1), tall = 36;
  for (let n = 0; n < word.length; n++) {
    const ch = word[n]; if (ch === ' ') continue;
    const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d')!;
    x.font = '300px "Bebas Neue", Impact, "Arial Narrow", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = 14;
    x.strokeStyle = x.fillStyle = '#e9edf0'; x.strokeText(ch, 128, 306); x.fillText(ch, 128, 306);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(256 / 320, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, toneMapped: false, color: 0xdde3e8, side: THREE.DoubleSide }));
    const az = (from + n * step + Math.sin(n * 2.1) * 0.4) * D2R, y = ground(az, R) - 3 + Math.sin(n * 1.3) * 1.2;
    m.scale.setScalar(tall); m.position.set(Math.sin(az) * R, y, -Math.cos(az) * R);
    m.lookAt(0, y, 0); m.rotateX(-0.12); m.rotateZ(Math.sin(n * 1.7) * 0.035); m.renderOrder = -2.7; g.add(m); // leaning back into the slope, as boards on a hill do
  }
  return g;
}

interface Slot { g: THREE.Group; a: number; k: number; bob: number }
export class Gallery {
  readonly group = new THREE.Group(); private slots: Slot[] = []; private t = 0; private loaded = false;
  load() {
    if (this.loaded) return; this.loaded = true;
    document.fonts?.load('30px "Barlow Condensed"').catch(() => {}).finally(() => {
      for (let n = 1; n <= PHOTOS; n++) {
        const a = MID + (n - 1 - (PHOTOS - 1) / 2) * GAP, im = new Image(); im.src = `/media/gallery/${String(n).padStart(2, '0')}.webp`;
        const g = new THREE.Group(); this.group.add(g); const s: Slot = { g, a, k: 0, bob: n * 1.37 }; this.slots.push(s); this.place(s);
        im.decode().then(() => {
          const { t, aspect } = frame(im, n), h = 17, w = h * aspect;
          const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
          const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.85, toneMapped: false }));
          g.add(face, back);
        }).catch(() => {});
      }
    });
  }
  private place(s: Slot) {
    const e = s.k * s.k * (3 - 2 * s.k), r = RING - e * 7, y = (HIGH + (s.bob % 2 > 1 ? 0.8 : -0.8) - e * (HIGH - LOW)) + Math.sin(this.t * 0.5 + s.bob) * 0.18 * (1 - e); // one gentle row, a little staggered
    s.g.position.set(Math.sin(s.a) * r, y, Math.cos(s.a) * r); s.g.lookAt(0, y - e * 2, 0); s.g.scale.setScalar(1 + e * 0.15);
  }
  /** Each frame: those the robot walks up to come down and in to meet him; the rest hang high and breathe. */
  update(dt: number, x: number, z: number) {
    this.t += dt;
    for (const s of this.slots) {
      const d = Math.hypot(Math.sin(s.a) * RING - x, Math.cos(s.a) * RING - z), want = d < NEAR ? 1 : 0;
      s.k += (want - s.k) * (1 - Math.exp(-dt * 2)); this.place(s);
    }
  }
}
