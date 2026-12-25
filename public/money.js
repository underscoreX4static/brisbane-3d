// Play money: the balance under the map, paying, and the same rules without a server when you play alone. Whole dollars, never real money.
import { RICH, START, known, play } from './rules.js';
const KEEP = 'brisbane.argent', $ = id => document.getElementById(id), text = n => `${n.toLocaleString('fr')} $`.replace(/ /g, ' ');

export function start(city) {
  const alone = (() => { try { const v = JSON.parse(localStorage.getItem(KEEP)); if (Number.isInteger(v?.m)) return v; } catch { /* private browsing */ } return { m: START, play: {} }; })(), keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(alone)); } catch { /* private browsing */ } };
  const heard = [], here = () => city.online?.me ? city.online : null, real = () => here()?.me.inv.jetons ?? alone.m; let held = null, shown = null, roll = 0;
  const pill = document.createElement('button'); pill.id = 'cash'; pill.setAttribute('aria-label', 'Ton argent'); document.body.append(pill);
  const paint = () => { const n = held ?? real(); if (n === shown) return; const from = shown ?? n, t0 = performance.now(), my = ++roll; shown = n; pill.classList.remove('up', 'down'); void pill.offsetWidth; if (from !== n) pill.classList.add(n > from ? 'up' : 'down'); const step = () => { if (my !== roll) return; const k = Math.min(1, (performance.now() - t0) / 500); pill.textContent = text(Math.round(from + (n - from) * k)); if (k < 1) setTimeout(step, 30); }; step(); for (const f of heard) try { f(n); } catch (e) { console.error(e); } };
  const ask = async m => { const o = here(); if (o) return await o.call(m) ?? { ok: false, why: 'net' }; if (m.t === 'play') { const r = play(m.g, alone.play[m.g] ?? null, m.a, alone.m); if (r.why) return { ok: false, why: r.why }; alone.m = Math.max(0, Math.min(RICH, alone.m + r.delta)); alone.play[m.g] = r.state; keep(); return { ok: true, v: r.view, m: alone.m }; } const ok = Number.isInteger(m.n) && m.n > 0 && m.n <= 1e6 && (m.t === 'add' || m.n <= alone.m); if (ok) { alone.m = Math.min(RICH, alone.m + (m.t === 'add' ? m.n : -m.n)); keep(); } return { ok, m: alone.m }; };
  const money = city.money = {
    get balance() { return real(); }, text: (n = real()) => text(n), on: f => { heard.push(f); },
    async pay(n, label = '') { const r = await ask({ t: 'pay', n }); paint(); city.tip(r.ok ? `${label ? label + ' : ' : ''}${text(n)}` : r.why === 'net' ? 'Pas de connexion, réessaie.' : `Il te faut ${text(n)}. Touche ton argent pour en créer.`, 3500); if (r.ok) city.snd.play('chip', .4); return !!r.ok; },
    async add(n) { const r = await ask({ t: 'add', n }); paint(); if (r.ok) city.snd.play('good', .7); return !!r.ok; },
    // for tables.js: ask the rules, and keep the balance on screen still until the cards have told the result
    has: known, play: (g, a) => ask({ t: 'play', g, a }), hold(n = shown) { held = n; paint(); }, free() { held = null; paint(); },
  };
  const box = document.createElement('dialog'); box.id = 'bank'; box.setAttribute('aria-label', 'Ton argent'); box.innerHTML = '<h2></h2><p>Argent du jeu, pour jouer seulement. Pour l’instant tu peux en créer autant que tu veux.</p><div><button data-n="1000">+ 1 000 $</button><button data-n="10000">+ 10 000 $</button><button data-n="100000">+ 100 000 $</button></div><button class="quiet">Fermer</button>';
  const title = () => { box.querySelector('h2').textContent = text(real()); }; box.onclick = e => { const n = +e.target.dataset?.n; if (n) money.add(n).then(title); else if (e.target === box || e.target.className === 'quiet') box.close(); }; document.body.append(box); pill.onclick = () => { if (document.body.classList.contains('attable') && held !== null) return; title(); box.showModal(); };
  let had = null; city.hooks.push(() => { if (had !== city.online) { had = city.online; had?.on('change', paint); } }); paint();
  city.tables = { has: g => ['blackjack', 'slots', 'baccarat', 'poker', 'dogs', 'keno', 'roulette'].includes(g), open: (g, o) => import('./tables.js').then(m => m.open(city, g, o)) };
}
