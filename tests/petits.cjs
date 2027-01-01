// What is smaller than a pixel is not sent to the card: nothing of it without ?loin3d=1; with it, far fewer orders, the same picture, and everything put back after each one. node tests/petits.cjs ['&etapes=1']
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async q => {
    const p = await b.newPage({ viewport: { width: 640, height: 300 } }), bad = []; p.setDefaultTimeout(400000); p.on('pageerror', e => bad.push(e.message)); await local(p);
    await p.addInitScript(() => { window.__still = window.__essai = true; }); await p.goto(new URL('index.html' + q, url).href);
    await p.waitForFunction(() => window.city?.online && city.many && city.fleet?.stand && document.querySelector('#persos[open]')); await p.click('[data-who=chauffeur]'); await p.waitForTimeout(1500); return { p, bad };
  };
  const [no, yes] = await Promise.all([open(''), open('?loin3d=1' + (process.argv[2] ?? ''))]); assert.equal(await no.p.evaluate(() => !!city.petits), false); assert.deepEqual(no.bad, []); await no.p.close();
  const { out: r, lists } = await yes.p.evaluate(async () => {
    const C = city, R = C.renderer, G = R.getContext(), W = G.drawingBufferWidth, H = G.drawingBufferHeight, m = C.me, P = C.petits, out = []; C.set.heure = 0; C.setLook('jour', true);
    const first = P.L.length; P.wait = 0; C.render(); const later = P.L.length, t0 = performance.now(); P.list(); const cost = performance.now() - t0;
    const state = () => { let s = ''; C.scene.traverse(o => { s += +o.visible; }); return s; };
    const shot = on => { P.on = on; C.finish.k = 1; const I = R.info; I.autoReset = false; I.reset(); C.render(); I.autoReset = true; R.setRenderTarget(null); const px = new Uint8Array(W * H * 4); G.readPixels(0, 0, W, H, G.RGBA, G.UNSIGNED_BYTE, px); return { px, calls: I.render.calls }; };
    for (const [x, z, yaw] of [[398, -1490, 2.2], [441, 303, 1.01], [24, 33, .72]]) {
      const w = C.nearest(x, z, 80, w => w.cnet); for (let i = 0; i < 20; i++) { m.x = w.x; m.z = w.z; m.y = m.ty = C.groundY(w.x, w.z) + .15; m.yaw = yaw; m.pitch = 0; C.update(1 / 30); }
      for (let i = 0; i < 4; i++) shot(false); const a = shot(false), s = state(), c = shot(true), back = state() === s; let n = 0; for (let i = 0; i < a.px.length; i += 4) if (Math.max(Math.abs(a.px[i] - c.px[i]), Math.abs(a.px[i + 1] - c.px[i + 1]), Math.abs(a.px[i + 2] - c.px[i + 2])) > 30) n++;
      out.push({ before: a.calls, after: c.calls, back, off: P.off.length, n, all: W * H });
    } out.lists = [first, later, cost]; return { out, lists: out.lists };
  });
  console.log('list', lists.join(' ')); assert(lists[1] > lists[0]);
  console.log(r.map(q => `${q.before} -> ${q.after} orders, ${q.n} pixels of ${q.all}`).join('\n'));
  for (const q of r) { assert(q.after < q.before); assert(q.back); assert.equal(q.off, 0); assert(q.n < q.all * 1e-4, `${q.n} pixels`); } assert(r[0].after < r[0].before * .7); assert.deepEqual(yes.bad, []);
  await b.close(); close(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
