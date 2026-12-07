import { useEffect, useRef, useState } from 'react';
import { holdScroll } from '@/lib/scroll';
import { getStage, setStage, useStage } from '@/lib/stageStore';

/* Pilot mode: the page steps aside and Prahari is played on his deck. One state for the whole app (stageStore.pilot); the stage owns
   movement and the camera, this file owns the button, the overlay and every input. Leaving puts the page back exactly as it was. */
const root = () => document.documentElement, fade = (on: boolean) => root().classList.toggle('pilot-fade', on), wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let busy = false, back: HTMLElement | null = null;

export async function enterPilot() {
  const { stage, phase } = getStage(); if (!stage || phase !== 'live' || busy) return; busy = true; back = document.activeElement as HTMLElement | null;
  fade(true); await wait(340);
  if (await stage.enterPilot()) { holdScroll(true); root().classList.add('pilot'); setStage({ pilot: true }); } // the page keeps its scroll position underneath
  fade(false); busy = false;
}
type Lockable = ScreenOrientation & { lock?: (o: string) => Promise<void> };
/** Phones: play sideways or upright. The browser can only hold the screen turned while it is full screen; where it can't (iPhone), it says so and the player turns the phone. */
async function orient(land: boolean) {
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await (screen.orientation as Lockable).lock!(land ? 'landscape' : 'portrait'); return true; }
  catch { return false; }
}
function unorient() { try { screen.orientation?.unlock?.(); } catch { /* nothing held */ } if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); }
export async function exitPilot() {
  const { stage } = getStage(); if (!stage?.piloting || busy) return; busy = true; unorient();
  if (document.pointerLockElement) document.exitPointerLock();
  fade(true); await wait(340);
  stage.exitPilot(); root().classList.remove('pilot'); setStage({ pilot: false }); holdScroll(false);
  fade(false); busy = false; back?.focus({ preventScroll: true });
}

/** On the hero: the way in. Only where the live scene runs (motion allowed, WebGL). */
export function PilotButton() {
  const { stage, phase } = useStage();
  return (
    <button type="button" className="pilot-go" disabled={!stage || phase !== 'live'} onClick={enterPilot}>
      <span className="pilot-go-t">Enter pilot mode</span><span className="pilot-go-s">Take control of Prahari</span>
    </button>
  );
}

