// Things you find in pockets and parcels, who buys them, and what the gunsmiths sell. Play money only. Shared by the game, the server and solo.js: the server decides.
import { dice } from './rules.js';
// n: name, p: what Mo pays for it, k: elec, luxe or divers, i: the letter shown on it
export const GOODS = {
  dh: { n: 'Double Happiness', p: 15, k: 'drogue', am: 10 }, gnole: { n: 'Alcool frelaté', p: 16, k: 'drogue' }, weed: { n: 'Weed', p: 22, k: 'drogue' }, meth: { n: 'Meth', p: 85, k: 'drogue' }, coke: { n: 'Cocaïne', p: 210, k: 'drogue' },
  vape: { n: 'Vape', p: 20, k: 'divers' }, livre: { n: 'Livre', p: 12, k: 'divers' }, tshirt: { n: 'T-shirt neuf', p: 35, k: 'divers' }, parfum: { n: 'Parfum', p: 90, k: 'luxe' }, baskets: { n: 'Baskets neuves', p: 170, k: 'divers' }, ecout: { n: 'Écouteurs', p: 70, k: 'elec' }, tel: { n: 'Téléphone', p: 120, k: 'elec' }, telpro: { n: 'Téléphone dernier cri', p: 450, k: 'elec' }, tablette: { n: 'Tablette', p: 300, k: 'elec' },
  // furniture left on the pavement, and rare pieces: only the leads of filons.js bring them
  chaise: { n: 'Chaise design', p: 45, k: 'divers' }, lampe: { n: 'Lampe vintage', p: 60, k: 'divers' }, vinyle: { n: 'Caisse de vinyles', p: 80, k: 'divers' }, guitare: { n: 'Guitare', p: 210, k: 'divers' }, carte: { n: 'Carte de collection', p: 1300, k: 'luxe' }, statue: { n: 'Statuette ancienne', p: 1700, k: 'luxe' }, bague: { n: 'Bague ancienne', p: 2300, k: 'luxe' },
  console: { n: 'Console de jeux', p: 420, k: 'elec' }, mac: { n: 'MacBook', p: 950, k: 'elec' }, drone: { n: 'Drone', p: 700, k: 'elec' }, montre: { n: 'Montre', p: 200, k: 'luxe' }, chaine: { n: 'Chaîne en or', p: 600, k: 'luxe' }, sac: { n: 'Sac de créateur', p: 850, k: 'luxe' }, montreor: { n: 'Montre de luxe', p: 3500, k: 'luxe' }, lingot: { n: 'Lingot d’or', p: 9000, k: 'luxe' },
};
const pick = (table, of) => { let n = dice(of); for (const [k, w] of Object.entries(table)) if ((n -= w) < 0) return k; return null; };
const POCKET = { tel: 330, telpro: 100, ecout: 110, vape: 100, montre: 60, mac: 40, tablette: 30, chaine: 20, sac: 12, montreor: 4 };
const PARCEL = { livre: 150, tshirt: 190, parfum: 110, baskets: 140, ecout: 100, tel: 70, console: 70, tablette: 45, drone: 30, mac: 35, sac: 25, montreor: 10, lingot: 7 };
const HALL = { livre: 60, tshirt: 110, parfum: 130, baskets: 150, ecout: 90, tel: 80, console: 110, tablette: 80, drone: 55, mac: 65, sac: 40, montre: 0, montreor: 18, lingot: 9 };
export const inPocket = () => pick(POCKET, 1000), inParcel = () => pick(PARCEL, 1000), inHall = () => pick(HALL, 1000);      // null: nothing but a used tissue, or bubble wrap

