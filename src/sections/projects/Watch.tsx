import { useRef } from 'react';
import { Browser } from '@/components/ui';
import { lerp, pinned, ramp, useMotion } from '@/lib/motion';
import { Demo } from './parts';

/** One cinema screen that turns out to be two browsers. */
export function WatchDemo() {
  const ref = useRef<HTMLDivElement>(null);
  useMotion(ref, (q, el) => {
    const [a, b] = q('.browser'), link = q('.rtc')[0], line = q('.rtc svg')[0];
    pinned(el, (v) => {
      const wide = el.clientWidth > 900, s = ramp(v, 0.22, 0.62), g = wide ? 51.5 : 0, y = wide ? 0 : 54;
      a.style.transform = `translate(${lerp(0, -g, s)}%, ${lerp(0, -y, s)}%) scale(${lerp(1.0, wide ? 0.96 : 0.96, s)}) rotateY(${wide ? lerp(0, 7, s) : 0}deg)`;
      b.style.transform = `translate(${lerp(0, g, s)}%, ${lerp(0, y, s)}%) scale(${lerp(1.0, wide ? 0.96 : 0.96, s)}) rotateY(${wide ? lerp(0, -7, s) : 0}deg)`;
      q('.browser figcaption').forEach((c) => { c.style.opacity = `${ramp(v, 0.5, 0.66)}`; });
      link.style.opacity = `${ramp(v, 0.6, 0.68)}`; line.style.clipPath = `inset(0 ${(1 - ramp(v, 0.62, 0.84)) * 100}% 0 0)`;
    });
  });
  return (
    <Demo tone="dark" className="watch">
      <div className="pin" ref={ref}>
        <div className="cinema">
          <div className="pair">
            <Browser src="/media/watch/room-guest.webp" alt="Guest’s browser showing the shared picture of Earth and the Moon" label="Guest" className="guest" />
            <Browser src="/media/watch/room-host.webp" alt="Host’s browser sharing the same picture, with three participants listed" label="Host" className="host" />
            <div className="rtc"><svg viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M1 2v34h398V2" /></svg><p>Video goes straight across over WebRTC. The server only made the introduction.</p></div>
          </div>
        </div>
      </div>
    </Demo>
  );
}
