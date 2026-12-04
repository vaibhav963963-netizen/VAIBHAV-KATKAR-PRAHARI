import Lenis from 'lenis';
import { reducedMotion } from './env';
import { gsap, ScrollTrigger } from './motion';

let lenis: Lenis | null = null;
/** Wheel scrolling eases between notches instead of jumping. Touch, keyboard and reduced motion keep the browser's own scrolling. */
export function smoothScroll() {
  if (reducedMotion()) return () => {};
  const l = (lenis = new Lenis({ lerp: 0.13, wheelMultiplier: 1, smoothWheel: true, autoRaf: false })), tick = (t: number) => l.raf(t * 1000);
  l.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
  return () => { gsap.ticker.remove(tick); l.destroy(); lenis = null; };
}
export function scrollToY(y: number, smooth = true) { if (lenis) lenis.scrollTo(y, { immediate: !smooth, duration: 1.1, force: true }); else scrollTo({ top: y, behavior: smooth && !reducedMotion() ? 'smooth' : 'instant' }); }
export const holdScroll = (v: boolean) => { if (v) lenis?.stop(); else lenis?.start(); };
