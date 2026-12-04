/* Checks how he moves, frame by frame, in real Chrome. npm run test:motion starts its own dev server, or pass the address of one that is running. */
import { chromium } from 'playwright-core';
let B = process.argv[2], vite; if (!B) { const { createServer } = await import('vite'); vite = await createServer({ server: { port: 5331, strictPort: true }, logLevel: 'error' }); await vite.listen(); B = 'http://localhost:5331'; }
let bad = 0; const ok = (n, v, d = '') => { if (!v) bad++; console.log(`${v ? 'pass' : 'FAIL'}  ${n}${d !== '' ? `  (${d})` : ''}`); };
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  for (const [w, h, name] of [[1280, 720, 'wide'], [390, 844, 'tall']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(B + '/art/lab.html'); await p.waitForFunction('window.ok', null, { timeout: 90000 });
    const r = await p.evaluate(async () => {
      const { HIT, DUR, HOVER, SLAM } = await import('/src/stage/motion.ts'), J = stage.g.joints, v = stage.g.headWorld.clone(), P = stage.cam.projectionMatrix, o = { low: 9, slip: 0, jolt: 0, when: 0, nan: false, hover: [99, -99], seen: 0 }; let was = {}, spin = null;
      stage.land(); stage.pause(); const F = 1 / 120; let n = 0;
      while (stage.landing && n++ < 1600) {
        stage.frame(F); const t = stage.body.t;
        for (const s of ['L', 'R']) { J['toe' + s].localToWorld(v.set(0, -0.1, 0)); if (!Number.isFinite(v.x)) o.nan = true; o.low = Math.min(o.low, v.y); const on = v.y < 0.2, k = was[s]; if (on && k && t > HIT + 0.5) o.slip = Math.max(o.slip, Math.hypot(v.x - k[0], v.z - k[1])); was[s] = on ? [v.x, v.z] : null; }
        if (t > HOVER && t < SLAM) { o.hover[0] = Math.min(o.hover[0], stage.g.at.y); o.hover[1] = Math.max(o.hover[1], stage.g.at.y); v.copy(stage.g.headWorld).applyMatrix4(stage.cam.matrixWorldInverse).applyMatrix4(P); if (Math.abs(v.x) < 1 && v.y < 1) o.seen++; }
        if (t > HIT + 1) { const q = ['armL', 'armR', 'elbowL', 'elbowR', 'chestPitch', 'headYaw', 'hPitch'].map((k) => stage.g.pose[k]); if (spin) { const d = q.map((x, i) => x - spin.q[i]); if (spin.d) d.forEach((x, i) => { const a = Math.abs(x - spin.d[i]) / F / F; if (a > o.jolt) { o.jolt = a; o.when = t; } }); spin = { q, d }; } else spin = { q }; }
      }
      o.end = [stage.body.t, DUR]; const yaw = () => { J.head.updateWorldMatrix(true, false); v.set(0, 0, 1).transformDirection(J.head.matrixWorld); return [v.x, v.y]; }, hold = (x, y) => { for (let i = 0; i < 300; i++) { dispatchEvent(new PointerEvent('pointermove', { clientX: x * innerWidth, clientY: y * innerHeight })); stage.frame(F); } return yaw(); };
      o.left = hold(0.05, 0.4); o.right = hold(0.98, 0.4); o.up = hold(0.5, 0.02); o.down = hold(0.5, 0.95);
      for (const q of ['interface', 'services', 'ai', 'realtime', 'mobile', 'greet', 'home']) { stage.setPose(q); for (let i = 0; i < 40; i++) stage.frame(F); } o.fine = Object.values(stage.g.pose).every(Number.isFinite); return o;
    });
    ok(`${name}: lands and ends standing`, r.end[0] === -1 && !r.nan && r.fine); ok(`${name}: hovers about a second, in view, before the slam`, r.hover[1] - r.hover[0] < 2.2 && r.hover[0] > 2 && r.seen > 105, `${(r.seen / 120).toFixed(2)} s, ${r.hover.map((x) => x.toFixed(1))}`);
    ok(`${name}: feet stay out of the ground`, r.low > -0.2, r.low.toFixed(2)); ok(`${name}: planted feet stay planted`, r.slip < 0.04, r.slip.toFixed(3)); ok(`${name}: nothing jerks while he gets up`, r.jolt < 2600, `${r.jolt.toFixed(0)} deg/s² at ${r.when.toFixed(2)} s`);
    ok(`${name}: his face follows the pointer`, r.right[0] - r.left[0] > 0.3 && r.up[1] - r.down[1] > 0.15, `side to side ${(r.right[0] - r.left[0]).toFixed(2)}, up and down ${(r.up[1] - r.down[1]).toFixed(2)}`); ok(`${name}: no errors`, !errs.length, errs[0]); await p.close();
  }
} catch (e) { bad++; console.log('FAIL  stopped:', e.message.split('\n').slice(0, 3).join(' ')); }
await b.close(); await vite?.close(); console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
