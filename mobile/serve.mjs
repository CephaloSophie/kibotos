// Petit serveur statique des maquettes mobiles — aucune dépendance.
// Ne sert QUE les maquettes et les visuels des cartes : jamais .env, backups/ ni le code.
//   npm --prefix mobile run designs   →   http://127.0.0.1:4200/
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const ALLOWED = ['/mobile/designs/', '/public/images/'];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.md': 'text/plain; charset=utf-8',
};

export function startServer(port = 4200, host = '127.0.0.1') {
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/' || path === '/mobile/designs') { res.writeHead(302, { Location: '/mobile/designs/' }); return res.end(); }
    path = normalize(path);
    if (!ALLOWED.some((p) => path.startsWith(p))) { res.writeHead(404); return res.end('Introuvable'); }
    let file = join(ROOT, path);
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(body);
    } catch { res.writeHead(404); res.end('Introuvable'); }
  });
  return new Promise((ok) => server.listen(port, host, () => ok(server)));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4200);
  const host = process.env.HOST ?? '127.0.0.1';
  await startServer(port, host);
  console.log(`Maquettes Kibôtos : http://${host}:${port}/mobile/designs/`);
}
