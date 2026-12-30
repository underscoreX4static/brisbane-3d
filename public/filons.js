// The leads: six people met in the three clubs, what each of them can find for you, and how far they trust you. Invented people, play money.
// Shared by the game, the server and solo.js: the server decides where, how much, and whether it was done. Everything is in inv.filons:
// met {who: 1}, rep {who: 0-100}, o {who: { t, L: [offers] }}, a [what one is doing], n {lead: times done}, flash and visit (what came by text message), next, id.
// Time is vie.t, the time spent in town: nothing runs out while you are away.
import { DAY, EFFORT, bed, energy, expired, ready, stay, tire } from './vie.js';
import { gain, spend } from './trade.js';
import { works, tels } from './telephone.js';
import { RACES, ids as COURSES } from './epreuves.js';
import { LIEUX } from './filons-lieux.js';
const { hypot, max, min, round, floor } = Math, MIN = 60e3, CAP = 1e9;

export const CLUBS = { prohib: 'Prohibition', met: 'The MET', lina: 'Lina Rooftop' }, CHEZ = { prohib: 'au Prohibition', met: 'au MET', lina: 'chez Lina' };
// num: numbers from a range that does not exist (telephone.js)
export const GENS = {
  jack: { n: 'Jack', at: 'prohib', num: '0591600001', s: 'Trouve du boulot à n’importe qui', q: ['Resto, chantier, ferme : dis-moi ce que tu sais faire, je te dis où aller.', 'Ici tout le monde cherche du taf. Moi je sais qui embauche.', 'Tes 88 jours, tu les as ? Non ? Alors on va parler.'] },
  maya: { n: 'Maya', at: 'prohib', num: '0591600002', s: 'Chambres, meubles et déménagements', q: ['Une chambre pas chère, ça se trouve. Il faut connaître les bonnes personnes.', 'Tu serais surpris de ce que les gens laissent sur le trottoir.', 'J’ai déménagé onze fois cette année. Je connais toutes les rues.'] },
  ghost: { n: 'Ghost', at: 'met', num: '0591600003', s: 'Sait où dorment les choses de valeur', q: ['Tu m’as pas vu. On s’est pas parlé. Voilà où ça se trouve.', 'Les gens perdent des choses. Moi je regarde.', 'Pose pas de questions, je poserai pas les miennes.'] },
  vince: { n: 'Vince', at: 'met', num: '0591600004', s: 'Livraisons, courses et marchandises', q: ['T’es rapide ? On va voir ça.', 'Moi je paie à l’heure. À l’heure d’arrivée.', 'J’ai une caisse à récupérer, et des types qui veulent pas la rendre.'] },
  marcus: { n: 'Marcus', at: 'lina', num: '0591600005', s: 'Immobilier, chauffeur privé, objets de collection', q: ['Les meilleurs appartements ne sont jamais dans les annonces.', 'Une belle voiture, de bonnes manières, et on vous rappelle.', 'Achetez bas, vendez haut. Le reste, c’est du décor.'] },
  dylan: { n: 'Dylan', at: 'lina', num: '0591600006', s: 'Rendez-vous médical, emplois de luxe, soirées privées', q: ['Ici, c’est pas ce que tu connais, c’est qui tu connais.', 'Un bon médecin, un bon patron, une bonne table. Je m’occupe des trois.', 'Détends-toi. Tu es au douzième étage.'] },
};
export const KIND = { emploi: ['💼', 'Emploi'], logement: ['🏠', 'Logement'], colis: ['📦', 'Colis'], auto: ['🚗', 'Véhicule'], valeur: ['💎', 'Objet de valeur'], sante: ['🏥', 'Contact médical'], prive: ['⭐', 'Mission privée'] };
// pay: dollars before the bonuses, [least, most]; job: legal work, paid on the account when the papers are in order (vie.js), less and in cash when they are not; ev: what may happen on top
export const FILONS = {
  resto: { who: 'jack', ic: 'emploi', n: 'Un service en restauration', s: 'Un resto cherche quelqu’un pour ce soir', pay: [170, 230], job: 'plonge', ev: ['presse'] },
  mur: { who: 'jack', ic: 'emploi', n: 'Une journée de chantier', s: 'Monter un mur, payé à la journée', pay: [240, 310], job: 'chantier', ev: ['presse'] },
  ferme: { who: 'jack', ic: 'emploi', n: 'Un contrat à la ferme', s: 'Quatre jours de récolte, signés pour ton visa', pay: [640, 760], job: 'ferme', ev: [] },
  coloc: { who: 'maya', ic: 'logement', n: 'Une chambre à prix d’ami', s: 'Sept nuits en chambre privée, à moitié prix', pay: [0, 0], ev: [] },
  meubles: { who: 'maya', ic: 'valeur', n: 'Des meubles sur le trottoir', s: 'Gratuits. À toi de les revendre', pay: [0, 0], ev: ['rival', 'presse'] },
  demenage: { who: 'maya', ic: 'colis', n: 'Un déménagement', s: 'Des cartons, une voiture, deux adresses', pay: [280, 400], cash: 1, ev: ['presse'] },
  colis: { who: 'ghost', ic: 'colis', n: 'Des colis oubliés', s: 'Quatre colis de valeur, sur ta carte', pay: [0, 0], ev: ['rival', 'guet'] },
  epave: { who: 'ghost', ic: 'auto', n: 'Une voiture à récupérer', s: 'Elle attend au bord du trottoir. La casse la veut', pay: [900, 1500], cash: 1, ev: ['presse', 'guet'] },
  rare: { who: 'ghost', ic: 'valeur', n: 'Un objet rare', s: 'Trois cachettes possibles, un seul objet', pay: [0, 0], ev: ['guet'] },
  livraison: { who: 'vince', ic: 'colis', n: 'Une livraison chronométrée', s: 'Un sac, trois adresses, et l’heure tourne', pay: [420, 650], cash: 1, ev: ['presse'] },
  course: { who: 'vince', ic: 'auto', n: 'Un pari sur une course', s: 'Finis dans les deux premiers, il double la mise', pay: [900, 1600], cash: 1, ev: [] },
  caisse: { who: 'vince', ic: 'colis', n: 'Une marchandise à reprendre', s: 'Deux types gardent sa caisse', pay: [1200, 1800], cash: 1, ev: ['presse'] },
  appart: { who: 'marcus', ic: 'logement', n: 'Une visite privée', s: 'Un appartement qui n’est dans aucune annonce', pay: [350, 600], cash: 1, ev: [] },
  chauffeur: { who: 'marcus', ic: 'prive', n: 'Chauffeur privé', s: 'Un client important, dans ta voiture', pay: [300, 480], job: 'uber', ev: ['presse'] },
  collection: { who: 'marcus', ic: 'valeur', n: 'Un objet de collection', s: 'Tu achètes ici, tu revends là-bas', pay: [0, 0], ev: ['presse'] },
  medecin: { who: 'dylan', ic: 'sante', n: 'Un rendez-vous médical', s: 'Un médecin qui prescrit du cannabis médical, si tu y as droit', pay: [0, 0], ev: [] },
  palace: { who: 'dylan', ic: 'emploi', n: 'Un extra dans un palace', s: 'Une soirée au service, bien payée', pay: [360, 480], job: 'plonge', ev: ['presse'] },
  prive: { who: 'dylan', ic: 'prive', n: 'Une mission privée', s: 'Une enveloppe, une adresse, aucune police', pay: [1900, 2800], cash: 1, ev: ['presse', 'guet'] },
};
export const EVENTS = { presse: { n: 'Urgent', s: 'moins de temps, mieux payé' }, rival: { n: 'Concurrence', s: 'quelqu’un est déjà passé, il en reste moins' }, guet: { n: 'Surveillé', s: 'un type traîne autour, prime de risque' } };
export const NIVEAUX = [[0, 'Inconnu'], [20, 'Connaissance'], [40, 'Contact fiable'], [60, 'Partenaire'], [80, 'Privilégié']], BONUS = [1, 1.1, 1.25, 1.4, 1.6];
export const repOf = (inv, who) => inv.filons?.rep?.[who] ?? 0, level = n => NIVEAUX.reduce((k, q, i) => n >= q[0] ? i : k, 0), title = n => NIVEAUX[level(n)][1];
export const MOST = 3, FRESH = 14 * MIN, SOON = 5 * MIN, FLASH = 9 * MIN, NIGHT = 24 * MIN, FEE = [90, 7];      // FEE: what a private room costs a night, and for how many
export const known = (inv, who) => !!inv.filons?.met?.[who], doing = inv => inv.filons?.a ?? [], left = (inv, q) => max(0, q.fin - (inv.vie?.t ?? 0));
export const byNum = n => Object.keys(GENS).find(k => GENS[k].num === n);

