// An update lands while the page loads: files of the old version are gone. The page must start again by itself once, then offer a button.
// Needs dist/ (node tools/build.mjs). node tests/update.cjs
const { chromium } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert'), { local } = require('./serve.cjs'), R = path.join(__dirname, '../dist'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
(async () => {
  let gone = () => false; const s = http.createServer((q, r) => { const f = path.join(R, q.url === '/' ? 'index.html' : path.normalize(q.url)); if (gone(q.url) || !f.startsWith(R) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }); await new Promise(ok => s.listen(0, ok)); const url = `http://localhost:${s.address().port}/`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const lost of ['style.css', 'phone.js', 'city.json']) {
    const c = await b.newContext({ viewport: { width: 844, height: 390 } }), p = await c.newPage(); await p.addInitScript(() => { window.__still = true; }); await local(p); let loads = 0; p.on('framenavigated', () => loads++);
    gone = u => u.endsWith(lost) && loads < 2; await p.goto(url); await p.waitForFunction(() => window.city, null, { timeout: 25000 }); assert.equal(loads, 2, lost); console.log('ok starts again by itself without', lost); await c.close();
  }
  const c = await b.newContext(), p = await c.newPage(); await local(p); gone = u => u.endsWith('phone.js'); await p.goto(url); await p.waitForSelector('#msg button', { timeout: 15000 }); console.log('ok offers a button when it still fails'); await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1); });