/* ---------- guns. BASE: everybody has them. c: ammunition, s: how the shape is built (arms.js), the rest as there ---------- */
export const AMMO = { '9': { n: 'Balles de 9 mm', box: 30, price: 25, start: 120 }, '44': { n: 'Balles de .44', box: 12, price: 40, start: 0 }, '12': { n: 'Cartouches', box: 12, price: 30, start: 24 }, '556': { n: 'Balles de fusil', box: 30, price: 45, start: 120 }, '50': { n: 'Balles de sniper', box: 5, price: 50, start: 15 }, rk: { n: 'Roquette', box: 1, price: 250, start: 0 } };
const pistol = o => ({ c: '9', gap: .2, load: 1.1, hurt: 1, wide: .004, kick: 5, near: 45, zoom: 1.4, tip: .16, loud: 'shot', kind: 'Pistolets', ...o }), smg = o => ({ c: '9', gap: .075, load: 1.7, hurt: .62, wide: .017, kick: 2.6, near: 35, zoom: 1.5, tip: .34, long: 1, loud: 'smg', kind: 'Mitraillettes', ...o }), pump = o => ({ c: '12', gap: .85, load: 2.4, hurt: .55, wide: .042, kick: 15, near: 11, pellets: 8, zoom: 1.35, tip: .62, long: 1, loud: 'pump', kind: 'Fusils à pompe', ...o }), rifle = o => ({ c: '556', gap: .105, load: 1.9, hurt: 1.05, wide: .008, kick: 4, near: 90, zoom: 2, tip: .60, long: 1, loud: 'rifle', kind: 'Fusils d’assaut', ...o }), sniper = o => ({ c: '50', gap: 1.35, load: 2.6, hurt: 3.4, wide: .03, kick: 22, near: 400, zoom: 6, scope: 1, tip: .86, long: 1, loud: 'sniper', kind: 'Snipers', ...o });
export const BASE = ['pistolet', 'mitraillette', 'pompe', 'assaut', 'sniper'];
export const ARMS = {
  pistolet: pistol({ n: 'Pistolet', mag: 12, free: 1 }),
  poche: pistol({ n: 'Pistolet de poche', mag: 7, hurt: .8, kick: 3.5, tip: .11, price: 250, s: { b: .13, t: .11, h: .85 } }),
  silence: pistol({ n: 'Pistolet silencieux', mag: 15, hurt: 1.05, kick: 3.5, tip: .34, loud: 'hush', quiet: 1, price: 1400, s: { b: .19, t: .34, can: 1 } }),
  dore: pistol({ n: 'Pistolet doré', mag: 14, hurt: 1.35, price: 5000, s: { b: .20, t: .17, c: '#c9982f' } }),
  revolver: pistol({ n: 'Revolver', c: '44', mag: 6, gap: .42, load: 2.1, hurt: 2.1, kick: 13, near: 70, tip: .24, loud: 'rifle', price: 900, s: { rev: 1, t: .24, c: '#8b9095', wood: 1 } }),
  magnum: pistol({ n: 'Gros calibre', c: '44', mag: 7, gap: .34, load: 1.5, hurt: 2.7, kick: 17, near: 80, tip: .23, loud: 'rifle', price: 2600, s: { b: .26, t: .23, h: 1.3, c: '#7b7f84' } }),
  rafale: pistol({ n: 'Pistolet automatique', mag: 20, gap: .06, load: 1.4, hurt: .6, wide: .022, kick: 3.5, near: 25, loud: 'smg', price: 1600, s: { b: .19, t: .18, m: .16 } }),
  mitraillette: smg({ n: 'Mitraillette', mag: 30 }),
  compacte: smg({ n: 'Mitraillette compacte', mag: 32, gap: .058, hurt: .5, wide: .026, near: 24, tip: .24, price: 1200, s: { b: .22, t: .24, mag: 'grip', m: .17, stock: 'none' } }),
  tambour: smg({ n: 'Mitraillette à tambour', mag: 50, gap: .085, load: 2.6, hurt: .7, tip: .50, price: 3200, s: { b: .26, t: .50, mag: 'drum', stock: 'wood', wood: 1 } }),
  discrete: smg({ n: 'Mitraillette silencieuse', mag: 30, gap: .08, tip: .48, loud: 'hush', quiet: 1, price: 2800, s: { b: .28, t: .48, mag: 'curve', stock: 'wire', can: 1 } }),
  pompe: pump({ n: 'Fusil à pompe', mag: 6 }),
  scie: pump({ n: 'Canon scié', mag: 2, gap: .22, load: 1.9, hurt: .75, wide: .085, near: 7, pellets: 10, kick: 20, tip: .34, price: 700, s: { two: 1, t: .34, b: .14, stock: 'stub', wood: 1 } }),
  chasse: pump({ n: 'Fusil de chasse', mag: 2, gap: .3, load: 2.0, hurt: .72, wide: .030, near: 18, tip: .74, price: 850, s: { two: 1, t: .74, b: .18, stock: 'wood', wood: 1, guard: .24 } }),
  semi: pump({ n: 'Fusil à pompe automatique', mag: 8, gap: .28, load: 2.8, hurt: .5, kick: 12, tip: .60, price: 4200, auto: 1, s: { b: .30, t: .60, mag: 'straight', m: .15, stock: 'solid', fat: 1 } }),
  assaut: rifle({ n: 'Fusil d’assaut', mag: 30 }),
  bois: rifle({ n: 'Fusil d’assaut en bois', mag: 30, gap: .115, hurt: 1.25, wide: .012, kick: 6, price: 2400, s: { b: .26, t: .62, mag: 'curve', stock: 'wood', wood: 1, guard: .20, post: 1 } }),
  court: rifle({ n: 'Fusil d’assaut court', mag: 30, gap: .08, hurt: .85, wide: .013, near: 60, tip: .42, price: 2900, s: { b: .26, t: .42, mag: 'straight', stock: 'wire', dot: 1, guard: .14 } }),
  bullpup: rifle({ n: 'Fusil futuriste', mag: 40, gap: .075, hurt: .95, wide: .006, kick: 2.8, zoom: 2.6, tip: .46, price: 6500, s: { b: .34, t: .46, mag: 'back', stock: 'bull', dot: 1, c: '#5b6353', guard: .12 } }),
  lourde: rifle({ n: 'Mitrailleuse lourde', mag: 100, gap: .07, load: 4.2, hurt: 1.15, wide: .018, kick: 4.5, tip: .74, price: 12000, s: { b: .36, t: .74, mag: 'box', stock: 'solid', guard: .20, pod: 1, fat: 1 } }),
  precision: rifle({ n: 'Carabine de précision', mag: 10, gap: .3, hurt: 2.2, wide: .003, kick: 9, near: 200, zoom: 3.6, tip: .78, price: 3800, s: { b: .30, t: .78, mag: 'straight', m: .10, stock: 'solid', scope: 1, guard: .26, c: '#8c7f64' } }),
  sniper: sniper({ n: 'Sniper', mag: 5 }),
  carabine: sniper({ n: 'Carabine de chasse', mag: 4, gap: 1.1, hurt: 2.6, zoom: 4.5, tip: .80, price: 1500, s: { b: .22, t: .80, stock: 'wood', wood: 1, scope: 1, guard: .30 } }),
  monstre: sniper({ n: 'Sniper lourd', mag: 5, gap: 1.6, hurt: 6, zoom: 9, kick: 34, tip: 1.05, price: 9500, s: { b: .42, t: 1.05, mag: 'straight', m: .13, stock: 'solid', scope: 1, guard: .22, pod: 1, fat: 1, brake: 1 } }),
  roquette: { n: 'Lance-roquettes', kind: 'Du lourd', c: 'rk', mag: 1, gap: 1.2, load: 3, hurt: 1, wide: .006, kick: 26, near: 300, zoom: 2.2, tip: .62, long: 1, boom: 7, loud: 'pump', price: 15000, s: { tubeR: .058, t: .62 } },
};

