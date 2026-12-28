// The button that compares two versions: hidden for everybody, does both tests by itself, puts the player and the hour back. node tests/comparer.cjs [picture]
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), at = url.replace(/[/]$/, '') + '/index.html', b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 300 }, hasTouch: true }), bad = []; p.on('pageerror', e => bad.push(e.stack)); await local(p); await p.addInitScript(() => { window.__essai = true; });
  const ready = () => p.waitForFunction(() => window.city?.online && window.city.ath && !document.getElementById('load'), null, { timeout: 150000 });
  await p.goto(at, { waitUntil: 'commit' }); await p.waitForSelector('#persos[open]', { timeout: 150000 }); await p.click('[data-who=chauffeur]'); await ready(); assert.equal(await p.locator('#comparer').count(), 0); console.log('ok nothing for the others');
  await p.goto(at + '?test=1', { waitUntil: 'commit' }); await ready(); await p.waitForSelector('#comparer'); await p.waitForTimeout(1500);
  const state = () => p.evaluate(() => [Math.round(city.me.x), Math.round(city.me.z), city.set.heure, !!city.essai]), was = await state();
  await p.evaluate(() => document.getElementById('comparer').click()); await p.waitForSelector('#essai dl', { timeout: 560000 });
  const t = await p.inputValue('#essai textarea'); console.log(t.split('\n').slice(0, 8).join('\n')); assert.ok(/partagés : non[^]*partagés : oui/.test(t)); assert.ok(!/NaN|undefined/.test(t));
  const now = await state(); assert.ok(Math.hypot(now[0] - was[0], now[1] - was[1]) < 4, `${now} / ${was}`); assert.deepEqual(now.slice(2), was.slice(2)); assert.equal(await p.evaluate(() => sessionStorage.getItem('brisbane.compare')), null); console.log('ok player and hour put back');
  if (process.argv[2]) { await p.setViewportSize({ width: 744, height: 1043 }); await p.screenshot({ path: process.argv[2] }); }
  assert.deepEqual(bad, []); console.log('ok no errors'); await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
