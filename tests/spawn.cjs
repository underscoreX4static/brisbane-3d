// One appears where one left, once: the film stays until then, and nobody is seen in Felix Street first. node tests/spawn.cjs
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 320 }, hasTouch: true }), bad = []; p.on('pageerror', e => bad.push(e.stack)); await local(p);
  await p.addInitScript(() => {
    window.__essai = true; window.seen = [];
    // where one stands every time the town can be seen
    setInterval(() => { const l = document.getElementById('load'); if (window.city?.me && (!l || l.classList.contains('off'))) seen.push([Math.round(city.me.x), Math.round(city.me.z)]); }, 30);
  });
  const ready = () => p.waitForFunction(() => window.city?.online?.me?.who && !document.getElementById('load'), null, { timeout: 150000 });
  await p.goto(url); await p.waitForSelector('#persos[open]', { timeout: 150000 }); console.log('ok a newcomer sees who can be played');
  await p.click('[data-who=chauffeur]'); await p.waitForFunction(() => window.city?.online?.me?.who, null, { timeout: 60000 });
  const go = (x, z) => p.evaluate(async ([x, z]) => { const m = city.me; m.x = x; m.z = z; m.y = m.ty = city.height(x, z, 9); m.vx = m.vz = 0; await new Promise(r => setTimeout(r, 2500)); return [m.x, m.z]; }, [x, z]);
  const [x, z] = await go(-300, 200); await p.reload(); await ready(); await p.waitForTimeout(1500);
  const S = await p.evaluate(() => seen); assert.ok(S.length); for (const [a, c] of S) assert.ok(Math.hypot(a - x, c - z) < 6, `seen at ${a},${c} instead of ${x},${z}`);
  console.log('ok back where one left, and seen nowhere else');
  // left inside a wall: next to it, not at the other end of town
  const wall = await p.evaluate(() => { for (let r = 5; r < 120; r += 2) for (let k = 0; k < 16; k++) { const a = -300 + Math.sin(k * .39) * r, c = 200 + Math.cos(k * .39) * r; if (city.solidAt(a, c)) return [a, c]; } });
  await p.evaluate(([a, c]) => { const k = Object.keys(localStorage).find(k => /"players"/.test(localStorage.getItem(k)) && /"pos"/.test(localStorage.getItem(k))), o = JSON.parse(localStorage.getItem(k)); addEventListener('pagehide', () => { for (const q of Object.values(o.players)) q.pos = [a, 0, c, 0]; localStorage.setItem(k, JSON.stringify(o)); }); }, wall);
  await p.reload(); await ready(); const at = await p.evaluate(() => [city.me.x, city.me.z, !!city.solidAt(city.me.x, city.me.z)]); assert.ok(Math.hypot(at[0] - wall[0], at[1] - wall[1]) < 50 && !at[2], `${at} for ${wall}`); console.log('ok left inside a wall: next to it');
  assert.deepEqual(bad, []); console.log('ok no errors'); await b.close(); close();
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
