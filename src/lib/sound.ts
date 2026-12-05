/* All made by art/sound.py. Nothing is fetched or played until the visitor asks for sound. */
import type { Cue } from '@/stage/motion';

let ctx: AudioContext | null = null, out: GainNode, on = false, track: AudioBufferSourceNode | null = null, loading: Promise<void> | null = null; const buf: Record<string, AudioBuffer> = {};
export const soundSupported = () => typeof window !== 'undefined' && 'AudioContext' in window;
const load = () => (loading ??= Promise.all(['landing', 'move', 'wind', 'laser', 'laser-on', 'laser-off'].map(async (n) => { buf[n] = await ctx!.decodeAudioData(await (await fetch(`/media/${n}.mp3`)).arrayBuffer()); })).then(() => { const w = ctx!.createBufferSource(), g = ctx!.createGain(); w.buffer = buf.wind; w.loop = true; g.gain.value = 0.22; w.connect(g).connect(out); w.start(); }).catch((e) => { loading = null; throw e; }));
function hit(n: string, gain: number, rate = 1) { if (!on || !ctx || !buf[n]) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); s.start(); return s; }
let last = 0;
export const moveSound = () => { const n = performance.now(); if (n - last > 350) { last = n; hit('move', 0.3, 0.92 + Math.random() * 0.16); } };
export const stopLanding = () => { try { track?.stop(); } catch { /* already over */ } track = null; };
export const cueSound = (c: Cue | 'start') => { if (c === 'start') { stopLanding(); track = hit('landing', 0.9); } };
let ray: { s: AudioBufferSourceNode; g: GainNode } | null = null, lit = false;
/** Called with every picture. power: how bright the beam is. made: what it was building is complete. palm: the bigger beam of Works, which sounds deeper. */
export function beamSound(power: number, burning: boolean, made: boolean, palm: boolean) {
  if (!burning && !lit && !ray) return; const rate = palm ? 0.8 : 1.12;
  if (burning && !lit) hit('laser-on', palm ? 0.42 : 0.3, rate); if (!burning && lit && made) hit('laser-off', 0.3, palm ? 0.84 : 1); lit = burning;
  if (!on || !ctx || !buf.laser) return;
  if (!ray && burning) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf.laser; s.loop = true; s.loopStart = 0.2; s.loopEnd = 2.2; /* clear of the silence mp3 adds at both ends */ g.gain.value = 0; s.connect(g).connect(out); s.start(0, 0.2); ray = { s, g }; }
  if (!ray) return; ray.s.playbackRate.value = rate; ray.g.gain.setTargetAtTime(burning ? power * (palm ? 0.4 : 0.34) : 0, ctx.currentTime, 0.035);
  if (!burning && power <= 0) { ray.s.stop(ctx.currentTime + 0.25); ray = null; }
}
/** Call from a click. Resolves false when the browser will not give us audio. */
export async function setSound(v: boolean) {
  try {
    if (v && !ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; const c = ctx.createDynamicsCompressor(); c.threshold.value = -8; c.ratio.value = 4; out.connect(c).connect(ctx.destination); }
    if (!ctx) return !v;
    if (v) { await ctx.resume(); await load(); }
    on = v; out.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.08); if (!v) setTimeout(() => { if (!on) void ctx?.suspend(); }, 500);
    return ctx.state === 'running' || !v;
  } catch { on = false; return false; }
}
