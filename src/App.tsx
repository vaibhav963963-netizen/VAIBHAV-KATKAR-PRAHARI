import { useEffect, useLayoutEffect as layout, useRef } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { Nav } from '@/components/Nav';
import { PilotHud } from '@/components/Pilot';
import { StageHost } from '@/components/StageHost';
import { ScrollTrigger } from '@/lib/motion';
import { scrollToY, smoothScroll } from '@/lib/scroll';
import { metaFor } from '@/meta';
import { Home } from '@/pages/Home';
import { NotFound } from '@/pages/NotFound';
import { ProjectPage } from '@/pages/ProjectPage';

const useLayoutEffect = typeof window === 'undefined' ? useEffect : layout;
const seen = new Map<string, number>(); // where the reader was on each history entry
function Scroll() {
  const { pathname, hash, key } = useLocation(), type = useNavigationType(), first = useRef(true), last = useRef('');
  useEffect(() => { document.title = metaFor(pathname).title; }, [pathname]);
  // a layout effect, so it lets go of the old entry before the new page moves the scroll
  useLayoutEffect(() => { history.scrollRestoration = 'manual'; const save = () => seen.set(key, scrollY); addEventListener('scroll', save, { passive: true }); return () => removeEventListener('scroll', save); }, [key]);
  useLayoutEffect(() => {
    const id = hash.slice(1), back = type === 'POP' && !first.current ? seen.get(key) : undefined; let saved: number | undefined;
    if (first.current) { try { const s = JSON.parse(sessionStorage.getItem('at') ?? 'null'); if (s && s.p === location.href) saved = s.y; } catch { /* none */ } first.current = false; }
    const go = (smooth: boolean) => { const el = id && document.getElementById(id), y = back ?? saved; scrollToY(y ?? (el ? el.getBoundingClientRect().top + scrollY : 0), smooth); };
    const near = !!id && back === undefined && last.current === pathname; last.current = pathname; ScrollTrigger.refresh(); go(near);
    const t = setTimeout(() => { if (!near && (id || back !== undefined)) go(false); }, 320); // once more after images and fonts settle
    return () => clearTimeout(t);
  }, [pathname, hash, key, type]);
  useEffect(() => { const keep = () => { try { sessionStorage.setItem('at', JSON.stringify({ p: location.href, y: scrollY })); } catch { /* none */ } }; addEventListener('pagehide', keep); return () => removeEventListener('pagehide', keep); }, []);
  return null;
}
export function App() {
  const { pathname } = useLocation();
  useEffect(smoothScroll, []);
  return (
    <>
      <a className="skiplink" href="#main">Skip to content</a>
      <StageHost active={pathname === '/'} />
      <Nav />
      <Routes><Route path="/" element={<Home />} /><Route path="/work/:slug" element={<ProjectPage />} /><Route path="*" element={<NotFound />} /></Routes>
      <Scroll />
      <PilotHud />
    </>
  );
}
