import { useEffect, useRef, useState } from 'react';
import { about } from '@/content/profile';
import { reducedMotion } from '@/lib/env';
import { clamp01, ScrollTrigger, useIso } from '@/lib/motion';
import { moveSound } from '@/lib/sound';
import { useStage } from '@/lib/stageStore';

const N = about.rows.length, /** Screens scrolled when the particles have become words. Same number in stage.ts. */ WORDS = 1.45;

/** He walks aside, opens his hand, and particles pour out of his palm into a person. The person then comes apart into this profile.
    All of it is tied to the scroll position, in both directions. */
export function About() {
  const ref = useRef<HTMLElement>(null), words = useRef<HTMLDivElement>(null), { stage, phase } = useStage(), [on, setOn] = useState(false), [at, setAt] = useState(0), [told, setTold] = useState(false), [past, setPast] = useState(false);
  useIso(() => {
    const el = ref.current!, $ = (c: string) => document.querySelector<HTMLElement>(c), hero = $('.hero-copy'), extra = $('.director'), heroDark = $('.hero-shade'), skills = $('.skills'), skillsDark = $('.skills-shade'), rootEl = document.documentElement;
    const read = () => {
      const vh = innerHeight, y = -el.getBoundingClientRect().top / vh, len = Math.max(0.1, el.offsetHeight / vh - 1);
      setOn(y > -0.6 && y < len + 0.42); setPast(y > WORDS - 0.1); setAt(Math.min(N - 1, Math.max(0, Math.floor(((y - WORDS) / (len - WORDS)) * N)))); stage?.identify(y, len, words.current);
      rootEl.classList.toggle('left-dark', y < -0.72 || (y > len + 0.3 && y < len + 1 + skills!.offsetHeight / vh));
      if (reducedMotion()) return; words.current!.style.opacity = y > len ? (1 - clamp01((y - len) / 0.24)).toFixed(3) : ''; skillsDark!.style.opacity = clamp01((y - len - 0.5) / 0.4).toFixed(3); heroDark!.style.opacity = clamp01(1 - (y + 0.94) / 0.5).toFixed(3);
      if (hero) { const f = 1 - clamp01((y + 0.94) / 0.4); hero.style.opacity = f > 0.995 ? '' : f.toFixed(3); hero.style.visibility = f < 0.01 ? 'hidden' : ''; if (extra) { extra.style.opacity = hero.style.opacity; extra.style.visibility = hero.style.visibility; } } // he walks through where the name was
    };
    const t = ScrollTrigger.create({ trigger: document.body, start: 0, end: 'max', onUpdate: read, onRefresh: read }); read(); return () => t.kill();
  }, [stage]);
  useEffect(() => { if (!stage) return; stage.onProfile = setTold; return () => { stage.onProfile = () => {}; }; }, [stage]);
  useEffect(() => { document.documentElement.classList.toggle('identify', on); if (on && stage) moveSound(); return () => document.documentElement.classList.remove('identify'); }, [on, stage]);
  const show = stage && phase !== 'off' ? told : past; // without 3D the words simply come
  return (
    <section ref={ref} className={`about${show ? ' told' : ''}`} data-stage="about" data-tone="dark" aria-label="About me">
      <span id="about" className="about-mark" />
      <div className="about-pin">
        <div className="about-in" ref={words}>
          <h2 className="display">{about.title}</h2>
          <dl>{about.rows.map(([k, v], i) => <div key={k} className={i === at ? 'now' : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </div>
    </section>
  );
}
