// Full screen: the button does it where the browser can, disappears, comes back; on an iPhone it shows the way to the home screen, once. node tests/ecran.cjs [folder]
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs'), out = process.argv[2];
const IOS = v => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${v} Mobile/15E148 Safari/604.1`;
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [];
  for (const [name, ua, width, height] of [['android', undefined, 844, 390], ['iphone-safari', IOS('Version/18.5'), 390, 700], ['iphone-chrome', IOS('CriOS/140.0'), 750, 340]]) {
    const c = await b.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, ...(ua && { userAgent: ua }) }), p = await c.newPage(); p.on('pageerror', e => bad.push(`${name} ${e.stack}`)); await local(p);
    await p.addInitScript(ios => { window.__still = window.__essai = true; if (ios) { delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; delete Element.prototype.webkitRequestFullScreen; } }, !!ua);
    await p.goto(url); await p.waitForFunction(() => window.city?.online && window.city.ath && window.city.ecran && document.querySelector('#persos[open]'), null, { timeout: 120000 }); await p.click('[data-who=chauffeur]'); await p.waitForFunction(() => window.city.jobs); await p.waitForTimeout(2500);
    const js = f => p.evaluate(f), shot = async n => { if (out) { await js(() => city.render()); await p.screenshot({ path: `${out}/ecran-${name}-${n}.png` }); } }; await js(() => { document.getElementById('load')?.remove(); document.body.classList.add('credits-vus'); for (let i = 0; i < 30; i++) city.update(1 / 30); });
    assert.deepEqual(await js(() => { const q = document.getElementById('grand').getBoundingClientRect(); return [q.width, q.height, document.elementFromPoint(q.left + 22, q.top + 22).closest('button')?.id]; }), [44, 44, 'grand'], name); await shot('bouton');
    if (!ua) { await p.click('#grand'); await p.waitForTimeout(400); assert.deepEqual(await js(() => [!!document.fullscreenElement, document.getElementById('grand').hidden, document.getElementById('plein').hidden]), [true, true, false]); await js(() => city.ecran.toggle()); await p.waitForTimeout(400); assert.deepEqual(await js(() => [!!document.fullscreenElement, document.getElementById('grand').hidden]), [false, false]); }
    else { await p.click('#grand'); await p.waitForTimeout(300); const t = await js(() => document.getElementById('guide').innerText); assert.match(t, /écran d’accueil/); assert.equal(/de Chrome/.test(t), /chrome/.test(name)); await shot('guide'); await p.click('#guide > button'); await p.waitForTimeout(200); assert.ok(await js(() => document.getElementById('grand').hidden && !document.getElementById('plein').hidden), 'seen once, then only in the phone'); }
    console.log('ok', name); await c.close();
  }
  assert.deepEqual(bad, []); console.log('ok no errors'); await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
