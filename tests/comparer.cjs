// The button that compares two versions: hidden for everybody, does both tests by itself, puts the player and the hour back. node tests/comparer.cjs [picture]
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), at = url.replace(/[/]$/, '') + '/index.html', b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 200, height: 120 }, hasTouch: true }), bad = []; p.on('pageerror', e => bad.push(e.stack)); await local(p); await p.addInitScript(() => { window.__essai = true; });
  const ready = () => p.waitForFunction(() => window.city?.online && window.city.ath && !document.getElementById('load'), null, { timeout: 150000 });
  await p.goto(at, { waitUntil: 'commit' }); await p.waitForSelector('#persos[open]', { timeout: 150000 }); await p.click('[data-who=chauffeur]'); await ready(); assert.equal(await p.locator('#comparer').count(), 0); console.log('ok nothing for the others');
  await p.goto(at + '?test=1', { waitUntil: 'commit' }); await ready(); await p.waitForSelector('#comparer'); await p.waitForTimeout(1500);
  const state = () => p.evaluate(() => [Math.round(city.me.x), Math.round(city.me.z), city.set.heure, !!city.essai]), was = await state();
  await p.evaluate(() => document.getElementById('comparer').click()); // somebody walks and turns all along: it must change nothing
  let over = false; const nudge = (async () => { while (!over) { await p.evaluate(() => { if (!window.city?.essai) return; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); city.stick.y = -1; const e = document.elementFromPoint(150, 60), o = { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: 150, clientY: 60 }; e?.dispatchEvent(new PointerEvent('pointerdown', o)); e?.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: 90 })); e?.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: 90 })); }).catch(() => { }); await new Promise(r => setTimeout(r, 250)); } })();
  await p.waitForSelector('#essai dl', { timeout: 560000 }); over = true; await nudge;
  const t = await p.inputValue('#essai textarea'); console.log(t.split('\n').slice(0, 8).join('\n')); assert.ok(/partagés : non[^]*partagés : oui/.test(t)); assert.ok(!/NaN|undefined/.test(t));
  const spots = t.match(/Lieu .*/g), tri = t.match(/\d+ triangles/g); console.log(spots, tri); assert.equal(spots.length, 2); assert.equal(spots[0], spots[1]); assert.ok(/^Lieu -300,200 cap 2\.0/.test(spots[0]), spots[0]);
  { const d = await p.evaluate(async () => { const { doubt } = await import('./compare.js'), a = { at: [0, 0, 2], tri: 100, tout: [30], fin: [30] }; return [a, { ...a, at: [9, 0, 2] }, { ...a, tri: 125 }, { ...a, fin: [40] }].map(b => doubt(a, b)); }); assert.equal(d[0], null); assert.ok(d.slice(1).every(v => /refaire/.test(v)), String(d)); console.log('ok no verdict when the two tests differ'); }
  const now = await state(); assert.ok(Math.hypot(now[0] - was[0], now[1] - was[1]) < 4, `${now} / ${was}`); assert.deepEqual(now.slice(2), was.slice(2)); assert.equal(await p.evaluate(() => sessionStorage.getItem('brisbane.compare')), null); console.log('ok player and hour put back');
  if (process.argv[2]) { await p.setViewportSize({ width: 744, height: 1043 }); await p.screenshot({ path: process.argv[2] }); }
  assert.deepEqual(bad, []); console.log('ok no errors'); await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
