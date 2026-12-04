import { useRef } from 'react';
import { Phone } from '@/components/ui';
import { projects } from '@/content/projects';
import { lerp, pinned, ramp, useMotion } from '@/lib/motion';
import { Demo } from './parts';

const p = projects[3];
/** The sky runs from five to seven in the morning. At six, the part Vaibhav built goes to work. */
export function JyotishDemo() {
  const ref = useRef<HTMLDivElement>(null);
  useMotion(ref, (q, el) => {
    const set = el.closest<HTMLElement>('.demo')!, ph = q('.phone'), clock = q('.clock')[0], push = q('.push')[0];
    pinned(el, (v) => {
      set.style.setProperty('--day', `${ramp(v, 0.1, 0.62)}`); set.style.setProperty('--sun', `${v}`); set.style.setProperty('--ink', `${ramp(v, 0.25, 0.29)}`);
      const m = Math.round(lerp(5 * 60 + 20, 6 * 60 + 40, v)); clock.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
      const on = m >= 360 ? ramp(v, 0.5, 0.58) : 0; push.style.opacity = `${on}`; push.style.transform = `translateY(${(1 - on) * -26}px)`;
      ph.forEach((x, i) => { const r = ramp(v, 0.04 + i * 0.07, 0.4 + i * 0.07), s = i - 1; x.style.transform = `translate3d(${s * -r * 4}%, ${lerp(46, i === 1 ? -3 : 5, r)}%, ${i === 1 ? 40 : 0}px) rotateY(${s * -16 * r}deg) rotateZ(${s * lerp(0, 2.2, r)}deg)`; });
    });
  });
  return (
    <Demo tone="light" className="jyotish">
      <div className="pin" ref={ref}>
        <div className="sky" aria-hidden="true"><i /></div>
        <div className="fan">
          <p className="clock" aria-hidden="true">6:00</p>
          <div className="push"><b>Today’s panchang</b><span>Scheduled push, sent once a day at six</span></div>
          <div className="fan-phones">{['form', 'home', 'orders'].map((s) => <Phone key={s}><img src={`/media/jyotish/${s}.webp`} alt={p.gallery.find((g) => g.src.endsWith(`/${s}.webp`))!.alt} width={585} height={1266} loading="lazy" decoding="async" /></Phone>)}</div>
        </div>
      </div>
    </Demo>
  );
}
