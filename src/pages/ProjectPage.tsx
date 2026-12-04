import { useRef, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { Diagram } from '@/components/Diagram';
import { Gallery } from '@/components/Gallery';
import { Go, Lines, Out } from '@/components/ui';
import { cases } from '@/content/cases';
import { projectBySlug, projects } from '@/content/projects';
import { gsap, rise, useMotion } from '@/lib/motion';
import { JyotishDemo } from '@/sections/projects/Jyotish';
import { Looks, StudioDemo } from '@/sections/projects/Studio';
import { VaiDemo } from '@/sections/projects/Vai';
import { WatchDemo } from '@/sections/projects/Watch';
import { WaterDemo } from '@/sections/projects/Water';
import { NotFound } from './NotFound';

const demos: Record<string, () => ReactNode> = { 'ai-shorts-studio': StudioDemo, 'vai-4': VaiDemo, watchtogether: WatchDemo, 'kalyansevak-jyotish': JyotishDemo, waterpaper: WaterDemo };
const tag = (s: string) => `tag tag-${s.split(' ')[0].toLowerCase()}`;

export function ProjectPage() {
  const { slug = '' } = useParams(), p = projectBySlug(slug), c = cases[slug], ref = useRef<HTMLElement>(null);
  useMotion(ref, (q) => {
    const head = q('.case-head .line'); if (head.length) rise(head, q('.case-head')[0], 'top 98%');
    q('[data-in]').forEach((n) => gsap.from(n, { opacity: 0, y: 26, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: n, start: 'top 90%' } }));
    const pipe = q('.pipe li'); if (pipe.length) gsap.from(pipe, { opacity: 0, x: -18, duration: 0.6, ease: 'power2.out', stagger: 0.09, scrollTrigger: { trigger: q('.pipe')[0], start: 'top 78%' } });
  }, [slug]);
  if (!p || !c) return <NotFound />;
  const i = projects.indexOf(p), next = projects[(i + 1) % projects.length], prev = projects[(i - 1 + projects.length) % projects.length], Show = demos[slug], k = `/media/covers/${c.cover.id}`;
  return (
    <main id="main" ref={ref} key={slug} className={`case case-${c.cover.id}`}>
      <div className="case-top" data-tone="dark">
        <div className="case-cover"><img src={`${k}.webp`} srcSet={`${k}-sm.webp ${Math.round(c.cover.w * 0.45)}w, ${k}.webp ${c.cover.w}w`} sizes="100vw" width={c.cover.w} height={c.cover.h} alt={c.cover.alt} fetchPriority="high" /></div>
        <div className="case-head"><Lines as="h1">{[p.name]}</Lines><p className="lead">{p.line}</p></div>
        <dl className="case-meta"><div><dt>Category</dt><dd>{c.category}</dd></div><div><dt>Type</dt><dd>{p.kind}</dd></div><div><dt>Status</dt><dd>{p.status}</dd></div>{p.links.length > 0 && <div><dt>Links</dt><dd>{p.links.map((l) => <Out key={l.url} href={l.url}>{l.label}</Out>)}</dd></div>}</dl>
      </div>
      <div className="paper case-body" data-tone="light">
        <section className="col"><h2>What it does</h2><div><p className="lede" data-in>{c.overview}</p></div></section>
        <section className="col"><h2>Why it exists</h2><div><p data-in>{c.objective}</p></div></section>
        <section className="col"><h2>What I did</h2><div><p data-in>{c.mine}</p></div></section>
      </div>
      <Show />
      <div className="paper case-body" data-tone="light">
        <section className="col"><h2>Features and their state</h2><ul className="features">{c.features.map(([t, s, n]) => <li key={t} data-in><div><b>{t}</b>{n && <span>{n}</span>}</div><i className={tag(s)}>{s}</i></li>)}</ul></section>
        {c.pipeline && <section className="wide"><h2>From topic to film</h2><ol className="pipe">{c.pipeline.map(([t, d, s]) => <li key={t}><b>{t}</b><p>{d}</p><i className={tag(s)}>{s}</i></li>)}</ol></section>}
        <section className="wide"><h2>Architecture</h2>{p.diagrams.map((d) => <Diagram key={d.caption} d={d} name={p.name} />)}</section>
        <section className="col"><h2>Built with</h2><ul className="stacklist">{p.stack.map((t) => <li key={t}>{t}</li>)}</ul></section>
        {slug === 'ai-shorts-studio' && <Looks />}
        {p.gallery.length > 0 && <section className="wide"><h2>Screens</h2>{p.note && <p className="note">{p.note}</p>}<Gallery shots={p.gallery} /></section>}
        <section className="wide"><h2>What was hard</h2><div className="hard">{c.challenges.map((h) => <article key={h.t} data-in><h3>{h.t}</h3><p>{h.was}</p><p><b>What I did.</b> {h.did}</p></article>)}</div></section>
        <section className="col"><h2>Where it goes next</h2><ul className="nextlist">{c.next.map((n) => <li key={n}>{n}</li>)}</ul></section>
      </div>
      <nav className="case-nav" data-tone="dark" aria-label="Case studies">
        <Go className="case-next" to={`/work/${next.slug}`} shared={(e) => e.querySelector('.mini')}><span className="mini"><img src={`/media/covers/${cases[next.slug].cover.id}-sm.webp`} alt="" width={cases[next.slug].cover.w} height={cases[next.slug].cover.h} loading="lazy" /></span><span>Next project</span><b className="display">{next.name}</b></Go>
        <p><Go className="link" to={`/work/${prev.slug}`}>Previous: {prev.name}</Go><Go className="link" to="/#work">Back to all work</Go><Go className="link" to="/">Home</Go></p>
      </nav>
    </main>
  );
}
