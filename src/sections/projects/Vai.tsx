import { useRef, useState } from 'react';
import { Phone } from '@/components/ui';
import { projects } from '@/content/projects';
import { lerp, pinned, ramp, useMotion } from '@/lib/motion';
import { Demo } from './parts';

const p = projects[1];
const beats = [
  { shot: 'home', t: 'It reads the morning for me', d: 'Who is waiting, what was promised, whose birthday it is.' },
  { shot: 'chats', t: 'It marks the chats that need me', d: 'Gemini returns data in a fixed schema, so the list can be sorted and trusted.' },
  { shot: 'chat', t: 'It drafts, and I decide', d: 'Three replies to choose from. One is sent only when I tap it.' },
];
export function VaiDemo() {
  const ref = useRef<HTMLDivElement>(null), [at, setAt] = useState(0);
  useMotion(ref, (q, el) => {
    const ph = q('.phone')[0], im = q('.phone img');
    pinned(el, (v) => {
      const i = v < 0.34 ? 0 : v < 0.67 ? 1 : 2; setAt(i);
      ph.style.transform = `rotateY(${lerp(-24, 18, v)}deg) rotateX(${lerp(7, 2, v)}deg) translateZ(0)`;
      im.forEach((m, k) => { const inn = k ? ramp(v, 0.33 * k - 0.05, 0.33 * k + 0.06) : 1, out = ramp(v, 0.33 * (k + 1) - 0.05, 0.33 * (k + 1) + 0.06); m.style.transform = `translateX(${(1 - inn) * 100 - (k < 2 ? out * 26 : 0)}%)`; m.style.filter = k < 2 && out ? `brightness(${1 - out * 0.45})` : ''; });
    });
  });
  return (
    <Demo tone="light" className="vai">
      <div className="pin split" ref={ref}>
        <div className="phone-stage"><Phone>{beats.map((b) => <img key={b.shot} src={`/media/vai/${b.shot}.webp`} alt={projects[1].gallery.find((g) => g.src.endsWith(`/${b.shot}.webp`))!.alt} width={720} height={1558} loading="lazy" decoding="async" />)}</Phone></div>
        <ol className="beats">{beats.map((b, i) => <li key={b.shot} className={i === at ? 'on' : ''}><b>{b.t}</b><span>{b.d}</span></li>)}<li className="note">{p.note}</li></ol>
      </div>
    </Demo>
  );
}
