// Buildings from far away: what is thinner than a pixel is left out, and nobody can tell. Shadows: the same, for what is thinner than their grid.
// node tests/perf-a-details.cjs [folder for pictures]
const { chromium } = require('playwright'), assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { serve, local } = require(path.join(process.env.JEU || path.join(__dirname, '..'), 'tests/serve.cjs')), out = process.argv[2], old = !!process.env.JEU;
// name, x, z, direction, metres above the ground, tilt, light
const VIEWS = [['felix', 0, 12, 1.57], ['treasury', -560, 200, .7, 6], ['mall', -560, 420, .8], ['star', -640, 330, 2.4], ['valley', 1221, -560, .8, 3], ['pont', 60, 60, -1.5],
  ['skydeck-lagon', -590, 400, 2.93, 100, -.16], ['skydeck-ville', -590, 330, .35, 100, -.12], ['ciel', -300, 200, .6, 260, -.45], ['skydeck-nuit', -590, 400, 2.93, 100, -.16, 'nuit'], ['felix-soir', -44, -20, 3.14, 0, 0, 'soir']];
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }), p = await c.newPage(), bad = [];
  p.on('pageerror', e => bad.push(e.stack)); await local(p);
  await p.addInitScript(() => { window.__still = window.__essai = true; let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; });
  const t0 = Date.now(); await p.goto(url); await p.waitForFunction(() => window.city?.online && window.city.many && window.city.fleet?.stand && document.querySelector('#persos[open]'), null, { timeout: 200000 });
  console.log('ready in', Date.now() - t0, 'ms'); await p.click('[data-who=chauffeur]'); await p.waitForTimeout(2500);
  const R = await p.evaluate(async VIEWS => {
    document.getElementById('load')?.remove(); const R = city.renderer, G = R.getContext(), W = G.drawingBufferWidth, H = G.drawingBufferHeight, D = city.many.details, rows = []; city.set.heure = 0;
    const picture = shadow => {
      const i = R.info, auto = i.autoReset, draw = R.render; let main = 0, calls = 0; i.autoReset = false;
      R.render = (s, k) => { const a = i.render.triangles, n = i.render.calls; draw.call(R, s, k); if (s === city.scene && k === city.cam) { main = i.render.triangles - a; calls = i.render.calls - n; } };
      city.finish.k = 1; R.shadowMap.needsUpdate = shadow; i.reset(); city.render(); i.autoReset = auto; R.render = draw; R.setRenderTarget(null);
      const d = new Uint8Array(W * H * 4); G.readPixels(0, 0, W, H, G.RGBA, G.UNSIGNED_BYTE, d); return { main, calls, d, pic: G.canvas.toDataURL('image/jpeg', .92) };
    };
    const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 24) n++; return +(n / W / H * 100).toFixed(3); };
    for (const [n, x, z, yaw, up = 0, tilt = 0, light = 'jour'] of VIEWS) {
      const m = city.me; city.setLook(light); m.x = x; m.z = z; m.y = m.ty = city.groundY(x, z) + .15; m.vx = m.vz = 0; m.yaw = yaw; for (let i = 0; i < 70; i++) city.update(1 / 30);
      city.avatar.visible = !up; if (up) { city.cam.position.y += up; city.cam.rotateX(tilt); city.cam.updateMatrixWorld(); }
      const shots = on => { if (D) D.on = on; picture(true); const s = picture(true), q = picture(false); return { shadow: s.main - q.main, main: q.main, calls: q.calls, d: s.d, pic: s.pic }; };
      const a = shots(false), again = shots(false), s = D ? shots(true) : a;
      rows.push({ n, full: a.main, kept: s.main, calls: s.calls, shadowFull: a.shadow, shadowKept: s.shadow, changed: apart(a.d, s.d), noise: apart(a.d, again.d), pics: [a.pic, s.pic] });
    }
    if (D) D.on = true; return rows;
  }, VIEWS);
  for (const r of R) {
    console.log(r.n.padEnd(14), `picture ${r.full} -> ${r.kept} (${r.calls} calls), shadows ${r.shadowFull} -> ${r.shadowKept}, changed ${r.changed} % (noise ${r.noise} %)`);
    if (out) (old ? r.pics.slice(0, 1) : r.pics).forEach((q, i) => fs.writeFileSync(`${out}/${r.n}-${old ? 'main' : i ? 'apres' : 'avant'}.jpg`, Buffer.from(q.split(',')[1], 'base64')));
  }
  if (!old) for (const r of R) { assert.ok(r.kept <= r.full && r.shadowKept <= r.shadowFull, r.n); assert.ok(r.changed < 1, `${r.n}: ${r.changed} % changed`); }
  assert.deepEqual(bad, []); console.log('ok no errors'); await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
