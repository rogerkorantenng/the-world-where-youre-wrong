// Local server: the page from public/ and the same handler the Worker uses. `npm start`, then http://localhost:4700
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './handler.js';
import { memoryLimiter } from './limits.js';

const ROOT = fileURLToPath(new URL('../public', import.meta.url)), PORT = Number(process.env.PORT) || 4700;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
};
const LIMITER = memoryLimiter();

async function page(req, res, pathname) {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  let file; try { file = normalize(join(ROOT, decodeURIComponent(pathname))); } catch { return res.writeHead(400).end(); }
  if (file.endsWith(sep)) file += 'index.html';
  if (!file.startsWith(ROOT + sep) || file.includes('\0')) return res.writeHead(404).end('Not found');
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); }
}

async function api(req, res, url) {
  const parts = []; let size = 0;
  for await (const p of req) { size += p.length; if (size <= 20_001) parts.push(p); } // read it all, keep a little: the handler refuses it by length
  const headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
  headers.set('content-length', String(size));
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(parts);
  const answer = await handle(new Request(url, { method: req.method, headers, body }), {
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY, READER: process.env.READER, LIMITER, ADDRESS: req.socket.remoteAddress,
  });
  res.writeHead(answer.status, Object.fromEntries(answer.headers)); res.end(Buffer.from(await answer.arrayBuffer()));
}

export const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
    await (url.pathname.startsWith('/api/') ? api(req, res, url) : page(req, res, url.pathname));
  } catch { if (!res.headersSent) res.writeHead(400); res.end(); }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(PORT, () => console.log(`http://localhost:${PORT}`));
