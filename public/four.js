// Two ways of dealing: on your own, with a second phone from the first day and regulars who call it; or a den with sellers, lookouts and touts, open whenever you like, but empty until people know about it.
// A made-up trade between made-up adults: how many, how much, what can go wrong, nothing about how such things are really done. Shared by the game, the server and solo.js: the server decides.
import { DOSES, GOODS, doses, dopey, spend } from './trade.js';
import { DOPE, day, street } from './drogue.js';
import { dice } from './rules.js';
import { pro } from './telephone.js';
const MIN = 60e3, DAY = 24 * MIN, luck = () => dice(1e6) / 1e6;
// the second phone, bought in a shop with its own SIM card (telephone.js), holds the clients: without it, or once its line is cut, nobody calls. 30 people in it, three calls at once, and a third of them gone if the police read it
export const LINE = { max: 30, calls: 3, lost: .33 };
export const OPEN = 2500, CROWD = 60, EACH = 6 * MIN, STOCK = 120, SELLERS = 4, LOOKOUTS = 3, HIRE = 200, WAGE = 120, SHARE = .2, SLOW = 45e3, HUSH = 5 * MIN, ALERT = 75e3, LATE = 7 * MIN;
// the tout walks the street for you: one more client every FETCH, as long as there is something to sell and somebody to sell it. Paid like a lookout, and he gets the place noticed a little more
export const TOUTS = 2, FETCH = 3 * MIN, NOISE = .03;
// who can be hired, and how many of each
const CREW = { vd: SELLERS, gt: LOOKOUTS, rb: TOUTS };
// x, z, heading of whoever stands with his back to the wall; g: where the lookouts stand; r: the touts, on the footpath nearby
export const SPOTS = {
  edward: { n: 'Le coin d’Edward Street', x: -425.4, z: -348.7, a: 8.64, g: [[-411.2, -364.1], [-407.2, -334.6], [-441.1, -376.5]], r: [[-419.3, -345.2], [-423.6, -355.5]] },
  albert: { n: 'Le coin d’Albert Street', x: -230, z: 210, a: 8.64, g: [[-215.8, 194.5], [-211.8, 224], [-245.7, 182.1]], r: [[-223.9, 213.5], [-230, 203]] },
  stanley: { n: 'Le coin de South Bank', x: -690.7, z: 956.3, a: 8.38, g: [[-672.5, 970.3], [-694.8, 932.6], [-665.6, 949.7]], r: [[-683.8, 960.3], [-690.7, 948.3]] },
  roma: { n: 'Le coin de Herschel Street', x: -1088.1, z: -327.7, a: 5.5, g: [[-1088.1, -307.7], [-1062.9, -334.3], [-1102.2, -299]], r: [[-1080.3, -323.2], [-1095, -323.7]] },
};
const NAMES = ['Callum', 'Tess', 'Brodie', 'Mia R.', 'Lachlan', 'Zoe', 'Ravi', 'Jade', 'Hamish', 'Kiara', 'Dylan', 'Sienna', 'Toby', 'Aisha', 'Connor', 'Bella', 'Mateo', 'Freya', 'Jarrah', 'Nina', 'Oscar', 'Lucie', 'Kai', 'Ingrid', 'Rhys', 'Paola', 'Declan', 'Yuki', 'Harvey', 'Elsa', 'Blake', 'Camille', 'Angus', 'Lola', 'Theo', 'Maeve'];
const book = inv => inv.rezo ??= { cl: [], v: 0, cmd: [], next: 2 * MIN, k: 0, four: null };
export const told = r => r?.cl.filter(c => c.o).length ?? 0, count = s => Object.values(s ?? {}).reduce((a, b) => a + b, 0), quiet = (f, t) => f.off > t;
// somebody who has just bought may ask for your number
export function meet(inv, g) { const r = book(inv); r.v++; if (!pro(inv) || r.cl.length >= LINE.max || luck() > .3) return null; const free = NAMES.filter(n => !r.cl.some(c => c.n === n)); if (!free.length) return null; const n = free[dice(free.length)]; r.cl.push({ n, g, f: 2 }); return n; }
// arrested: the phone talks
export function caught(inv) { const r = inv.rezo; if (!r) return 0; const n = Math.round(r.cl.length * LINE.lost); for (let i = 0; i < n; i++) r.cl.splice(dice(r.cl.length), 1); r.cmd = []; return n; }
// how long between two sales: the sellers can only go so fast, and nobody comes to a den nobody has heard of
export const rate = f => f.vd && f.hab ? Math.max(SLOW / f.vd, EACH / f.hab) : Infinity;
// the touts at work
function fetchers(f, ms) {
  if (!f.rb || !f.vd || !count(f.st) || f.hab >= CROWD) return;
  f.racc = (f.racc ?? 0) + ms * f.rb;
  while (f.racc >= FETCH) { f.racc -= FETCH; f.hab = Math.min(CROWD, f.hab + 1); }
}
// half a day's wages out of the till: when it cannot pay them, one of them leaves
function pay(f, k, ev) {
  if (!f[k]) return;
  const w = Math.ceil(WAGE / 2) * f[k];
  if (f.caisse >= w) f.caisse -= w; else { f[k]--; ev.push({ k: 'part', r: k }); }
}
/* Time goes by, only while you are in town: calls come in, the den sells, the police look at it. Returns what there is to tell. */
export function run(inv, at, places, ms, now) {
  const r = inv.rezo; if (!r) return null; const t = r.k = (r.k ?? 0) + Math.min(ms, MIN), ev = [], idle = r.cl.filter(c => !c.o);
  for (const c of r.cmd.filter(c => c.fin < t)) { r.cmd.splice(r.cmd.indexOf(c), 1); const q = r.cl.find(q => q.n === c.n); if (q && --q.f <= 0) r.cl.splice(r.cl.indexOf(q), 1); ev.push({ k: 'rate', n: c.n, out: !!q && q.f <= 0 }); }
  if (pro(inv) && idle.length && r.cmd.length < LINE.calls && t >= r.next && at) {
    r.next = t + (1.5 + luck() * 2.5) * MIN * Math.max(.5, 1 - r.cl.length / 60); const P = places.filter(p => ['banque', 'hostel', 'cafe', 'loc', 'mode', 'ezymart', 'chantier', 'bus', 'salon', 'depot'].includes(p.k)).map(p => ({ p, d: Math.hypot(p.p[0] - at[0], p.p[1] - at[1]) })).filter(q => q.d > 90 && q.d < 900), free = idle.filter(c => !r.cmd.some(q => q.n === c.n));
    if (P.length && free.length) { const p = P[dice(P.length)].p, c = free[dice(free.length)], k = 1 + dice(c.g === 'coke' ? 3 : 5), q = { id: (r.id = (r.id ?? 0) + 1), n: c.n, g: c.g, k, at: p.id, fin: t + LATE, p: Math.round(street(inv, c.g, p.p, now) * (DOPE[c.g].fixe ? 1 : 1.25)) * k }; r.cmd.push(q); ev.push({ k: 'appel', n: q.n, g: q.g, q: q.k, at: q.at, p: q.p }); }
  }
  const f = r.four; if (f) {
    if (f.raid && t > f.raid) { f.raid = 0; ev.push(raid(f, .75)); }
    if (!quiet(f, t)) fetchers(f, Math.min(ms, MIN));
    if (!quiet(f, t) && f.vd && f.hab) { f.acc += Math.min(ms, MIN); while (f.acc >= rate(f)) { f.acc -= rate(f); const G = Object.keys(f.st).filter(g => f.st[g] > 0); if (!G.length) { if (!f.dry) { f.dry = 1; ev.push({ k: 'vide' }); } f.acc = 0; f.hab = Math.max(0, f.hab - 1); break; } const g = G[dice(G.length)]; if (!--f.st[g]) delete f.st[g]; f.caisse += Math.round(GOODS[g].p * (DOPE[g].fixe ? 1 : .85 + .3 * luck()) * (1 - SHARE)); f.tot = (f.tot ?? 0) + 1; if (f.tot % 10 === 0) f.hab = Math.min(CROWD, f.hab + 1); } }
    if (t >= f.look) { f.look = t + DAY / 2; f.hot = Math.min(1, f.hot + .12 + NOISE * (f.rb ?? 0)); pay(f, 'gt', ev); pay(f, 'rb', ev);
      if (!quiet(f, t) && !f.raid && f.caisse + count(f.st) > 0 && luck() < .10 + .35 * f.hot) { if (f.gt && luck() < [0, .65, .85, .96][f.gt]) { f.raid = t + ALERT; ev.push({ k: 'alerte', ms: ALERT }); } else ev.push(raid(f, 1)); } }
  }
  return ev.length ? ev : null;
}
// the police come down: they take the stock and the till, and one of the sellers is gone
function raid(f, part) { const n = Math.round(f.caisse * part), k = count(f.st); f.caisse -= n; let left = Math.round(k * (1 - part)); for (const g of Object.keys(f.st)) { const q = Math.min(f.st[g], left); left -= q; if (q) f.st[g] = q; else delete f.st[g]; } if (f.vd) f.vd--; f.hab = Math.round(f.hab * .7); f.off = 0; f.hot = 0; return { k: 'descente', n, q: k - count(f.st) }; }
// m: what is asked; at: where the player stands; kinds: sorts of places within reach; near: their ids
export function net(inv, m, at, near, kinds, now) {
  const no = why => ({ why }), r = book(inv), t = r.k ?? 0, f = r.four, by = f && at && Math.hypot(SPOTS[f.id].x - at[0], SPOTS[f.id].z - at[1]) < 9;
  if (m.do === 'livrer') { const c = r.cmd.find(c => c.id === m.id); if (!c) return no('none'); if (!near.includes(c.at)) return no('far'); if ((inv.sac?.[c.g] ?? 0) < c.k) return no('stock'); inv.sac[c.g] -= c.k; if (!inv.sac[c.g]) delete inv.sac[c.g]; r.cmd.splice(r.cmd.indexOf(c), 1); const q = r.cl.find(q => q.n === c.n); if (q) q.f = Math.min(5, q.f + 1); r.v += 1; (inv.deal ??= { n: 0, d: day(now), z: {}, at: 0 }).n += c.p; inv.jetons = Math.min(1e9, (inv.jetons ?? 0) + c.p); return { ok: true, n: c.p, talk: luck() < .03 }; }
  if (m.do === 'non') { const c = r.cmd.find(c => c.id === m.id); if (!c) return no('none'); r.cmd.splice(r.cmd.indexOf(c), 1); return { ok: true }; }
  if (m.do === 'ouvrir') { if (f) return no('have'); if (!Object.hasOwn(SPOTS, String(m.id))) return no('none'); const S = SPOTS[m.id]; if (!at || Math.hypot(S.x - at[0], S.z - at[1]) > 9) return no('far'); if ((inv.jetons ?? 0) < OPEN) return no('cash'); spend(inv, OPEN); r.four = { id: m.id, st: {}, caisse: 0, vd: 1, gt: 0, hab: 0, acc: 0, look: t + DAY / 2, hot: 0, off: 0, raid: 0, n0: r.opened = (r.opened ?? 0) + 1 }; return { ok: true, n: OPEN }; }
  if (!f) return no('none');
  // one message to everybody in the second phone: the more they like you, the surer they come. Whoever comes to the den no longer calls
  if (m.do === 'message') { if (!pro(inv)) return no('ligne'); const L = r.cl.filter(c => !c.o && !(c.m === f.n0)); if (!L.length) return no(r.cl.length ? 'told' : 'nobody'); let n = 0; for (const c of L) { c.m = f.n0; if (luck() < .4 + .12 * c.f && f.hab < CROWD) { c.o = 1; f.hab++; n++; } } r.cmd = r.cmd.filter(c => !r.cl.find(q => q.n === c.n)?.o); f.hot = Math.min(1, f.hot + .05); return { ok: true, n, sent: L.length }; }
  // telling somebody in the street where it is
  if (m.do === 'rabattre') { if (now - (r.rab ?? 0) < 3000) return no('slow'); r.rab = now; if (f.hab >= CROWD) return no('crowd'); if (luck() > .65) return { ok: true, non: true, talk: luck() < .06 }; f.hab++; return { ok: true }; }
  // from far away, by phone: only telling everybody to go home for a while
  if (m.do === 'planque') { f.off = t + HUSH; f.hot = Math.max(0, f.hot - .15); const saved = !!f.raid; f.raid = 0; return { ok: true, saved }; }
  if (m.do === 'reprendre') { f.off = 0; return { ok: true }; }
  if (!by) return no('far');
  if (m.do === 'depot') { const g = String(m.g); if (!Object.hasOwn(GOODS, g) || !dopey(g)) return no('none'); const n = Math.min(inv.sac?.[g] ?? 0, STOCK - count(f.st)); if (n < 1) return no((inv.sac?.[g] ?? 0) ? 'room' : 'none'); inv.sac[g] -= n; if (!inv.sac[g]) delete inv.sac[g]; f.st[g] = (f.st[g] ?? 0) + n; f.dry = 0; return { ok: true, n }; }
  if (m.do === 'retrait') { const g = String(m.g), n = Math.min(Object.hasOwn(f.st, g) ? f.st[g] : 0, DOSES - doses(inv.sac)); if (n < 1) return no('heavy'); f.st[g] -= n; if (!f.st[g]) delete f.st[g]; (inv.sac ??= {})[g] = (inv.sac[g] ?? 0) + n; return { ok: true, n }; }
  if (m.do === 'caisse') { const n = f.caisse; if (!n) return no('none'); f.caisse = 0; inv.jetons = Math.min(1e9, (inv.jetons ?? 0) + n); (inv.deal ??= { n: 0, d: day(now), z: {}, at: 0 }).n += n; return { ok: true, n }; }
  if (m.do === 'embaucher') { const k = Object.hasOwn(CREW, String(m.k)) ? String(m.k) : null; if (!k) return no('none'); if ((f[k] ?? 0) >= CREW[k]) return no('full'); if ((inv.jetons ?? 0) < HIRE) return no('cash'); spend(inv, HIRE); f[k] = (f[k] ?? 0) + 1; return { ok: true, n: HIRE }; }
  if (m.do === 'virer') { const k = Object.hasOwn(CREW, String(m.k)) ? String(m.k) : null; if (!k || !f[k]) return no('none'); f[k]--; return { ok: true }; }
  if (m.do === 'fermer') { if (f.caisse || count(f.st)) return no('full2'); r.four = null; for (const c of r.cl) delete c.o; return { ok: true }; }
  return no('none');
}
