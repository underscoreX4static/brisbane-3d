// Pictures are drawn when they are first seen and given back right after (lazy in leger.js). Drawn again, they must be the same, and hardly any may be held. node tests/images.cjs
const { chromium } = require('playwright'), assert = require('assert'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 414, height: 896 }, isMobile: true, hasTouch: true }), E = []; p.on('pageerror', e => E.push(e.message)); await local(p);
  await p.addInitScript(() => { window.__still = window.__essai = true; const C = window.C = [], cr = document.createElement.bind(document); document.createElement = (n, ...a) => { const e = cr(n, ...a); if (n === 'canvas') C.push(new WeakRef(e)); return e; }; });
  await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => window.city?.online && city.ath, null, { timeout: 200000 });
  const r = await p.evaluate(async () => {
    for (const y of [0, 1.6, 3.1, 4.7]) { city.me.yaw = y; city.update(.05); city.render(); } await new Promise(q => setTimeout(q, 500));
    let held = 0; for (const q of C) { const e = q.deref(); if (e) held += e.width * e.height * 4 / 1e6; }
    const T = new Set(); city.scene.traverse(o => { for (const m of [].concat(o.material ?? [])) for (const k in m) if (m[k]?.lazy) T.add(m[k]); });
    const sum = t => { const c = t.image, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 7; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3]) | 0; return h; }, L = [...T], A = L.map(sum); await new Promise(q => setTimeout(q, 50)); const B = L.map(sum);
    return { held: Math.round(held), n: L.length, bad: A.filter((a, i) => a !== B[i]).length };
  });
  assert.ok(r.n > 200, `only ${r.n} pictures`); assert.equal(r.bad, 0, 'a picture drawn twice is not the same'); assert.ok(r.held < 40, `${r.held} MB of canvases still held`); assert.deepEqual(E, []);
  console.log(`ok ${r.n} pictures, the same each time they are drawn, ${r.held} MB held`); await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
