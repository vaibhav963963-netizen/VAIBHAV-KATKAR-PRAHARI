/* End-to-end checks on the built site in real Chrome. Run `npm run build` first, then `npm test`. Add --links to also call external links. */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const PORT = 4331, B = `http://localhost:${PORT}`, axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const srv = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT } });
await new Promise((r) => srv.stdout.once('data', r));
let bad = 0; const ok = (n, v, d = '') => { if (!v) bad++; console.log(`${v ? 'pass' : 'FAIL'}  ${n}${d !== '' ? `  (${d})` : ''}`); };
const gpu = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'], slugs = ['ai-shorts-studio', 'vai-4', 'watchtogether', 'kalyansevak-jyotish', 'waterpaper'];
const b = await chromium.launch({ channel: 'chrome', args: gpu });
const page = async (o = {}, seen = true) => {
  const c = await b.newContext({ viewport: { width: 1440, height: 810 }, acceptDownloads: true, ...o }), p = await c.newPage(); p.errs = [];
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && p.errs.push(m.text().slice(0, 200))); p.on('pageerror', (e) => p.errs.push(e.message)); p.on('response', (r) => r.status() > 399 && p.errs.push(`${r.status()} ${r.url()}`));
  if (seen) await p.addInitScript(() => { try { sessionStorage.setItem('landing-seen', '1'); } catch { /* */ } });
  return p;
};
const live = (p) => p.waitForFunction(() => document.documentElement.classList.contains('stage-on'), null, { timeout: 45000 });
const to = (p, s, f = 0) => p.evaluate(([s, f]) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY + f * innerHeight, behavior: 'instant' }); }, [s, f]);
const walk = async (p) => { const h = await p.evaluate(() => document.documentElement.scrollHeight), v = p.viewportSize().height; for (let y = 0; y < h; y += v * 0.8) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(90); } };
try {
  // static HTML
  for (const r of ['/', ...slugs.map((s) => `/work/${s}`)]) { const t = await (await fetch(B + r)).text(); ok(`${r} is prerendered`, /<h1/.test(t) && !/name="description" content=""/.test(t) && t.length > 8000, `${(t.length / 1024).toFixed(0)} kB`); }
  ok('unknown address returns 404', (await fetch(B + '/nope')).status === 404);

  // the landing
  let p = await page({}, false); await p.goto(B); await live(p); await p.waitForTimeout(1500);
  const cls = () => p.evaluate(() => document.documentElement.className);
  ok('first visit waits for a choice: with sound or without', (await cls()).includes('will-intro') && await p.getByRole('button', { name: 'Enter with sound' }).isVisible());
  await p.getByRole('button', { name: 'Enter with sound' }).click(); await p.waitForTimeout(1500); ok('then the landing plays', (await cls()).includes('acting'));
  await p.getByRole('button', { name: 'Skip intro' }).click(); await p.waitForTimeout(1800);
  ok('landing can be skipped', (await cls()).includes('ready') && await p.getByRole('link', { name: 'Explore my work' }).isVisible());
  await p.getByRole('button', { name: 'Replay the landing' }).click(); await p.waitForTimeout(1200); const replaying = (await cls()).includes('acting'); await p.mouse.wheel(0, 300); await p.waitForTimeout(900);
  ok('it replays on request, and scrolling ends it', replaying && (await cls()).includes('ready') && !(await cls()).includes('acting'));
  await p.reload(); await p.waitForTimeout(800); ok('it is not forced on the next visit', !(await cls()).includes('will-intro')); await p.context().close();
  p = await page({}, false); await p.goto(B); await live(p); await p.waitForFunction(() => document.documentElement.classList.contains('ready') && !document.documentElement.classList.contains('acting'), null, { timeout: 40000 }).catch(() => {}); await p.waitForTimeout(1500); ok('watched to the end, the page arrives by itself', (await cls()).includes('ready') && await p.getByRole('heading', { level: 1 }).isVisible() && !p.errs.length, p.errs[0]); await p.context().close();

  // full desktop pass
  p = await page(); await p.goto(B); await live(p); await p.waitForTimeout(600);
  const snd = p.getByRole('button', { name: /^Sound/ }); const before = await snd.innerText(); await snd.click(); await p.waitForTimeout(400); ok('sound is off until asked for', before === 'Sound off' && (await snd.innerText()) === 'Sound on', await snd.innerText()); await snd.click();
  for (const n of ['About', 'Skills', 'Work', 'Experience', 'Contact']) { await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(250); await p.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: n }).click(); await p.waitForTimeout(900); const t = await p.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, n.toLowerCase()); ok(`nav: ${n}`, Math.abs(t) < 12, `${Math.round(t)} px off`); }
  ok('hero shows him alone, no portrait, and no text on top of him', await p.evaluate(() => { const c = document.querySelector('.hero-copy').getBoundingClientRect(); return !document.querySelector('.hero img') && c.right < innerWidth * 0.55; }));
  for (const [i, n] of ['Frontend', 'Backend', 'AI and ML', 'Database', 'Mobile', 'DevOps'].entries()) { if (!i) await to(p, '#skills', 0.1); await p.getByRole('tab', { name: n }).click(); await p.waitForTimeout(1300); ok(`skills: ${n}`, (await p.getByRole('tab', { name: n }).getAttribute('aria-selected')) === 'true' && (await p.locator('#skill-panel dt').count()) > 3); }
  // works
  const pieces = await p.evaluate(() => [...document.querySelectorAll('.piece')].map((e) => ({ img: e.querySelectorAll('img:not(.fill)').length, href: e.querySelector('a').getAttribute('href'), words: e.innerText.split(/\s+/).length }))); ok('works: five projects, each with its page, short', pieces.length === 5 && pieces.every((x, i) => x.img === 1 && x.href === `/work/${slugs[i]}` && x.words < 60), pieces.map((x) => x.words).join(', ') + ' words');
  const now = () => p.evaluate(() => { const e = [...document.querySelectorAll('.piece')].filter((x) => getComputedStyle(x).visibility === 'visible'); return e.length === 1 ? e[0].id : `${e.length} shown`; });
  for (const n of ['AI Shorts Studio', 'VAI-4', 'WatchTogether', 'Live WaterPaper', 'KalyanSevak Jyotish']) { if (n[0] === 'A') await to(p, '#work', 0.1); await p.getByRole('group', { name: 'Choose a project' }).getByRole('button', { name: n }).click(); await p.waitForTimeout(2600); ok(`works: ${n}`, (await p.locator('.piece.now h3').innerText()) === n && /^p-/.test(await now()), await now()); }
  await p.locator('.piece.now .frame-in').hover(); await p.waitForTimeout(500); const y = await p.evaluate(() => scrollY); await p.locator('.piece.now .frame-in').click(); await p.waitForURL('**/work/kalyansevak-jyotish'); await p.waitForTimeout(1200); ok('a project opens its own page at the top', (await p.evaluate(() => scrollY)) < 5 && (await p.getByRole('heading', { level: 1 }).innerText()).includes('KalyanSevak'));
  await p.goBack(); await p.waitForTimeout(1500); const y2 = await p.evaluate(() => scrollY); ok('Back returns to the same project', Math.abs(y2 - y) < 60 && (await now()) === 'p-kalyansevak-jyotish' && await p.evaluate(() => !document.documentElement.classList.contains('stage-idle') && getComputedStyle(document.querySelector('.stage')).visibility === 'visible'), `${Math.round(y2 - y)} px off, ${await now()}`);
  await to(p, '#experience', 0.6); await p.getByRole('button', { name: 'SkillitriX' }).click(); await p.waitForTimeout(800); ok('experience entries expand', await p.locator('#job-skillitrix').evaluate((e) => e.offsetHeight) > 120);
  await walk(p); ok('home has no console errors', !p.errs.length, p.errs.slice(0, 3).join(' | '));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('#contact a[download]').click()]); ok('resume downloads', dl.suggestedFilename() === 'Vaibhav-Katkar-Resume.pdf' && readFileSync(await dl.path()).length === 154848);
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']); await p.getByRole('button', { name: 'Copy address' }).click(); ok('email copies', (await p.evaluate(() => navigator.clipboard.readText())) === 'vaibhav.katkar@indiraicem.ac.in');
  ok('email opens a mail app', (await p.locator('.mail a').getAttribute('href')).startsWith('mailto:vaibhav.katkar@'));
  for (const s of ['#top', '#skills', '#work', '#contact']) { await to(p, s, 0.1); await p.waitForTimeout(3500); const f = await p.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(), k = () => { n++; if (performance.now() - t > 2000) r(n / 2); else requestAnimationFrame(k); }; requestAnimationFrame(k); })); ok(`frame rate at ${s}`, f > 55, `${f.toFixed(0)} fps`); }
  const ext = new Set(await p.evaluate(() => [...document.querySelectorAll('a[target=_blank]')].map((a) => a.href))); await p.context().close();

  // case studies
  const need = ['What it does', 'Why it exists', 'What I did', 'Features and their state', 'Architecture', 'Built with', 'What was hard', 'Where it goes next'];
  for (const s of slugs) {
    p = await page(); await p.goto(`${B}/work/${s}`); await walk(p); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ h: [...document.querySelectorAll('h2')].map((h) => h.textContent), broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src), over: document.documentElement.scrollWidth - innerWidth, tags: [...document.querySelectorAll('.features .tag')].map((t) => t.textContent), demo: !!document.querySelector('.demo'), ext: [...document.querySelectorAll('a[target=_blank]')].map((a) => a.href) })); r.ext.forEach((u) => ext.add(u));
    ok(`case ${s}: every section, no errors, no broken pictures`, need.every((n) => r.h.includes(n)) && !r.broken.length && !p.errs.length && r.over <= 0 && r.demo, [...need.filter((n) => !r.h.includes(n)), ...r.broken, ...p.errs].slice(0, 3).join(' | '));
    ok(`case ${s}: every feature has a state`, r.tags.length >= 5 && r.tags.every((t) => ['Working', 'Prototype', 'In progress', 'Planned'].includes(t)), [...new Set(r.tags)].join(', ')); await p.context().close();
  }
  p = await page(); await p.goto(`${B}/work/ai-shorts-studio`); await to(p, '.studio', 3); await p.waitForTimeout(2500); const v = await p.evaluate(() => { const v = document.querySelector('.screen video'); return [v.paused, v.currentTime]; }); ok('studio film plays on its timeline', !v[0] && v[1] > 0.3, v[1].toFixed(1) + ' s');
  await p.locator('.track > button').nth(4).click(); await p.waitForTimeout(500); ok('timeline seeks to a shot', await p.evaluate(() => document.querySelector('.screen video').currentTime) > 15);
  await p.locator('.gallery button').nth(1).click(); await p.waitForTimeout(300); const one = await p.locator('.lightbox figcaption span').first().innerText(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200); const two = await p.locator('.lightbox figcaption span').first().innerText(); await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok('gallery opens, moves with the keyboard, closes', one !== two && !(await p.locator('.lightbox').evaluate((d) => d.open)));
  await p.getByRole('link', { name: /^Next project/ }).click(); await p.waitForURL('**/vai-4'); await p.waitForTimeout(900); await p.getByRole('link', { name: /^Previous/ }).click(); await p.waitForURL('**/ai-shorts-studio'); await p.waitForTimeout(900); ok('next and previous project', (await p.evaluate(() => scrollY)) < 5);
  await p.getByRole('link', { name: 'Back to all work' }).click(); await p.waitForTimeout(1600); ok('back to all work', p.url().endsWith('/#work') && Math.abs(await p.evaluate(() => document.getElementById('work').getBoundingClientRect().top)) < 12); await live(p); ok('3D starts when arriving from another page', true); await p.context().close();
  p = await page(); await p.goto(`${B}/work/waterpaper`); await to(p, '.demo', 0); await p.mouse.move(1300, 400); await p.waitForTimeout(900); ok('phone tilts with the pointer', /rotate\((?!0)/.test((await p.locator('.tank .phone').getAttribute('style')) ?? '')); await p.context().close();

  // About follows the scroll: him, the particles and the words, forwards, stopped and backwards
  p = await page(); await p.goto(B); await live(p); const seen = () => p.evaluate(() => ({ told: document.querySelector('.about').classList.contains('told'), name: getComputedStyle(document.querySelector('.hero-copy')).visibility, word: +getComputedStyle(document.querySelector('.about h2')).opacity }));
  await to(p, '.about', 0.8); await p.waitForTimeout(2500); const mid = await seen(); await p.waitForTimeout(2500); const held = await seen(); ok('about: the portrait waits as long as the reader does', !mid.told && !held.told && mid.name === 'hidden' && mid.word < 0.05);
  await to(p, '.about', 1.6); await p.waitForTimeout(2500); const end = await seen(); ok('about: it becomes the words', end.told && end.word > 0.95 && (await p.locator('.about dt').count()) === 5);
  await to(p, '.about', 0.8); await p.waitForTimeout(2500); const back = await seen(); await to(p, '#top'); await p.waitForTimeout(2500); const home = await seen(); ok('about: scrolling back undoes it', !back.told && !home.told && home.name === 'visible'); ok('about: no errors', !p.errs.length, p.errs[0]); await p.context().close();
  for (const [w, h] of [[320, 568], [390, 844], [667, 375], [844, 390], [1024, 768], [1366, 650], [1920, 960]]) { // nothing cut off in the scenes that hold still
    p = await page({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900 }); await p.goto(B); await live(p); await p.waitForTimeout(900); const out = [];
    const fits = async (n, q) => { const r = await p.evaluate((q) => { const r = [...document.querySelectorAll(q)].map((e) => e.getBoundingClientRect()).filter((r) => r.width); return [Math.min(...r.map((r) => r.top)), Math.max(...r.map((r) => r.bottom)), Math.max(...r.map((r) => r.right))]; }, q); if (r[0] < 0 || r[1] > h + 1 || r[2] > w + 1) out.push(`${n} ${r.map(Math.round)}`); };
    await fits('hero', '.hero-copy > *, .director button'); for (let i = 0; i < 6; i++) { const at = (q, f) => p.evaluate(([q, f]) => { const e = document.querySelector(q); scrollTo({ top: e.getBoundingClientRect().top + scrollY + f * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, [q, f]); await at('.about', 0.8 + i * 0.045); await p.waitForTimeout(250); await fits(`about ${i}`, '.about h2, .about .now dd'); await at('.skills', (i + 1.1) / 6.6); await p.waitForTimeout(300); await fits(`skills ${i}`, '.skills-tabs, .skills-panel p, .skills-panel dl'); await at('.works', i ? (i + 0.1) / 5.6 : 0.02); await p.waitForTimeout(700); await fits(`works ${i}`, i ? '.piece.now a > *, .works-list' : '.works-head .display, .works-head .lead'); }
    await p.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' })); await p.waitForTimeout(300); await fits('contact', '.contact h2, .contact footer'); ok(`${w}x${h}: nothing is cut off`, !out.length, out.slice(0, 3).join(' | ')); await p.context().close();
  }

  // small screens
  for (const [w, h] of [[360, 740], [390, 844], [768, 1024]]) {
    p = await page({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await p.goto(B); await live(p); await walk(p);
    ok(`${w}x${h}: no sideways scroll, no errors`, (await p.evaluate(() => innerWidth)) === w && !p.errs.length, p.errs.slice(0, 2).join(' | '));
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(400);
    const c2 = await page({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); await c2.goto(`${B}/work/vai-4`); await walk(c2); ok(`${w}x${h}: case study fits`, (await c2.evaluate(() => innerWidth)) === w && !c2.errs.length, c2.errs[0]); await c2.context().close();
    await p.getByRole('button', { name: 'Menu' }).click(); await p.locator('#menu').getByRole('link', { name: 'Experience' }).click(); await p.waitForTimeout(1200); ok(`${w}x${h}: menu navigates and closes`, (await p.locator('#menu').isHidden()) && Math.abs(await p.evaluate(() => document.getElementById('experience').getBoundingClientRect().top)) < 14);
    const small = await p.evaluate(() => [...document.querySelectorAll('button, .btn, .link, .piece-go')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 40 && !e.closest('.track') && !e.closest('.gallery')).length); ok(`${w}x${h}: touch targets`, small === 0, `${small} too small`); await p.context().close();
  }
  // reduced motion, no WebGL, no JavaScript
  p = await page({ reducedMotion: 'reduce' }, false); await p.goto(B); await live(p); await p.waitForTimeout(500); ok('reduced motion: no opening, text at once', await p.getByRole('heading', { level: 1 }).isVisible() && !(await p.evaluate(() => document.documentElement.classList.contains('will-intro'))));
  await to(p, '#skills'); await p.getByRole('tab', { name: 'Mobile' }).click(); ok('reduced motion: about is simply there', await p.locator('.about dd').last().evaluate((e) => +getComputedStyle(e).opacity > 0.9 && getComputedStyle(e).visibility === 'visible')); ok('reduced motion: skills still work', (await p.locator('#skill-panel').innerText()).includes('Kotlin')); ok('reduced motion: the projects are a plain page of pictures', (await p.locator('.piece img:not(.fill)').count()) === 5 && (await p.locator('.works-list').count()) === 0); await walk(p); ok('reduced motion: no errors', !p.errs.length, p.errs.slice(0, 2).join(' | ')); await p.context().close();
  p = await page({}, false); await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }); await p.goto(B); await p.waitForTimeout(1500); ok('no WebGL: stills and full text', await p.evaluate(() => document.documentElement.classList.contains('no-3d') && document.documentElement.classList.contains('ready'))); ok('no WebGL: the projects are a plain page of pictures', (await p.locator('.piece img:not(.fill)').count()) === 5 && await p.evaluate(() => getComputedStyle(document.querySelector('.works-pin')).position !== 'sticky')); await to(p, '#about'); await p.waitForTimeout(1300); ok('no WebGL: about still arrives, with his picture behind it', await p.evaluate(() => +getComputedStyle(document.querySelector('.about .now dd')).opacity > 0.9 && [...document.querySelectorAll('.stage img')].every((i) => i.naturalWidth)), p.errs[0]); await p.context().close();
  p = await page({ javaScriptEnabled: false }); await p.goto(B); ok('no JavaScript: name and projects readable', await p.getByRole('heading', { level: 1 }).isVisible() && (await p.locator('.piece h3').count()) === 5); await p.context().close();

  // accessibility
  for (const r of ['/', '/work/ai-shorts-studio', '/work/vai-4']) { p = await page({ reducedMotion: 'reduce' }); await p.goto(B + r); await p.waitForTimeout(1500); await p.evaluate(axe); const a = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })); const s = a.violations.filter((x) => ['serious', 'critical'].includes(x.impact)); ok(`accessibility ${r}`, !s.length, s.map((x) => `${x.id}: ${x.nodes.slice(0, 4).map((n) => n.target).join(', ')}`).join(' | ')); await p.context().close(); }
  if (process.argv.includes('--links')) for (const u of [...ext]) { const s = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' } }).then((r) => r.status, () => 0); ok(`link ${u}`, s === 200 || (u.includes('linkedin') && s === 999), s); }
} catch (e) { bad++; console.log('FAIL  stopped:', e.message.split('\n')[0], e.stack.split('\n').find((l) => l.includes('verify.mjs'))); }
await b.close(); srv.kill(); console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