const roll = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; }, die = n => floor(roll() * n), any = L => L[die(L.length)], between = (a, b) => a + roll() * (b - a);
const h = n => { n = Math.imul(n ^ n >>> 15, 2246822507); n = Math.imul(n ^ n >>> 13, 3266489909); return (n ^ n >>> 16) >>> 0; };
// one of the clubs has its big night, the same for everybody: what is taken there pays more
export const night = now => Object.keys(CLUBS)[h(floor(now / NIGHT) + 77) % 3];
// a lead or a person taken out of the game since the last visit is dropped from what was saved
const real = q => !!q && Object.hasOwn(FILONS, q.k), book = inv => { const F = inv.filons ??= {}; F.met ??= {}; F.rep ??= {}; F.o ??= {}; F.a ??= []; F.n ??= {}; F.id ??= 0; if (!F.a.every(real)) F.a = F.a.filter(real); if (F.flash && !real(F.flash.q)) F.flash = null; for (const w in F.o) if (!F.o[w].L.every(real)) F.o[w].L = F.o[w].L.filter(real); return F; }, trust = (inv, who, n) => { const F = book(inv); const was = F.rep[who] ?? 0; F.rep[who] = max(0, min(100, was + n)); return F.rep[who] - was; };

/* ---------- offers ---------- */
// gold: only for partners. The conditions are drawn now, the addresses when it is accepted
function offer(inv, k, now, gold) {
  const Q = FILONS[k], L = level(repOf(inv, Q.who)), or = gold ?? (L >= 3 && roll() < (L === 4 ? .45 : .28)), ev = Q.ev.length && roll() < .3 ? any(Q.ev) : null, c = BONUS[L] * (or ? 1.8 : 1) * (ev === 'presse' ? 1.4 : ev === 'guet' ? 1.25 : 1) * (night(now) === GENS[Q.who].at ? 1.25 : 1), q = { k }; if (or) q.or = 1; if (ev) q.ev = ev;
  if (Q.pay[1]) q.pay = round(between(...Q.pay) * c / 10) * 10; if (k === 'coloc') q.cost = round(FEE[0] * FEE[1] * max(.3, between(.45, .6) - .04 * L - (or ? .1 : 0)) / 5) * 5; if (k === 'collection') q.cost = round(between(300, 900) * (or ? 3 : 1) * (1 + .3 * L) / 10) * 10; return q;
}
export function list(inv, who, now) {
  const F = book(inv), t = inv.vie.t, O = F.o[who]; if (O && O.t > t) return O.L; const L = Object.keys(FILONS).filter(k => FILONS[k].who === who).map(k => offer(inv, k, now)); F.o[who] = { t: t + FRESH, L }; return L;
}
const pull = (inv, who, k) => { const O = book(inv).o[who]; O.L = O.L.filter(q => q.k !== k); if (!O.L.length) O.t = min(O.t, inv.vie.t + SOON); };

