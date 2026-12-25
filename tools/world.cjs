// Picks where loot, golden ibises and meeting places go, on real pavements, and writes public/world.json.
// Run it again after the map area changes: node tools/world.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('../tests/serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  await p.addInitScript(() => { window.__still = true; }); await require('../tests/serve.cjs').local(p); await p.goto(url); await p.waitForFunction(() => window.city, null, { timeout: 120000 });
  const out = await p.evaluate(() => {
    const c = window.city; let s = 42; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, used = [];
    const free = (x, z) => !c.solidAt(x, z) && !c.wet(x, z) && [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([a, b]) => !c.solidAt(x + a, z + b));
    const roomy = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const m = c.me; m.x = x; m.z = z; m.y = c.height(x, z, c.groundY(x, z) + .2); for (let i = 0; i < 6; i++) c.tryMove(a * .3, b * .3); return (m.x - x) * a + (m.z - z) * b > 1.7; });      // a player can really walk around it
    const walk = c.ways.filter(w => w.t === 'r' && w.len > 12 && (/footway|pedestrian|path/.test(w.c)) && w.x !== 1);
    const spot = (gap, reach) => { for (let n = 0; n < 20000; n++) { const w = walk[Math.floor(rnd() * walk.length)], i = Math.floor(rnd() * (w.p.length / 2 - 1)) * 2, t = rnd(), x = w.p[i] + (w.p[i + 2] - w.p[i]) * t, z = w.p[i + 1] + (w.p[i + 3] - w.p[i + 1]) * t; if (Math.hypot(x, z) > reach || !free(x, z) || !roomy(x, z) || used.some(q => Math.hypot(q[0] - x, q[1] - z) < gap)) continue; const q = [+x.toFixed(1), +z.toFixed(1)]; used.push(q); return q; } throw Error('no spot'); };
    // the pavement next to a named street, close to a wished point
    const by = (name, x, z) => { let best = null; for (const w of walk) for (let i = 0; i < w.p.length; i += 2) { const a = w.p[i], d = w.p[i + 1], n = c.nearest(a, d, 14, q => q.n === name); if (!n || !free(a, d)) continue; const l = Math.hypot(a - x, d - z); if (!best || l < best.l) best = { l, p: [+a.toFixed(1), +d.toFixed(1)] }; } if (!best) throw Error(name); used.push(best.p); return best.p; };
    const [px, pz] = c.front.at(24, 8.5), places = [{ id: 'parking', n: 'Parking souterrain', k: 'parking', for: 'pilote', p: [+px.toFixed(1), +pz.toFixed(1)] }, { id: 'c1', n: 'Cercle du Fleuve', k: 'cercle', for: 'joueur', p: by('Eagle Street', 60, -160) }, { id: 'c2', n: 'Cercle Charlotte', k: 'cercle', for: 'joueur', p: by('Charlotte Street', -170, 60) }, { id: 'c3', n: 'Cercle du Botanique', k: 'cercle', for: 'joueur', p: by('Alice Street', -150, 330) }];
    const loot = []; for (let i = 0; i < 44; i++) { const k = i < 4 ? 'pistolet' : 'jetons'; loot.push({ id: 'l' + i, k, n: k === 'jetons' ? [10, 10, 25, 50][i % 4] : 1, p: spot(28, i < 12 ? 220 : 700) }); }
    const ibis = []; for (let i = 0; i < 12; i++) ibis.push({ id: 'i' + i, p: spot(60, i < 3 ? 250 : 750) });
    return { places, loot, ibis, ok: places.map(q => free(...q.p)) };
  });
  console.log(out.places, out.ok, out.loot.length, out.ibis); delete out.ok; fs.writeFileSync(path.join(__dirname, '../public/world.json'), JSON.stringify(out)); await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
