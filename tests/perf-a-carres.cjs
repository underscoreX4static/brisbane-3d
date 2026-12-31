// What is far leaves the memory, comes back in time even at 200 km/h, and the picture stays the same. node tests/perf-a-carres.cjs
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 420, height: 560 }, isMobile: true, hasTouch: true }), bad = []; p.on('pageerror', e => bad.push(e.stack)); p.on('console', m => /carres\.js|GL_INVALID|INVALID_/.test(m.text()) && bad.push(m.text())); await local(p);
  await p.addInitScript(() => { window.__still = window.__essai = window.__carres = true; });
  await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => window.city?.carres && window.city.online && window.city.ath, null, { timeout: 180000 });
  await p.evaluate(() => {
    const c = city, S = c.carres, m = c.me, wait = ms => new Promise(r => setTimeout(r, ms));
    window.go = (x, z, yaw = m.yaw) => { m.x = x; m.z = z; m.y = m.ty = c.height(x, z, 9); m.vx = m.vz = 0; m.yaw = yaw; };
    window.rest = async () => { let last = -1, same = 0; for (let i = 0; i < 1500 && same < 30; i++) { c.many.sort(c.renderer, c.cam); await wait(3); const k = S.stats.left + S.stats.back; same = k === last && !S.busy ? same + 1 : 0; last = k; } };
    // what this picture needs and does not have
    window.missing = () => { const at = c.cam.getWorldPosition(c.me.p_ ??= c.cam.position.clone()), px = 2 * Math.tan(c.cam.fov * Math.PI / 360) / c.cam.zoom / c.renderer.domElement.height; let n = 0; for (const t of S.T.values()) if (S.wanted(t, at, px, 1, 0) > t.have) n++; return n; };
  });
  const places = [[-20, -20, 0], [-300, 200, 2], [-480, -200, 1]], shoot = async on => { const out = []; for (const [x, z, a] of places) out.push(await p.evaluate(async ([x, z, a, on]) => {
    const c = city; go(x, z, a); c.carres.ready = true; for (let i = 0; i < 6; i++) c.update(.05); await rest(); const G = c.renderer.getContext(); c.renderer.shadowMap.needsUpdate = true; c.update(0); c.render(); c.renderer.setRenderTarget(null);
    return [missing(), Math.round(c.carres.stats.away)]; }, [x, z, a, on])); return out; };
  const seen = await shoot(true); for (const [miss, away] of seen) { assert.equal(miss, 0); assert.ok(away > 40, `${away} MB only`); } console.log('ok far things have left:', seen.map(q => q[1] + ' MB').join(', '));
  // the same picture with everything back in memory (the first pictures after a jump still settle by themselves: not compared)
  const diff = await p.evaluate(async places => {
    const c = city, S = c.carres, G = c.renderer.getContext(), out = [], pic = () => { c.renderer.shadowMap.needsUpdate = true; c.render(); const w = G.drawingBufferWidth, h = G.drawingBufferHeight, d = new Uint8Array(w * h * 4); G.readPixels(0, 0, w, h, G.RGBA, G.UNSIGNED_BYTE, d); return d; };
    for (const [x, z, a] of places) { go(x, z, a); S.ready = true; for (let i = 0; i < 6; i++) c.update(.05); await rest(); S.ready = false; pic(); pic(); const one = pic(); for (const t of S.T.values()) if (t.have < t.all) await S.set(t, t.all); const two = pic(); let k = 0; for (let i = 0; i < one.length; i += 4) if (Math.abs(one[i] - two[i]) + Math.abs(one[i + 1] - two[i + 1]) + Math.abs(one[i + 2] - two[i + 2]) > 12) k++; out.push(k / (one.length / 4)); }
    return out; }, places);
  console.log('ok pixels changed:', diff.map(v => (v * 100).toFixed(3) + ' %').join(', ')); for (const v of diff) assert.ok(v < .001);
  // across town at 200 km/h, 30 pictures a second
  const run = await p.evaluate(async () => {
    const c = city, S = c.carres; S.ready = true; go(-900, -500); c.update(.03); await rest(); S.stats.worst = 0; const A = [-900, -500], B = [100, 350], len = Math.hypot(B[0] - A[0], B[1] - A[1]); let late = 0, n = 0, most = 0; const was = S.stats.back;
    for (let s = 0; s < len; s += 55.6 / 30) { const t = performance.now(); go(A[0] + (B[0] - A[0]) * s / len, A[1] + (B[1] - A[1]) * s / len); c.cam.position.set(c.me.x, c.me.y + 3, c.me.z); c.cam.updateMatrixWorld(); c.many.sort(c.renderer, c.cam); const k = missing(); n++; if (k) late++; most = Math.max(most, k); await new Promise(r => setTimeout(r, Math.max(0, 33 - performance.now() + t))); }
    return { images: n, enRetard: late, auPlus: most, retours: S.stats.back - was, pire: +S.stats.worst.toFixed(1) }; });
  console.log('across town at 200 km/h:', JSON.stringify(run)); assert.ok(run.enRetard < run.images * .02, 'something came back too late');
  assert.deepEqual(bad, []); console.log('ok no errors'); await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
