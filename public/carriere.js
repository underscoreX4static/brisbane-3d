// Careers: every job is counted. Four times: a bonus, and it pays better. Ten times: a bigger bonus, it pays better still, and somebody can be sent to do it, who brings a wage every three days of play.
// Shared by the game, the server and solo.js: the server counts and pays. Play money only. Kept in inv.vie.metier { job: { n, on, due, gain } }; on: somebody is at work, due: the time (vie.t) of the next wage.
import { DAY } from './vie.js';
import { GOODS, inHall, inParcel } from './trade.js';
export const PALIERS = [4, 10], TOUR = 3, HAUSSE = [1, 1.3, 1.6];
// un: once, s: what is counted, p: bonuses at 4 and 10, w: wage of the one who works for you, cash: paid in cash, never on the account
export const METIERS = {
  chantier: { n: 'Chantier', s: 'chantiers', p: [500, 2500], w: 1500, piste: 'chantier', rang: ['Manœuvre', 'Ouvrier qualifié', 'Chef d’équipe'], envoi: 'Envoyer mes gars', gars: 'Tes gars sont sur le chantier' },
  uber: { n: 'Chauffeur Uber', s: 'courses', p: [400, 2000], w: 1200, piste: 'uber', rang: ['Débutant', 'Chauffeur 5 étoiles', 'Patron de VTC'], envoi: 'Prendre un chauffeur', gars: 'Ton chauffeur roule pour toi' },
  livraison: { n: 'Livraison de repas', s: 'livraisons', p: [250, 1200], w: 800, piste: 'annonces', rang: ['Livreur', 'Livreur rapide', 'Patron de livreurs'], envoi: 'Prendre un livreur', gars: 'Ton livreur livre pour toi' },
  plonge: { n: 'Plonge et service', s: 'services', p: [300, 1500], w: 900, piste: 'annonces', rang: ['Plongeur', 'Chef de rang', 'Gérant'], envoi: 'Envoyer un extra', gars: 'Ton extra fait le service' },
  ferme: { n: 'Ferme', s: 'séjours', p: [400, 2000], w: 1300, piste: 'ferme', rang: ['Cueilleur', 'Bon cueilleur', 'Chef de culture'], envoi: 'Envoyer un cueilleur', gars: 'Ton cueilleur est à la ferme' },
  colis: { n: 'Colis', s: 'colis', p: [400, 2000], w: 1400, cash: 1, piste: null, rang: ['Débrouillard', 'Bon flair', 'Chef de bande'], envoi: 'Envoyer un mec', gars: 'Ton mec ramasse les colis' },
  missions: { n: 'Missions de Mickey et Mo', s: 'missions', p: [600, 3000], w: 1600, cash: 1, piste: ['mickey', 'mo'], rang: ['Homme de main', 'Homme de confiance', 'Bras droit'], envoi: 'Envoyer un gars', gars: 'Ton gars fait les missions' },
};
const known = k => Object.hasOwn(METIERS, k), put = (inv, k, n) => { const c = METIERS[k].cash || !inv.vie?.compte ? 'jetons' : 'banque'; inv[c] = Math.min(1e9, (inv[c] ?? 0) + n); return c; };
export const nombre = (inv, k) => inv?.vie?.metier?.[k]?.n ?? 0, niveau = (inv, k) => PALIERS.filter(p => nombre(inv, k) >= p).length, hausse = (inv, k) => HAUSSE[niveau(inv, k)], cap = n => PALIERS.find(p => n < p) ?? null, envoye = (inv, k) => !!inv?.vie?.metier?.[k]?.on;
// one more done: what to say about it, with the bonus of the step just reached
export function fait(inv, k) {
  if (!inv.vie || !known(k)) return null; const q = (inv.vie.metier ??= {})[k] ??= { n: 0 }; q.n = Math.min(1e6, q.n + 1); const i = PALIERS.indexOf(q.n), prime = i < 0 ? 0 : METIERS[k].p[i]; return { k, n: q.n, ...(prime ? { palier: i + 1, prime, ou: put(inv, k, prime) } : {}) };
}
// what is in a parcel: the better of two from the first step, and the better ones of the halls from the second
const worth = g => g ? GOODS[g].p : 0;
export function lot(inv, hall) { const l = niveau(inv, 'colis'), a = hall || l > 1 ? inHall() : inParcel(); if (!l) return a; const b = hall || l > 1 ? inHall() : inParcel(); return worth(b) > worth(a) ? b : a; }
export function equipe(inv, k, on) {
  if (!known(k)) return { why: 'none' }; if (niveau(inv, k) < 2) return { why: 'palier' }; const q = inv.vie.metier[k]; if (!on) { delete q.on; delete q.due; return { ok: true }; } if (q.on) return { why: 'have' }; q.on = 1; q.due = inv.vie.t + TOUR * DAY; return { ok: true };
}
// time goes by: the wages that are due. null when there are none
export function salaires(inv) {
  const v = inv.vie, out = []; for (const k in v?.metier) { const q = v.metier[k]; if (!known(k) || !q.on || !(q.due <= v.t)) continue; q.due = Math.max(q.due + TOUR * DAY, v.t + 1); const n = METIERS[k].w; q.gain = (q.gain ?? 0) + n; out.push({ k, n, ou: put(inv, k, n) }); } return out.length ? out : null;
}
