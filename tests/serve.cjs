// A static server for public/, and three.js + fonts from disk so that tests need no outside network.
const fs = require('fs'), http = require('http'), path = require('path'), R = path.join(__dirname, '../public');
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
exports.serve = () => new Promise(ok => { const s = http.createServer((q, r) => { const f = path.join(R, q.url === '/' ? 'index.html' : path.normalize(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => ok({ url: `http://localhost:${s.address().port}/`, close: () => s.close() })); });
exports.local = async page => {
  const three = path.join(process.env.THREE_DIR || path.join(__dirname, '../node_modules/three'), 'build');
  if (fs.existsSync(three)) await page.route('https://cdn.jsdelivr.net/npm/three@*/build/*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(three, path.basename(new URL(r.request().url()).pathname))) }));
  await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
};
