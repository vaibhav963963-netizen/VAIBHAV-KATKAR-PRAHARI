/* Renders him as cut-out stills for browsers without 3D, and the link preview. Needs a running dev server and Google Chrome.
   node art/posters.mjs [http://localhost:5230] */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:5230';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [n, w, h] of [['wide', 1680, 720], ['tall', 720, 960]]) { // the whole picture, so the cut-out crops exactly as the deck does
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5 }); await p.goto(base + '/art/lab.html'); await p.waitForFunction('window.ok', null, { timeout: 90000 });
  const url = await p.evaluate(() => { stage.still(-1); stage.frame(0.001); return stage.canvas.toDataURL('image/webp', 0.88); }); writeFileSync(`public/media/prahari-${n}.webp`, Buffer.from(url.split(',')[1], 'base64')); await p.close();
}
const s = await b.newPage({ viewport: { width: 1200, height: 630 } }), data = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`, bg = (f) => `<img src="${data(f, 'image/webp')}">`;
await s.setContent(`<style>@font-face{font-family:S;src:url(${data('node_modules/@fontsource-variable/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-wght-normal.woff2', 'font/woff2')});font-weight:1 1000}
body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden}img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:69% 62%}.k{position:absolute;inset:0;background:linear-gradient(90deg,#0a1626e0,#0a1626a0 30%,#0a162600 56%)}
h1{position:absolute;left:54px;bottom:130px;margin:0;font:640 190px/.82 S;text-transform:uppercase;color:#efece5;letter-spacing:-.016em}p{position:absolute;left:58px;bottom:70px;margin:0;font:600 25px 'Segoe UI';color:#efece5}</style>${bg('public/media/deck-wide-2560.webp')}${bg('public/media/prahari-wide.webp')}<div class=k></div><h1>Vaibhav<br>Katkar</h1><p>Full-stack developer and AI application builder</p>`);
await s.waitForTimeout(800); await s.screenshot({ path: 'public/media/share.jpg', type: 'jpeg', quality: 86 }); await b.close();
