import { useRef, useState } from 'react';
import { Lines } from '@/components/ui';
import { employer, range, work } from '@/content/work';
import { gsap, rise, ScrollTrigger, useMotion } from '@/lib/motion';

export function Experience() {
  const ref = useRef<HTMLElement>(null), [open, setOpen] = useState(work[0].id);
  useMotion(ref, (q) => {
    rise(q('.exp-head .line'), q('h2')[0]);
    gsap.fromTo(q('.spine i'), { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: q('.jobs')[0], start: 'top 65%', end: 'bottom 65%', scrub: true } });
  });
  return (
    <section id="experience" ref={ref} className="paper experience" data-tone="light">
      <div className="exp-head">
        <Lines>{['Product work', 'at Qloax']}</Lines>
        <div className="exp-term">
          <p className="big-date">Since <b>{employer.since}</b></p>
          <p>Current internship term: {employer.term.from} to {employer.term.to}.</p>
          <p className="quiet">This is team work. The lists below are only the parts I wrote, taken from my own commits.</p>
        </div>
      </div>
      <div className="jobs">
        <div className="spine" aria-hidden="true"><i /></div>
        {work.map((w) => {
          const on = open === w.id;
          return (
            <article key={w.id} className={on ? 'job on' : 'job'}>
              <p className="when">{range(w)}</p>
              <div>
                <h3><button type="button" aria-expanded={on} aria-controls={`job-${w.id}`} onClick={() => { setOpen(on ? '' : w.id); setTimeout(() => ScrollTrigger.refresh(), 650); }}>{w.name}<i aria-hidden="true" /></button></h3>
                <p className="what">{w.what}</p>
                <div id={`job-${w.id}`} className="fold" inert={!on}><div><ul>{w.mine.map((m) => <li key={m}>{m}</li>)}</ul><p className="stack">{w.stack.join(', ')}</p></div></div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
