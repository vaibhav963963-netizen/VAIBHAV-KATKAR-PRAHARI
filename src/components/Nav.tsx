import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { profile } from '@/content/profile';
import { holdScroll, scrollToY } from '@/lib/scroll';

const items = [['About', 'about'], ['Skills', 'skills'], ['Work', 'work'], ['Experience', 'experience'], ['Contact', 'contact']] as const;

export function Nav() {
  const { pathname } = useLocation(), [open, setOpen] = useState(false), [now, setNow] = useState(''), [tone, setTone] = useState<'dark' | 'light'>('dark'), [away, setAway] = useState(false);
  const menu = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);

  useEffect(() => { // current section, bar colour, hide on the way down
    let last = scrollY, raf = 0;
    const read = () => {
      raf = 0;
      const y = scrollY, probe = innerHeight * 0.42;
      setAway(y > last + 4 && y > 300 ? true : y < last - 4 || y < 300 ? false : (v) => v); last = y;
      let id = '';
      for (const [, s] of items) { const el = document.getElementById(s); if (el && el.getBoundingClientRect().top <= probe) id = s; }
      setNow(id);
      const under = document.elementsFromPoint(innerWidth / 2, 34).map((e) => e.closest<HTMLElement>('[data-tone]')).find(Boolean);
      setTone(under?.closest('.rest') && document.documentElement.classList.contains('chamber') ? 'dark' /* on the frosted glass over the scene */ : (under?.dataset.tone as 'dark' | 'light') ?? 'dark');
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    read(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', on); removeEventListener('resize', on); };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden'; holdScroll(true);
    const f = menu.current!.querySelectorAll<HTMLElement>('a'); f[0].focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); }
      if (e.key === 'Tab') { const all = [btn.current!, ...f], i = all.indexOf(document.activeElement as never), n = e.shiftKey ? i - 1 : i + 1; e.preventDefault(); all[(n + all.length) % all.length].focus(); }
    };
    addEventListener('keydown', key);
    return () => { document.body.style.overflow = ''; holdScroll(false); removeEventListener('keydown', key); };
  }, [open]);
  useEffect(() => setOpen(false), [pathname]);

  const links = (close?: () => void) => items.map(([l, id]) => <Link key={id} to={`/#${id}`} onClick={close} aria-current={now === id ? 'location' : undefined}>{l}</Link>);
  return (
    <header className={`bar ${tone}${away && !open ? ' away' : ''}${open ? ' open' : ''}`}>
      <Link className="mark" to="/" onClick={() => { if (pathname === '/') scrollToY(0); }}>Vaibhav Katkar</Link>
      <nav className="bar-links" aria-label="Main">{links()}<a href={profile.resume.file} download>Resume</a></nav>
      <button ref={btn} type="button" className="burger" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
      <div id="menu" ref={menu} className="sheet" hidden={!open}><nav aria-label="Main, mobile">{links(() => setOpen(false))}<a href={profile.resume.file} download onClick={() => setOpen(false)}>Resume</a></nav></div>
    </header>
  );
}
