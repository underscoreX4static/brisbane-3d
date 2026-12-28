// Petrol: pumps can be reached by car, the tank empties, an empty car crawls, filling up works and is remembered.
// node tests/fuel.cjs
const { chromium } = require('playwright'), assert = require('assert'), { serve, local } = require('./serve.cjs');
(async () => {
  const s = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 667, height: 331 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(), bad = [];
  p.on('pageerror', e => bad.push(e.message)); await local(p); await p.addInitScript(() => { window.__still = true; }); await p.goto(s.url); await p.waitForFunction(() => window.city?.fuel, null, { timeout: 120000 }); await p.waitForTimeout(500);
  const step = n => p.evaluate(n => { for (let i = 0; i < n; i++) city.update(.03); }, n), sites = await p.evaluate(() => city.places.filter(q => q.c === 'fuel').map(q => ({ n: q.n, x: q.x, z: q.z })));
  for (const q of sites) {
    // From the road in front to a pump, flood fill with room for a car.
    const r = await p.evaluate(q => {
      const w = city.nearest(q.x, q.z, 60), free = (x, z) => ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => city.solidAt(x + a, z + b)), seen = new Set(), st = [[Math.round(w.x), Math.round(w.z)]], hit = new Set(), own = city.fuel.pumps.filter(p => Math.hypot(p.x - q.x, p.z - q.z) < 25);
      while (st.length) { const [x, z] = st.pop(), k = x + ',' + z; if (seen.has(k) || Math.hypot(x - q.x, z - q.z) > 45 || !free(x, z)) continue; seen.add(k); own.forEach((p, i) => { if (Math.hypot(p.x - x, p.z - z) < 4) hit.add(i); }); st.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]); }
      return { own: own.length, hit: hit.size };
    }, q); assert.deepEqual(r, { own: 4, hit: 4 }, q.n); console.log('ok', q.n, 'four pumps reachable by car');
  }
  await p.evaluate(() => { city.enterCar('gr'); }); await step(3);
  const used = await p.evaluate(() => { const a = city.fuel.left('gr'), [x, z] = [city.me.x, city.me.z]; for (let i = 0; i < 100; i++) { city.drive.x = x; city.drive.z = z; city.drive.vx = 20 * Math.sin(city.drive.h); city.drive.vz = 20 * Math.cos(city.drive.h); city.update(.03); } return a - city.fuel.left('gr'); }); assert(used > .05 && used < 1, `used ${used}`); console.log('ok tank empties,', used.toFixed(2), 'litres in three seconds');
  await p.evaluate(() => { const m = city.fuel; m.set('gr', 0); }); await step(2); assert.equal(await p.evaluate(() => city.drive.power), .08); console.log('ok an empty car only crawls');
  await p.waitForFunction(() => window.city.race, null, { timeout: 60000 }); const raced = await p.evaluate(() => { const r = Object.getOwnPropertyDescriptor(city, 'race'), g = document.getElementById('fuel'), go = () => { for (let i = 0; i < 100; i++) { city.drive.vx = 20 * Math.sin(city.drive.h); city.drive.vz = 20 * Math.cos(city.drive.h); city.update(.03); } }, out = []; const still = () => { for (let i = 0; i < 15; i++) { city.drive.vx = city.drive.vz = 0; city.update(.03); } }; for (const n of [0, 3]) { city.fuel.set('gr', n); still(); out.push(g.checkVisibility()); const had = city.fuel.left('gr'); Object.defineProperty(city, 'race', { configurable: true, writable: true, value: { now: {} } }); go(); out.push(city.fuel.left('gr') === had, city.drive.power, g.checkVisibility()); Object.defineProperty(city, 'race', r); still(); out.push(g.checkVisibility()); } city.fuel.set('gr', 0); city.update(.03); return [...out, city.drive.power]; }); assert.deepEqual(raced, [true, true, 1, false, true, true, true, 1, false, true, .08]); console.log('ok a race burns nothing, shows no gauge, and gives the tank back as it was');
  await p.evaluate(() => { const q = city.fuel.pumps[0], g = city.garage.gr; city.drive.enter(g, q.x + 2.2, q.z + 2.2, 0, city.height(q.x, q.z, 60)); city.drive.v = 0; }); await step(4);
  assert.equal(await p.textContent('#ctx'), 'Mettre de l’essence'); await p.evaluate(() => city.fuel.fill()); await p.click('#counter li button'); await p.waitForTimeout(150); await step(160);
  const end = await p.evaluate(() => ({ l: city.fuel.left('gr'), p: city.drive.power, s: JSON.parse(localStorage.essence).gr })); assert(end.l > 49.9 && end.s > 49.9 && end.p === 1, JSON.stringify(end)); console.log('ok filled up and remembered'); assert.deepEqual(bad, []); await b.close(); s.close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
