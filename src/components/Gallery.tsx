import { useEffect, useRef, useState } from 'react';
import type { Shot } from '@/content/projects';

/** Real captures. Each one opens full size, arrow keys move between them, Escape closes. */
export function Gallery({ shots }: { shots: Shot[] }) {
  const box = useRef<HTMLDialogElement>(null), [at, setAt] = useState(-1), open = at >= 0, s = shots[Math.max(0, at)], step = (d: number) => setAt((i) => (i + d + shots.length) % shots.length);
  useEffect(() => { const d = box.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [open]);
  const tall = shots[0].h > shots[0].w;
  return (
    <>
      <ul className={`gallery${tall ? ' tall' : ''}`}>{shots.map((g, i) => <li key={g.src}><button type="button" onClick={() => setAt(i)}><img src={g.src} alt={g.alt} width={g.w} height={g.h} loading="lazy" decoding="async" /><span className="sr">Enlarge</span></button><p>{g.cap}</p></li>)}</ul>
      <dialog ref={box} className="lightbox" aria-label="Enlarged picture" onClose={() => setAt(-1)} onClick={(e) => { if (e.target === box.current) setAt(-1); }} onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}>
        {open && <figure><img src={s.src} alt={s.alt} width={s.w} height={s.h} /><figcaption><span>{s.cap}</span><span className="lightbox-btns"><button type="button" onClick={() => step(-1)}>Previous</button><button type="button" onClick={() => step(1)}>Next</button><button type="button" autoFocus onClick={() => setAt(-1)}>Close</button></span></figcaption></figure>}
      </dialog>
    </>
  );
}
