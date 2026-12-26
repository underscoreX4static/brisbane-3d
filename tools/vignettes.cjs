// Pictures of the cars drawn by berlines.js and griffe.mjs, for the picker and the phone: node tools/vignettes.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve, local } = require('../tests/serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 700, height: 400 } }); await p.addInitScript(() => { window.__still = true; }); await local(p); await p.goto(url); await p.waitForFunction(() => window.city?.fleet, null, { timeout: 180000 });
  for (const k of ['a45', 's4', 'x3', 'hz1', 'hz2', 'hz3', 'or1', 'gasp', 'griffe']) { const u = await p.evaluate(async k => { const c = window.city; (await c.fleet.load(k)).visible = true; c.studio(k); c.garage[k].visible = false; return document.querySelector('canvas').toDataURL('image/jpeg', .85); }, k); fs.writeFileSync(path.join(__dirname, `../public/car-${k}.jpg`), Buffer.from(u.split(',')[1], 'base64')); console.log(k); }
  await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