const KEYS: Record<string, 'f' | 'b' | 'l' | 'r' | 'run'> = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** The game layer: keys, mouse and touch in, a small guide out. Mounted only while flying. */
export function PilotHud() {
  const { pilot, stage } = useStage(), [locked, setLocked] = useState(false), [touch] = useState(() => typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches), [run, setRun] = useState(false), [land, setLand] = useState(() => typeof window !== 'undefined' && innerWidth > innerHeight), [tip, setTip] = useState(''), [first, setFirst] = useState(false), stick = useRef<HTMLDivElement>(null), knob = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!pilot || !stage) return;
    setFirst(false); const turned = () => { setLand(innerWidth > innerHeight); setTimeout(() => stage.resize(), 200); }; addEventListener('resize', turned); const i = stage.input; i.auto = touch; if (touch) stage.resize();
    const held = new Set<string>(), apply = () => { i.mx = (held.has('r') ? 1 : 0) - (held.has('l') ? 1 : 0); i.my = (held.has('f') ? 1 : 0) - (held.has('b') ? 1 : 0); i.run = held.has('run'); };
    const clear = () => { held.clear(); apply(); }; // focus lost: nothing stays pressed
    const down = (e: KeyboardEvent) => {
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = KEYS[e.code];
      if (k) { e.preventDefault(); held.add(k); apply(); return; }
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) i.jump = true; }
      else if (e.code === 'KeyE') { if (!e.repeat) i.act = true; }
      else if (e.code === 'KeyF') { e.preventDefault(); if (!e.repeat) i.special = true; }
      else if (e.code === 'Escape') { e.preventDefault(); exitPilot(); }
    };
    const up = (e: KeyboardEvent) => { const k = KEYS[e.code]; if (k) { held.delete(k); apply(); } if (e.code === 'Space') e.preventDefault(); };
    const look = (e: MouseEvent) => { if (document.pointerLockElement || (e.buttons & 1 && !touch)) { const cap = 60; i.lx += Math.max(-cap, Math.min(cap, e.movementX)); i.ly += Math.max(-cap, Math.min(cap, e.movementY)); /* browsers sometimes report one wild jump in pointer lock: it made the view shake */ } };
    const grab = (e: MouseEvent) => { if (e.button === 0 && !(e.target as HTMLElement).closest('.pilot-hud button') && !document.pointerLockElement) document.body.requestPointerLock?.()?.catch?.(() => {}); };
    // the browser takes Escape itself to free the pointer, so freeing it with the window still in front is the pilot saying Escape
    const lock = () => { const on = !!document.pointerLockElement; setLocked(on); if (!on && document.hasFocus() && getStage().stage?.piloting) exitPilot(); };
    const hide = () => { if (document.hidden) clear(); };
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear); document.addEventListener('visibilitychange', hide);
    addEventListener('mousemove', look); addEventListener('mousedown', grab); document.addEventListener('pointerlockchange', lock);
    let roll = 0, rollT = 0; const wheel = (e: WheelEvent) => { e.preventDefault(); e.stopPropagation(); const t = performance.now(); if (t - rollT > 300) roll = 0; rollT = t; roll += e.deltaMode ? e.deltaY * 40 : e.deltaY; if (Math.abs(roll) < 30) return; const first = roll < 0; roll = 0; if (first !== !!stage.pc.fppT) { stage.setView(first); setFirst(first); } }; // wheel up: through his eyes; down: back behind him
    document.addEventListener('wheel', wheel, { passive: false, capture: true }); // caught first, before the page's smooth scroller can swallow it
    return () => { removeEventListener('resize', turned); clear(); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear); document.removeEventListener('visibilitychange', hide); removeEventListener('mousemove', look); removeEventListener('mousedown', grab); document.removeEventListener('pointerlockchange', lock); document.removeEventListener('wheel', wheel, { capture: true }); };
  }, [pilot, stage, touch]);

  if (!pilot || !stage) return null;
  const i = stage.input;
  // touch: a stick on the left, the rest of the screen turns the camera, buttons on the right
  const stickMove = (e: React.PointerEvent) => { const r = stick.current!.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } i.mx = x; i.my = -y; knob.current!.style.transform = `translate(${x * R * 0.62}px, ${y * R * 0.62}px)`; };
  const stickEnd = () => { i.mx = i.my = 0; knob.current!.style.transform = ''; };
  let last: { x: number; y: number } | null = null;
  const pad = { onPointerDown: (e: React.PointerEvent) => { last = { x: e.clientX, y: e.clientY }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }, onPointerMove: (e: React.PointerEvent) => { if (!last) return; i.lx += (e.clientX - last.x) * 1.6; i.ly += (e.clientY - last.y) * 1.6; last = { x: e.clientX, y: e.clientY }; }, onPointerUp: () => { last = null; }, onPointerCancel: () => { last = null; } };
  return (
    <div className={`pilot-hud${touch ? ' touch' : ''}`} role="region" aria-label="Pilot mode">
      {touch && <div className="pilot-look" aria-hidden="true" {...pad} />}{/* first, so every control sits above it */}
      <p className="pilot-title kicker">Pilot mode <i aria-hidden="true">//</i> Prahari</p>
      <button type="button" className="pilot-exit" onClick={exitPilot}>Exit pilot mode</button>
      {touch && <button type="button" className="pilot-turn" onClick={async () => { const next = !land; setLand(next); if (!(await orient(next))) { setTip(next ? 'Turn your phone sideways' : 'Turn your phone upright'); setTimeout(() => setTip(''), 2600); } setTimeout(() => stage.resize(), 350); }}>{land ? 'Portrait' : 'Landscape'}</button>}
      {tip && <p className="pilot-hint">{tip}</p>}
      {touch ? (
        <>
          <div className="pilot-stick" ref={stick} aria-label="Move" onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); stickMove(e); }} onPointerMove={(e) => e.buttons && stickMove(e)} onPointerUp={stickEnd} onPointerCancel={stickEnd}><span ref={knob} /></div>
          <div className="pilot-acts">
            <button type="button" aria-pressed={run} onClick={() => { i.run = !run; setRun(!run); }}>Run</button>
            <button type="button" onClick={() => { i.jump = true; }}>Hop</button>
            <button type="button" onClick={() => { i.act = true; }}>Interact</button>
            <button type="button" onClick={() => { i.special = true; }}>Shield</button>
            <button type="button" aria-pressed={first} onClick={() => { stage.setView(!first); setFirst(!first); }}>{first ? 'TPP' : 'FPP'}</button>
          </div>
        </>
      ) : (
        <>
          {!locked && <p className="pilot-hint">Click to look around with the mouse</p>}
          <ul className="pilot-keys" aria-label="Controls">
            <li><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>Move</li>
            <li><span><kbd>Mouse</kbd></span>Look</li>
            <li><span><kbd>Wheel</kbd></span>{first ? 'First person' : 'Third person'}</li>
            <li><span><kbd>Shift</kbd></span>Run</li>
            <li><span><kbd>Space</kbd></span>Boost hop</li>
            <li><span><kbd>E</kbd></span>Interact</li>
            <li><span><kbd>F</kbd></span>Plate shield</li>
            <li><span><kbd>Esc</kbd></span>Exit</li>
          </ul>
        </>
      )}
    </div>
  );
}
