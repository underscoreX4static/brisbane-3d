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
  console.log('ok the next start says where the last one died');
  await p.unroute('**/main.js'); await p.evaluate(() => { sessionStorage.removeItem('once'); localStorage.removeItem('brisbane.charge'); }); await p.addInitScript(() => { window.__still = window.__essai = true; }); await p.reload({ waitUntil: 'commit' }); await p.waitForFunction(() => window.city?.groundY, null, { timeout: 120000 });
  assert.equal(await p.evaluate(async () => (await import(new URL('leger.js', document.baseURI))).shared.on), true); console.log('ok after a start that died, the city is lighter');

  // the first picture comes a few things at a time, and at the end the same things are drawn as without it (details.js sets some aside itself)
  { const R = []; for (const steps of [false, true]) { const c = await b.newContext(phone); p = await c.newPage(); await local(p); await p.addInitScript(k => { window.__still = window.__essai = true; window.__images = k; }, steps);
      await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => JSON.parse(localStorage.getItem('brisbane.charge') || '{}').ok, null, { timeout: 200000 });
      R.push(await p.evaluate(() => { let off = 0; city.scene.traverse(o => { if (o.isMesh && !o.layers.mask) off++; }); return { off, trace: JSON.parse(localStorage.getItem('brisbane.charge')).trace }; })); await c.close(); }
    assert.equal(R[1].off, R[0].off, 'something stayed aside'); const t = R[1].trace; assert.ok(t.filter(k => /^images \d/.test(k)).length > 2 && t.some(k => /^image faite/.test(k)), t.join()); console.log('ok the first picture comes in steps, nothing left aside'); }
  // two starts died: the third waits, says where, and starts when asked
  { const c = await b.newContext(phone); p = await c.newPage(); await local(p);
    await p.addInitScript(() => { window.__still = window.__essai = true; if (!localStorage.fait) { localStorage.fait = 1; localStorage.setItem('brisbane.charge', JSON.stringify({ at: Date.now() - 9000, t: Date.now() - 1000, n: 2, step: 'Construction des immeubles', sub: 'monuments', trace: ['sol 1.2', 'monuments 7.9'] })); } });
    await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('#panne'); const t = await p.inputValue('#panne textarea'); assert.match(t, /arrêté 2 fois[^]*Dernière étape : monuments[^]*Après 8 s[^]*monuments 7\.9/); await p.waitForTimeout(4000); assert.equal(await p.evaluate(() => !!window.city), false);
    assert.equal(await p.locator('#panne button >> text=Jouer ma partie').count(), 0, 'no character yet, no link'); await p.click('#panne button >> text=Relancer'); await p.waitForFunction(() => window.city?.groundY, null, { timeout: 120000 }); const k = await p.evaluate(() => JSON.parse(localStorage.getItem('brisbane.charge')).trace); assert.ok(k.length > 15, k.join()); console.log('ok two dead starts: it stops, says where, and starts when asked. Steps:', k.join(', ')); await c.close(); }
  // the graphics chip gives up at every try: three tries, then a message, never a page that reloads for ever
  { const c = await b.newContext(phone); p = await c.newPage(); let loads = 0; p.on('framenavigated', () => loads++); await local(p);
    await p.addInitScript(() => { window.__essai = true; const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const g = o.call(this, t, ...a); if (/webgl/.test(t) && this.id === 'view' && !window.cut) { window.cut = g.getExtension('WEBGL_lose_context'); setTimeout(() => window.cut.loseContext(), 50); } return g; }; });
    await p.goto(url); await p.waitForFunction(() => /3 fois de suite/.test(document.getElementById('pourquoi')?.textContent), null, { timeout: 90000 });
    const n = loads; await p.waitForTimeout(8000); assert.equal(n, 3); assert.equal(loads, 3); assert.ok(await p.isVisible('#carton button')); await c.close(); console.log('ok the graphics chip gives up: three tries, then a message'); }
  // a font that never comes does not hold the game back, a library that never comes is told
  { const c = await b.newContext(phone); p = await c.newPage(); await local(p); await p.route('https://cdn.jsdelivr.net/**', () => { });
    await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('#pourquoi', { timeout: 45000 }); assert.match(await p.textContent('#pourquoi'), /30 secondes/); await c.close(); console.log('ok a start that hangs says so'); }
  // a file of the game lost on the way: asked for again, and the game starts by itself. Google's sheet that never comes holds nothing back
  { const c = await b.newContext(phone); p = await c.newPage(); await local(p); let n = 0; await p.route('**/signs.js', r => { if (n++) r.continue(); }); await p.route('https://fonts.googleapis.com/**', () => { });
    await p.addInitScript(() => { window.__still = window.__essai = true; const f = () => { for (const s of ['signs.js', 'kit.js']) document.head?.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: s })); }; document.addEventListener('readystatechange', () => document.readyState === 'interactive' && f()); });
    await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => window.city?.groundY, null, { timeout: 120000 }); assert.ok(n > 1); await c.close(); console.log('ok a lost file is asked for again, and the game starts by itself'); }
  // it never comes: which one is said
  { const c = await b.newContext(phone); p = await c.newPage(); await local(p); await p.route('**/signs.js', () => { }); await p.addInitScript(() => document.addEventListener('readystatechange', () => document.readyState === 'interactive' && document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: 'signs.js' }))));
    await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('#pourquoi', { timeout: 60000 }); assert.match(await p.textContent('#pourquoi'), /signs\.js/); await c.close(); console.log('ok a file that never comes is named'); }
  await b.close();

  b = await chromium.launch({ args: [...gl, '--js-flags=--max-old-space-size=300'] }); p = await b.newPage(phone); const bad = [];
  p.on('pageerror', e => bad.push(e.stack)); await local(p);
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '@font-face{font-family:Figtree;font-weight:500 700;src:url(https://fonts.gstatic.com/f.woff2)}' })); await p.route('https://fonts.gstatic.com/**', () => { });
  await p.addInitScript(() => { window.__still = window.__essai = true; });
  await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => window.city?.online && window.city.ath, null, { timeout: 150000 });
  const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('brisbane.charge')));
  assert.equal(kept.ok, 1); assert.deepEqual(bad, []);
  console.log('ok the city is built with 300 MB, and without waiting for a font that never comes'); await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
