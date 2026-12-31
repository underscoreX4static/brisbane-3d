// The town in steps (?etapes=1): what is around the start is whole, the far rest never went to the graphics card, it comes as one moves, and the picture is the same. node tests/etapes.cjs
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 420, height: 560 }, isMobile: true, hasTouch: true }), bad = []; p.on('pageerror', e => bad.push(e.stack)); p.on('console', m => /carres\.js|GL_INVALID|INVALID_/.test(m.text()) && bad.push(m.text())); await local(p);
  await p.addInitScript(() => { window.__still = window.__essai = window.__etapes = true; });
  const open = async () => { await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => window.city?.carres && window.city.online && window.city.ath, null, { timeout: 240000 }); await p.evaluate(() => {
    const c = city, S = c.carres, m = c.me, wait = ms => new Promise(r => setTimeout(r, ms));
    window.px = () => 2 * Math.tan(c.cam.fov * Math.PI / 360) / c.cam.zoom / c.renderer.domElement.height; window.lack = r => S.missing(c.cam.position, px(), r);
    window.go = (x, z, yaw = m.yaw) => { m.x = x; m.z = z; m.y = m.ty = c.height(x, z, 9); m.vx = m.vz = 0; m.yaw = yaw; for (let i = 0; i < 6; i++) c.update(.05); c.cam.updateMatrixWorld(); };
    window.rest = async r => { const t = performance.now(); let same = 0; while (same < 40 && performance.now() - t < 60000) { c.many.sort(c.renderer, c.cam); await wait(3); same = lack(r) || S.busy ? 0 : r ? 99 : same + 1; } return Math.round(performance.now() - t); };
  }); return p.evaluate(() => { go(city.me.x, city.me.z); return ({ from: city.begin, me: [city.me.x, city.me.z], manque: lack(), ...city.carres.stats }); }); };
  // somebody new: in front of Tequila Sunrise, and nothing visible is missing
  const one = await open(); console.log(JSON.stringify(one)); assert.equal(one.from.id, 'tequila'); assert.ok(Math.hypot(one.me[0] - one.from.x, one.me[1] - one.from.z) < 3); assert.equal(one.manque, 0); assert.ok(one.never > 60, `${one.never} MB only`); assert.ok(one.written > 50);
  console.log(`ok a newcomer: ${Math.round(one.never)} MB of far things never sent, nothing visible missing`);
  // the same picture as with everything in memory
  const places = await p.evaluate(async () => { const { retours } = await import('./departs.js'), w = await (await fetch('world.json')).json(); return retours(w.places); });
  const diff = await p.evaluate(async L => {
    const c = city, S = c.carres, G = c.renderer.getContext(), out = [], pic = () => { c.renderer.shadowMap.needsUpdate = true; c.render(); const w = G.drawingBufferWidth, h = G.drawingBufferHeight, d = new Uint8Array(w * h * 4); G.readPixels(0, 0, w, h, G.RGBA, G.UNSIGNED_BYTE, d); return d; };
    for (const [x, z, a] of L) { S.ready = true; go(x, z, a); await rest(); S.ready = false; for (let i = 0; i < 8; i++) pic(); const one = pic();      // the light settles after a jump
       const had = [...S.T.values()].map(t => [t, t.have]); for (const [t] of had) if (t.have < t.all) await S.set(t, t.all); const two = pic(); let k = 0; for (let i = 0; i < one.length; i += 4) if (Math.abs(one[i] - two[i]) + Math.abs(one[i + 1] - two[i + 1]) + Math.abs(one[i + 2] - two[i + 2]) > 12) k++; out.push(k / (one.length / 4)); for (const [t, n] of had) if (n < t.have) await S.set(t, n); S.ready = true; }
    return out; }, [[one.me[0], one.me[1], 0], [-20, -20, 0], [-300, 200, 2]]);
  console.log('ok pixels changed:', diff.map(v => (v * 100).toFixed(3) + ' %').join(', ')); for (const v of diff) assert.ok(v < .001);
  // hospital, police, home: how long until what is around is whole
  for (const q of places) { const [n, ms, left] = await p.evaluate(async q => { go(q.x, q.z, q.yaw); const n = lack(250), ms = await rest(250); return [n, ms, lack(250)]; }, q); console.log(`   ${q.n}: ${n} shapes in ${ms} ms`); assert.equal(left, 0); }
  console.log('ok hospital, police, home: whole');
  // second start, elsewhere: around where one was, and nothing is written again
  await p.evaluate(() => { localStorage.setItem('brisbane.ici', '[-300,200,2]'); }); const two = await open(); console.log(JSON.stringify(two)); assert.equal(two.from.id, 'repris'); assert.equal(two.manque, 0); assert.ok(two.written < 5, `${two.written} MB written again`); console.log(`ok second start: around where one was, ${two.written.toFixed(1)} MB written`);
  assert.deepEqual(bad, []); console.log('ok no errors'); await b.close(); close();
})().catch(e => { console.error(e.stack ?? e); process.exit(1); });
