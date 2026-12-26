// Wheels that are not yours: vehicles to rent by the day, and cars taken in the street. Shared by the game, the server and solo.js: the server decides.
// Such a vehicle is known by a key: l (rented) or v (taken), the model, c and a colour. lveloc3, vs4c0…
import { spend } from './trade.js';
import { dice } from './rules.js';
import { DAY } from './vie.js';
export const HUES = ['#e8e8e4', '#c4c9cc', '#8d9498', '#5b646b', '#23282c', '#7f1f1c', '#2f4f74', '#46543f', '#c98a12', '#b3261e'];
export const parse = k => { const m = /^([vl])([a-z0-9]{2,7})c(\d)$/.exec(String(k)); return m && { how: m[1], model: m[2], hue: +m[3] }; };
// from the cheapest to the most insane, for one day of the game
export const RENT = { velo: { n: 'Vélo', s: 'Tranquille, sans essence', p: 15, c: 3 }, scooter: { n: 'Scooter', s: 'Pour se faufiler', p: 50, c: 5 }, moto: { n: 'Moto', s: 'Très rapide, peu de freins', p: 120, c: 4 }, a45: { n: 'Mercedes-AMG A 45', s: 'Compacte nerveuse', p: 220, c: 0 }, s4: { n: 'BMW Série 4', s: 'Berline', p: 350, c: 4 }, x3: { n: 'BMW X3', s: 'SUV', p: 480, c: 1 }, r8: { n: 'Audi R8 LMS', s: 'V10 de course', p: 1800, c: 1 }, huracan: { n: 'Lamborghini Huracán', s: 'Pour frimer une journée', p: 3500, c: 8 } };
export const STEAL = { a45: 550, s4: 800, x3: 950 }, REST = 3 * 60e3, HOT = 40e3;
export const rented = inv => inv.loc && inv.loc.fin > (inv.vie?.t ?? 0) ? inv.loc : null, allowed = (inv, k) => { const q = parse(k); return !!q && (q.how === 'l' ? rented(inv)?.k === k : inv.vol?.k === k); };
export function wheels(inv, m, kinds, now) {
  const no = why => ({ why });
  if (m.do === 'louer') { const id = String(m.id), q = Object.hasOwn(RENT, id) && RENT[id]; if (!q || ![1, 3, 7].includes(m.n)) return no('none'); if (!kinds.includes('loc')) return no('far'); const n = q.p * m.n, was = rented(inv), k = `l${id}c${q.c}`; if (!spend(inv, n)) return no('money'); inv.loc = { k, fin: (was?.k === k ? was.fin : inv.vie?.t ?? 0) + m.n * DAY }; return { ok: true, n, k }; }
  if (m.do === 'rendre') { if (!rented(inv)) return no('none'); inv.loc = null; return { ok: true }; }
  if (m.do === 'voler') { const q = parse(m.k); if (!q || q.how !== 'v' || !Object.hasOwn(STEAL, q.model)) return no('none'); if (now - (inv.vol?.at ?? 0) < 2000) return no('slow'); inv.vol = { k: m.k, at: now, p: Math.round(STEAL[q.model] * (.7 + dice(61) / 100)) }; return { ok: true, k: m.k }; }
  if (m.do === 'casse') { const v = inv.vol; if (!v || !allowed(inv, v.k)) return no('none'); if (!kinds.includes('casse')) return no('far'); if (now - v.at < HOT) return no('fast'); if (now - (inv.casse ?? 0) < REST) return { why: 'rest', ms: REST - (now - inv.casse) }; inv.vol = null; inv.casse = now; inv.jetons = Math.min(1e9, (inv.jetons ?? 0) + v.p); return { ok: true, n: v.p }; }
  return no('none');
}