/* ---------- a lead, step by step ---------- */
const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
// one of the ten spots whose distance from there is the closest to what is wanted, away from those already chosen
const near = (L, from, d, not = []) => any(L.filter(p => !not.some(q => far(p, q) < 60)).sort((a, b) => Math.abs(far(a, from) - d) - Math.abs(far(b, from) - d)).slice(0, 10)), some = (n, L, from, d) => { const o = []; for (let i = 0; i < n; i++) o.push(near(L, from, d, o)); return o; };
const put = p => [p.p[0], p.p[1], p.n];
// a step: t what to do, P the places [x, z, name], need how many of them, act the button; car: at the wheel; g: one of the games of boulot.js; foe: people to deal with first; calme: not with the police behind; race: a course to run
const TREASURE = ['tel', 'console', 'tablette', 'mac', 'drone', 'parfum', 'ecout'], RARE = ['carte', 'statue', 'bague'], LEFT = ['chaise', 'lampe', 'vinyle', 'guitare'], MODELS = ['a45', 's4', 'x3'];
function steps(inv, q, from, places, club) {
  const { coin, resto, luxe, route } = LIEUX, one = id => places.find(p => p.id === id), foe = q.ev === 'guet' ? 1 : 0, P = {
    resto: () => { const p = near(resto, from, 900); return [{ t: `Va au resto de ${p[2]}`, P: [p], act: 'Commencer le service', g: 'plonge' }]; },
    mur: () => { const p = near(coin, from, 1000); return [{ t: `Va au chantier de ${p[2]}`, P: [p], act: 'Prendre ton poste', g: 'chantier' }]; },
    ferme: () => { const p = near(coin, from, 800), b = places.find(p => p.k === 'bus'); return [{ t: `Signe le contrat, ${p[2]}`, P: [p], act: 'Signer le contrat' }, { t: 'Prends le car pour la ferme', P: [put(b)], act: 'Monter dans le car', g: 'ferme' }]; },
    coloc: () => { const p = near(coin, from, 900), h = any(places.filter(p => p.k === 'hostel' && far(p.p, from) < 1900)) ?? places.find(p => p.k === 'hostel'); return [{ t: `Retrouve la copine de Maya, ${p[2]}`, P: [p], act: 'Récupérer le bon' }, { t: `Présente le bon à ${h.n}`, P: [put(h)], act: `Prendre la chambre, ${q.cost} $`, id: h.id, cost: q.cost }]; },
    meubles: () => [{ t: 'Ramasse les meubles', P: some(q.ev === 'rival' ? 3 : 4, coin, from, 1000), act: 'Ramasser', it: 'left' }],
    demenage: () => { const a = near(coin, from, 800), b = near(coin, a, 700); return [{ t: `Charge les cartons, ${a[2]}`, P: [a], act: 'Charger les cartons', car: 1 }, { t: `Livre les cartons, ${b[2]}`, P: [b], act: 'Décharger les cartons', car: 1, tire: 1 }]; },
    colis: () => [{ t: 'Trouve les colis', P: some(q.ev === 'rival' ? 3 : 4, coin, from, 1000), act: 'Ouvrir le colis', it: 'colis', foe }],
    epave: () => { const p = near(route, from, 1000); return [{ t: `Trouve la voiture, ${p[2]}`, P: [p], act: 'Prendre la voiture', foe, take: 1 }, { t: 'Conduis-la à la casse', P: [put(one('casse'))], act: 'Livrer la voiture', car: 1, give: 1 }]; },
    rare: () => [{ t: 'Fouille les trois cachettes', P: some(3, coin, from, 1000), act: 'Fouiller', it: 'rare', foe }],
    livraison: () => { const a = near(coin, from, 350), L = []; let p = a; for (let i = 0; i < 3; i++) L.push(p = near(coin, p, 380, [a, ...L])); return [{ t: `Prends le sac, ${a[2]}`, P: [a], act: 'Prendre le sac' }, { t: 'Livre les trois adresses', P: L, act: 'Livrer' }]; },
    course: () => { const W = COURSES.filter((k, i) => !i || inv.courses?.[k] || inv.courses?.[COURSES[i - 1]]?.w), id = any(W); return [{ t: `Cours « ${RACES[id].n} », finis dans les deux premiers`, P: [], race: id }]; },
    caisse: () => { const p = near(coin, from, 900); return [{ t: `Reprends la caisse, ${p[2]}`, P: [p], act: 'Prendre la caisse', foe: 2 }, { t: `Rapporte-la ${CHEZ[club]}`, P: [put(one(club))], act: 'Rendre la caisse' }]; },
    appart: () => { const V = places.filter(p => p.vip), p = V.find(p => !inv.vie.acces?.includes(p.id)) ?? any(V); return [{ t: `Visite : ${p.n}`, P: [put(p)], act: 'Visiter', id: p.id, open: 1 }]; },
    chauffeur: () => { const a = near(luxe, from, 700), b = near([...luxe, ...resto], a, 900); return [{ t: `Va chercher le client, ${a[2]}`, P: [a], act: 'Faire monter le client', car: 1, body: 1 }, { t: `Conduis-le, ${b[2]}`, P: [b], act: 'Déposer le client', car: 1, soft: 1 }]; },
    collection: () => { const a = near(coin, from, 800), b = near(luxe, a, 900); return [{ t: `Achète la pièce, ${a[2]}`, P: [a], act: `Acheter, ${q.cost} $`, cost: q.cost }, { t: `Vends-la au collectionneur, ${b[2]}`, P: [b], act: 'Vendre', sell: q.cost }]; },
    medecin: () => { const h = any(places.filter(p => p.k === 'hopital')); return [{ t: `Va à ton rendez-vous : ${h.n}`, P: [put(h)], act: 'Voir le médecin', soin: 1 }]; },
    palace: () => { const p = near(luxe, from, 1000); return [{ t: `Va au palace de ${p[2]}`, P: [p], act: 'Prendre ton service', g: 'plonge' }]; },
    prive: () => { const a = near(luxe, from, 700), b = near(coin, a, 900); return [{ t: `Prends l’enveloppe, ${a[2]}`, P: [a], act: 'Prendre l’enveloppe', foe }, { t: `Remets-la, ${b[2]}`, P: [b], act: 'Remettre l’enveloppe', calme: 1 }, { t: `Retourne voir Dylan ${CHEZ[club]}`, P: [put(one(club))], act: 'Dire que c’est fait' }]; },
  }[q.k]; return P();
}
// how long one has: the way there at a good pace, and some room; a timed delivery has almost none
function time(q, S, from) { let d = 0, p = from; for (const s of S) for (const e of s.P) { d += far(p, e); p = e; } const ms = q.k === 'livraison' ? 70e3 + d * 170 : 12 * MIN + d * 300; return round(ms * (q.ev !== 'presse' ? 1 : q.k === 'livraison' ? .7 : .5)); }

