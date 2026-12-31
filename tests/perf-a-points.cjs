// Points shared between triangles: to the last bit the same triangles in the same order, half the points, on every device. node tests/perf-a-points.cjs
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const load = async (q, touch = true) => { const c = await b.newContext({ viewport: { width: 420, height: 560 }, isMobile: touch, hasTouch: touch }), p = await c.newPage(), bad = []; p.on('pageerror', e => bad.push(e.stack)); p.on('console', m => /GL_INVALID|INVALID_/.test(m.text()) && bad.push(m.text())); await local(p); await p.addInitScript(() => { window.__still = window.__essai = true; });
    await p.goto(url.replace(/[/]$/, '') + '/index.html' + q, { waitUntil: 'commit' }); await p.waitForFunction(() => window.city?.online && window.city.ath, null, { timeout: 180000 }); return { p, bad, end: () => c.close() }; };
  const count = p => p.evaluate(async () => { const { shared } = await import(new URL('leger.js', document.baseURI)); return shared; });
  for (const [q, on] of [['', true], ['?points=0', false]]) { const a = await load(q, false); assert.equal((await count(a.p)).on, on); assert.deepEqual(a.bad, []); await a.end(); } console.log('ok on for a computer too, unless ?points=0');
  const { p, bad, end } = await load(''), s = await count(p); assert.ok(s.on && s.after < s.before * .6, JSON.stringify(s)); console.log(`ok ${(s.before / 1e6).toFixed(1)} million points, ${(s.after / 1e6).toFixed(1)} kept, in ${s.ms.toFixed(0)} ms`);
  // shapes made up here, with corners in common, packed as slim() does: undone, they are the same bits
  const wrong = await p.evaluate(async () => {
    const T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'), { share } = await import(new URL('leger.js', document.baseURI)); let wrong = 0;
    for (const size of [900, 9000, 300000]) {
      const g = new T.BufferGeometry(), pos = new Float32Array(size * 3), nor = new Int8Array(size * 4), col = new Uint16Array(size * 4), uv = new Float32Array(size * 2);
      for (let i = 0; i < size; i++) { const k = Math.floor(Math.random() * size / 4); pos.set([k * .37, k % 7, -k % 11], i * 3); nor.set([k % 100, 3, 5, 0], i * 4); col.set([k % 65535, 9, 9, 0], i * 4); uv.set([k / 3, .1], i * 2); }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(nor, 4), 3, 0, true)); g.setAttribute('color', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(col, 4), 3, 0, true)); g.setAttribute('aU', new T.BufferAttribute(uv, 2));
      const was0 = [pos, nor, col, uv].map(a => a.slice());      // share() gives the old lists back at once
      if (!share(g)) { wrong++; continue; } const I = g.index.array; if (I.length !== size) wrong++;
      for (const [k, was, w] of [['position', was0[0], 3], ['normal', was0[1], 4], ['color', was0[2], 4], ['aU', was0[3], 2]]) { const A = g.attributes[k], now = A.isInterleavedBufferAttribute ? A.data.array : A.array; for (let i = 0; i < size; i++) for (let j = 0; j < w; j++) if (now[I[i] * w + j] !== was[i * w + j]) wrong++; }
      if (!g.attributes.normal.normalized || !g.attributes.color.normalized) wrong++;
    }
    return wrong; }); assert.equal(wrong, 0); console.log('ok the same triangles, to the last bit');
  assert.deepEqual(bad, []); console.log('ok no errors'); await end(); await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
