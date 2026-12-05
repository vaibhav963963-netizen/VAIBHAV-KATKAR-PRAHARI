import { ScrollTrigger } from '@/lib/motion';
import { useEffect, useRef } from 'react';
import { hasWebGL, reducedMotion } from '@/lib/env';
import { scrollToY } from '@/lib/scroll';
import { beamSound, cueSound, setSound, stopLanding } from '@/lib/sound';
import { getStage, setStage, useStage } from '@/lib/stageStore';

const root = () => document.documentElement, SEEN = 'landing-seen';
const remember = () => { try { sessionStorage.setItem(SEEN, '1'); } /* once per visit: a new visit lands again */ catch { /* private mode */ } };
/** index.html adds `will-intro` before first paint on a first visit. `acting` hides the hero copy while he lands. */
const reveal = () => { root().classList.remove('will-intro', 'acting'); root().classList.add('ready'); };

/** Plays the landing on request. */
export function replayLanding() {
  const s = getStage().stage; if (!s) return;
  scrollToY(0, false); root().classList.remove('ready'); root().classList.add('acting'); setStage({ phase: 'intro' }); s.land();
}
const enter = async (sound: boolean) => {
  if (getStage().phase !== 'ask') return;
  if (sound) { const ok = await Promise.race([setSound(true), new Promise<boolean>((r) => setTimeout(() => r(false), 2500))]); setStage({ sound: ok }); }
  if (getStage().phase === 'ask') { setStage({ phase: 'intro' }); root().classList.add('acting'); root().classList.remove('will-intro'); getStage().stage?.land(); }
};

/** The picture of the deck, and the one canvas over it. It only draws while a section that shows it is on screen. */
export function StageHost({ active }: { active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), shell = useRef<HTMLDivElement>(null), { phase, progress, stage } = useStage();

  useEffect(() => {
    if (!active || getStage().stage || getStage().phase === 'off') return;
    const c = canvas.current!; let made: { dispose(): void } | null = null;
    const off = () => { reveal(); setStage({ phase: 'off', stage: null }); root().classList.add('no-3d'); root().classList.remove('chamber'); requestAnimationFrame(() => ScrollTrigger.refresh()); };
    if (!hasWebGL()) { off(); return; }
    const reduced = reducedMotion(), late = setTimeout(reveal, 14000); // a slow network must never hold the text back
    c.addEventListener('stage-lost', off);
    (async () => {
      try {
        const { Stage } = await import('@/stage/stage');
        const s = new Stage(c, shell.current!, { reduced, onProgress: (f) => setStage({ progress: f }), onCue: (q) => { cueSound(q); if (q === 'step') { reveal(); remember(); } }, onEnd: () => setStage({ phase: 'live' }), onBeam: beamSound });
        made = s; await s.load(); clearTimeout(late);
        const first = root().classList.contains('will-intro') && scrollY < 40;
        setStage({ stage: s, phase: first ? 'ask' : 'live' }); root().classList.add('stage-on');
        if (import.meta.env.DEV) Object.assign(window, { __stage: s });
        if (!first) reveal();
      } catch (e) { console.warn('3D scene unavailable, using a still.', e); made?.dispose(); off(); }
    })();
    return () => clearTimeout(late);
  }, [active]);
  useEffect(() => () => { getStage().stage?.dispose(); setStage({ stage: null, phase: 'wait' }); }, []);

  useEffect(() => { // run only while a section that shows him is on screen
    if (!stage) return;
    if (!active) { stage.pause(); return; }
    const els = [...document.querySelectorAll<HTMLElement>('[data-stage]')].filter((e) => e.dataset.stage !== 'works' || root().classList.contains('chamber')), on = new Set<Element>(), reduced = reducedMotion();
    const sync = () => {
      const v = on.size > 0 && !document.hidden; root().classList.toggle('stage-idle', !on.size);
      const top = els.filter((e) => on.has(e)).pop()?.dataset.stage; if (top === 'home') stage.setPose('home'); // no wave anywhere: at the top and at the end he stands at ease
      if (!v) stage.pause(); else if (reduced) stage.frame(0.001); else stage.start();
    };
    const io = new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting) on.add(e.target); else on.delete(e.target); } sync(); });
    els.forEach((e) => io.observe(e)); document.addEventListener('visibilitychange', sync);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', sync); stage.pause(); };
  }, [stage, active]);

  const skip = () => { getStage().stage?.skip(); stopLanding(); reveal(); remember(); if (['intro', 'ask'].includes(getStage().phase)) setStage({ phase: 'live' }); };
  useEffect(() => { if (phase !== 'ask') return; const t = setTimeout(() => void enter(false), 7000); return () => clearTimeout(t); }, [phase]); // nobody has to press anything
  useEffect(() => { // anyone who starts scrolling wants to read, so let them
    if (phase !== 'intro' && phase !== 'ask') return;
    const key = (e: KeyboardEvent) => ['Escape', 'ArrowDown', 'PageDown', 'End', ' '].includes(e.key) && !(e.target as HTMLElement).closest('button, a') && skip(), opt = { passive: true } as const; let y0 = 0;
    const start = (e: TouchEvent) => { y0 = e.touches[0].clientY; }, move = (e: TouchEvent) => { if (Math.abs(e.touches[0].clientY - y0) > 24) skip(); }, wheel = (e: WheelEvent) => { if (Math.abs(e.deltaY) > 8) skip(); };
    addEventListener('wheel', wheel, opt); addEventListener('touchstart', start, opt); addEventListener('touchmove', move, opt); addEventListener('keydown', key);
    return () => { removeEventListener('wheel', wheel); removeEventListener('touchstart', start); removeEventListener('touchmove', move); removeEventListener('keydown', key); };
  }, [phase]);
  return (
    <>
      <div className={`stage${active ? '' : ' away'}`} aria-hidden="true">
        <div className="stage-shell" ref={shell}>
          <picture><source media="(max-aspect-ratio: 86/100)" srcSet="/media/deck-tall-900.webp 900w, /media/deck-tall-1500.webp 1500w" sizes="133vw" /><img src="/media/deck-wide-1600.webp" srcSet="/media/deck-wide-1600.webp 1600w, /media/deck-wide-2560.webp 2560w, /media/deck-wide-3840.webp 3840w" sizes="max(100vw, 234vh)" alt="" fetchPriority="high" decoding="async" /></picture>
          {phase === 'off' && <picture><source media="(max-aspect-ratio: 86/100)" srcSet="/media/prahari-tall.webp" /><img src="/media/prahari-wide.webp" alt="" /></picture>}
          <i className="left-shade" /><i className="about-shade" />
          <canvas ref={canvas} />
        </div>
      </div>
      {active && (
        <div className="opening">
          <div className={`opening-cover${phase === 'wait' || phase === 'ask' ? '' : ' lift'}`}>
            <p>Vaibhav Katkar</p>
            {phase === 'ask' ? <div className="opening-ways"><button type="button" className="btn" onClick={() => void enter(true)}>Enter with sound</button><button type="button" className="link" onClick={() => void enter(false)}>Enter without sound</button></div> : <i style={{ transform: `scaleX(${progress})` }} />}
          </div>
          <button type="button" className="skip" onClick={skip}>Skip intro</button>
        </div>
      )}
    </>
  );
}
