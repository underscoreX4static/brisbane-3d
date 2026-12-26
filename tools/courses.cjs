// The race courses: joins a few wished points by real streets without ever turning back on itself, and writes public/courses.json. node tools/courses.cjs [picture.svg]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve, local } = require('../tests/serve.cjs');
const WISH = [
  { id: 'botanique', at: [[-60, 60], [-60, 330], [-330, 230], [-250, 20]], loop: 2 },
  { id: 'centre', at: [[-218, -20], [-450, -160], [-640, -420], [-420, -480], [-180, -230]], loop: 1 },
  { id: 'gare', at: [[-330, 120], [-700, -130], [-1000, -400], [-420, -430], [-150, -200]], loop: 1 },
  { id: 'fleuve', at: [[-60, 200], [-330, 260], [-900, -250], [-700, 1130]], loop: 0 },
  { id: 'nuit', at: [[-660, 1100], [-1000, -330], [-250, -650], [-60, 0], [-330, 330]], loop: 0 },
];
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); await p.addInitScript(() => { window.__still = true; }); await local(p); await p.goto(url); await p.waitForFunction(() => window.city, null, { timeout: 180000 });
  const out = await p.evaluate(WISH => {
    let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, c = city, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), res = [];
    for (const W of WISH) { let best = null; for (let n = 0; n < 420; n++) {
      const J = n ? 90 : 0, pts = W.at.map(([x, z]) => [x + (rnd() - .5) * 2 * J, z + (rnd() - .5) * 2 * J]); if (W.loop) pts.push(pts[0]); let P = [], ok = true; for (let i = 0; i + 1 < pts.length && ok; i++) { const q = c.plan(...pts[i], ...pts[i + 1], true); if (!q || q.length < 3) { ok = false; break; } P.push(...(P.length ? q.slice(1) : q)); } if (!ok) continue;
      // every four metres, then how it turns
      const D = [P[0]]; for (const q of P) { const l = D.at(-1); if (Math.hypot(q.x - l.x, q.z - l.z) > 3.9) D.push(q); } const N = D.length, h = i => Math.atan2(D[(i + 1) % N].x - D[i].x, D[(i + 1) % N].z - D[i].z); let bad = 0, narrow = 0, twice = 0; for (let i = 0; i < N - 6; i++) { if (Math.abs(wrap(h(i + 5) - h(i))) > 2.35) bad++; if (D[i].w && D[i].w.w < 6) narrow++; }
      const seen = new Map(); D.forEach((q, i) => { const k = Math.round(q.x / 7) + ',' + Math.round(q.z / 7), was = seen.get(k); if (was !== undefined && i - was > 12 && N - i + was > 12) twice++; else seen.set(k, i); });
      for (const q of D) for (const g of c.drive.api.walls.at(q.x, q.z, 2.5)) { if (g.y < q.y + .6) continue; const [ax, az, bx, bz] = g.s, l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((q.x - ax) * (bx - ax) + (q.z - az) * (bz - az)) / l)); if (Math.hypot(q.x - ax - (bx - ax) * t, q.z - az - (bz - az) * t) < 1.8) { bad += 2; break; } }      // a house over the street
      const s = bad * 90 + narrow * .4 + twice * 5 + N * .02; if (!best || s < best.s) best = { s, bad, narrow, twice, D }; }
      if (W.loop > 1) best.D = Array.from({ length: W.loop }, () => best.D).flat(); let len = 0; best.D.forEach((q, i, a) => { if (i) len += Math.hypot(q.x - a[i - 1].x, q.z - a[i - 1].z); }); res.push({ id: W.id, len: Math.round(len), p: best.D.flatMap(q => [Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10, Math.round(q.y * 10) / 10]), info: [best.bad, best.narrow, best.twice, [...new Set(best.D.map(q => q.w?.n).filter(Boolean))].join(', ')] }); }
    return res; }, WISH);
  for (const r of out) { console.log(r.id, r.len, 'm', ...r.info); delete r.info; } fs.writeFileSync(path.join(__dirname, '../public/courses.json'), JSON.stringify(out)); await b.close(); close();
  if (process.argv[2]) fs.writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1300 -800 1500 2100" width="750" height="1050"><rect x="-1300" y="-800" width="1500" height="2100" fill="#fff"/>${out.map((r, i) => `<polyline fill="none" stroke="${['#e33', '#27c', '#2a4', '#a3c', '#e90'][i]}" stroke-width="${16 - i * 2}" points="${r.p.filter((_, j) => j % 3 < 2).join(' ')}"/>`).join('')}</svg>`);
})().catch(e => { console.error(e); process.exit(1); });
