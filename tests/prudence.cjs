// The lighter picture after a crash: only after a real one. An app swept away by hand is not a crash. node tests/prudence.cjs
const { chromium } = require('playwright'), assert = require('assert/strict'), { serve, local } = require('./serve.cjs');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch(), p = await (await b.newContext()).newPage(); await local(p); await p.route('**/vide.html', r => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }));
  // one start of the game with what the last one left behind; returns how careful it is, then does `then` and returns the black box
  const day = 864e5, play = async (box, care, then = [], charge = null) => {
    await p.goto(url + 'vide.html'); await p.evaluate(([box, care]) => { localStorage.clear(); if (box) localStorage['brisbane.boite'] = JSON.stringify(box); if (care) localStorage['brisbane.prudent'] = JSON.stringify(care); }, [box, care]);
    return p.evaluate(async ([then, charge]) => {
      window.__charge = charge; const m = await import('./boite.js'), c = document.querySelector('canvas'); let hidden = false, now = 0; Object.defineProperty(document, 'hidden', { get: () => hidden }); performance.now = () => now;
      m.start({ play: { fight: { L: [] } }, renderer: { info: { memory: {}, programs: [] } }, sharp: { ratio: 1 }, me: {} }, c); now = 60000;
      for (const e of then) { if (e === 'away' || e === 'back') { hidden = e === 'away'; document.dispatchEvent(new Event('visibilitychange')); } else if (e === 'later') now += 10000; else c.dispatchEvent(new Event(e)); }
      const s = JSON.parse(localStorage['brisbane.boite'] ?? '{}'); return { prudent: m.prudent, gl: s.gl ?? 0, care: JSON.parse(localStorage['brisbane.prudent'] ?? 'null')?.n ?? 0 };
    }, [then, charge]);
  }, T = Date.now(), care = n => ({ n, t: T + day });
  assert.equal((await play({ at: T, fin: 1 }, null)).prudent, 0); assert.equal((await play({ at: T, gl: 1, fin: 1 }, null)).prudent, 1); assert.equal((await play({ at: T }, care(1))).prudent, 2); console.log('ok lighter after a real crash');
  assert.equal((await play(null, null, [], { at: T, t: T, step: 'x' })).prudent, 1); console.log('ok same thing while loading');
  assert.equal((await play({ at: T - 6e5, t: T - 12e4 }, null)).prudent, 0); assert.equal((await play({ at: T - 6e5, t: T - 5e3 }, null)).prudent, 1); assert.equal((await play({ at: T - 9e5, t: T - 12e4 }, care(1))).prudent, 1); console.log('ok app swept away, opened again later: not a crash');
  await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
