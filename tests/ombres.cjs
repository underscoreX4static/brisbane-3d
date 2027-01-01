// The shadows of what stands still are kept (ombres.js): the shadow picture must be the same as when all of it is drawn, and take fewer orders. node tests/ombres.cjs
const { chromium } = require('playwright'), assert = require('assert'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 428, height: 757 }, isMobile: true, hasTouch: true }), E = []; p.on('pageerror', e => E.push(e.message)); p.on('console', m => /GL_INVALID|INVALID_|incomplete/i.test(m.text()) && E.push(m.text().slice(0, 200))); await local(p);
  await p.addInitScript(() => { window.__still = window.__essai = true; }); await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => window.city?.online && city.ath, null, { timeout: 200000 }); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => {
    const c = city, R = c.renderer, S = R.shadowMap, sh = c.shadows, G = R.getContext(), I = R.info, out = { worst: 0, all: 0, add: 0, n: 0, stats: sh.stats, looks: 0 }, sun = sh.sun;
    const read = () => { const m = sun.shadow.map, a = new Uint8Array(m.width * m.height * 4); R.readRenderTargetPixels(m, 0, 0, m.width, m.height, a); return a; };
    let calls = 0; const base = S.render; S.render = function (...a) { const n = I.render.calls; base.apply(this, a); const k = I.render.calls - n; if (k) calls = k; }; I.autoReset = false;
    const draw = on => { sh.on = on; S.needsUpdate = true; I.reset(); c.render(); return calls; };
    for (const [x, z, car] of [[-83, -656], [-300, 200], [-12, -228], [-973, -313]]) {
      c.me.x = x; c.me.z = z; c.me.y = c.me.ty = c.groundY(x, z); c.me.yaw = .7; for (let i = 0; i < 30; i++) c.update(1 / 30); for (let i = 0; i < 60; i++) draw(true);
      for (let k = 0; k < 12; k++) {
        c.me.x += 1.1; c.me.z += .6; c.me.y = c.me.ty = c.groundY(c.me.x, c.me.z); for (let i = 0; i < 4; i++) c.update(1 / 30);
        const before = sh.stats.added, a = draw(true), quick = sh.stats.added > before, A = read(), z = draw(false), B = read(); let d = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) > 1 || Math.abs((A[i] - B[i]) * 256 + A[i + 1] - B[i + 1]) > 40) d++;
        out.worst = Math.max(out.worst, d / (A.length / 4)); out.looks++; if (quick) { out.n++; out.add += a; out.all += z; }
      }
    }
    // one thing takes the place of another between two pictures: the first must be let go at once
    sh.on = true; draw(true); const near = sh.moving.children.find(o => o.isMesh && o.parent === c.scene && !o.isInstancedMesh && !o.isSkinnedMesh), make = () => { const o = new near.constructor(near.geometry, near.material); o.castShadow = true; o.position.set(c.me.x, c.me.y + 1, c.me.z); c.scene.add(o); return o; };
    const one = make(); draw(true); c.scene.remove(one); const two = make(); draw(true); out.swap = [sh.moving.children.includes(one), sh.moving.children.includes(two)]; c.scene.remove(two); draw(true); return out; });
  console.log(JSON.stringify(r)); assert.deepEqual(E, []); assert.deepEqual(r.swap, [false, true], 'what has left the street still throws a shadow'); assert.ok(r.n > r.looks * .5, 'the kept part is hardly ever used'); assert.ok(r.worst < .002, `${(r.worst * 100).toFixed(3)} % of the shadow picture differs`); assert.ok(r.add < r.all * .6, 'not many orders spared');
  console.log(`ok same shadows (${(r.worst * 100).toFixed(3)} % at worst), ${Math.round(r.all / r.n)} orders for all of it, ${Math.round(r.add / r.n)} with the still part kept`); await b.close(); close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
