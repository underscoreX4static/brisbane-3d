// The lighter picture after a crash: only after a real one. A phone that takes the graphics chip back in the background is not a crash. node tests/prudence.cjs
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
  }, T = Date.now(), lost = 'webglcontextlost', again = 'webglcontextrestored', care = n => ({ n, t: T + day });
  assert.equal((await play(null, null, ['away', lost, 'back', again])).gl, 0); assert.equal((await play(null, null, ['away', 'back', lost, again])).gl, 0); console.log('ok chip taken back in the background: no crash');
  assert.equal((await play(null, null, [lost])).gl, 1); assert.equal((await play(null, null, ['away', 'back', 'later', lost, again])).gl, 1); console.log('ok chip lost while playing: a crash');
  assert.equal((await play({ at: T, fin: 1 }, null)).prudent, 0); assert.equal((await play({ at: T, gl: 1, fin: 1 }, null)).prudent, 1); assert.equal((await play({ at: T }, care(1))).prudent, 2); console.log('ok lighter after a real crash');
  assert.equal((await play(null, null, [], { at: T, t: T, step: 'x' })).prudent, 1); assert.equal((await play(null, null, [], { at: T, t: T, step: 'x', gl: 1, fond: 1 })).prudent, 0); console.log('ok same thing while loading');
  assert.deepEqual(await play({ at: T, fin: 1, vu: 200 }, care(2)), { prudent: 1, gl: 0, care: 1 }); assert.deepEqual(await play({ at: T, fin: 1, vu: 300 }, care(1)), { prudent: 0, gl: 0, care: 0 }); assert.equal((await play({ at: T, fin: 1, vu: 50 }, care(2))).prudent, 2); assert.equal((await play({ at: T, vu: 300 }, care(1))).prudent, 2); console.log('ok ten quiet minutes give a step back, a crash does not');
  assert.equal((await play({ at: T - 6e5, t: T - 12e4 }, null)).prudent, 0); assert.equal((await play({ at: T - 6e5, t: T - 5e3 }, null)).prudent, 1); assert.equal((await play({ at: T - 9e5, t: T - 12e4, vu: 300 }, care(1))).prudent, 1); console.log('ok app swept away, opened again later: not a crash');
  await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
