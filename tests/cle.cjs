// The key of a character is never lost: a server that does not answer when the game starts does not send the player to the offline world, and a refused key is put aside, not thrown away. node tests/cle.cjs
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (health, answer) => {
    const c = await b.newContext({ viewport: { width: 500, height: 300 }, hasTouch: true }), p = await c.newPage(), joins = []; await local(p); let n = 0;
    await p.route('**/api/health', r => health(++n, r)); await p.routeWebSocket(/api\/live/, ws => { ws.onMessage(m => { if (m === 'ping') return; const j = JSON.parse(m); if (j.t === 'join') { joins.push(j); if (answer) ws.send(JSON.stringify(answer)); } }); });
    await p.addInitScript(() => { window.__still = window.__essai = true; if (!localStorage.getItem('brisbane.persos.2')) localStorage.setItem('brisbane.persos.2', JSON.stringify({ keys: { chauffeur: 'vraie-cle' }, cur: 'chauffeur', ids: { chauffeur: 'abc' } })); });
    await p.goto(url); await p.waitForFunction(() => window.city?.online, null, { timeout: 150000 }); await p.waitForTimeout(3000);
    await p.evaluate(() => { for (const f of city.hooks) try { f(1 / 30); } catch { /* not all is there */ } }); const r = await p.evaluate(() => ({ bag: JSON.parse(localStorage.getItem('brisbane.persos.2')), ask: !!document.querySelector('#persos[open]'), cash: document.getElementById('cash').textContent })); await c.close(); return { ...r, joins, n };
  };
  const a = await open((n, r) => r.abort()); console.log(JSON.stringify(a)); assert.equal(a.bag.keys.chauffeur, 'vraie-cle', 'the key stays when the server is silent'); assert.ok(!a.ask, 'no new character is offered'); assert.equal(a.joins[0]?.token, 'vraie-cle'); assert.ok(!/1.?000/.test(a.cash), 'no made-up amount while waiting: ' + a.cash); console.log('ok a silent server: the key stays');
  const c = await open((n, r) => n < 2 ? r.fulfill({ status: 503, body: 'x' }) : r.fulfill({ json: { online: true } })); assert.equal(c.bag.keys.chauffeur, 'vraie-cle'); assert.equal(c.joins[0]?.token, 'vraie-cle'); console.log('ok a hiccup: asks again, same character');
  const d = await open((n, r) => r.fulfill({ json: { online: true } }), { t: 'no', why: 'token' }); assert.ok(d.ask); assert.ok(!d.bag.keys.chauffeur); assert.equal(d.bag.lost?.[0]?.k, 'vraie-cle'); console.log('ok a refused key is put aside');
  const e = await open((n, r) => r.fulfill({ status: 404, body: '' })); assert.ok(e.ask); assert.equal(e.bag.keys.chauffeur, 'vraie-cle', 'the offline world does not touch the online keys'); console.log('ok without a server: another set of keys');
  await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
