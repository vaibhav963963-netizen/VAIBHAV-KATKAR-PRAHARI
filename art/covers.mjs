/* Renders the five project covers from real captures. Needs `npm run dev`. node art/covers.mjs [http://localhost:5230] */
import { writeFileSync, mkdirSync } from 'node:fs'; import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:5230'; mkdirSync('public/media/covers', { recursive: true });
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 2200, height: 1200 } }); p.on('pageerror', (e) => console.log(e.message));
await p.goto(base + '/art/covers.html'); await p.waitForFunction('window.ok'); await p.waitForTimeout(800);
for (const id of ['studio', 'vai', 'watch', 'jyotish', 'water']) {
  const png = (await p.locator('#' + id).screenshot()).toString('base64'), q = await b.newPage();
  for (const [suffix, k] of [['', 1], ['-sm', 0.45]]) { const url = await q.evaluate(async ([png, k]) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); return [c.toDataURL('image/webp', 0.84), c.width, c.height]; }, [png, k]); const buf = Buffer.from(url[0].split(',')[1], 'base64'); writeFileSync(`public/media/covers/${id}${suffix}.webp`, buf); console.log(id + suffix, url[1], url[2], (buf.length / 1024) | 0, 'KB'); }
  await q.close();
}
await b.close();
