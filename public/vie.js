// Everyday life: rent, bills, a bed, jobs, the farm and the visa. Play money only. Shared by the game, the server and solo.js: the server decides.
// Everything a player owns here is in inv.vie. Time (vie.t) is the time spent in town, in ms: nothing runs while you are away.
import { DOSES, GOODS, bill, dopey, doses, spend, hasMoney } from './trade.js';
import { PERSOS, owns } from './persos.js';
import { KEYS, RANG, bill as lineBill, phones, tels, works } from './telephone.js';
import { piste } from './pistes.js';
import { equipe, fait, hausse, salaires } from './carriere.js';
export const DAY = 24 * 60e3, WEEK = 7 * DAY, GRACE = 3 * DAY, YEAR = 365 * DAY, FARM = 88, FARM2 = 179, ANS = 3, VISA = 650;
// energy, out of 100. A job uses 25 for each point of tire. Food and drinks give back MEAL at most in one day of play, or until one sleeps: only a bed gives it all
export const FULL = 100, MEAL = 60, EFFORT = 25;
export const energy = v => v.en ?? Math.max(0, FULL - (v.fat ?? 0) * EFFORT), meal = v => MEAL - (v.mange?.d === Math.floor(v.t / DAY) ? v.mange.n : 0);
export const rest = (inv, n = FULL) => { const v = inv.vie; if (!v) return; v.en = Math.max(energy(v), n); if (n === FULL) v.mange = null; delete v.fat; }, tire = (v, n) => { v.en = Math.max(0, energy(v) - n); delete v.fat; };
export const SIZE = { 1: { n: 'Petite planque', p: 1200, cash: 20000, of: 60 }, 2: { n: 'Planque moyenne', p: 3000, cash: 100000, of: 200 }, 3: { n: 'Grande planque', p: 8000, cash: 1000000, of: 900 } };
export const BED = { dortoir: { n: 'Lit en dortoir', p: 40 }, chambre: { n: 'Chambre privée', p: 90 } }, PRICE = { sim: 30, tel: 30, elec: 80, parking: 200, assur: 60 };
export const JOBS = { plonge: { n: 'Plonge et service', at: 'cafe', p: 120, tire: 1, min: 15e3 }, chantier: { n: 'Manœuvre sur le chantier', at: 'chantier', p: 180, tire: 2, min: 15e3 }, livraison: { n: 'Livrer un repas', at: 'cafe', tire: 0, min: 0 } };
// d: how many days one is away, taken from the visa; tours: how many harvests to play; p: what is left per day. A long stay pays less a day (bed, food) but goes by faster.
// a boss with papers signs every day; the crooked one pays more, and one time in three he does not sign
export const FARMS = {
  coup: { n: 'Coup de main à Bundaberg', d: 2, tours: 1, p: 160, sign: 1, fruit: 'tomate' }, bundaberg: { n: 'Tomates à Bundaberg', d: 7, tours: 1, p: 80, sign: 1, fruit: 'tomate' }, louche: { n: 'Patron louche, à Childers', d: 14, tours: 2, p: 110, sign: .67, fruit: 'tomate' },
  stanthorpe: { n: 'Pommes à Stanthorpe', d: 30, tours: 3, p: 60, sign: 1, fruit: 'pomme' }, saison: { n: 'La saison des tomates', d: 88, tours: 6, p: 45, sign: 1, fruit: 'tomate' },
};
// signed days asked for the next year: 88 during the first, 179 during the second. The third year is the last one: nothing more to do
export const need = v => v.an >= ANS ? 0 : v.an === 2 ? FARM2 : FARM, left = v => Math.max(0, Math.floor((v.fin - v.t) / DAY));
// days away from town: the visa runs, but the bed, the rent and the bills wait for you. Only valid papers make them count
export function stay(v, d, sign) { v.fin = Math.max(v.t, v.fin - d * DAY); if (sign) v.jours = Math.max(v.jours, Math.min(need(v), v.jours + d)); return v.jours; }
const FLEET = ['mx5', 'gr', 'm4', 'amg', 'sls', 'r8', 'r8evo', 'f458', 'huracan', 'moto', 'a45', 's4', 'x3', 'or1', 'gasp', 'griffe'];      // the Hertz cars live in the Hertz garage
// papers asked for on the phone. ask: the questions of the short test, r: the right answer; three right out of four is enough
export const PAPERS = {
  abn: { n: 'ABN', s: 'Numéro d’indépendant : Uber et livraisons', p: 0, wait: DAY / 8 },
  rsa: { n: 'RSA', s: 'Pour servir de l’alcool : bars et cafés', p: 35, wait: 0, ask: [{ q: 'Un client est déjà bien ivre et redemande un verre.', a: ['Tu le sers une dernière fois', 'Tu refuses et tu proposes de l’eau', 'Tu lui fais payer double'], r: 1 }, { q: 'À partir de quel âge peut-on acheter de l’alcool en Australie ?', a: ['16 ans', '18 ans', '21 ans'], r: 1 }, { q: 'Quelqu’un a l’air très jeune.', a: ['Tu demandes une pièce d’identité', 'Tu lui fais confiance', 'Tu demandes à ses amis'], r: 0 }, { q: 'Un majeur achète des bières pour son petit frère de 15 ans.', a: ['C’est permis s’il paie', 'C’est permis le week-end', 'C’est interdit'], r: 2 }] },
  white: { n: 'White Card', s: 'Obligatoire sur les chantiers', p: 60, wait: 0, ask: [{ q: 'Tu arrives sur le chantier.', a: ['Casque, gilet et chaussures de sécurité', 'Casquette et tongs', 'Juste un gilet'], r: 0 }, { q: 'Tu vois un câble électrique abîmé.', a: ['Tu mets du ruban adhésif', 'Tu ne touches à rien et tu préviens le chef', 'Tu le pousses du pied'], r: 1 }, { q: 'Tu dois travailler en hauteur.', a: ['Tu fais vite', 'Tu demandes à un pote de te tenir', 'Il faut une protection contre les chutes'], r: 2 }, { q: 'Il fait 36 degrés.', a: ['Eau, ombre et pauses', 'Une bière à midi', 'Tu enlèves ton casque'], r: 0 }] },
};
export const NEED = { plonge: 'rsa', chantier: 'white', livraison: 'abn', uber: 'abn' }, holds = (v, k) => v.papiers?.[k] !== undefined && v.papiers[k] <= v.t;
const luck = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; };

