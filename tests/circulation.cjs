// Traffic: a calm town, closed streets during a race, and everything back afterwards. Plays alone. node tests/circulation.cjs [folder for pictures]
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs'), out = process.argv[2], only = !!process.env.MESURE;
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [];
  for (const [name, w, h] of [['iPad mini', 1133, 744], ['ordinateur', 1600, 1000]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, screen: { width: w, height: h }, hasTouch: w < 1200, isMobile: w < 1200 }), p = await c.newPage(); p.on('pageerror', e => bad.push(e.stack)); await local(p); await p.addInitScript(() => { window.__still = window.__essai = true; });
    await p.goto(url); await p.waitForFunction(() => window.city?.online && document.querySelector('#persos[open]'), null, { timeout: 120000 }); await p.click('[data-who=chauffeur]'); await p.waitForFunction(() => window.city.race); await p.waitForTimeout(2000);
    const js = (f, x) => p.evaluate(f, x), shot = async n => { if (!out) return; await js(() => { document.getElementById('load')?.remove(); city.render(); }); await p.screenshot({ path: `${out}/${name.split(' ')[0]}-${n}.png` }); };
    await js(() => { city.set.heure = 0; city.setLook('jour'); window.run = s => { for (let i = 0; i < s * 30; i++) city.update(1 / 30); }; window.live = () => city.cars.a.filter(o => o.x != null && !o.own); window.walls = () => { const S = new Set(); for (const L of city.walls.m.values()) for (const w of L) if (w.car) S.add(w); return S.size; }; });
    const town = await js(() => { const t = []; for (const [x, z] of [[-44, -20], [-560, 420], [-300, 200], [-150, 60]]) { const m = city.me; m.x = x; m.z = z; m.y = m.ty = city.groundY(x, z) + .1; run(20); let a = 0; for (let i = 0; i < 20; i++) { run(1); a += live().length / 20; } t.push(+a.toFixed(1)); } return { total: city.cars.n, moving: t, parked: city.street.parked.length, walls: walls() }; });
    console.log(name, 'en ville :', JSON.stringify(town)); await shot('ville');
    for (const id of ['centre', 'nuit']) {
      const r = await js(async id => { await city.online.call({ t: 'add', n: 3000 }); await city.race.launch(id, 'gr'); const R = city.race.now, C = R?.C; if (!C) return null; const near = (x, z, d) => C.P.some(q => Math.hypot(q[0] - x, q[1] - z) < d); const parked = city.street.parked.filter(q => !q.gone && !q.off && near(q.x, q.z, 11)).length; let seen = 0, most = 0, on = 0, n = 0;
        // carried along the course at 25 m/s, at the pace of a race
        for (let s = 0; s < 45 * 30; s++) { if (s > 130) { const q = C.at(Math.min(C.len - 60, (s - 130) / 30 * 25)); Object.assign(city.drive, { x: q.x, z: q.z, h: q.h, v: 25, vx: 25 * Math.sin(q.h), vz: 25 * Math.cos(q.h) }); R.i = q.i; R.next = Math.max(R.next, C.rings.findIndex(g => g.i > q.i)); } city.update(1 / 30); if (s % 15 === 0) { const L = live(); seen += L.length; most = Math.max(most, L.length); on += L.filter(o => near(o.x, o.z, 7)).length; n++; } if (!city.race.now) return 'stopped'; }
        return { parked, moving: +(seen / n).toFixed(1), most, onCourse: +(on / n).toFixed(2) }; }, id); console.log(name, id, JSON.stringify(r)); assert.ok(r && r !== 'stopped', id); await shot(id);
      if (!only) { assert.equal(r.parked, 0, 'no car parked along the course'); assert.ok(r.most <= Math.ceil(town.total * .25), 'few cars during a race'); assert.ok(r.onCourse < .05, 'nobody on the course'); }
      await js(() => city.race.stop());
    }
    if (!only) {
      const back = await js(() => { city.leaveCar(true); const m = city.me, go = (x, z) => { m.x = x; m.z = z; m.y = m.ty = city.groundY(x, z) + .1; run(25); }; go(-44, -20); go(-600, 900); go(-900, 200); go(-44, -20); return { parked: city.street.parked.filter(q => !q.off).length, off: city.street.parked.filter(q => q.off && Math.hypot(q.x + 44, q.z + 20) > 165).map(q => [q.x, q.z]), walls: walls(), moving: live().length }; }); console.log(name, 'après :', JSON.stringify(back));
      assert.ok(back.parked > town.parked * .95 && town.walls - back.walls === (town.parked - back.parked) * 4, 'parked cars are back, and solid'); assert.ok(back.moving > town.total * .25, 'traffic is back'); assert.ok(town.total < 45 && town.parked > 50, 'calm, not empty');
    }
    await c.close();
  }
  assert.deepEqual(bad, []); console.log('ok no errors'); await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
