import { useEffect, useRef, useState } from 'react';
import earth from '@/content/earth.json';
import { reducedMotion } from '@/lib/env';
import { lerp, pinned, ramp, useMotion, whileVisible } from '@/lib/motion';
import { Demo } from './parts';

const shots = earth.shots, T = earth.duration;
const clean = (s: string) => s.replace(/ \(part \d\/\d\)/, '').replace('‑', '-');
/** Five narration lines. Two of them were planned as two shots each. */
const lines = shots.reduce<{ text: string; shots: number[] }[]>((a, s, i) => { const t = clean(s.narration), l = a[a.length - 1]; if (l?.text === t) l.shots.push(i); else a.push({ text: t, shots: [i] }); return a; }, []);
const wave = (() => { const n = earth.peaks.length; return `M0 50${earth.peaks.map((v, i) => `L${((i + 0.5) / n) * 1000} ${50 - v * 46 - 1}`).join('')}L1000 50${[...earth.peaks].reverse().map((v, i) => `L${((n - i - 0.5) / n) * 1000} ${50 + v * 46 + 1}`).join('')}Z`; })();
type Box = [number, number, number, number, number];

/** A real job from the studio, replayed: its script, the shots CineForge planned from it, and the finished film on the same timeline. */
function Film() {
  const box = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null), head = useRef<HTMLElement>(null), played = useRef<SVGRectElement>(null);
  const [sound, setSound] = useState(false), [paused, setPaused] = useState(true), [step, setStep] = useState(0), want = useRef(false);

  useMotion(box, (q, el) => {
    const tx = q('.say'), fr = q('.frame'), screen = q('.screen')[0], tl = q('.track')[0];
    let W = 0, H = 0, A: Box[] = [], B: Box[] = [], C: Box[] = [], txA: number[] = [], rowH = 0, last = 0;
    const measure = () => {
      W = el.clientWidth; H = el.clientHeight; rowH = H / (lines.length + 0.6);
      const cols = W > 620 ? 4 : W > 420 ? 4 : 3, gap = Math.max(8, W * 0.016), rows = Math.ceil(7 / cols);
      const fw = Math.min((W - gap * (cols - 1)) / cols, ((H * 0.94 - gap * (rows - 1)) / rows - 24) * 9 / 16), fh = fw * 16 / 9, ox = (W - (fw * cols + gap * (cols - 1))) / 2, oy = (H - (fh + 24) * rows - gap) / 2;
      const sh = Math.max(48, H * 0.12), sy = H - sh - Math.max(54, H * 0.12);
      txA = lines.map((_, i) => rowH * (i + 0.3));
      lines.forEach((l, li) => l.shots.forEach((i, k) => { A[i] = [W * 0.04 + k * 14, txA[li] + rowH * 0.18, 4, rowH * 0.5, 0]; }));
      shots.forEach((s, i) => {
        B[i] = [ox + (i % cols) * (fw + gap), oy + Math.floor(i / cols) * (fh + 24 + gap), fw, fh, 1];
        C[i] = [(s.start / T) * W + 1, sy, ((s.end - s.start) / T) * W - 2, sh, 1];
      });
      el.style.setProperty('--sy', `${sy}px`); el.style.setProperty('--sh', `${sh}px`);
      const vh = sy - 16; screen.style.height = `${vh}px`; screen.style.width = `${(vh * 9) / 16}px`;
    };
    const paint = (v: number) => {
      last = v;
      const toC = ramp(v, 0.56, 0.8);
      shots.forEach((_, i) => {
        const d = i * 0.016, b = ramp(v, 0.14 + d, 0.36 + d), c = ramp(v, 0.56 + d * 0.6, 0.76 + d * 0.6), f = fr[i].style;
        const at = (k: number) => lerp(lerp(A[i][k], B[i][k], b), C[i][k], c);
        f.transform = `translate3d(${at(0)}px,${at(1)}px,0)`; f.width = `${at(2)}px`; f.height = `${at(3)}px`; f.opacity = `${Math.min(1, b * 5 + 0.9 * (v > 0.02 ? 1 : 0))}`;
        fr[i].style.setProperty('--cap', `${ramp(v, 0.36 + d, 0.42 + d) * (1 - ramp(v, 0.54, 0.6))}`);
      });
      tx.forEach((t, i) => { const g = ramp(v, 0.12 + i * 0.05, 0.28 + i * 0.05); t.style.transform = `translate3d(${W * 0.04 + 22 + g * W * 0.1}px,${txA[i] + rowH * 0.1}px,0)`; t.style.opacity = `${1 - g}`; });
      screen.style.opacity = `${ramp(v, 0.72, 0.86)}`; screen.style.transform = `translate(-50%,0) scale(${lerp(0.82, 1, ramp(v, 0.7, 0.9))})`;
      tl.style.opacity = `${toC}`; tl.style.pointerEvents = toC > 0.9 ? 'auto' : 'none';
      el.dataset.live = toC > 0.9 ? '1' : '';
      setStep(v < 0.2 ? 0 : v < 0.6 ? 1 : 2);
      const on = v > 0.74; if (on !== want.current) { want.current = on; const m = vid.current!; if (on) m.play().catch(() => {}); else m.pause(); }
    };
    measure();
    const st = pinned(el, paint), ro = new ResizeObserver(() => { measure(); paint(last); });
    ro.observe(el); paint(st.progress);
    return () => ro.disconnect();
  });

  useEffect(() => { // playhead follows the real film
    const v = vid.current!; let raf = 0;
    const tick = () => { raf = requestAnimationFrame(tick); const f = v.currentTime / T; head.current!.style.left = `${f * 100}%`; played.current!.setAttribute('width', `${f * 1000}`); };
    const un = whileVisible(box.current!, (on) => { cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(tick); else v.pause(); if (on && want.current && !reducedMotion()) v.play().catch(() => {}); });
    const a = () => setPaused(v.paused); v.addEventListener('play', a); v.addEventListener('pause', a);
    return () => { un(); cancelAnimationFrame(raf); v.removeEventListener('play', a); v.removeEventListener('pause', a); };
  }, []);

  const seek = (t: number) => { const v = vid.current!; v.currentTime = Math.min(T - 0.1, t + 0.02); v.play().catch(() => {}); };
  return (
    <div className="film">
      <p className="film-step" aria-live="polite"><b>{['The script', 'The shot plan', 'The film'][step]}</b> {['Five lines, checked before anything is drawn.', 'CineForge turns them into seven shots, each with a camera move.', 'The same shots on the timeline, with the real narration.'][step]}</p>
      <div className="film-box" ref={box}>
        {lines.map((l) => <p className="say" key={l.text}>{l.text}</p>)}
        <div className="screen"><video ref={vid} src="/media/studio/earth.mp4" poster="/media/studio/shot1.webp" muted={!sound} loop playsInline preload="none" aria-label="Finished film: How Earth Was Born, 27 seconds" /></div>
        {shots.map((s, i) => <figure className="frame" key={s.id}><img src={`/media/studio/shot${i + 1}.webp`} alt="" width={360} height={640} loading="lazy" decoding="async" /><figcaption>{s.camera.angle}, {s.camera.move}</figcaption></figure>)}
        <div className="track">
          {shots.map((s, i) => <button key={s.id} type="button" style={{ left: `${(s.start / T) * 100}%`, width: `${((s.end - s.start) / T) * 100}%` }} onClick={() => seek(s.start)}><span className="sr">Play from shot {i + 1}: {clean(s.narration)}</span></button>)}
          <i ref={head} className="playhead" />
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><clipPath id="pl"><rect ref={played} width="0" height="100" /></clipPath><path d={wave} /><path className="lit" d={wave} clipPath="url(#pl)" /></svg>
          <div className="film-btns"><button type="button" onClick={() => { const v = vid.current!; if (v.paused) v.play().catch(() => {}); else v.pause(); }}>{paused ? 'Play' : 'Pause'}</button><button type="button" aria-pressed={sound} onClick={() => { setSound(!sound); vid.current!.play().catch(() => {}); }}>{sound ? 'Mute' : 'Hear the narration'}</button></div>
        </div>
      </div>
    </div>
  );
}

const looks = [['deep-dive', 'Deep Dive'], ['inside-out', 'Inside Out'], ['paper-atlas', 'Paper Atlas'], ['stick-story', 'Stick Story'], ['tall-tale', 'Tall Tale'], ['night-file', 'Night File']];
export function Looks() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reducedMotion()) return;
    const un = [...ref.current!.querySelectorAll('video')].map((v) => whileVisible(v, (on) => { if (on) v.play().catch(() => {}); else v.pause(); }));
    return () => un.forEach((f) => f());
  }, []);
  return (
    <div className="looks" ref={ref}>
      <p><b>One planner, six looks.</b> Cut from CineForge’s own narrated test films, one per style.</p>
      <div>{looks.map(([id, n]) => <figure key={id}><video src={`/media/studio/cf-${id}.mp4`} poster={`/media/studio/cf-${id}.webp`} muted loop playsInline preload="none" aria-label={`${n} style sample`} /><figcaption>{n}</figcaption></figure>)}</div>
    </div>
  );
}

export const StudioDemo = () => <Demo className="studio" tone="dark"><div className="pin"><Film /></div></Demo>;