export function begin(inv) {      // called when a character comes to town; people who were here before have their papers already
  if (inv.vie) return false; const old = (inv.banque ?? 0) !== 0 || inv.jetons !== 1000 || !!inv.sac || !!inv.armes; inv.vie = { t: 0, due: WEEK, fin: YEAR, an: 1, jours: 0, sim: old ? 1 : 0, compte: old ? 1 : 0, tfn: old ? 0 : null, du: {}, loue: [], rendu: [], coffre: {}, depot: [], ordre: [], lit: null, en: FULL, job: null, ...(old ? {} : { pistes: {} }) }; return true;
}
export const expired = v => v.t >= v.fin, legal = v => !!v.compte && v.tfn !== null && v.tfn <= v.t && !expired(v), ready = (v, job) => legal(v) && (!NEED[job] || holds(v, NEED[job])), late = (v, k) => v.du[k] && v.du[k].t + GRACE < v.t;
// the cash in all the safes together
export const stashed = v => Object.values(v?.coffre ?? {}).reduce((s, c) => s + (c.n ?? 0), 0);
export const homes = (v, who) => [...(PERSOS[who]?.planques ?? []).filter(k => !v.rendu.includes(k)), ...v.loue.filter(k => !PERSOS[who]?.planques.includes(k))];
export const shut = (v, id) => !!late(v, 'loyer:' + id), phone = v => tels(v).some(t => works(v, t.i));
export const bed = v => v.lit && v.lit.fin > v.t ? v.lit : null;
// cars: the first ones sleep at the hideouts, one each; the others each need a paid space; those without a space stay locked up
export function cars(inv, who) {
  const v = inv.vie, all = FLEET.filter(k => owns(who, k, inv)), L = all.filter(k => !v.depot.includes(k)).sort((a, b) => (v.ordre.indexOf(a) + 1 || 99) - (v.ordre.indexOf(b) + 1 || 99)), n = homes(v, who).filter(k => !shut(v, k)).length; return { all, home: L.slice(0, n), paid: L.slice(n), none: all.filter(k => v.depot.includes(k)) };
}
export const usable = (inv, who, k) => { const v = inv.vie; if (!v || !FLEET.includes(k) || !owns(who, k, inv)) return true; const c = cars(inv, who); return c.home.includes(k) || c.paid.includes(k) && !late(v, 'parking'); };
export function bills(inv, who, places) {
  const v = inv.vie, H = homes(v, who), c = cars(inv, who), out = H.map(id => { const p = places.find(p => p.id === id); return { k: 'loyer:' + id, n: `Loyer, ${p?.n ?? id}`, p: SIZE[p?.taille ?? 1].p }; });
  for (const t of tels(v)) if (t.sim) out.push({ k: lineBill(t.i), n: t.i === 1 ? 'Abonnement téléphone' : `Abonnement, ${RANG[t.i].toLowerCase()}`, p: PRICE.tel }); if (H.length) out.push({ k: 'elec', n: 'Électricité et internet', p: PRICE.elec * H.length }); if (c.paid.length) out.push({ k: 'parking', n: `Parking, ${c.paid.length} place${c.paid.length > 1 ? 's' : ''}`, p: PRICE.parking * c.paid.length }); const m = c.home.length + c.paid.length; if (m) out.push({ k: 'assur', n: `Assurance, ${m} véhicule${m > 1 ? 's' : ''}`, p: PRICE.assur * m }); return out;
}
// time goes by; every seventh day the bills leave the account by themselves. A bill that is still waiting is not sent twice: a debt never grows
export function pass(inv, who, places, ms) {
  const v = inv.vie; if (!v || !(ms > 0)) return null; v.t += Math.min(ms, 60e3); const paie = salaires(inv), more = paie ? { equipe: paie } : {}; if (v.t < v.due) return paie ? { paid: 0, miss: [], ...more } : null; v.due += WEEK; let paid = 0; const miss = [];
  for (const b of bills(inv, who, places)) { if (v.du[b.k]) { miss.push(b.n); continue; } if ((inv.banque ?? 0) >= b.p) { inv.banque -= b.p; paid += b.p; } else { v.du[b.k] = { n: b.n, p: b.p, t: v.t }; miss.push(b.n); } } return { paid, miss, ...more };
}
const count = q => Object.values(q?.sac ?? {}).reduce((s, n) => s + n, 0), whole = n => Number.isInteger(n) && n > 0;
// m: what is asked; near: the places of world.json within reach; at: where the player stands [x, z]
export function live(inv, who, m, near, places, at, now) {
  const v = inv.vie, by = k => near.some(p => p.k === k), no = why => ({ why }), one = id => near.find(p => p.id === id); if (!v) return no('none');
  if (m.do === 'tick') { const was = energy(v), u = +m.u; if (u > 0) tire(v, Math.min(FULL, u)); return { ok: true, keep: Math.floor(was / 5) !== Math.floor(energy(v) / 5) }; }
  if (m.do === 'manger') { const n = Math.max(0, Math.min(+m.e || 0, 50, meal(v), FULL - energy(v))), d = Math.floor(v.t / DAY); v.mange = { d, n: MEAL - meal(v) + n }; v.en = energy(v) + n; delete v.fat; return { ok: true, n, reste: meal(v) }; }
  if (KEYS.has(m.do)) return phones(inv, m, near, at);      // phones, SIM cards, contacts: telephone.js
  if (m.do === 'piste') return piste(inv, String(m.k), near, at);      // who told you about it: pistes.js
  if (m.do === 'equipe') return equipe(inv, String(m.k), !!m.on);      // somebody works for you: carriere.js
  if (m.do === 'compte') { if (v.compte) return no('have'); if (!by('banque') && !phone(v)) return no('far'); v.compte = 1; return { ok: true }; }
  if (m.do === 'tfn') { if (v.tfn !== null) return no('have'); if (!phone(v)) return no('phone'); v.tfn = v.t + DAY / 4; return { ok: true }; }
  if (m.do === 'papier') { const k = String(m.k), P = Object.hasOwn(PAPERS, k) && PAPERS[k]; if (!P) return no('none'); if (v.papiers?.[k] !== undefined) return no('have'); if (!phone(v)) return no('phone'); if (k === 'abn' && (v.tfn === null || v.tfn > v.t)) return no('tfn'); if (P.ask) { const good = P.ask.filter((q, i) => m.a?.[i] === q.r).length; if (!spend(inv, P.p)) return no('money'); if (good < 3) return { ok: true, rate: true, good }; } (v.papiers ??= {})[k] = v.t + P.wait; return { ok: true, n: P.p }; }
  if (m.do === 'lit') { const q = Object.hasOwn(BED, String(m.k)) && BED[m.k], p = near.find(p => p.k === 'hostel'); if (!q || ![1, 7].includes(m.n)) return no('none'); if (!p) return no('far'); if (!spend(inv, q.p * m.n)) return no('money'); const b = bed(v), same = b?.id === p.id && b.k === m.k; v.lit = { id: p.id, k: m.k, fin: (same ? b.fin : v.t) + m.n * DAY }; return { ok: true, n: q.p * m.n }; }
  if (m.do === 'dormir') { const b = bed(v); if (!(b && one(b.id)) && !homes(v, who).some(k => one(k) && !shut(v, k))) return no('bed'); rest(inv); return { ok: true }; }
  if (m.do === 'louer') { const p = one(m.id); if (!p || p.k !== 'planque') return no('far'); const own = PERSOS[who]?.planques.includes(p.id); if (homes(v, who).includes(p.id)) return no('have'); if (!p.louer && !own) return no('none'); if (p.vip && !v.acces?.includes(p.id)) return no('vip'); if (!v.compte) return no('compte'); const n = Math.ceil(SIZE[p.taille ?? 1].p * Math.max(0, v.due - v.t) / WEEK); if (!spend(inv, n)) return no('money'); if (own) v.rendu = v.rendu.filter(k => k !== p.id); else v.loue.push(p.id); return { ok: true, n }; }
  if (m.do === 'rendre') { const id = String(m.id); if (!homes(v, who).includes(id)) return no('none'); if (v.du['loyer:' + id]) return no('du'); const c = v.coffre[id]; if (c && (c.n || count(c))) return no('full'); v.loue = v.loue.filter(k => k !== id); if (PERSOS[who]?.planques.includes(id)) v.rendu.push(id); return { ok: true }; }
  if (m.do === 'payer') { const L = m.k === '*' ? Object.keys(v.du) : Object.hasOwn(v.du, String(m.k)) ? [m.k] : []; const n = L.reduce((s, k) => s + v.du[k].p, 0); if (!L.length) return no('none'); if (!spend(inv, n)) return no('money'); for (const k of L) delete v.du[k]; return { ok: true, n }; }
  if (m.do === 'coffre') {      // cash and goods, in or out of the safe of a hideout: safe from everybody
    const p = one(m.id); if (!p || !homes(v, who).includes(p.id)) return no('far'); if (shut(v, p.id)) return no('shut'); const S = SIZE[p.taille ?? 1], c = v.coffre[p.id] ??= { n: 0, sac: {} };
    if (m.g === undefined) { const a = m.in ? inv.jetons ?? 0 : c.n, n = m.n === '*' ? Math.min(a, m.in ? S.cash - c.n : a) : m.n; if (!whole(n)) return no(m.in && c.n >= S.cash ? 'room' : 'none'); if (n > a) return no('money'); if (m.in && c.n + n > S.cash) return no('room'); c.n += m.in ? n : -n; inv.jetons = (inv.jetons ?? 0) + (m.in ? -n : n); return { ok: true, n }; }
    const g = String(m.g); if (!Object.hasOwn(GOODS, g)) return no('none'); inv.sac ??= {}; const a = m.in ? inv.sac : c.sac, b = m.in ? c.sac : inv.sac; let n = a[g] ?? 0; if (!n) return no('none'); if (m.in) n = Math.min(n, S.of - count(c)); else if (dopey(g)) { n = Math.min(n, DOSES - doses(inv.sac)); if (n < 1) return no('heavy'); } if (n < 1) return no('room'); a[g] -= n; if (!a[g]) delete a[g]; b[g] = (b[g] ?? 0) + n; return { ok: true, n };
  }
  if (m.do === 'place') { const k = String(m.car); if (!cars(inv, who).all.includes(k)) return no('none'); if (m.on) { if (!v.depot.includes(k)) return no('have'); if (v.du.parking) return no('du'); v.depot = v.depot.filter(q => q !== k); const n = cars(inv, who).paid.includes(k) ? Math.ceil(PRICE.parking * Math.max(0, v.due - v.t) / WEEK) : 0; if (n && !spend(inv, n)) { v.depot.push(k); return no('money'); } return { ok: true, n }; } if (!v.depot.includes(k)) v.depot.push(k); return { ok: true, n: 0 }; }
  if (m.do === 'garer') { const k = String(m.car), c = cars(inv, who); if (!c.paid.includes(k) || !c.home.length) return no('none'); if (late(v, 'parking')) return no('du'); v.ordre = [k, ...v.ordre.filter(q => q !== k)]; return { ok: true }; }
  if (m.do === 'job') {
    const J = Object.hasOwn(JOBS, String(m.k)) && JOBS[m.k]; if (!J) return no('none'); if (!by(J.at)) return no('far'); if (energy(v) < J.tire * EFFORT) return no('tired'); v.job = { k: m.k, at: now };
    if (m.k === 'livraison') { const L = places.filter(p => ['banque', 'hopital', 'ezymart', 'hostel', 'police', 'mickey'].includes(p.k)).map(p => ({ p, d: Math.hypot(p.p[0] - at[0], p.p[1] - at[1]) })).filter(q => q.d > 180 && q.d < 1100); if (!L.length) return no('none'); const q = L[Math.floor(luck() * L.length)]; v.job.to = q.p.id; v.job.p = Math.min(30, Math.max(15, Math.round(12 + q.d / 50))); v.job.ms = 60e3 + q.d * 420; v.job.min = q.d / 45 * 1e3; } return { ok: true, job: v.job };
  }
  if (m.do === 'ferme') { const f = Object.hasOwn(FARMS, String(m.k)); if (!f) return no('none'); if (!by('bus')) return no('far'); if (!expired(v) && left(v) < FARMS[m.k].d) return no('court'); v.job = { k: 'ferme', f: m.k, i: 0, at: now }; return { ok: true, job: v.job }; }
  if (m.do === 'fini') {
    const j = v.job, s = Math.max(0, Math.min(1, +m.s || 0)); v.job = null; if (!j) return no('none'); const el = now - j.at, ok = ready(v, j.k);
    if (j.k === 'livraison') { if (!one(j.to)) { v.job = j; return no('far'); } if (el < j.min) return no('fast'); const n = Math.round(j.p * (el > j.ms ? .5 : 1)); return pay(inv, v, n, ok, { late: el > j.ms }, j.k); }
    if (el < (j.k === 'ferme' ? 20e3 : JOBS[j.k].min) || el > 15 * 60e3) return no('fast');
    if (j.k === 'ferme') { const F = FARMS[j.f], i = j.i ?? 0, d = Math.round(F.d * (i + 1) / F.tours) - Math.round(F.d * i / F.tours), sign = ok && luck() < F.sign, reste = F.tours - i - 1; stay(v, d, sign); if (reste) v.job = { ...j, i: i + 1, at: now }; return pay(inv, v, Math.round(F.p * d * (.5 + .5 * s)), ok, { sign, d, reste, jours: v.jours }, 'ferme'); }
    tire(v, JOBS[j.k].tire * EFFORT); return pay(inv, v, Math.round(JOBS[j.k].p * (.5 + .5 * s)), ok, {}, j.k);
  }
  if (m.do === 'visa') { if (v.an >= ANS) return no('dernier'); if (v.jours < need(v)) return no('jours'); if (!phone(v)) return no('phone'); if (!spend(inv, VISA)) return no('money'); if (v.faux && luck() < v.faux / need(v) * .4) { v.jours = Math.max(0, v.jours - v.faux); v.faux = 0; return { ok: true, refus: 1, n: VISA + bill(inv, 2000), jours: v.jours }; } v.jours = v.faux = 0; v.an++; v.fin = Math.max(v.t, v.fin) + YEAR; return { ok: true, n: VISA }; }
  return no('none');
}
// with papers it goes on the account; without, less, in cash
function pay(inv, v, n, ok, more, job) { n = Math.round(n * hausse(inv, job)); if (!ok) n = Math.round(n * .6); const k = ok ? 'banque' : 'jetons'; inv[k] = Math.min(1e9, (inv[k] ?? 0) + n); return { ok: true, n, noir: !ok, ...more, carr: fait(inv, job) }; }
export const money = hasMoney;
export const close = (places, at) => at ? places.filter(p => Math.hypot(p.p[0] - at[0], p.p[1] - at[1]) < 14) : [];
