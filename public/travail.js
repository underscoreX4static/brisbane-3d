// Work: what each little job and each mission pays, and when the server believes it was done. Shared by the game, the server and solo.js. Play money only.
// Declared jobs are paid on the account; a mission is paid in cash, which others can take from you.
export const JOBS = {
  plonge: { n: 'Plonge', sub: 'Laver huit assiettes en cuisine', pay: 120, min: 22, at: 'resto', tip: 40 },
  chantier: { n: 'Chantier', sub: 'Porter six sacs de ciment', pay: 180, min: 40, at: 'chantier', tip: 0 },
  livraison: { n: 'Livraison', sub: 'Un repas à porter avant qu’il refroidisse, à pied ou en voiture', fare: d => Math.min(40, 14 + d / 40), tip: 8 },
  uber: { n: 'Chauffeur Uber', sub: 'Avec ta voiture, quand tu veux', fare: d => Math.min(65, 10 + d / 30), tip: 10 },
};
// who gives it, what it pays, how many seconds it takes at the very least, which one must be done before
export const MISSIONS = {
  paquet: { who: 'mickey', n: 'Le paquet', sub: 'Aller chercher une enveloppe, sans poser de questions', pay: 600, min: 25 },
  ardoise: { who: 'mickey', n: 'L’ardoise', sub: 'Un type lui doit de l’argent. Va le lui rappeler', pay: 1200, min: 25, after: 'paquet' },
  tournee: { who: 'mickey', n: 'La tournée', sub: 'Trois cartouches à déposer, et vite', pay: 1800, min: 45, after: 'ardoise' },
  stock: { who: 'ezymart', n: 'Rupture de stock', sub: 'Un carton à prendre au Dépôt et à rapporter à la boutique', pay: 900, min: 30 },
  gars: { who: 'ezymart', n: 'Les gars d’en face', sub: 'Trois types embêtent ses clients', pay: 1500, min: 20, after: 'stock' },
  coup: { who: 'ezymart', n: 'Le gros coup', sub: 'Une mallette, bien gardée, et la police pas loin', pay: 4000, min: 40, after: 'gars' },
};
export const REST = 8 * 60e3, done = inv => inv.missions ?? {}, first = (inv, id) => !done(inv)[id]?.n, openTo = (inv, id) => !MISSIONS[id].after || !!done(inv)[MISSIONS[id].after]?.n, payOf = (inv, id) => Math.round(MISSIONS[id].pay * (first(inv, id) ? 1.5 : 1));
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), CAP = 1e9;
// d: the player { inv, job }; at: [x, z]; kinds: the sort of places within reach
export function work(d, m, now, at, kinds) {
  const inv = d.inv, id = String(m.k), J = Object.hasOwn(JOBS, id) && JOBS[id], M = Object.hasOwn(MISSIONS, id) && MISSIONS[id]; if (!at || !J && !M) return { why: 'none' };
  if (m.do === 'start') {
    if (J ? J.at && !kinds.includes(J.at) : !kinds.includes(M.who)) return { why: 'far' }; if (M) { if (!openTo(inv, id)) return { why: 'closed' }; if (now - (done(inv)[id]?.at ?? 0) < REST) return { why: 'rest' }; } d.job = { k: id, at: now, p: [at[0], at[1]] }; return { ok: true };
  }
  if (m.do === 'end') {
    const j = d.job; if (j?.k !== id) return { why: 'none' }; const s = (now - j.at) / 1000, q = Math.max(0, Math.min(1, +m.q || 0)), dist = far(at, j.p);
    if (J?.fare) { if (dist < 60 || s < dist / 50) return { why: 'none' }; const n = Math.round(J.fare(dist) + q * J.tip); d.job = null; inv.banque = Math.min(CAP, (inv.banque ?? 0) + n); return { ok: true, n }; }
    if (s < (J || M).min || dist > 40) return { why: 'none' }; if (J) { const n = Math.round(J.pay + q * J.tip); d.job = null; inv.banque = Math.min(CAP, (inv.banque ?? 0) + n); return { ok: true, n }; }
    const n = payOf(inv, id), f = (inv.missions ??= {})[id] ??= { n: 0 }; f.n++; f.at = now; d.job = null; inv.jetons = Math.min(CAP, (inv.jetons ?? 0) + n); return { ok: true, n };
  }
  if (m.do === 'drop') { d.job = null; return { ok: true }; }
  return { why: 'none' };
}
