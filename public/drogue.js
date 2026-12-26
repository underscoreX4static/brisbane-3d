// The black market: weed, meth, cocaine and bootleg spirits, bought from a supplier who never stays in one place, sold to people in the street.
// A made-up trade with made-up money: it only says who buys, for how much, and what can go wrong. Shared by the game, the server and solo.js: the server decides.
import { DOSES, GOODS, doses, spend } from './trade.js';
import { dice } from './rules.js';
import { meet } from './four.js';
// buy: what the supplier asks, need: how much you must have sold before he offers it, talk: out of a hundred buyers, how many call the police, fixe: the same price every day and everywhere (packets of cigarettes)
export const DOPE = { dh: { buy: 7, need: 0, talk: 3, fixe: 1 }, gnole: { buy: 7, need: 0, talk: 6 }, weed: { buy: 10, need: 0, talk: 5 }, meth: { buy: 42, need: 1500, talk: 13 }, coke: { buy: 110, need: 5000, talk: 11 } };
export const LOTS = [5, 20], WAIT = 3000, SICK = 10, ZONE = 260, TURN = 24 * 60e3;
// where the supplier may be, [x, z, heading]: another corner every day of the game, the same for everybody
export const CORNERS = [[-923.3, -415.7, 6.68], [-319.9, 336.5, 6.68], [-579.3, -542.4, 5.11], [-436.7, -29.9, 3.14], [-614, 979.6, 7.46]];
export const day = now => Math.floor(now / TURN), corner = now => CORNERS[day(now) * 3 % CORNERS.length], left = now => TURN - now % TURN;
const h = (...a) => { let n = 2166136261; for (const v of a) for (const c of String(v)) n = Math.imul(n ^ c.charCodeAt(0), 16777619); n ^= n >>> 15; n = Math.imul(n, 2246822507); return ((n ^ n >>> 13) >>> 0) / 2 ** 32; };
export const zone = at => `${Math.floor(at[0] / ZONE)},${Math.floor(at[1] / ZONE)}`;
export const cost = (g, now) => DOPE[g].fixe ? DOPE[g].buy : Math.max(1, Math.round(DOPE[g].buy * (.82 + .36 * h('a', g, day(now)))));
const busy = (inv, z, now) => inv.deal?.d === day(now) ? inv.deal.z[z] ?? 0 : 0;
// what one is worth here and now: it depends on the day, on the quarter, and falls when you have already sold a lot around here
export const street = (inv, g, at, now) => DOPE[g].fixe ? GOODS[g].p : Math.max(1, Math.round(GOODS[g].p * (.85 + .3 * h('v', g, day(now))) * (.75 + .6 * h('z', g, zone(at))) * Math.max(.4, 1 - .06 * busy(inv, zone(at), now))));
export function dope(inv, m, at, now) {
  const g = String(m.g); if (!at || !Object.hasOwn(DOPE, g)) return { why: 'none' }; const sold = inv.deal?.n ?? 0;
  if (m.do === 'gros') { const c = corner(now); if (Math.hypot(c[0] - at[0], c[1] - at[1]) > 9) return { why: 'far' }; if (sold < DOPE[g].need) return { why: 'trust' }; if (!LOTS.includes(m.n)) return { why: 'none' }; if (doses(inv.sac) + m.n > DOSES) return { why: 'heavy' }; const n = cost(g, now) * m.n; if ((inv.jetons ?? 0) < n) return { why: 'cash' }; spend(inv, n); (inv.sac ??= {})[g] = (inv.sac[g] ?? 0) + m.n; return { ok: true, n }; }
  if (m.do === 'detail') {
    const have = inv.sac?.[g] ?? 0; if (!have) return { why: 'none' }; const q = inv.deal ??= { n: 0, d: day(now), z: {}, at: 0 }; if (now - q.at < WAIT) return { why: 'slow' }; q.at = now; if (q.d !== day(now)) { q.d = day(now); q.z = {}; }
    const talk = dice(100) < DOPE[g].talk; if (dice(100) < 18) return { ok: true, non: true, talk }; const k = Math.min(have, 1 + dice(g === 'coke' ? 2 : 3)), n = street(inv, g, at, now) * k, z = zone(at); q.z[z] = (q.z[z] ?? 0) + k; q.n += n; if (have === k) delete inv.sac[g]; else inv.sac[g] = have - k; inv.jetons = Math.min(1e9, (inv.jetons ?? 0) + n); const num = meet(inv, g); return { ok: true, n, k, talk, num, sick: g === 'gnole' && dice(100) < SICK };
  }
  return { why: 'none' };
}
