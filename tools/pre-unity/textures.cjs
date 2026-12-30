// Felix Street before and after the finer textures (uFin): same spots, same light, one page. Pictures, time of a frame, and what the start costs.
// node tools/pre-unity/textures.cjs <folder> [names of views, comma separated]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve, local } = require('../../tests/serve.cjs'), out = process.argv[2], only = process.argv[3]?.split(',');
const VIEWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'textures-vues.json')));
(async () => {
  fs.mkdirSync(out, { recursive: true }); const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }), bad = []; p.on('pageerror', e => bad.push(e.stack)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && bad.push(m.text().slice(0, 1500))); await local(p);
  await p.addInitScript(() => { window.__still = window.__essai = true; let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; }); await p.goto(url); await p.waitForFunction(() => window.city?.online && city.many && city.fleet?.stand && document.querySelector('#persos[open]'), null, { timeout: 200000 }); await p.click('[data-who=chauffeur]'); await p.waitForTimeout(1500); await p.addStyleTag({ content: 'body>*:not(canvas){visibility:hidden!important}' });
  for (const v of VIEWS.filter(v => !only || only.includes(v.n))) {
    const rows = await p.evaluate(async v => { window.__U ??= (await import('/kit.js')).U;
      const { me, renderer: R } = city, G = R.getContext(), px = new Uint8Array(4), U = window.__U, shot = () => { city.render(); R.setRenderTarget(null); G.readPixels(0, 0, 1, 1, G.RGBA, G.UNSIGNED_BYTE, px); }; city.set.heure = 0; city.setLook(v.l, true); const res = [];
      const hold = () => { me.x = v.p[0]; me.z = v.p[1]; me.y = me.ty = city.groundY(me.x, me.z) + .1; me.vx = me.vz = 0; me.yaw = v.p[2]; me.pitch = v.p[3]; }; for (let j = 0; j < 14; j++) { hold(); city.update(1 / 30); } city.avatar.visible = false;
      // one picture with, one without, in turn: what slows the machine down for a while slows both
      const T = [[], []]; for (const on of [0, 1]) { U.uFin.value.w = on; shot(); shot(); } for (let i = 0; i < 9; i++) for (const on of i % 2 ? [0, 1] : [1, 0]) { U.uFin.value.w = on; const t = performance.now(); shot(); T[on].push(performance.now() - t); }
      for (const on of [0, 1]) { U.uFin.value.w = on; for (let i = 0; i < 3; i++) shot(); city.render(); res.push({ on, ms: +T[on].sort((a, b) => a - b)[4].toFixed(1), pic: R.domElement.toDataURL('image/jpeg', .93) }); } return res; }, v);
    for (const r of rows) { fs.writeFileSync(path.join(out, `${v.n}-${r.on ? 'apres' : 'avant'}.jpg`), Buffer.from(r.pic.split(',')[1], 'base64')); } console.log(v.n, rows.map(r => r.ms).join(' -> '), 'ms');
  }
  console.log('erreurs', bad.length, bad[0] ?? ''); await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
