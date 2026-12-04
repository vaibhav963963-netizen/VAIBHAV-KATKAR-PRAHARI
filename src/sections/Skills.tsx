import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { groups } from '@/content/skills';
import { reducedMotion } from '@/lib/env';
import { scrollToY } from '@/lib/scroll';
import { moveSound } from '@/lib/sound';
import { pinned, useMotion } from '@/lib/motion';
import { useStage } from '@/lib/stageStore';

const N = groups.length;

/** One part of the machine per technology group. Scrolling or choosing a name and he shows it. The camera stays where it is. */
export function Skills() {
  const ref = useRef<HTMLElement>(null), [at, setAt] = useState(0), { stage, phase } = useStage();
  useMotion(ref, (_, el) => { pinned(el, (p) => setAt(Math.min(N, Math.floor(p * (N + 0.6) + 0.35)))); });
  const was = useRef(0);
  useEffect(() => { stage?.setPose(at ? groups[at - 1].id : 'home'); if (at && at !== was.current) moveSound(); was.current = at; }, [at, stage]);
  useEffect(() => { // small screens: the tabs are a strip, keep the current one in view
    const bar = ref.current!.querySelector<HTMLElement>('.skills-tabs')!, b = bar.children[Math.max(0, at - 1)] as HTMLElement;
    if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: b.offsetLeft - 20, behavior: reducedMotion() ? 'instant' : 'smooth' });
  }, [at]);

  const go = (i: number) => {
    if (reducedMotion()) { setAt(i + 1); return; }
    const el = ref.current!, top = el.getBoundingClientRect().top + scrollY;
    scrollToY(top + ((i + 1.12) / (N + 0.6)) * (el.offsetHeight - innerHeight));
  };
  const g = at ? groups[at - 1] : null;
  return (
    <section id="skills" ref={ref} className="skills" data-stage="skills" data-tone="dark" style={{ '--n': N } as never}>
      <div className="skills-pin">
        <div className="skills-shade" />
        <div className="skills-in">
          <h2 className="display small">What I build with</h2>
          <div className="skills-tabs" role="tablist" aria-label="Technology groups" aria-orientation="vertical" onKeyDown={(e) => { const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (d) { e.preventDefault(); const i = (Math.max(0, at - 1) + d + N) % N; go(i); (e.currentTarget.children[i] as HTMLElement).focus({ preventScroll: true }); } }}>
            {groups.map((x, i) => <button key={x.id} id={`tab-${x.id}`} type="button" role="tab" aria-selected={at === i + 1} aria-controls="skill-panel" tabIndex={at === i + 1 || (!at && !i) ? 0 : -1} onClick={() => go(i)}>{x.name}</button>)}
          </div>
          <div id="skill-panel" className="skills-panel" role="tabpanel" aria-labelledby={g ? `tab-${g.id}` : undefined} aria-live="polite">
            {g ? (
              <div key={g.id} className="swap">
                <p className="skills-line">{g.line}</p>
                <dl>{g.tech.map(([t, u]) => <div key={t}><dt>{t}</dt><dd>{u}</dd></div>)}</dl>
                <p className="skills-used">Used in {g.used.map(([l, h], i) => <span key={h}>{i > 0 && (i === g.used.length - 1 ? ' and ' : ', ')}<Link to={h}>{l}</Link></span>)}</p>
              </div>
            ) : <p className="skills-line swap">Five groups, each with the work that used it. Nothing is listed that I cannot explain.</p>}
          </div>
        </div>
        {g && phase !== 'off' && <p className="skills-part swap" key={g.part} aria-hidden="true">{g.part}</p>}
      </div>
      {/* Without scripts or motion, everything is simply on the page. */}
      <div className="skills-all">{groups.map((x) => <div key={x.id}><h3>{x.name}</h3><p>{x.tech.map((t) => t[0]).join(', ')}</p></div>)}</div>
    </section>
  );
}
