// The start on phones: no file an older iPhone refuses to read, a message when the game cannot be read,
// the step where the last start died, and room to start with little memory. node tests/lancement.cjs
const { chromium } = require('playwright'), assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { serve, local } = require('./serve.cjs'), dir = path.join(__dirname, '../public');

for (const f of fs.readdirSync(dir).filter(f => /\.(js|html)$/.test(f))) {
  const at = fs.readFileSync(path.join(dir, f), 'utf8').search(/\(\?<[=!]/);
  assert.equal(at, -1, `${f} has a look-behind, iOS before 16.4 refuses the whole file`);
}
console.log('ok nothing an older iPhone cannot read');

const gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const phone = { viewport: { width: 428, height: 746 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_6 like Mac OS X) AppleWebKit/605.1.15 Version/15.6 Mobile/15E148 Safari/604.1' };
(async () => {
  const { url, close } = await serve();
  let b = await chromium.launch({ args: gl }), p = await b.newPage(phone);
  await local(p);
  await p.route('**/main.js', r => r.fulfill({ contentType: 'text/javascript', body: 'const a = ;' }));
  await p.goto(url); await p.waitForSelector('#pourquoi');
  assert.match(await p.textContent('#msg'), /à jour/); assert.match(await p.textContent('#pourquoi'), /15\.6/);
  console.log('ok a phone that cannot read the game says so');

  await p.evaluate(() => localStorage.setItem('brisbane.charge', JSON.stringify({ at: Date.now() - 9000, t: Date.now(), n: 1, step: 'Construction des immeubles' })));
  await p.addInitScript(() => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem('brisbane.charge', JSON.stringify({ at: Date.now() - 9000, t: Date.now(), n: 1, step: 'Construction des immeubles' })); } });
  await p.reload(); await p.waitForSelector('#load p >> text=Dernier essai');
  assert.match(await p.textContent('#load'), /arrêté à : Construction des immeubles.*Essai n° 2/);
  console.log('ok the next start says where the last one died'); await b.close();

  b = await chromium.launch({ args: [...gl, '--js-flags=--max-old-space-size=300'] }); p = await b.newPage(phone); const bad = [];
  p.on('pageerror', e => bad.push(e.stack)); await local(p);
  await p.addInitScript(() => { window.__still = window.__essai = true; });
  await p.goto(url); await p.waitForFunction(() => window.city?.online && window.city.ath, null, { timeout: 150000 });
  const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('brisbane.charge')));
  assert.equal(kept.ok, 1); assert.deepEqual(bad, []);
  console.log('ok the city is built with 300 MB'); await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
