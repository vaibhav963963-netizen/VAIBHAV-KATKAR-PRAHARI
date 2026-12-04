import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate, type LinkProps } from 'react-router-dom';
import { reducedMotion } from '@/lib/env';

/** Heading whose lines rise out of slots. Pass one string per line. */
export function Lines({ as: T = 'h2', children, className = '' }: { as?: 'h1' | 'h2' | 'h3'; children: string[]; className?: string }) {
  return <T className={`display ${className}`}>{children.map((l) => <span className="slot" key={l}><span className="line">{l}</span>{' '}</span>)}</T>;
}
export const Out = ({ href, children, className = 'link' }: { href: string; children: ReactNode; className?: string }) => (
  <a className={className} href={href} target="_blank" rel="noreferrer">{children}<svg className="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9l6-6M4 3h5v5" /></svg><span className="sr"> (opens in a new tab)</span></a>
);
/** Phone body drawn in CSS: frame, glass edge and speaker slot. Whatever is inside is a real screen. */
export const Phone = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`phone ${className}`}><div className="phone-glass">{children}</div><i className="phone-cam" aria-hidden="true" /></div>
);
export const Browser = ({ src, alt, label, className = '' }: { src: string; alt: string; label: string; className?: string }) => (
  <figure className={`browser ${className}`}><img src={src} alt={alt} width={1600} height={900} loading="lazy" decoding="async" /><figcaption>{label}</figcaption></figure>
);

/** A link that carries its picture to the next page. `shared` is the image that should travel, if there is one nearby. */
export function Go({ to, shared, onClick, ...rest }: LinkProps & { shared?: (e: HTMLElement) => HTMLElement | null }) {
  const nav = useNavigate();
  return <Link to={to} {...rest} onClick={(e) => {
    onClick?.(e); const d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || !d.startViewTransition || reducedMotion()) return;
    e.preventDefault(); const img = shared?.(e.currentTarget); if (img) img.style.viewTransitionName = 'cover';
    d.startViewTransition(() => { if (img) img.style.viewTransitionName = ''; flushSync(() => nav(to)); }).finished.catch(() => {});
  }} />;
}
