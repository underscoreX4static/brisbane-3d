// Pictures of the three characters for the start screen: node tools/portraits.cjs, writes public/who-<character>.webp (needs playwright and THREE_DIR, like the tests)
const { chromium } = require('playwright'), { serve, local } = require('../tests/serve.cjs'), fs = require('fs'), path = require('path');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await local(p); await p.route('**/blank.html', r => r.fulfill({ contentType: 'text/html', body: '<body></body>' })); await p.goto(url + 'blank.html');
  const out = await p.evaluate(async () => {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'), { character } = await import('/who.js'), r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(600, 840); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    const env = new THREE.Scene(); env.background = new THREE.Color('#77808a'); const lamp = (x, y, z, s, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); env.add(m); }; lamp(3, 4, 4, 1.2, 14); lamp(-4, 2, 2, 1, 5); const E = new THREE.PMREMGenerator(r).fromScene(env, .04).texture, res = {};
    for (const [who, jacket, turn, el] of [['chauffeur', '#26384f', -.35, -.5], ['serveur', '#17181b', .1, -1.35], ['epicier', '#b3261e', .35, -.3]]) {
      const s = new THREE.Scene(), h = character({ who, jacket }), c = new THREE.PerspectiveCamera(22, 600 / 840, .1, 20); s.environment = E; s.environmentIntensity = .45; const l = new THREE.DirectionalLight('#fff1dd', 1.9), k = new THREE.DirectionalLight('#ffb27a', 5); l.position.set(2, 3, 4); k.position.set(-3, 2.4, -2.2); s.add(h, l, k); for (let i = 0; i < 30; i++) h.pose(.05, 0, 0, 0, 1.4); for (const q of [-1, 1]) h.J[q].el.rotation.x = q > 0 ? el : -.35; h.rotation.y = turn; c.position.set(0, 1.40, 3.0); c.lookAt(0, 1.25, 0); r.render(s, c); r.render(s, c); res[who] = r.domElement.toDataURL('image/webp', .9);
    } return res;
  });
  for (const k in out) { const f = path.join(__dirname, `../public/who-${k}.webp`); fs.writeFileSync(f, Buffer.from(out[k].split(',')[1], 'base64')); console.log(k, fs.statSync(f).size); } await b.close(); close();
})();
