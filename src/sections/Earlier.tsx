import { useRef } from 'react';
import { Out } from '@/components/ui';
import { earlier } from '@/content/projects';
import { gsap, useMotion } from '@/lib/motion';

export function Earlier() {
  const ref = useRef<HTMLElement>(null);
  useMotion(ref, (q) => { q('.earlier li').forEach((l) => gsap.from(l, { opacity: 0, y: 26, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: l, start: 'top 88%' } })); });
  return (
    <section id="earlier" ref={ref} className="earlier" data-tone="dark">
      <p className="kicker" aria-hidden="true">Earlier <i>//</i> Before Qloax</p>
      <h2 className="display small">Earlier work</h2>
      <ul>{earlier.map((e) => <li key={e.name}><h3>{e.name}</h3><p>{e.what}<span>{e.stack}</span></p><p className="go">{e.links.map((l) => <Out key={l.url} href={l.url}>{l.label}</Out>)}</p></li>)}</ul>
    </section>
  );
}
