import { useRef, type ReactNode } from 'react';
import { gsap, ScrollTrigger, useMotion } from '@/lib/motion';

/** Earlier, Experience and Approach as cards on the frosted glass. Each one holds when its end reaches the bottom of the window,
    the next slides up over it, and the one underneath sinks back and fades away. */
export function Rest({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useMotion(ref, (_, el) => {
    if (!document.documentElement.classList.contains('chamber')) return;
    const cards = [...el.querySelectorAll<HTMLElement>(':scope > section')];
    const fit = () => cards.forEach((c) => { c.style.top = `${Math.min(0, innerHeight - c.offsetHeight)}px`; }); // tall cards stick by their end, so all of them is read first
    fit(); let raf = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { fit(); ScrollTrigger.refresh(); }); }); cards.forEach((c) => ro.observe(c)); addEventListener('resize', fit);
    cards.slice(1).forEach((next, i) => gsap.fromTo(cards[i], { scale: 1, autoAlpha: 1 }, { scale: 0.93, autoAlpha: 0, /* hidden once gone, so nothing under the next card can be reached */ ease: 'none', transformOrigin: '50% 100%', immediateRender: false, scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 12%', scrub: true } }));
    return () => { ro.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', fit); cards.forEach((c) => { c.style.top = ''; }); };
  });
  return <div ref={ref} className="rest" data-stage="rest"><div className="rest-glass" aria-hidden="true" />{children}</div>;
}
