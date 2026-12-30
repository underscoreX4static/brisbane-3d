// The packed models (maille.js): the very same people and cars as the files they come from, fewer triangles far away, and the first files when something fails.
// node tests/perf-a-maille.cjs [folder for pictures]
const { chromium } = require('playwright'), assert = require('assert/strict'), fs = require('fs'), { serve, local } = require('./serve.cjs'), out = process.argv[2];
const page = `<!doctype html><canvas id=c width=900 height=500></canvas>`;
// a source that changed without its packed copy would leave the old model in the game
for (const q of JSON.parse(fs.readFileSync(`${__dirname}/../docs/performance/pre-unity/meshopt.json`)).fichiers) assert.equal(require('crypto').createHash('sha256').update(fs.readFileSync(`${__dirname}/../public/${q.source}`)).digest('hex').slice(0, 16), q.sourceSha256, `${q.source} changed: run tools/pre-unity/meshopt.mjs again`);
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (off, cut) => {
    const p = await b.newPage({ viewport: { width: 900, height: 500 } }), bad = [], asked = []; p.on('pageerror', e => bad.push(e.stack)); p.on('request', r => /\.bin/.test(r.url()) && asked.push(r.url().split('/').pop())); await local(p); await p.route('**/maille.html', r => r.fulfill({ contentType: 'text/html', body: page }));
    if (cut) await p.route('**/maille-*.bin', cut === 'broken' ? r => r.fulfill({ body: 'not a model' }) : r => r.fulfill({ status: 404 })); await p.addInitScript(o => { if (o) window.__maille = false; }, off); await p.goto(url + 'maille.html');
    const r = await p.evaluate(async () => {
      const T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'), C = await import('/collection.js'), B = await import('/bd.js'), M = await import('/maille.js'), res = { cars: {}, packed: M.packed };
      const R = new T.WebGLRenderer({ canvas: document.getElementById('c'), antialias: false, preserveDrawingBuffer: true }), G = R.getContext(), S = new T.Scene(), cam = new T.PerspectiveCamera(45, 1.8, .1, 400), sun = new T.DirectionalLight('#fff', 3); S.background = new T.Color('#8aa'); sun.position.set(3, 6, 4); S.add(sun, new T.HemisphereLight('#cde', '#654', 2)); R.setSize(900, 500, false);
      const pic = () => { R.render(S, cam); const d = new Uint8Array(900 * 500 * 4); G.readPixels(0, 0, 900, 500, G.RGBA, G.UNSIGNED_BYTE, d); let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768)); return btoa(s); };
      window.pic = pic; { // every number of every point of the people, and every triangle in its place
        const q = await M.unpack('persos'); if (q) { const f = await (await fetch('persos-bd.bin')).arrayBuffer(), d = new DataView(f), l = d.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(f, 4, l))), n = h.n; let o = 4 + l, wrong = JSON.stringify(h.p) !== JSON.stringify(q.p);
          for (let i = 0; i < n; i++, o += 18) { for (let k = 0; k < 3; k++) wrong ||= q.P[i * 3 + k] !== Math.fround(d.getInt16(o + k * 2, true) / 32767 * 2) || q.N[i * 3 + k] !== Math.fround(d.getInt8(o + 6 + k) / 127) || q.B[i * 3 + k] !== d.getUint8(o + 10 + k) || q.C[i * 3 + k] !== Math.fround(d.getUint8(o + 13 + k) / 170); wrong ||= q.K[i] !== d.getUint8(o + 9) || q.W[i * 3] !== Math.fround(d.getUint8(o + 16) / 255); }
          o += (4 - n * 18 % 4) % 4; const I = new Uint16Array(f.slice(o, o + h.i * 2)); wrong ||= I.length !== q.I.length; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = I.subarray(i, i + 3), [x, y, z] = q.I.subarray(i, i + 3); wrong ||= !(a === x && b === y && c === z || a === y && b === z && c === x || a === z && b === x && c === y); } res.same = !wrong; M.packed.read--; } }
      const t0 = performance.now(); await B.loadPeople(); res.people = Math.round(performance.now() - t0);
      for (const k of ['m4', 'griffe', 'f458', 'amg', 'sls', 'r8', 'r8evo', 'huracan']) {
        const t = performance.now(), c = await C.loadCar(k), ms = Math.round(performance.now() - t), q = res.cars[k] = { ms, tri: c.triangles, at: {} }; c.traverse(o => { if (o.isMesh) o.material = new T.MeshStandardMaterial({ vertexColors: !!o.geometry.attributes.color, side: T.DoubleSide }); }); S.add(c); const clone = c.clone(true); if (!clone) throw 0;
        for (const d of [6, 25, 60, 140]) { cam.position.set(d * .7, d * .25, d * .67); cam.lookAt(0, .6, 0); cam.updateMatrixWorld(); const im = pic(); q.at[d] = { tri: R.info.render.triangles, im, png: d < 30 ? document.getElementById('c').toDataURL('image/jpeg', .9) : '' }; }
        S.remove(c); S.add(clone); cam.position.set(42, 15, 40); cam.lookAt(0, .6, 0); R.render(S, cam); q.clone = R.info.render.triangles; S.remove(clone);
      } return res;
    }); await p.close(); return { ...r, bad, asked };
  };
  const [a, z] = [await open(true), await open(false)]; assert.deepEqual([...a.bad, ...z.bad], []);
  const apart = (x, y) => { x = Buffer.from(x, 'base64'); y = Buffer.from(y, 'base64'); let n = 0, most = 0; for (let i = 0; i < x.length; i++) { const d = Math.abs(x[i] - y[i]); if (d > 24) n++; most = Math.max(most, d); } return [+(n / x.length * 100).toFixed(3), most]; };
  assert.ok(a.asked.every(f => !/^maille/.test(f)) && z.asked.filter(f => !/^maille/.test(f)).join() === 'persos-bd.bin', 'each version reads its own files'); assert.equal(z.packed.read, 9); assert.equal(z.packed.lost, 0); assert.equal(z.same, true, 'the people are the same'); console.log('ok the people are the same, read in', a.people, '->', z.people, 'ms');
  for (const k in a.cars) {
    const A = a.cars[k], Z = z.cars[k], row = Object.keys(A.at).map(d => `${d} m ${A.at[d].tri} -> ${Z.at[d].tri} (${apart(A.at[d].im, Z.at[d].im)[0]} %)`); console.log(k.padEnd(8), `read ${A.ms} -> ${Z.ms} ms |`, row.join(' | '));
    if (out) for (const d of [6, 25]) for (const [n, q] of [['avant', A], ['apres', Z]]) fs.writeFileSync(`${out}/${k}-${d}-${n}.jpg`, Buffer.from(q.at[d].png.split(',')[1], 'base64'));
    assert.equal(A.at[6].tri, Z.at[6].tri, k + ': everything is there up close'); assert.ok(Z.at[140].tri < A.at[140].tri * .7, k + ': lighter far away'); assert.ok(Z.clone < A.at[60].tri, k + ': copies too');
    for (const d in A.at) assert.ok(apart(A.at[d].im, Z.at[d].im)[0] < .5, `${k} at ${d} m`);
  }
  for (const cut of ['missing', 'broken']) { const q = await open(false, cut); assert.deepEqual(q.bad, []); assert.equal(q.packed.lost, 10); for (const k in a.cars) assert.equal(q.cars[k].at[6].im, a.cars[k].at[6].im); console.log('ok first files when the packed ones are', cut); }
  await b.close(); close(); console.log('ok no errors');
})().catch(e => { console.error(e.message ?? e); process.exit(1); });
