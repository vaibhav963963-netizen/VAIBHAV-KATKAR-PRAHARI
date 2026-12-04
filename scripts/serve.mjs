/* Small static server for the built site: gzip, correct types, real 404s. Same behaviour as Netlify or Vercel static hosting. */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { createGzip } from 'node:zlib';

const root = join(import.meta.dirname, '..', 'dist'), port = Number(process.env.PORT || 4330);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.txt': 'text/plain', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const isFile = async (f) => { try { return (await stat(f)).isFile(); } catch { return false; } };

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\]?\.\.)+/, '');
  let file = join(root, path), code = 200;
  if (!file.startsWith(root)) { res.writeHead(400).end(); return; }
  if (!(await isFile(file))) file = join(root, path, 'index.html');
  if (!(await isFile(file))) { file = join(root, '404.html'); code = 404; }
  const ext = extname(file), size = (await stat(file)).size, head = { 'content-type': types[ext] ?? 'application/octet-stream', 'cache-control': path.startsWith('/assets') || path.startsWith('\\assets') ? 'public, max-age=31536000, immutable' : 'no-cache' };
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '');
  if (range) { const a = +range[1], b = range[2] ? +range[2] : size - 1; res.writeHead(206, { ...head, 'content-range': `bytes ${a}-${b}/${size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1 }); createReadStream(file, { start: a, end: b }).pipe(res); return; }
  if (['.html', '.js', '.css', '.svg', '.txt'].includes(ext)) { res.writeHead(code, { ...head, 'content-encoding': 'gzip' }); createReadStream(file).pipe(createGzip()).pipe(res); return; }
  res.writeHead(code, { ...head, 'content-length': size, 'accept-ranges': 'bytes' }); createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
