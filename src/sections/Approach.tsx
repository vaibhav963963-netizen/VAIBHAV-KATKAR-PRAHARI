import { useRef } from 'react';
import { Lines } from '@/components/ui';
import { steps } from '@/content/approach';
import { gsap, rise, useMotion } from '@/lib/motion';

export function Approach() {
  const ref = useRef<HTMLElement>(null);
  useMotion(ref, (q) => {
    rise(q('.ap-head .line'), q('h2')[0]);
    q('.step').forEach((s) => gsap.from(s.querySelectorAll('.evidence li'), { opacity: 0, y: 14, duration: 0.6, ease: 'power2.out', stagger: 0.09, scrollTrigger: { trigger: s, start: 'top 70%' } }));
  });
  return (
    <section id="approach" ref={ref} className="paper approach" data-tone="light">
      <div className="ap-head"><Lines>{['How I work,', 'with evidence']}</Lines><p>Five habits. Next to each one is something real from a repository.</p></div>
      <div className="steps">{steps.map((s) => (
        <article key={s.title} className="step">
          <div><h3>{s.title}</h3><p>{s.body}</p></div>
          <figure className={`evidence ${s.kind}`}><ul>{s.lines.map((l) => <li key={l} className={/^(fail\s\s)/.test(l) ? 'bad' : ''}>{l}</li>)}</ul><figcaption>{s.source}</figcaption></figure>
        </article>
      ))}</div>
    </section>
  );
}