const WHY = why => ({ why });
export const line = v => tels(v).some(t => works(v, t.i));
// m: what is asked; near_: the ids of the places within reach; at: where one stands [x, z]
export function filon(inv, who_, m, near_, places, at, now) {
  const v = inv.vie; if (!v || !at) return WHY('none'); const F = book(inv), w = String(m.who), G = Object.hasOwn(GENS, w) && GENS[w];
  if (m.do === 'soin') { const s = v.soin; if (!s || s.n < 1 || s.fin < v.t) return WHY('none'); const d = floor(v.t / DAY); if (s.d === d) return WHY('jour'); s.d = d; s.n--; v.en = min(100, energy(v) + 30); delete v.fat; return { ok: true, n: s.n }; }
  if (m.do === 'stop' || m.do === 'la' || m.do === 'pas') {
    const f = F.a.find(f => f.id === m.id); if (!f) return WHY('fini'); if (m.do === 'stop') { F.a = F.a.filter(q => q !== f); return { ok: true, rep: trust(inv, FILONS[f.k].who, -4) }; }
    if (f.fin < v.t) return WHY('tard'); const s = f.S[f.i], j = m.j | 0, p = s.P[j]; if (m.i !== f.i || !p || f.got.includes(j)) return WHY('fini'); const d = far(p, at); if (d > 16) return WHY('far'); if (now - f.at < far(p, f.p) / 62 * 1e3 - 1500) return WHY('fast');
    if (s.g && energy(v) < EFFORT && s.g !== 'ferme' || s.tire && energy(v) < EFFORT) return WHY('tired'); if (m.do === 'la') { f.g = now; return { ok: true }; }
    if (s.g && (!f.g || now - f.g < (s.g === 'ferme' ? 20e3 : 15e3))) return WHY('fast'); return step(inv, who_, F, f, s, j, m, places, now);
  }
  if (!G) return WHY('none'); const here = near_.includes(G.at), phone = known(inv, w) && line(v);
  if (m.do === 'salut') { if (!here) return WHY('far'); const first = !F.met[w]; let rep = 0; if (first) { F.met[w] = 1; rep += trust(inv, w, 3); v.rep ??= {}; v.rep[G.num] ??= G.n; F.next ??= v.t + 6 * MIN; } else if (v.t - (F.hi?.[w] ?? -1e9) > 12 * MIN) rep += trust(inv, w, 1); (F.hi ??= {})[w] = v.t; const guest = F.visit?.who === w && F.visit.fin > v.t; if (guest) { F.visit = null; rep += trust(inv, w, 4); } list(inv, w, now); return { ok: true, first, guest, rep }; }
  if (m.do === 'voir') { if (!here) return WHY('far'); list(inv, w, now); return { ok: true }; }
  const flash = m.flash && F.flash?.who === w && F.flash.fin > v.t ? F.flash : null; if (m.flash ? !flash || !phone && !here : !here || !known(inv, w)) return WHY(m.flash ? flash ? 'phone' : 'tard' : 'far');
  const L = flash ? [flash.q] : list(inv, w, now), q = L.find(q => q.k === String(m.k)); if (!q) return WHY('fini');
  if (m.do === 'non') { if (flash) F.flash = null; else pull(inv, w, q.k); return { ok: true }; }
  if (m.do === 'prend') {
    if (F.a.length >= MOST) return WHY('trop'); if (F.a.some(f => f.k === q.k)) return WHY('deja'); if (q.k === 'medecin' && v.soin?.fin > v.t && v.soin.n > 0) return WHY('soin'); const S = steps(inv, q, at, places, G.at), ms = time(q, S, at), f = { ...q, id: ++F.id, i: 0, got: [], S, fin: v.t + ms, ms, at: now, p: [at[0], at[1]] }; if (q.k === 'epave') f.v = `v${any(MODELS)}c${die(10)}`; F.a.push(f); if (flash) F.flash = null; else pull(inv, w, q.k); return { ok: true, id: f.id, ms };
  }
  return WHY('none');
}
// one thing done. Each place counts once, and what it gives is given here
function step(inv, who_, F, f, s, j, m, places, now) {
  const v = inv.vie, Q = FILONS[f.k], out = { ok: true }; if (s.cost !== undefined && !spend(inv, s.cost)) return WHY('money'); if (s.give && inv.vol?.k !== f.v) { F.a = F.a.filter(q => q !== f); return { why: 'perdu', rep: trust(inv, Q.who, -6) }; }
  if (s.it) { let g = null; if (s.it === 'rare') { if (roll() < 1 / (s.P.length - f.got.length)) { g = any(RARE); f.got = s.P.map((_, i) => i); out.trouve = 1; } } else g = any(s.it === 'left' ? LEFT : TREASURE); if (g) for (let i = 0; i < (f.or ? 2 : 1); i++) gain(inv, g); out.g = g; }
  if (s.take) { inv.vol = { k: f.v, at: now, p: round(f.pay * .5) }; out.v = f.v; } if (s.give) inv.vol = null; if (s.tire || s.g && s.g !== 'ferme') tire(v, EFFORT);
  if (s.open) { if (!v.acces?.includes(s.id)) { (v.acces ??= []).push(s.id); out.clef = s.id; } } if (s.id && s.cost !== undefined) { const b = bed(v), same = b?.id === s.id && b.k === 'chambre'; v.lit = { id: s.id, k: 'chambre', fin: (same ? b.fin : v.t) + FEE[1] * DAY }; out.lit = s.id; }
  if (s.soin) { out.soin = !!v.compte && !expired(v) && roll() < .7 + .06 * level(repOf(inv, Q.who)); if (out.soin) v.soin = { n: 3, fin: v.t + 7 * DAY }; }
  if (s.sell) { const k = roll() < .12 ? between(.55, .85) : between(1.3, 1.7) + .05 * level(repOf(inv, Q.who)); out.n = round(s.sell * k / 10) * 10; out.faux = k < 1; inv.jetons = min(CAP, (inv.jetons ?? 0) + out.n); }
  if (!f.got.includes(j)) f.got.push(j); f.at = now; f.p = [s.P[j][0], s.P[j][1]]; f.g = 0; const q = max(0, min(1, m.s === undefined ? 1 : +m.s || 0)); if (s.g || s.soft) f.note = q;
  if (f.got.length < s.P.length) return out; if (f.i + 1 < f.S.length) { f.i++; f.got = []; return { ...out, suite: 1 }; } return { ...out, ...finish(inv, F, f, now) };
}
function finish(inv, F, f, now) {
  const v = inv.vie, Q = FILONS[f.k], note = f.note ?? 1, out = { fini: f.k }; F.a = F.a.filter(q => q !== f); F.n[f.k] = (F.n[f.k] ?? 0) + 1;
  if (f.pay) { const ok = !Q.job || ready(v, Q.job), n = round(f.pay * (.5 + .5 * note) * (ok ? 1 : .6)), to = Q.job && ok ? 'banque' : 'jetons'; inv[to] = min(CAP, (inv[to] ?? 0) + n); out.n = n; out.noir = !ok; out.sur = to; if (f.k === 'ferme') { stay(v, 4, ok); if (ok) out.jours = v.jours; } }
  out.rep = trust(inv, Q.who, round((f.or ? 10 : f.k === 'medecin' || f.k === 'coloc' ? 5 : 7) * (note < .35 ? 0 : 1) + (night(now) === GENS[Q.who].at ? 1 : 0))); out.who = Q.who; return out;
}
// a street race just ended (epreuves.js)
export function raced(inv, id, rank, now) { const F = inv.filons, f = F?.a?.find(f => f.S[f.i].race === id && f.fin >= inv.vie.t); if (!f || !(rank <= 2)) return f ? { encore: 1, who: FILONS[f.k].who } : null; return finish(inv, F, f, now); }

