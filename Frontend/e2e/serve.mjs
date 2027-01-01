// Serves the built application like the backend does: files as they are, index.html for every other address, and a strict
// Content-Security-Policy, so that a script or style that would be blocked in production is noticed here.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(
  process.env['ROOT'] ?? fileURLToPath(new URL('../dist/lets-date/browser', import.meta.url)),
);
const port = Number(process.env['PORT'] ?? 4211);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
};

if (!existsSync(join(root, 'index.html'))) {
  throw new Error('There is no build. Run "npm run build" first.');
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  if (pathname.startsWith('/api/') || pathname.startsWith('/hubs/')) {
    response.writeHead(404).end();
    return;
  }
  const wanted = normalize(join(root, decodeURIComponent(pathname)));
  const isFile = wanted.startsWith(root) && existsSync(wanted) && statSync(wanted).isFile();
  const file = isFile ? wanted : join(root, 'index.html');
  response.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
  });
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1');
