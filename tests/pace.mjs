// Automatic quality: what several kinds of phones end up with. node tests/pace.mjs
import assert from 'node:assert/strict';
import { Beat, Pace } from '../public/pace.js';
// a phone: work(quality) in ms, shown on the next refresh of its screen; hold = the system allows one picture every hold ms
const play = (p, s, work, { hold = 1000 / 60, hiccup = 0, best = false } = {}) => { let sizes = 0, t = 0, n = 0; while (t < s * 1000) { const w = work(p), ms = hiccup && ++n % hiccup === 0 ? 150 : Math.max(hold, Math.ceil(w / (1000 / 60) - 1e-6) * 1000 / 60) + (n % 3 - 1) * .4; t += ms; if (p.tick(ms, best)) sizes++; } return sizes; };
const cost = k => p => k * (p.ratio ** 2 / 2.89 * .8 + (p.lite ? .08 : .2));
const full = p => p.ratio === 1.7 && !p.lite && !p.slow;
{ const p = new Pace(1.7); play(p, 90, cost(9), { hold: 1000 / 30 }); assert.ok(full(p), 'low power mode keeps full quality'); assert.ok(p.held);
  play(p, 60, cost(9)); assert.ok(full(p) && !p.held, 'and leaves it cleanly'); assert.equal(play(p, 60, cost(9), { hold: 1000 / 30 }), 0, 'known limit: nothing is tried again'); assert.ok(full(p)); console.log('ok low power mode keeps full quality'); }
{ const p = new Pace(1.7); assert.equal(play(p, 120, cost(9)), 0); assert.ok(full(p)); console.log('ok a fast phone is left alone'); }
{ const p = new Pace(1.7); play(p, 60, cost(22)); assert.ok(p.ratio < 1.7 && p.ratio > .85, String(p.ratio)); console.log('ok a phone that gains from it gives up a little sharpness:', p.ratio.toFixed(2)); }
{ const p = new Pace(1.7); play(p, 90, cost(90)); assert.ok(p.ratio < 1.3 && p.lite); console.log('ok a very slow phone still gets lighter:', p.ratio.toFixed(2)); }
{ const p = new Pace(1.7); play(p, 30, cost(60)); const low = p.ratio; assert.ok(low < 1.7); play(p, 180, cost(8)); assert.ok(full(p), `${low} then ${p.ratio}`); console.log('ok quality comes back when the hard moment is over'); }
{ const p = new Pace(1.7); const n = play(p, 1200, cost(22)); assert.ok(n < 24, `${n} changes in 20 minutes`); console.log('ok it does not go up and down all the time:', n, 'changes in 20 minutes'); }
{ const p = new Pace(1.7); assert.equal(play(p, 60, cost(9), { hiccup: 25 }), 0); assert.ok(full(p)); console.log('ok hiccups do not lower the quality'); }
{ const p = new Pace(1.7); for (let i = 0; i < 25; i++) p.tick(150); assert.ok(full(p)); console.log('ok the first seconds do not count'); }
{ const p = new Pace(1.7); play(p, 60, cost(60), { best: true }); assert.ok(!p.lite && p.ratio < 1.7); console.log('ok "Réalistes" keeps every effect'); }
// the screen's refreshes against the pictures drawn
const drawn = (hz, want, late = 0) => { const b = new Beat(); let n = 0, gap = 0, last = 0, worst = 0; for (let i = 0; i < hz * 20; i++) { const t = i * 1000 / hz + (i % 3 - 1) * .3 + (late && i % late === 0 ? 3 : 0); if (b.due(t, want) && i > hz * 2) { n++; if (last) worst = Math.max(worst, t - last); last = t; } } return [Math.round(n / 18), worst]; };
for (const [hz, want, ok] of [[60, 60, 60], [120, 60, 60], [90, 60, 90], [144, 60, 72], [240, 60, 60], [60, 30, 30], [120, 30, 30], [90, 30, 30], [30, 60, 30], [30, 30, 30]]) { const [n, worst] = drawn(hz, want); assert.ok(Math.abs(n - ok) <= 1, `${hz} Hz, ${want}: ${n}`); assert.ok(worst < 1000 / ok * 1.15, `${hz} Hz: a gap of ${worst} ms`); } console.log('ok 120 Hz screens draw 60 pictures, evenly spaced, and 30 when asked');
{ const p = new Pace(1.7); p.known = true; assert.equal(play(p, 60, cost(9), { hold: 1000 / 30 }), 0); assert.ok(full(p)); console.log('ok 30 by choice keeps full quality'); }
