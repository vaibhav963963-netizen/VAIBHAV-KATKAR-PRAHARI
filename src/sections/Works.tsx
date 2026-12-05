import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Go, Lines } from '@/components/ui';
import { cases } from '@/content/cases';
import { projects } from '@/content/projects';
import { gsap, pinned, rise, useIso, useMotion } from '@/lib/motion';
import { scrollToY } from '@/lib/scroll';
import { moveSound } from '@/lib/sound';
import { useStage } from '@/lib/stageStore';

const N = projects.length, /** The circle and the hatch come before the first project, in shares of one project's scroll. */ FIRST = 0.6, root = () => document.documentElement;

/** He opens the deck and makes each project out of light. Without 3D or motion the same five are a plain page of pictures. */
export function Works() {
  const ref = useRef<HTMLElement>(null), nav = useNavigate(), { stage, phase } = useStage(), [chamber, setChamber] = useState(false), [at, setAt] = useState(-1);
  useIso(() => { setChamber(root().classList.contains('chamber')); }, [phase]);
  useMotion(ref, (q, el) => {
    if (chamber) { pinned(el, (p) => setAt(p <= 0 ? -1 : Math.min(N - 1, Math.floor(p * (N + FIRST) - FIRST)))); return; }
    rise(q('.works-head .line'), q('.works-head')[0], 'top 70%');
    q('.piece').forEach((p) => {
      gsap.from(p, { opacity: 0, y: 60, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 92%' } });
      gsap.fromTo(p.querySelector('img'), { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }, [chamber]);
  const was = useRef(-1);
  useEffect(() => { if (!chamber) return; stage?.show(at); const bar = ref.current!.querySelector<HTMLElement>('.works-list'), b = bar?.children[Math.max(0, at)] as HTMLElement | undefined; if (bar && b && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: b.offsetLeft - 20, behavior: 'smooth' });
    if (at >= 0 && at !== was.current) moveSound(); was.current = at; }, [at, stage, chamber]);

  const go = (i: number) => { const el = ref.current!; scrollToY(el.getBoundingClientRect().top + scrollY + ((i + FIRST + 0.5) / (N + FIRST)) * (el.offsetHeight - innerHeight)); };
  /** The thing comes closer until it fills the window, and the window is the case study. */
  const open = (slug: string) => (e: React.MouseEvent) => {
    if (!chamber || !stage?.running || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); if (root().classList.contains('entering')) return; root().classList.add('entering'); moveSound(); void stage.enter().then(() => { nav(`/work/${slug}`); requestAnimationFrame(() => root().classList.remove('entering')); });
  };
  const touch = { onPointerEnter: () => stage?.touch(true), onPointerLeave: () => stage?.touch(false), onFocus: () => stage?.touch(true), onBlur: () => stage?.touch(false) }, now = projects[Math.max(0, at)];
  return (
    <section id="work" ref={ref} className={`works${at >= 0 ? ' made' : ''}`} data-tone="dark" data-stage="works" style={{ '--n': N } as never}>
      <div className="works-pin skills-pin">
        <div className="works-shade" />
        {chamber && at >= 0 && <a className="works-hit" href={`/work/${now.slug}`} tabIndex={-1} aria-hidden="true" onClick={open(now.slug)} {...touch} />}
        <div className="works-in">
          <div className="works-head"><Lines>{['Selected work']}</Lines><p className="lead">Five projects. Open one for how it works, what I did, and what is unfinished.</p></div>
          <div className="works-grid">
            {projects.map((p, i) => {
              const c = cases[p.slug], k = `/media/covers/${c.cover.id}`;
              return (
                <article key={p.slug} id={`p-${p.slug}`} className={`piece piece-${c.cover.id}${i === at ? ' now' : ''}`}>
                  <Go to={`/work/${p.slug}`} shared={(e) => e.querySelector('.frame-in')} onClick={open(p.slug)} {...touch}>
                    {!chamber && <div className="frame-in"><img src={`${k}.webp`} srcSet={`${k}-sm.webp ${Math.round(c.cover.w * 0.45)}w, ${k}.webp ${c.cover.w}w`} sizes="(max-width: 900px) 92vw, 60vw" width={c.cover.w} height={c.cover.h} alt={c.cover.alt} loading="lazy" decoding="async" /></div>}
                    <h3 className="display">{p.name}</h3>
                    <p className="piece-line">{c.teaser}</p>
                    <p className="piece-meta"><span>{c.tech}</span><span>{p.status}</span></p>
                    <span className="piece-go">View case study<svg className="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8M6.5 2.5L10 6 6.5 9.5" /></svg></span>
                  </Go>
                </article>
              );
            })}
          </div>
          {chamber && <div className="works-list" role="group" aria-label="Choose a project">{projects.map((p, i) => <button key={p.slug} type="button" aria-current={i === at ? 'true' : undefined} onClick={() => go(i)}>{p.name}</button>)}</div>}
        </div>
      </div>
    </section>
  );
}
