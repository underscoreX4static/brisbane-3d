// Who draws the triangles: for each scene, the heaviest things in one picture (main view and sun shadow apart), how far they are and how small on screen.
// node tools/pre-unity/qui.cjs <out.json>
const { chromium } = require('playwright'), fs = require('fs'), { serve, local } = require('../../tests/serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); await local(p);
  await p.addInitScript(() => { window.__still = window.__essai = true; let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; }); await p.goto(url); await p.waitForFunction(() => window.city?.online && city.many && city.fleet?.stand && document.querySelector('#persos[open]'), null, { timeout: 200000 }); await p.click('[data-who=chauffeur]'); await p.waitForTimeout(1500);
  const res = await p.evaluate(async () => {
    const T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'), { me } = city, R = city.renderer, out = {}, log = []; let on = false; city.set.heure = 0; city.setLook('jour', true);
    const raw = R.renderBufferDirect.bind(R), I = R.info; R.renderBufferDirect = (cam, sc, g, m, o, gr) => { const t = I.render.triangles, c = I.render.calls; raw(cam, sc, g, m, o, gr); if (on) log.push([cam, g, m, o, I.render.triangles - t, I.render.calls - c]); };
    const nameOf = o => { let q = o, n = []; while (q && q.type !== 'Scene') { if (q.name) n.push(q.name); q = q.parent; } return n.slice(0, 3).join('<') || '?'; }, C = new T.Vector3();
    const look = n => { for (let i = 0; i < 3; i++) city.render(); log.length = 0; on = true; I.autoReset = false; I.reset(); R.shadowMap.needsUpdate = true; city.render(); I.autoReset = true; on = false; const by = new Map(); let main = 0, sh = 0;
      for (const [cam, g, m, o, t, c] of log) { const shadow = cam.isOrthographicCamera && t > 2 && m.isMeshDepthMaterial, k = (shadow ? 'ombre ' : 'vue ') + g.uuid; if (shadow) sh += t; else main += t; let e = by.get(k); if (!e) { if (!g.boundingSphere) g.computeBoundingSphere(); C.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); by.set(k, e = { q: shadow ? 'ombre' : 'vue', nom: nameOf(o), type: o.constructor.name + (o.isInstancedMesh ? 'x' + o.count : ''), mat: (m.customProgramCacheKey?.() + '').slice(0, 24), pts: g.attributes.position.count, idx: !!g.index, plein: (g.index?.count ?? g.attributes.position.count) / 3, d: Math.round(C.distanceTo(city.cam.position)), r: Math.round(g.boundingSphere.radius), t: 0, c: 0 }); } e.t += t; e.c += c; }
      out[n] = { vue: main, ombre: sh, top: [...by.values()].sort((a, b) => b.t - a.t).slice(0, 45), n: by.size }; };
    const go = (n, x, z, yaw, l = 'jour') => { city.setLook(l, true); for (let i = 0; i < 16; i++) { me.x = x; me.z = z; me.y = me.ty = city.groundY(x, z) + .15; me.vx = me.vz = 0; me.yaw = yaw; me.pitch = 0; city.update(1 / 30); } look(n); };
    go('Felix Street', 24, 33, .72); go('The Star', -640, 330, 2.4); go('Circulation', -560, 420, .8); go('Mary Street', -120, 60, 1.5);
    for (const n of ['Pompette']) { await city.inside.go(city.inside.doors.find(d => d.name === n)); for (let i = 0; i < 10; i++) city.update(1 / 30); look(n); }
    // all shapes of the city: memory by kind
    const seen = new Set(), mem = {}; city.scene?.traverse(o => { const g = o.geometry; if (!g || seen.has(g)) return; seen.add(g); const k = nameOf(o) + '|' + ((o.material?.customProgramCacheKey?.() ?? '') + '').slice(0, 14), e = mem[k] ??= { n: 0, tri: 0, Mo: 0 }; e.n++; e.tri += (g.index?.count ?? g.attributes.position?.count ?? 0) / 3; for (const a of [...Object.values(g.attributes), g.index]) if (a) e.Mo += a.count * (a.isInterleavedBufferAttribute ? 8 : a.itemSize * 2) / 1e6; });
    out.formes = Object.entries(mem).sort((a, b) => b[1].tri - a[1].tri).slice(0, 40); return out;
  });
  fs.writeFileSync(process.argv[2], JSON.stringify(res)); for (const [n, r] of Object.entries(res)) if (r.top) { console.log(`\n${n}: vue ${r.vue} ombre ${r.ombre} formes ${r.n}`); for (const e of r.top.slice(0, 16)) console.log(' ', e.q, Math.round(e.t), 'x' + e.c, e.nom, e.type, e.mat, 'plein', Math.round(e.plein), 'd' + e.d, 'r' + e.r); }
  console.log(res.formes.slice(0, 25).map(([k, v]) => `${k} n${v.n} tri${Math.round(v.tri)} ${v.Mo.toFixed(1)}Mo`).join('\n')); await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
