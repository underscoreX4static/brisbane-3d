// The races: what they cost, what they pay, how good the others are. Shared with the server, which pays. The courses themselves are in courses.json (tools/courses.cjs).
import { spend } from './trade.js';
export const RACES = {
  botanique: { n: 'Tour du Botanique', sub: 'Deux tours, pour se chauffer', fee: 0, prize: 1500, foes: ['x3', 'mx5', 's4'], pace: .60, top: 24, laps: 2 },
  centre: { n: 'Le Grand Centre', sub: 'Eagle Street, Ann Street, tout droit dans les tours', fee: 100, prize: 4000, foes: ['gr', 's4', 'a45'], pace: .74, top: 31 },
  gare: { n: 'La Boucle de la Gare', sub: 'Rapide, avec une épingle vicieuse', fee: 250, prize: 8000, foes: ['a45', 'gr', 'm4'], pace: .82, top: 35 },
  fleuve: { n: 'La Traversée', sub: 'Du Botanique à South Bank, par le pont William Jolly', fee: 500, prize: 15000, foes: ['m4', 'f458', 'a45'], pace: .90, top: 41 },
  nuit: { n: 'Brisbane Express', sub: 'La plus longue, contre les meilleurs', fee: 1000, prize: 30000, foes: ['huracan', 'f458', 'r8evo'], pace: 1, top: 47 },
};
export const TROPHY = 'or1', SHARE = [1, .4, .15, 0], ids = Object.keys(RACES), won = inv => ids.filter(k => inv.courses?.[k]?.w);
export const prizeOf = (inv, id, rank) => Math.round(RACES[id].prize * SHARE[rank - 1]) * (rank === 1 && !inv.courses?.[id]?.w ? 2 : 1);      // the first victory pays double
// d: the player { inv, race }; len: metres of the course. Pays the entry, then the prize when the time is one a car can do
export function race(d, m, now, len) {
  const R = Object.hasOwn(RACES, String(m.id)) && RACES[m.id], inv = d.inv; if (!R || !len) return { why: 'none' };
  if (m.do === 'start') { if (!spend(inv, R.fee)) return { why: 'money' }; d.race = { id: m.id, at: now }; return { ok: true, n: R.fee }; }
  if (m.do === 'end') {
    const r = d.race, ms = now - (r?.at ?? now); d.race = null; if (r?.id !== m.id || ms < len / 62 * 1000 || ms > 15 * 60e3 || ![1, 2, 3, 4].includes(m.rank)) return { why: 'none' };
    const n = prizeOf(inv, m.id, m.rank), time = Number.isInteger(m.ms) && m.ms > 0 && m.ms <= ms ? m.ms : ms, c = (inv.courses ??= {})[m.id] ??= {}, best = !c.t || time < c.t; if (best) c.t = time; inv.jetons = Math.min(1e9, (inv.jetons ?? 0) + n); if (m.rank === 1) c.w = (c.w ?? 0) + 1;
    let car = null; if (m.rank === 1 && won(inv).length === ids.length && !inv.autos?.includes(TROPHY)) (inv.autos ??= []).push(car = TROPHY); return { ok: true, n, best, car };
  }
  return { why: 'none' };
}
