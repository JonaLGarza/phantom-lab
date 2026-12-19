// Local GitHub Pages lookalike for e2e and Lighthouse CI: gzip, /dir -> /dir/ redirect, dir/index.html, 404 for anything missing.
// Usage: node scripts/serve-dist.mjs [dir=dist] [port=4174]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const root = process.argv[2] ?? 'dist';
const port = Number(process.argv[3] ?? 4174);
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.ico':'image/x-icon', '.xml':'application/xml', '.txt':'text/plain', '.pdf':'application/pdf', '.json':'application/json' };
http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split('?')[0]);
  if (!url.startsWith('/phantom-lab')) { res.writeHead(404); return res.end(); }
  let file = path.join(root, url.replace(/^\/phantom-lab/, ''));
  const status = 200;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!url.endsWith('/')) { res.writeHead(301, { Location: url + '/' }); return res.end(); }
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  const body = fs.readFileSync(file); const type = types[path.extname(file)] || 'application/octet-stream';
  const headers = { 'Content-Type': type, 'Cache-Control': 'max-age=600' };
  if (/text|javascript|svg|xml|json/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) {
    headers['Content-Encoding'] = 'gzip'; res.writeHead(status, headers); return res.end(zlib.gzipSync(body));
  }
  res.writeHead(status, headers); res.end(body);
}).listen(port, () => console.log(`serving ${root} at http://localhost:${port}/phantom-lab/`));
