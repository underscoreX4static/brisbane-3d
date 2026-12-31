// The trial of the V3: nothing of it without ?v3=1; with it, two buttons, fewer things sent to the card, a measure that ends and puts the player back. node tests/v3.cjs [picture.png]
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async q => {
    const p = await b.newPage({ viewport: { width: 640, height: 300 }, hasTouch: true, isMobile: true }), bad = []; p.setDefaultTimeout(400000); p.on('pageerror', e => bad.push(e.message)); await local(p);
    await p.addInitScript(() => { window.__still = window.__essai = true; window.__v3reglages = { tours: 2, images: 2, chauffe: 1, suite: 0 }; });
    await p.goto(new URL('index.html' + q, url).href); await p.waitForFunction(() => window.city?.online && city.many && city.fleet?.stand && document.querySelector('#persos[open]')); await p.click('[data-who=chauffeur]'); await p.waitForTimeout(2500); return { p, bad };
  };
  const [no, yes] = await Promise.all([open(''), open('?v3=1')]);
  assert.deepEqual(await no.p.evaluate(() => [!!city.v3, !!document.getElementById('v3')]), [false, false]); assert.deepEqual(no.bad, []); await no.p.close();
  const p = yes.p; await p.waitForSelector('#v3-choix'); assert.equal(await p.textContent('#v3-choix'), 'Sans V3');
  const walls = await p.evaluate(async () => { const c = { ...(await import('./v3.js')).murs.audit.counts }; delete c.facade; return [Object.keys(c).length, Object.values(c).reduce((a, b) => a + b)]; }); assert.deepEqual(walls, [15, 156]);
  await p.click('#v3-choix'); assert.equal(await p.textContent('#v3-choix'), 'Avec V3'); assert.equal(await p.evaluate(() => city.v3.enabled), true); await p.click('#v3-choix'); assert.equal(await p.evaluate(() => city.v3.enabled), false);
  if (process.argv[2]) { await p.evaluate(() => { document.getElementById('load')?.remove(); city.update(1 / 30); city.render(); }); await p.screenshot({ path: process.argv[2].replace('.png', '-boutons.png') }); }
  const at = await p.evaluate(() => [city.me.x, city.me.z, city.me.yaw]); await p.click('#v3-mesure'); await p.waitForSelector('dialog#essai[open]'); if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  const text = await p.inputValue('dialog#essai textarea'); console.log(text);
  assert.deepEqual(await p.evaluate(() => [city.me.x, city.me.z, city.me.yaw]), at); assert.deepEqual(await p.evaluate(() => [city.v3.enabled, city.v3.errors, !!city.essai]), [false, [], false]);
  const n = [...text.matchAll(/appels (\d+) → (\d+)/g)].map(m => [+m[1], +m[2]]); assert.equal(n.length, 6); for (const [a, c] of n) assert(c < a, `${a} → ${c}`); assert(!/inactive/.test(text)); assert.deepEqual(yes.bad, []);
  const [clear, noise, slow] = await p.evaluate(async () => { const { verdict } = await import('./v3.js'); return [verdict([[10, 8], [10, 8.2], [10, 8.1], [10, 10.1]]), verdict([[10, 8], [10, 12], [10, 8], [10, 12]]), verdict([[10, 12], [10, 12], [10, 12], [10, 12]])]; });
  assert.match(clear, /plus rapide/); assert.match(noise, /Pas de/); assert.match(slow, /plus lent/);
  await b.close(); close(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
