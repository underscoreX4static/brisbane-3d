// The back room: a lender with interest, and false payslips, first bought from somebody one knows, then made by oneself. Invented figures and people, nothing here explains how such things are done. Shared by the game, the server and solo.js.
import { bill } from './trade.js';
import { DAY, WEEK, need } from './vie.js';
// what one may borrow: the next sum opens once as many loans have been paid back. RATE: added when borrowing, then again every seven days late, never past twice the loan
export const LOANS = [1000, 3000, 8000, 20000], RATE = .2, CAP = 2;
export const SLIP = { days: 10, p: 700, trust: 4, fine: 1500, caught: .1 };
// one's own workshop: price, how many clients it can serve, and what each of them brings in a day of play
export const SHOP = [null, { n: 'Une imprimante et un carnet d’adresses', p: 15000, max: 8 }, { n: 'Une vraie arrière-boutique', p: 40000, max: 20 }, { n: 'Tout un réseau', p: 100000, max: 45 }], EACH = 110, KEEP = 3;
const luck = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; }, cash = (inv, n) => (inv.jetons ?? 0) >= n && (inv.jetons -= n, true), plus = (inv, n) => { inv.jetons = Math.min(1e9, (inv.jetons ?? 0) + n); };
export const open = inv => LOANS.slice(0, 1 + (inv.pret?.fois ?? 0)), late = (inv, t) => !!inv.pret?.n && inv.pret.due < t;
// interest is worked out when somebody looks: one more fifth of the loan for each seven days past the date
export function owed(inv, t) { const p = inv.pret; if (!p?.n) return 0; const w = p.due < t ? Math.ceil((t - p.due) / WEEK) : 0; return Math.round(Math.max(0, p.n * Math.min(CAP, 1 + RATE * (1 + w)) - (p.paid ?? 0))); }
export const waiting = (inv, t) => { const o = inv.faux; return o?.niv ? Math.floor(Math.min(KEEP, (t - o.t) / DAY) * Math.min(o.clients, SHOP[o.niv].max) * EACH) : 0; };
// near: the places of world.json within reach; t: the time of vie.js, which only goes by while playing
export function shade(inv, m, near) {
  const v = inv.vie, at = k => near.some(p => p.k === k), no = why => ({ why }); if (!v) return no('none'); const t = v.t, o = () => inv.faux ??= { ami: 0, niv: 0, clients: 0, t, vus: {} };
  if (m.do === 'emprunt') { if (!at('preteur')) return no('far'); if (inv.pret?.n) return no('have'); if (!open(inv).includes(m.n)) return no('none'); inv.pret = { ...(inv.pret ?? {}), n: m.n, due: t + WEEK, paid: 0 }; plus(inv, m.n); return { ok: true, n: m.n }; }
  if (m.do === 'rendre') { if (!at('preteur')) return no('far'); const d = owed(inv, t); if (!d) return no('none'); const n = m.n === '*' ? Math.min(d, inv.jetons ?? 0) : m.n; if (!Number.isInteger(n) || n < 1 || n > d) return no('money'); if (!cash(inv, n)) return no('money'); inv.pret.paid += n; const left = owed(inv, t); if (!left) inv.pret = { n: 0, fois: Math.min(LOANS.length - 1, (inv.pret.fois ?? 0) + 1) }; return { ok: true, n, left }; }
  // his friends found you: they empty your pockets, up to what you owe
  if (m.do === 'saisie') { if (!late(inv, t)) return no('none'); const n = Math.min(owed(inv, t), inv.jetons ?? 0); if (n < 1) return { ok: true, n: 0 }; inv.jetons -= n; inv.pret.paid += n; if (!owed(inv, t)) inv.pret = { n: 0, fois: inv.pret.fois ?? 0 }; return { ok: true, n }; }
  if (m.do === 'fiche') { if (!at('papiers')) return no('far'); if (v.jours >= need(v)) return no('full'); if (!cash(inv, SLIP.p)) return no('money'); const f = o(); f.ami++; if (luck() < SLIP.caught) { const n = bill(inv, SLIP.fine); return { ok: true, pris: 1, n }; } const k = Math.min(SLIP.days, need(v) - v.jours); v.jours += k; v.faux = (v.faux ?? 0) + k; return { ok: true, n: SLIP.p, k, jours: v.jours }; }
  if (m.do === 'atelier') { if (!at('papiers')) return no('far'); const f = o(), S = SHOP[f.niv + 1]; if (!S) return no('have'); if (!f.niv && f.ami < SLIP.trust) return no('ami'); if (f.niv && f.clients < SHOP[f.niv].max) return no('clients'); if (!cash(inv, S.p)) return no('money'); if (f.niv) plus(inv, waiting(inv, t)); f.niv++; f.t = t; return { ok: true, n: S.p, niv: f.niv }; }
  // word of mouth: each hostel once a day of play
  if (m.do === 'client') { const p = near.find(p => p.k === 'hostel'), f = inv.faux; if (!p) return no('far'); if (!f?.niv) return no('none'); if (f.clients >= SHOP[f.niv].max) return no('max'); if (t - (f.vus[p.id] ?? -DAY) < DAY) return no('vu'); f.vus[p.id] = t; const w = waiting(inv, t); plus(inv, w); f.t = t; const k = Math.min(SHOP[f.niv].max - f.clients, 1 + Math.floor(luck() * 3)); f.clients += k; return { ok: true, k, clients: f.clients, n: w }; }
  if (m.do === 'recette') { if (!at('papiers')) return no('far'); const n = waiting(inv, t); if (!n) return no('none'); inv.faux.t = t; plus(inv, n); const chaud = luck() < .12; if (chaud) inv.faux.clients = Math.max(1, Math.floor(inv.faux.clients * .7)); return { ok: true, n, chaud }; }
  return no('none');
}
