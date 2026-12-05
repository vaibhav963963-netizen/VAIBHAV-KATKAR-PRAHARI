/* Renders every route to static HTML, so text and links arrive before any JavaScript runs. */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { render, routes, metaFor } from '../dist-ssr/entry-server.js';

const tpl = await readFile('dist/index.html', 'utf8');
const font = (await readdir('dist/assets')).find((f) => f.startsWith('bebas-neue-latin-400'));
const preload = `<link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin />`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
for (const url of [...routes, '/404']) {
  const m = metaFor(url);
  const html = tpl
    .replace('<!--app-->', () => render(url))
    .replace('</title>', `</title>
    ${preload}`)
    .replace(/<title>.*?<\/title>/, `<title>${esc(m.title)}</title>`)
    .replace('name="description" content=""', `name="description" content="${esc(m.description)}"`)
    .replace('property="og:title" content=""', `property="og:title" content="${esc(m.title)}"`)
    .replace('property="og:description" content=""', `property="og:description" content="${esc(m.description)}"`);
  const file = url === '/' ? 'dist/index.html' : url === '/404' ? 'dist/404.html' : `dist${url}/index.html`;
  await mkdir(file.replace(/\/[^/]+$/, ''), { recursive: true });
  await writeFile(file, html);
  console.log(file, `${(html.length / 1024).toFixed(1)} kB`);
}
await rm('dist-ssr', { recursive: true, force: true });