/* ---------- what a player owns, in inv: sac {good: n}, armes [gun], balles {ammo: n}, clopes, rep: how much was sold ---------- */
// two more buyers, who only deal with people they have heard of: rep is how much was sold so far
export const BUYERS = { mo: 'Mo', mickey: 'Mickey', depot: 'Le Dépôt', bijou: 'Valou' }, NEEDS = { depot: 3000, bijou: 10000 };
export const RATE = { depot: { elec: 1.3, luxe: .8, divers: 1.2 }, bijou: { elec: .5, luxe: 1.6, divers: .5 }, mo: { elec: 1, luxe: 1, divers: 1 }, mickey: { elec: .9, luxe: 1.2, divers: 1.05 } }, bonus = rep => Math.min(.25, .05 * Math.floor((rep ?? 0) / 2000));
export const worth = (inv, who, g) => Math.round(GOODS[g].p * RATE[who][GOODS[g].k] * (1 + bonus(inv.rep)));
export const rounds = (inv, c) => inv.balles?.[c] ?? AMMO[c].start, armed = inv => [...BASE, ...(inv.armes ?? [])], CLOPES = { n: 20, price: 45, mart: 30, max: 60 };      // a packet: at Mickey's, in any EzyMart, and three packets are all you can carry
// money is in two places: jetons is the cash in your pocket, which can be stolen, banque is on your account, which cannot. A shop takes the cash first and the card for the rest.
// HOSPITAL: what a night there costs; the bank lets the account go down to -OVER for it, and for a fine
export const START_CASH = 1000, HOSPITAL = 550, OVER = 600, hasMoney = inv => (inv.jetons ?? 0) + Math.max(0, inv.banque ?? 0);
export function spend(inv, n) { if (!(n >= 0) || hasMoney(inv) < n) return false; const c = Math.min(inv.jetons ?? 0, n); inv.jetons = (inv.jetons ?? 0) - c; if (n > c) inv.banque -= n - c; return true; }
// a bill nobody can refuse: cash, then the account, then the overdraft; returns what was really paid
export function bill(inv, n) { const c = Math.min(inv.jetons ?? 0, n), b = Math.max(0, Math.min(n - c, (inv.banque ?? 0) + OVER)); inv.jetons = (inv.jetons ?? 0) - c; inv.banque = (inv.banque ?? 0) - b; return c + b; }
// everything you carry: cash and goods. Guns and savings stay yours
export function strip(inv) { const q = { n: inv.jetons ?? 0, sac: { ...(inv.sac ?? {}) } }; inv.jetons = 0; inv.sac = {}; return q; }
export function collect(inv, q) { inv.jetons = Math.min(1e9, (inv.jetons ?? 0) + q.n); for (const [g, n] of Object.entries(q.sac ?? {})) if (Object.hasOwn(GOODS, g) && n > 0) (inv.sac ??= {})[g] = Math.min(999, (inv.sac[g] ?? 0) + n); }
// drugs: no shop takes them (drogue.js sells them), nobody carries more than DOSES, and the police add to the fine for each one
export const DOSES = 40, dopey = g => GOODS[g]?.k === 'drogue', doses = sac => Object.entries(sac ?? {}).reduce((s, [g, n]) => s + (dopey(g) ? n : 0), 0), dopeFine = sac => Math.min(3000, Object.entries(sac ?? {}).reduce((s, [g, n]) => s + (dopey(g) ? n * (GOODS[g].am ?? 40) : 0), 0));      // am: the fine for one, when it is not 40
export const pieces = sac => Object.values(sac ?? {}).reduce((s, n) => s + n, 0);
// the police: a fine by level, and they keep what was stolen. Giving yourself up halves it
export const fine = (level, calm) => Math.round((100 + 200 * Math.max(1, Math.min(5, level | 0))) * (calm ? .5 : 1));
export const openAccount = inv => { if (inv.banque !== undefined) return false; const n = Math.max(0, (inv.jetons ?? 0) - START_CASH); inv.banque = n; inv.jetons = (inv.jetons ?? 0) - n; return n; };      // savings from before the banks go straight on the account
export const gain = (inv, g) => { if (g) (inv.sac ??= {})[g] = Math.min(999, (inv.sac[g] ?? 0) + 1); };
// m: what is asked; kinds: what sort of shops are within reach. Changes inv and says what happened, or why not.
export function deal(inv, m, kinds, who) {
  const pay = n => spend(inv, n), n = m.n;
  if (m.do === 'sell') {
    if (!Object.hasOwn(RATE, String(m.to)) || !kinds.includes(m.to === 'mo' ? 'ezymart' : m.to)) return { why: 'far' }; if ((inv.rep ?? 0) < (NEEDS[m.to] ?? 0)) return { why: 'closed' }; const L = m.g === '*' ? Object.keys(inv.sac ?? {}) : [String(m.g)]; let sum = 0, k = 0;
    for (const g of L) { const have = Object.hasOwn(GOODS, g) && !dopey(g) ? inv.sac?.[g] ?? 0 : 0; if (!have) continue; const q = m.g === '*' ? have : 1; sum += worth(inv, m.to, g) * q; k += q; if (have === q) delete inv.sac[g]; else inv.sac[g] = have - q; }
    if (!k) return { why: 'none' }; inv.jetons = Math.min(1e9, (inv.jetons ?? 0) + sum); inv.rep = (inv.rep ?? 0) + sum; return { ok: true, n: sum, k };
  }
  if (m.do === 'gun') { const a = Object.hasOwn(ARMS, String(m.g)) && ARMS[m.g]; if (!a?.price) return { why: 'none' }; if (!kinds.includes('armurerie')) return { why: 'far' }; if (inv.armes?.includes(m.g)) return { why: 'have' }; if (!pay(a.price)) return { why: 'money' }; (inv.armes ??= []).push(m.g); (inv.balles ??= {})[a.c] = Math.min(9999, rounds(inv, a.c) + a.mag * 2); return { ok: true, n: a.price }; }
  if (m.do === 'ammo') { const a = Object.hasOwn(AMMO, String(m.g)) && AMMO[m.g]; if (!a || !Number.isInteger(n) || n < 1 || n > 20) return { why: 'none' }; if (!kinds.includes('armurerie')) return { why: 'far' }; if (!pay(a.price * n)) return { why: 'money' }; (inv.balles ??= {})[m.g] = Math.min(9999, rounds(inv, m.g) + a.box * n); return { ok: true, n: a.price * n }; }
  if (m.do === 'load') { if (!Object.hasOwn(AMMO, String(m.g)) || !Number.isInteger(n) || n < 1 || n > 200) return { why: 'none' }; (inv.balles ??= {})[m.g] = Math.max(0, rounds(inv, m.g) - n); return { ok: true }; }
  if (m.do === 'put' || m.do === 'get') {      // paying in at a branch, taking out at a branch or at the machine in an EzyMart
    const put = m.do === 'put', from = put ? 'jetons' : 'banque', to = put ? 'banque' : 'jetons'; if (!kinds.includes('banque') && (put || !m.atm)) return { why: 'far' }; if (put && inv.vie && !inv.vie.compte) return { why: 'compte' }; const q = n === '*' ? inv[from] ?? 0 : n; if (!Number.isInteger(q) || q < 1) return { why: 'none' }; if ((inv[from] ?? 0) < q) return { why: put ? 'money' : 'account' }; inv[from] -= q; inv[to] = Math.min(1e9, (inv[to] ?? 0) + q); let ask = false; if (put && inv.vie) { const d = Math.floor(inv.vie.t / 1440e3), w = inv.vie.depose ??= { d, n: 0 }; if (w.d !== d) Object.assign(w, { d, n: 0 }); ask = w.n <= 10000 && w.n + q > 10000; w.n += q; } return { ok: true, n: q, ask };      // more than 10 000 $ of cash in a day: the bank asks questions
  }
  if (m.do === 'smokes') { if (!m.mart && !kinds.includes('mickey')) return { why: 'far' }; if ((inv.clopes ?? 5) + CLOPES.n > CLOPES.max) return { why: 'clopes' }; const p = m.mart ? who === 'epicier' ? 0 : CLOPES.mart : CLOPES.price; if (!pay(p)) return { why: 'money' }; inv.clopes = (inv.clopes ?? 5) + CLOPES.n; return { ok: true, n: p }; }
  if (m.do === 'smoke') { if ((inv.clopes ?? 5) < 1) return { why: 'none' }; inv.clopes = (inv.clopes ?? 5) - 1; return { ok: true }; }
  return { why: 'none' };
}
export const around = (places, at) => at ? places.filter(p => Math.hypot(p.p[0] - at[0], p.p[1] - at[1]) < 14).map(p => p.k) : [];