/* ---------- time goes by ---------- */
const TEXTS = {
  flash: [(n, q) => `${n} J’ai un truc pour toi, mais pas longtemps.`, n => `${n} C’est maintenant ou jamais. T’es partant ?`, n => `${n} J’ai pensé à toi en premier. Réponds vite.`], or: [n => `${n} Rien que pour toi : j’en ai parlé à personne d’autre.`],
  job: [n => `${n} On cherche quelqu’un tout de suite. Ça te dit ?`], visit: { prohib: 'Grosse soirée au Prohibition. Passe me voir, je te paie une bière.', met: 'Ça tourne fort au MET ce soir. Viens, j’ai du monde à te présenter.', lina: 'Soirée au bord de la piscine, chez Lina. Tu es sur la liste.' },
};
// what ran out, and what the phone receives. ev: for the screen, sms: [number, text]
export function pulse(inv, now) {
  const v = inv.vie; if (!inv.filons || !v) return null; const F = book(inv); const ev = [], sms = []; for (const f of [...F.a ?? []]) if (f.fin < v.t) { F.a = F.a.filter(q => q !== f); ev.push({ rate: f.k, who: FILONS[f.k].who, rep: trust(inv, FILONS[f.k].who, -6) }); }
  if (F.flash && F.flash.fin < v.t) F.flash = null; if (F.visit && F.visit.fin < v.t) F.visit = null; const L = Object.keys(F.met ?? {}).filter(k => GENS[k]);
  if (L.length && v.t >= (F.next ?? 0)) { F.next = v.t + between(7, 13) * MIN; if (line(v)) { const w = L.sort((a, b) => repOf(inv, b) * roll() - repOf(inv, a) * roll())[0], G = GENS[w]; if (!F.visit && (night(now) === G.at && roll() < .5 || roll() < .2)) { F.visit = { who: w, fin: v.t + 18 * MIN }; sms.push([G.num, TEXTS.visit[G.at]]); } else if (!F.flash && F.a.length < MOST) { const k = any(Object.keys(FILONS).filter(k => FILONS[k].who === w && !F.a.some(f => f.k === k))), gold = level(repOf(inv, w)) >= 3 && roll() < .5; if (k) { F.flash = { who: w, q: offer(inv, k, now, gold), fin: v.t + FLASH }; sms.push([G.num, any(gold ? TEXTS.or : FILONS[k].ic === 'emploi' ? TEXTS.job : TEXTS.flash)(FILONS[k].n + '.')]); } } } }
  return ev.length || sms.length ? { ev, sms } : null;
}
