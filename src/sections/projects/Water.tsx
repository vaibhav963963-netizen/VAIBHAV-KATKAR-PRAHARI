import { useEffect, useRef, useState } from 'react';
import { Phone } from '@/components/ui';
import { projects } from '@/content/projects';
import { reducedMotion } from '@/lib/env';
import { Fluid, G, RADIUS, STEP } from '@/lib/fluid';
import { clamp01, whileVisible } from '@/lib/motion';
import { Demo } from './parts';

const p = projects[4], K = 0.4; // screen pixels per simulation unit, close to what the phone uses

/** A phone you can tilt. The glass turns with the pointer and the water keeps its own idea of down. */
export function Tank() {
  const host = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), tiltTo = useRef(0), [deg, setDeg] = useState(0);
  useEffect(() => {
    const c = cv.current!, body = host.current!.querySelector<HTMLElement>('.phone')!, still = reducedMotion(), off = document.createElement('canvas'), dot = document.createElement('canvas');
    dot.width = dot.height = 64; const s = dot.getContext('2d')!, g = s.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); s.fillStyle = g; s.fillRect(0, 0, 64, 64);
    let f: Fluid | null = null, raf = 0, prev = 0, acc = 0, tilt = 0, w = 0, h = 0;
    const draw = () => {
      if (!f) return;
      const q = 0.75, r = RADIUS * 2.15 * K * q, x = c.getContext('2d')!, o = off.getContext('2d', { willReadFrequently: false })!;
      c.width = off.width = Math.ceil(w * q); c.height = off.height = Math.ceil(h * q);
      for (let i = 0; i < f.n; i++) o.drawImage(dot, f.x[i] * K * q - r, f.y[i] * K * q - r, r * 2, r * 2);
      o.globalCompositeOperation = 'source-in'; const l = o.createLinearGradient(0, off.height * 0.45, 0, off.height); l.addColorStop(0, '#23e6ff'); l.addColorStop(0.3, '#00b7dd'); l.addColorStop(1, '#04577c'); o.fillStyle = l; o.fillRect(0, 0, off.width, off.height);
      x.drawImage(off, 0, 0);
    };
    const build = () => { if (!c.clientWidth || (c.clientWidth === w && c.clientHeight === h)) return; w = c.clientWidth; h = c.clientHeight; f = new Fluid(w / K, h / K, 0.42); for (let i = 0; i < (still ? 160 : 40); i++) f.step(STEP); draw(); };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.033, (t - prev) / 1000); prev = t; acc += dt;
      tilt += (tiltTo.current - tilt) * (1 - Math.exp(-dt * 4));
      body.style.transform = `rotate(${(tilt * 180) / Math.PI}deg)`;
      if (!f) return;
      f.gx = Math.sin(tilt) * G; f.gy = Math.cos(tilt) * G;
      let n = 0; while (acc > STEP && n++ < 4) { f.step(STEP); acc -= STEP; } if (n >= 4) acc = 0;
      draw();
    };
    build(); const ro = new ResizeObserver(build); ro.observe(c);
    const un = whileVisible(c, (v) => { cancelAnimationFrame(raf); if (v && !still) { prev = performance.now(); raf = requestAnimationFrame(loop); } });
    const set = host.current!.closest<HTMLElement>('.set') ?? host.current!;
    const move = (e: PointerEvent) => { const r = set.getBoundingClientRect(), v = clamp01((e.clientX - r.left) / r.width) - 0.5; tiltTo.current = v * 1.15; setDeg(Math.round((v * 1.15 * 180) / Math.PI)); };
    if (!still) set.addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(raf); un(); ro.disconnect(); set.removeEventListener('pointermove', move); };
  }, []);
  return (
    <div className="tank" ref={host}>
      <Phone><canvas ref={cv} role="img" aria-label="Simulated water that stays level while the phone tilts" /></Phone>
      <label className="tilt">Tilt the phone<input type="range" min={-33} max={33} value={deg} onChange={(e) => { setDeg(+e.target.value); tiltTo.current = (+e.target.value * Math.PI) / 180; }} aria-valuetext={`${deg} degrees`} /></label>
      <p className="note">{p.note}</p>
    </div>
  );
}
export const WaterDemo = () => <Demo tone="dark" className="water"><svg width="0" height="0" aria-hidden="true"><filter id="liquid" colorInterpolationFilters="sRGB"><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12" /></filter></svg><div className="pin"><Tank /></div></Demo>;
