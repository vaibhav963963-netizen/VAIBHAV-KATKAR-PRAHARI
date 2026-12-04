/* The particle method from Live WaterPaper's FluidSimulationEngine.kt, ported for this page: cubic density kernel,
   linear pressure above rest density, cohesion, viscosity, wall damping and the push that keeps the volume. */
const R = 32, H = R * 2.8, H2 = H * H, REST = 2.4, STIFF = 3600, VISC = 24, COHESION = 1.4, DAMP = 0.35, VMAX = 3600, SEP = 37;
export const G = 9.8 * 520, STEP = 0.0085, RADIUS = R;

export class Fluid {
  n: number; x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array;
  private d: Float32Array; private p: Float32Array; private ox: Float32Array; private oy: Float32Array; private cells = new Map<number, number[]>();
  gx = 0; gy = G;
  constructor(private w: number, private h: number, volume: number) {
    const sp = 38, cols = Math.floor(w / sp), n = cols * Math.max(4, Math.round((h * volume) / (sp * 0.95))), f = () => new Float32Array(n);
    this.n = n; this.x = f(); this.y = f(); this.vx = f(); this.vy = f(); this.d = f(); this.p = f(); this.ox = f(); this.oy = f();
    for (let i = 0; i < n; i++) { this.x[i] = ((i % cols) + 0.5) * (w / cols) + Math.sin(i * 7.3) * 2; this.y[i] = h - (Math.floor(i / cols) + 0.5) * sp * 0.95; }
  }
  private near(i: number, f: (j: number) => void) {
    const cx = Math.floor(this.x[i] / H), cy = Math.floor(this.y[i] / H);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = this.cells.get((cx + a) * 4096 + cy + b); if (c) for (let q = 0; q < c.length; q++) f(c[q]); }
  }
  step(dt: number) {
    const { n, x, y, vx, vy, d, p, w, h } = this, e = R * 0.6;
    this.cells.clear();
    for (let i = 0; i < n; i++) { const k = Math.floor(x[i] / H) * 4096 + Math.floor(y[i] / H), c = this.cells.get(k); if (c) c.push(i); else this.cells.set(k, [i]); }
    for (let i = 0; i < n; i++) { let s = 0; this.near(i, (j) => { const dx = x[j] - x[i], dy = y[j] - y[i], r2 = dx * dx + dy * dy; if (r2 < H2) { const f = 1 - r2 / H2; s += f * f * f; } }); d[i] = Math.max(s, 0.6); p[i] = Math.max(0, STIFF * (d[i] - REST)); }
    for (let i = 0; i < n; i++) {
      let fx = 0, fy = 0;
      this.near(i, (j) => {
        if (i === j) return;
        const dx = x[j] - x[i], dy = y[j] - y[i], r2 = dx * dx + dy * dy; if (r2 >= H2 || r2 < 1e-4) return;
        const r = Math.sqrt(r2), q = 1 - r / H, a = ((p[i] + p[j]) / (2 * d[j])) * q * q * 3.2 - COHESION * q * q, v = (VISC / d[j]) * q;
        fx += (-dx / r) * a + (vx[j] - vx[i]) * v; fy += (-dy / r) * a + (vy[j] - vy[i]) * v;
      });
      vx[i] += (fx / d[i] + this.gx) * dt; vy[i] += (fy / d[i] + this.gy) * dt;
      const m = Math.hypot(vx[i], vy[i]); if (m > VMAX) { vx[i] *= VMAX / m; vy[i] *= VMAX / m; }
    }
    for (let i = 0; i < n; i++) { this.ox[i] = x[i]; this.oy[i] = y[i]; x[i] += vx[i] * dt; y[i] += vy[i] * dt; }
    for (let it = 0; it < 3; it++) for (let i = 0; i < n; i++) this.near(i, (j) => {
      if (j <= i) return;
      const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy; if (d2 >= SEP * SEP || d2 < 1e-3) return;
      const l = Math.sqrt(d2), k = ((SEP - l) * 0.36) / l; x[i] -= dx * k; y[i] -= dy * k; x[j] += dx * k; y[j] += dy * k;
    });
    for (let i = 0; i < n; i++) {
      vx[i] = vx[i] * 0.35 + ((x[i] - this.ox[i]) / dt) * 0.65; vy[i] = vy[i] * 0.35 + ((y[i] - this.oy[i]) / dt) * 0.65;
      if (x[i] < e) { x[i] = e; vx[i] *= -DAMP; } else if (x[i] > w - e) { x[i] = w - e; vx[i] *= -DAMP; }
      if (y[i] < e) { y[i] = e; vy[i] *= -DAMP; } else if (y[i] > h - e) { y[i] = h - e; vy[i] *= -DAMP; }
    }
  }
}
