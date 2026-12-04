import { useRef } from 'react';
import { Go, Lines } from '@/components/ui';
import { cases } from '@/content/cases';
import { projects } from '@/content/projects';
import { gsap, rise, useMotion } from '@/lib/motion';

/** The index: one picture and a few words each. Everything else lives in the case studies. */
export function Works() {
  const ref = useRef<HTMLElement>(null);
  useMotion(ref, (q) => {
    rise(q('.works-head .line'), q('.works-head')[0], 'top 70%');
    q('.piece').forEach((p) => {
      gsap.from(p, { opacity: 0, y: 60, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 92%' } });
      gsap.fromTo(p.querySelector('img'), { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });
  return (
    <section id="work" ref={ref} className="works" data-tone="dark">
      <div className="works-head"><Lines>{['Selected work']}</Lines><p className="lead">Five projects. Open one for how it works, what I did, and what is unfinished.</p></div>
      <div className="works-grid">
        {projects.map((p) => {
          const c = cases[p.slug], k = `/media/covers/${c.cover.id}`;
          return (
            <article key={p.slug} id={`p-${p.slug}`} className={`piece piece-${c.cover.id}`}>
              <Go to={`/work/${p.slug}`} shared={(e) => e.querySelector('.frame-in')}>
                <div className="frame-in"><img src={`${k}.webp`} srcSet={`${k}-sm.webp ${Math.round(c.cover.w * 0.45)}w, ${k}.webp ${c.cover.w}w`} sizes="(max-width: 900px) 92vw, 60vw" width={c.cover.w} height={c.cover.h} alt={c.cover.alt} loading="lazy" decoding="async" /></div>
                <h3 className="display">{p.name}</h3>
                <p className="piece-line">{c.teaser}</p>
                <p className="piece-meta"><span>{c.tech}</span><span>{p.status}</span></p>
                <span className="piece-go">View case study<svg className="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8M6.5 2.5L10 6 6.5 9.5" /></svg></span>
              </Go>
            </article>
          );
        })}
      </div>
    </section>
  );
}
