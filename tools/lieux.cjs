// Puts every door (car park, clubs, hideouts, shops) on a real wall that can be reached from the pavement, and writes "places" in public/world.json.
// Run it again after the map changes: node tools/lieux.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve, local } = require('../tests/serve.cjs');
const F = path.join(__dirname, '../public/world.json');
const ONLY = process.argv[2], WISH = [
  { id: 'parking', n: 'Parking souterrain', k: 'parking', for: 'chauffeur', at: [-62, 8], r: 60, car: 1 },
  { id: 'hertz', n: 'Hertz Charlotte Street', k: 'hertz', for: 'chauffeur', at: [-384, 131], r: 45, car: 1 },      // 55 Charlotte Street: no such number in the data, so between 45 and 89, on their side
  { id: 'c1', n: 'Cercle du Fleuve', k: 'cercle', for: 'serveur', at: [-45, -150], r: 60 }, { id: 'c2', n: 'Cercle Charlotte', k: 'cercle', for: 'serveur', at: [-215, -10], r: 50 }, { id: 'c3', n: 'Cercle du Botanique', k: 'cercle', for: 'serveur', at: [-140, 315], r: 60 },
  { id: 'felix', n: 'Planque Felix Street', k: 'planque', style: 'loft', haut: 46, taille: 1, for: ['chauffeur', 'epicier'], at: [-44, -20], r: 40 },
  { id: 'sky', n: 'Planque Skytower', k: 'planque', style: 'tour', haut: 190, taille: 3, for: 'serveur', at: [-157, 148], r: 40 }, { id: 'mary', n: 'Planque Mary Street', k: 'planque', style: 'brique', haut: 24, taille: 2, for: 'serveur', at: [-205, 110], r: 40 },
  { id: 'mickey', n: 'Chez Mickey', k: 'mickey', for: '*', at: [-985, -300], r: 45, big: 1 },
  { id: 'arm1', n: 'Armurerie du Centre', k: 'armurerie', for: '*', at: [-300, -60], r: 70, big: 1 }, { id: 'arm2', n: 'Armurerie de Roma Street', k: 'armurerie', for: '*', at: [-1010, -420], r: 90, big: 1 }, { id: 'arm3', n: 'Armurerie de South Bank', k: 'armurerie', for: '*', at: [-660, 1080], r: 110, big: 1 },
  { id: 'arm4', n: 'Armurerie de Mary Street', k: 'armurerie', for: '*', at: [-75, 45], r: 70, big: 1 },
  { id: 'hop1', n: 'Hôpital de Spring Hill', k: 'hopital', for: '*', at: [-771, -604], r: 60, big: 1 }, { id: 'hop2', n: 'Hôpital de South Brisbane', k: 'hopital', for: '*', at: [-560, 1180], r: 120, big: 1 }, { id: 'pol1', n: 'Poste de police du Centre', k: 'police', for: '*', at: [-410, 276], r: 60, big: 1 }, { id: 'pol2', n: 'Police de Roma Street', k: 'police', for: '*', at: [-1188, -442], r: 90, big: 1 },
  ...[['west1', 'Westpac', -110, -70], ['west2', 'Westpac', -271, -297], ['west3', 'Westpac', -506, -55], ['cba1', 'CommBank', -150, 60], ['cba2', 'CommBank', -300, -262], ['cba3', 'CommBank', -577, -144], ['anz1', 'ANZ', -202, -88], ['nab1', 'NAB', -398, -181], ['west4', 'Westpac', -620, 1060], ['cba4', 'CommBank', -960, -260]].map(([id, n, x, z]) => ({ id, n, k: 'banque', for: '*', at: [x, z], r: 80, big: 1 })),
  ...[['foot', 'Foot Locker', -446, -40], ['jd', 'JD Sports', -418, 17], ['kings', 'Culture Kings', -296, -89]].map(([shop, n, x, z]) => ({ id: 'mode-' + shop, n, k: 'mode', shop, for: '*', at: [x, z], r: 70, big: 1 })),
  { id: 'auto-kev', n: 'Occasions de Kev', k: 'auto', shop: 'kev', for: '*', at: [-1010, -240], r: 130, big: 1 }, { id: 'auto-prestige', n: 'Prestige du Centre', k: 'auto', shop: 'prestige', for: '*', at: [-215, -30], r: 80, big: 1 },
  { id: 'salon1', n: 'Salon Velours', k: 'salon', for: '*', at: [-600, -420], r: 110, big: 1 }, { id: 'salon2', n: 'Salon Velours', k: 'salon', for: '*', at: [-330, 190], r: 110, big: 1 },
  { id: 'preteur', n: 'Chez Dennis', k: 'preteur', for: '*', at: [-790, -130], r: 110, big: 1 }, { id: 'papiers', n: 'Imprimerie Express', k: 'papiers', for: '*', at: [-660, -230], r: 100, big: 1 },
  { id: 'depot', n: 'Le Dépôt', k: 'depot', for: '*', at: [-640, -300], r: 90, big: 1 }, { id: 'bijou', n: 'Bijoux Valou', k: 'bijou', for: '*', at: [-420, -170], r: 80, big: 1 },
  { id: 'lina', n: 'Lina Rooftop', k: 'rooftop', for: '*', at: [-900.5, 1251], r: 14, hand: 1 },      // the Mobo building, 74-80 Tribune Street, drawn by lina.js
  { id: 'prohib', n: 'Prohibition', k: 'club', for: '*', at: [306.2, -1405.4], r: 6, hand: 1 },      // 206 Wickham Street, drawn by valley.js, inside in prohibition.js
  { id: 'met', n: 'The MET', k: 'met', for: '*', at: [396.57, -1506.99], r: 3, hand: 1 },      // 256 Wickham Street, drawn by met.js
  // halls of buildings one can walk into: kept apart, nothing in the game says where they are
  ...[[-70, 95], [-170, -190], [-250, 40], [-345, 60], [-390, -300], [-470, -200], [-640, 40], [-740, -380], [-880, -200], [-160, 210]].map(([x, z], i) => ({ id: 'hall' + i, n: 'Hall', k: 'hall', for: '*', at: [x, z], r: 70 })),
  // hostels: the real ones that stand on this map, their own front door (ville.js). Then hideouts to rent, two places that hire, and the coach to the farms
  ...[['tequila', 'Tequila Sunrise', -987, -301], ['roamer', 'Roamer', -1044, -362], ['nomads', 'Nomads Brisbane', -468, -372], ['quarters', 'Brisbane Quarters', -519, -706], ['breeze', 'Breeze Lodge', 541, 1030], ['gonow', 'Gonow Family', -1506, 1234], ['chill', 'Chill Backpackers', -1545, -455]].map(([id, n, x, z]) => ({ id, n, k: 'hostel', for: '*', at: [x, z], r: 45, hand: 1 })),
  { id: 'loc1', n: 'Studio de Spring Hill', k: 'planque', style: 'brique', haut: 16, taille: 1, louer: 1, for: [], at: [-560, -560], r: 90 }, { id: 'loc2', n: 'Loft de South Bank', k: 'planque', style: 'loft', haut: 34, taille: 2, louer: 1, for: [], at: [-760, 900], r: 120 }, { id: 'loc3', n: 'Penthouse du Centre', k: 'planque', style: 'tour', haut: 150, taille: 3, louer: 1, for: [], at: [-330, 40], r: 90 },
  { id: 'loc-a', n: 'Location du Centre', k: 'loc', for: '*', at: [-250, 60], r: 110, big: 1 }, { id: 'loc-b', n: 'Location de Roma Street', k: 'loc', for: '*', at: [-960, -350], r: 120, big: 1 }, { id: 'loc-c', n: 'Location de South Bank', k: 'loc', for: '*', at: [-700, 1000], r: 130, big: 1 }, { id: 'casse', n: 'La casse', k: 'casse', for: '*', at: [-900, 1150], r: 160, car: 1 },
  // workshops: respray, tuning, and no more stars. Added on their own, so that no other door moved: node tools/lieux.cjs garage
  { id: 'garage-a', n: 'Garage du Centre', k: 'garage', for: '*', at: [-300, 120], r: 170, car: 1 }, { id: 'garage-b', n: 'Garage de Spring Hill', k: 'garage', for: '*', at: [-640, -480], r: 200, car: 1 }, { id: 'garage-c', n: 'Garage de South Bank', k: 'garage', for: '*', at: [-720, 1090], r: 200, car: 1 },
  { id: 'cafe1', n: 'Café du Centre', k: 'cafe', for: '*', at: [-330, -160], r: 90, big: 1 }, { id: 'cafe2', n: 'Café de Roma Street', k: 'cafe', for: '*', at: [-900, -330], r: 110, big: 1 }, { id: 'chantier1', n: 'Chantier de Mary Street', k: 'chantier', for: '*', at: [-160, 90], r: 100, big: 1 }, { id: 'bus1', n: 'Car pour les fermes', k: 'bus', for: '*', at: [-1070, -300], r: 130, big: 1 },
];
const OLD = ONLY ? (W => [...W.places, ...W.halls].filter(q => q.k !== ONLY))(JSON.parse(fs.readFileSync(F))) : [];
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); p.on('console', m => /SANS PORTE/.test(m.text()) && console.log(m.text()));
  await p.addInitScript(() => { window.__still = true; }); await local(p); await p.goto(url); await p.waitForFunction(() => window.city, null, { timeout: 180000 });
  const out = await p.evaluate(({ WISH, done, old }) => {
    const c = window.city, r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
    for (const { at, r, car, big, hand, ...w } of WISH) {
      let best = null; for (const g of c.walls.at(at[0], at[1], r)) { const [ax, az, bx, bz] = g.s, l = Math.hypot(bx - ax, bz - az), need = car ? 6 : big ? 4.8 : 2.6; if (l < need || g.hand && !hand && w.id !== 'felix' || hand && !g.hand || g.y < c.groundY(ax, az) + (hand ? 2 : 4)) continue;
        for (let t = need / 2; t <= l - need / 2; t += .7) for (const s of [1, -1]) {
          const X0 = ax + (bx - ax) * t / l; if (X0 > 0 && az < 40 && az > -260) continue;      // the building site by the river
          const x = ax + (bx - ax) * t / l, z = az + (bz - az) * t / l, nx = -(bz - az) / l * s, nz = (bx - ax) / l * s, X = x + nx * 1.5, Z = z + nz * 1.5, tx = (bx - ax) / l, tz = (bz - az) / l; if (c.solidAt(X, Z) || c.wet(X, Z) || !c.solidAt(x - nx * .6, z - nz * .6)) continue;
          if (![-1, 0, 1].every(e => [.5, 1.5, 3].every(d => !c.solidAt(x + nx * d + tx * e * need * .4, z + nz * d + tz * e * need * .4)))) continue;
          if (c.places.some(q => q.shop && Math.hypot(q.x - X, q.z - Z) < (car ? 5 : 4)) || done.some(q => Math.hypot(q.p[0] - X, q.p[1] - Z) < 9) || Math.abs(c.groundY(x, z) - c.groundY(x + nx * 2, z + nz * 2)) > (hand ? 1.2 : .35)) continue;
          const way = c.nearest(X, Z, hand ? 25 : 9, q => q.net && q.t !== 'd'), road = c.nearest(X, Z, car ? 12 : hand ? 60 : 26, q => q.cnet && q.c !== 'service' && q.t !== 'd'); if (!way || !road && !hand) continue; if (c.plan(X, Z, -5, -10) === null) continue;
          const d = Math.hypot(x - at[0], z - at[1]) + (road?.d ?? 0) * .3; if (!best || d < best.d) best = { d, x, z, a: Math.atan2(nx, nz), p: [r1(X), r1(Z)] };
        } } if (!best) { console.log('SANS PORTE', w.id); done.push({ ...w, rate: 1, p: at }); continue; } done.push({ ...w, p: best.p, door: [r3(best.x), r3(best.z), r3(best.a)] });
    }
    if (old) return done.slice(old);
    const E = c.places.filter(q => /^ezymart$/i.test(q.n) && q.shop).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)), L = []; for (const e of E) if (!L.some(q => Math.hypot(q.x - e.x, q.z - e.z) < 60) && L.length < 2) L.push(e); const south = E.find(e => Math.hypot(e.x + 667.6, e.z - 1144.6) < 40) ?? E.at(-1); L.push(south);      // the third one is across the river
    L.forEach((e, i) => done.push({ id: 'e' + (i + 1), n: `EzyMart ${i + 1}`, k: 'ezymart', for: 'epicier', p: [r1(e.x), r1(e.z)] })); return done;
  }, { WISH: ONLY ? WISH.filter(q => q.k === ONLY) : WISH, done: ONLY ? OLD : [], old: ONLY ? OLD.length : 0 });
  const W = JSON.parse(fs.readFileSync(F)); if (ONLY) { W.places = [...W.places.filter(q => q.k !== ONLY), ...out]; fs.writeFileSync(F, JSON.stringify(W)); console.log(out); await b.close(); return close(); } W.places = out.filter(q => q.k !== 'hall'); W.halls = out.filter(q => q.k === 'hall').map(({ id, p, door }) => ({ id, p, door })); fs.writeFileSync(F, JSON.stringify(W)); console.log(out); await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
