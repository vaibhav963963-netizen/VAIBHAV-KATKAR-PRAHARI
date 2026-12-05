import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useLayoutEffect, type RefObject } from 'react';
import { reducedMotion } from './env';

if (typeof window !== 'undefined') { gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true }); }
export const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Scoped GSAP setup that cleans up after itself. Reduced motion skips it, so the CSS end state is what shows. */
export function useMotion(scope: RefObject<HTMLElement | null>, setup: (q: (s: string) => HTMLElement[], root: HTMLElement) => void | (() => void), deps: unknown[] = []) {
  useIso(() => {
    const el = scope.current;
    if (!el || reducedMotion()) return;
    const ctx = gsap.context(() => setup((s) => [...el.querySelectorAll<HTMLElement>(s)], el), el);
    return () => ctx.revert();
  }, deps);
}

/** The site's one entrance: type rises out of a slot, like a plate sliding up its rail. */
export function rise(lines: HTMLElement[], trigger: Element, start = 'top 80%') {
  gsap.fromTo(lines, { yPercent: 108 }, { yPercent: 0, duration: 1.15, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger, start } });
}

/** Progress of a pinned scene, 0 when it sticks and 1 when it lets go. Which element sticks depends on the layout, so it is looked up on every refresh. */
export function pinned(within: HTMLElement, onUpdate: (p: number) => void) {
  const host = within.closest<HTMLElement>('.demo') ?? within, area = host.querySelector<HTMLElement>('.set') ?? host;
  const stick = () => [...host.querySelectorAll<HTMLElement>('.pin, .skills-pin, .film, .phone-stage, .cinema, .fan')].find((e) => getComputedStyle(e).position === 'sticky') ?? host;
  /** Where the pinned part sits unstuck. A stuck element reports the window's top, so arriving mid-section (Back, a reload) would shift every step.
      Read from its parent and the sibling before it, which never stick, and without touching its style (that would move the scroll). */
  const start = () => {
    const s = stick(); if (s === host) return host.getBoundingClientRect().top + scrollY;
    const up = s.parentElement!, prev = s.previousElementSibling, cs = getComputedStyle(s), above = prev ? prev.getBoundingClientRect().bottom : up.getBoundingClientRect().top + parseFloat(getComputedStyle(up).paddingTop);
    return above + parseFloat(cs.marginTop) + scrollY;
  };
  return ScrollTrigger.create({ trigger: host, start, end: () => Math.max(start() + 1, area.getBoundingClientRect().bottom + scrollY - innerHeight), scrub: true, invalidateOnRefresh: true, onUpdate: (s) => onUpdate(s.progress), onRefresh: (s) => onUpdate(s.progress) });
}

export function whileVisible(el: Element, on: (v: boolean) => void, margin = '0px') {
  const io = new IntersectionObserver((e) => on(e[e.length - 1].isIntersecting), { rootMargin: margin });
  io.observe(el);
  return () => { io.disconnect(); on(false); };
}
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Smooth 0..1 ramp between a and b. */
export const ramp = (v: number, a: number, b: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export { gsap, ScrollTrigger };
