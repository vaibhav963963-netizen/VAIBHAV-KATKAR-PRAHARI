import { useRef } from 'react';
import type { Diagram as D, DiagramNode } from '@/content/projects';
import { gsap, useMotion } from '@/lib/motion';

const W = 148, H = 62;
function route(a: DiagramNode, b: DiagramNode, bend?: 'down' | 'up') {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (bend) {
    const s = Math.sign(dx), v = Math.sign(dy), mid = (a.x + b.x) / 2;
    return bend === 'down' ? { d: `M${a.x} ${a.y + (v * H) / 2}V${b.y}H${b.x - s * (W / 2 + 9)}`, lx: mid - 20, ly: b.y - 10 } : { d: `M${a.x + (s * W) / 2} ${a.y}H${b.x}V${b.y - v * (H / 2 + 9)}`, lx: mid + 20, ly: a.y - 10 };
  }
  if (Math.abs(dy) < 4) { const s = Math.sign(dx); return { d: `M${a.x + (s * W) / 2} ${a.y}H${b.x - s * (W / 2 + 9)}`, lx: (a.x + b.x) / 2, ly: a.y - 10 }; }
  if (Math.abs(dx) < 4) { const s = Math.sign(dy); return { d: `M${a.x} ${a.y + (s * H) / 2}V${b.y - s * (H / 2 + 9)}`, lx: a.x + 14, ly: (a.y + b.y) / 2 + 2, start: true }; }
  const s = Math.sign(dx), m = (a.x + (s * W) / 2 + b.x - (s * W) / 2) / 2;
  return { d: `M${a.x + (s * W) / 2} ${a.y}H${m}V${b.y}H${b.x - s * (W / 2 + 9)}`, lx: m + s * 8, ly: (a.y + b.y) / 2 + 4, start: s > 0, end: s < 0 };
}
/** Architecture drawing. The route draws itself once, in the order data travels. */
export function Diagram({ d, name }: { d: D; name: string }) {
  const ref = useRef<HTMLElement>(null), by = Object.fromEntries(d.nodes.map((n) => [n.id, n]));
  useMotion(ref, (q, el) => {
    gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 72%' } })
      .from(q('.node'), { opacity: 0, y: 10, duration: 0.5, ease: 'power2.out', stagger: 0.08 }, 0)
      .fromTo(q('.wire'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut', stagger: 0.1 }, 0.25).from(q('.wl, .head'), { opacity: 0, duration: 0.4 }, '-=.2');
  });
  return (
    <figure ref={ref} className="diagram">
      <div className="diagram-x" tabIndex={0} role="group" aria-label={`Architecture of ${name}`}>
        <svg viewBox={`0 0 ${d.w} ${d.h}`} role="img" aria-label={d.edges.map(([a, b, l]) => `${by[a].label} to ${by[b].label}${l ? ` (${l})` : ''}`).join('. ')}>
          <defs><marker id="ah" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0l8 4-8 4z" /></marker></defs>
          {d.edges.map(([a, b, l, bend]) => { const r: { d: string; lx: number; ly: number; start?: boolean; end?: boolean } = route(by[a], by[b], bend); return <g key={a + b}><path className="wire" pathLength={1} d={r.d} /><path className="head" d={r.d} markerEnd="url(#ah)" />{l && <text className="wl" x={r.lx} y={r.ly} textAnchor={r.start ? 'start' : r.end ? 'end' : 'middle'}>{l}</text>}</g>; })}
          {d.nodes.map((n) => <g key={n.id} transform={`translate(${n.x} ${n.y})`}><g className={`node${n.hot ? ' hot' : ''}${n.dashed ? ' dashed' : ''}`}><rect x={-W / 2} y={-H / 2} width={W} height={H} rx="3" /><text y={n.sub ? -3 : 6}>{n.label}</text>{n.sub && <text className="sub" y={17}>{n.sub}</text>}</g></g>)}
        </svg>
      </div>
      <figcaption>{d.caption}</figcaption>
    </figure>
  );
}
