// Everyday life on screen: the hostel desk, jobs, the farm, renting, the safe, the bills, and « Ma vie » in the phone. The rules are in vie.js, the server decides.
import { BED, DAY, FARM, FARMS, GRACE, JOBS, PRICE, SHIFTDAYS, SIZE, VISA, WEEK, bed, bills, cars, expired, homes, late, legal, phone, shut } from './vie.js';
import { GOODS } from './trade.js';

import { bag, panel, shut as closePanel } from './inside.js';
import { work } from './boulot.js';
const { hypot, ceil, max, floor } = Math, usd = n => `${n.toLocaleString('fr')} $`, WHY = { money: 'Il te manque de l’argent', far: 'Rapproche-toi', have: 'C’est déjà fait', none: 'Rien à faire ici', net: 'Pas de connexion, réessaie', phone: 'Il te faut un téléphone qui marche : carte SIM et abonnement payé', compte: 'Ouvre d’abord un compte à la banque', bed: 'Il te faut un lit ici pour dormir', tired: 'Tu n’as plus assez d’énergie. Mange un peu, ou va dormir.', du: 'Paie d’abord ce que tu dois', full: 'Vide d’abord le coffre', room: 'Le coffre est plein', heavy: 'Tu portes déjà le maximum : 40 doses', shut: 'La serrure a changé. Paie ton loyer.', fast: 'Trop rapide pour être honnête', jours: `Il te faut ${FARM} jours de ferme` };
const days = ms => { const d = ceil(ms / DAY); return `${d} jour${d > 1 ? 's' : ''}`; };

export function start(city, online, world) {
  const { me, tip } = city, inv = () => online.me?.inv ?? {}, V = () => inv().vie, who = () => online.me?.who, name = id => world.places.find(p => p.id === id)?.n ?? id;
  const ask = async m => { const r = await online.call({ t: 'vie', ...m }) ?? { ok: false, why: 'net' }; if (!r.ok) tip(WHY[r.why] ?? 'Impossible', 3500); return r; }, later = f => () => { setTimeout(f); return true; };
  const again = f => { const y = document.querySelector('#counter ul')?.scrollTop ?? 0; f(); const l = document.querySelector('#counter ul'); if (l) l.scrollTop = y; }, good = () => city.snd.play('good', .7);

  /* ---------- papers ---------- */
  const papers = () => { const v = V(); return [...(!v.sim ? [{ n: 'Carte SIM', s: `Puis ${PRICE.tel} $ tous les 7 jours`, price: PRICE.sim, pic: '#1f7a8c', ic: 'S', act: async () => { if ((await ask({ do: 'sim' })).ok) { good(); tip('Tu as un numéro australien', 3000); } return true; } }] : [])]; };
  const status = v => !v.compte ? 'Ouvre un compte dans une banque' : v.tfn === null ? 'Demande ton numéro fiscal dans « Ma vie »' : v.tfn > v.t ? 'Ton numéro fiscal arrive bientôt' : expired(v) ? 'Ton visa est fini' : '';

  /* ---------- the hostel ---------- */
  const bedHere = s => bed(V())?.id === s.id;
  function desk(s) {
    const v = V(), b = bed(v), take = (k, n) => async () => { const r = await ask({ do: 'lit', k, n }); if (r.ok) { good(); tip(`${BED[k].n} : ${n > 1 ? `${n} nuits` : 'une nuit'}, ${usd(r.n)}`, 3000); again(() => desk(s)); } };
    panel(s.n, b?.id === s.id ? `Tu as un lit ici pour encore ${days(b.fin - v.t)}. On ne garde rien pour toi : tes affaires restent dans ton sac.` : '« Bienvenue ! Il te faut un lit ? » Ici, tu dors et tu trouves du boulot, mais tu ne peux rien stocker.', [...Object.entries(BED).flatMap(([k, q]) => [1, 7].map(n => ({ n: `${q.n}, ${n > 1 ? '7 nuits' : '1 nuit'}`, s: k === 'dortoir' ? 'Six par chambre' : 'Seul, au calme', price: q.p * n, pic: k === 'dortoir' ? '#2f7d86' : '#a8541f', ic: String(n), act: take(k, n) }))), ...papers(), ...(city.ombre?.recruit() ?? [])]);
  }
  async function sleep(r) { const q = await ask({ do: 'dormir' }); if (!q.ok) return; city.play.fight.life = 100; r?.fade?.(); city.energy?.paint(); tip('Bien dormi. Énergie au maximum.', 3500); }
  function noodles() { bag.take({ n: 'Pâtes au beurre', t: 'eat', c: '#e3c376', e: 40 }); }
  const spots = k => world.places.filter(p => p.k === k).sort((a, b) => hypot(a.p[0] - me.x, a.p[1] - me.z) - hypot(b.p[0] - me.x, b.p[1] - me.z)), lead = p => () => { closePanel(); city.room?.leave?.(); setTimeout(() => city.go({ x: p.p[0], z: p.p[1], n: p.n, lieu: p.id }), 60); return true; };
  function ads() {
    const v = V(), c = spots('cafe')[0], h = spots('chantier')[0], b = spots('bus')[0]; if (!phone(v) && !city.room) return tip(WHY.phone, 4000);
    panel('Petites annonces', legal(v) ? 'Tout est en règle : tu es payé en entier, sur ton compte.' : `${status(v)}. En attendant, c’est du travail au noir : 40 % de moins, en cash.`, [{ n: JOBS.plonge.n, s: c.n, tag: usd(JOBS.plonge.p), pic: '#7a4a2c', ic: 'P', act: lead(c) }, { n: 'Livreur', s: `Départ : ${c.n}`, tag: '15 à 30 $', pic: '#2f7d4f', ic: 'L', act: lead(c) }, { n: JOBS.chantier.n, s: h.n, tag: usd(JOBS.chantier.p), pic: '#c98a12', ic: 'C', act: lead(h) }, { n: `Fermes : tes ${FARM} jours`, s: b.n, tag: `${usd(160)} par jour`, pic: '#8d2f1f', ic: 'F', act: lead(b) }, ...world.places.filter(p => p.louer && !homes(v, who()).includes(p.id)).map(p => ({ n: p.n, s: `${SIZE[p.taille].n} à louer`, tag: `${usd(SIZE[p.taille].p)} les 7 jours`, pic: '#24425a', ic: 'H', act: lead(p) }))]);
  }

  /* ---------- work ---------- */
  const pill = document.createElement('p'); pill.id = 'livre'; pill.hidden = true; document.body.append(pill); let trip = null;
  const told = (r, what) => { good(); tip(`${what} : ${usd(r.n)} ${r.noir ? 'en cash, au noir' : 'sur ton compte'}${r.late ? '. En retard, donc moitié prix.' : ''}`, 4500); };
  async function shift(k) { await city.energy?.sync(); const r = await ask({ do: 'job', k }); if (!r.ok) return; closePanel(); const s = await work(k); if (s === null) return tip('Tu rends ton tablier avant la fin. Pas de paie.', 3500); const q = await ask({ do: 'fini', s }); if (q.ok) told(q, JOBS[k].n); }
  async function carry() { const r = await ask({ do: 'job', k: 'livraison' }); if (!r.ok) return; closePanel(); const p = world.places.find(p => p.id === r.job.to); trip = { p, end: performance.now() + r.job.ms, pay: r.job.p }; city.go({ x: p.p[0], z: p.p[1], n: p.n }); tip(`Repas pour ${p.n}. ${usd(r.job.p)} si tu arrives à l’heure.`, 5000); }
  async function give() { const r = await ask({ do: 'fini', s: 1 }); if (!r.ok) { if (r.why !== 'far') trip = null; return; } trip = null; if (city.route.path) document.getElementById('stop').click(); told(r, 'Repas livré'); }
  const force = () => Math.round(city.energy?.now ?? 100), tired = () => ` Énergie : ${force()} sur 100.`;
  function employer(s) {
    const v = V(), sub = (legal(v) ? '' : `« T’as pas tes papiers ? Pas grave, je paie en cash. » ${status(v)}.`) + tired(v);
    if (s.k === 'cafe') return panel(s.n, sub || '« On cherche du monde. Tu commences quand ? »', [{ n: JOBS.plonge.n, s: 'Un service, une demi-minute. 25 d’énergie', tag: usd(JOBS.plonge.p), pic: '#7a4a2c', ic: 'P', act: () => shift('plonge') }, { n: JOBS.livraison.n, s: 'À pied, en trottinette ou en voiture', tag: '15 à 30 $', pic: '#2f7d4f', ic: 'L', act: () => carry() }]);
    if (s.k === 'chantier') return panel(s.n, sub || '« Casque, gilet, et tu montes le mur droit. »', [{ n: JOBS.chantier.n, s: 'Dur : 50 d’énergie', tag: usd(JOBS.chantier.p), pic: '#c98a12', ic: 'C', act: () => shift('chantier') }]);
    panel('Le car pour les fermes', `Tu as ${v.jours} jours sur ${FARM}. Chaque séjour compte ${SHIFTDAYS} jours.${legal(v) ? '' : ` Sans papiers en règle, les jours ne comptent pas. ${status(v)}.`}`, Object.entries(FARMS).map(([k, f]) => ({ n: f.n, s: f.sign === 1 ? 'Patron sérieux, il signe toujours' : 'Paie mieux, mais ne signe pas toujours', tag: `${usd(f.p)} par jour`, pic: f.sign === 1 ? '#3f7d3a' : '#8d2f1f', ic: k[0].toUpperCase(), act: () => farm(k) })));
  }
  async function farm(k) {
    const r = await ask({ do: 'ferme', k }); if (!r.ok) return; closePanel(); const s = await work('ferme', { fruit: k === 'stanthorpe' ? 'pomme' : 'tomate' }); if (s === null) return tip('Tu reprends le car avant la fin. Rien ne compte.', 3500);
    const q = await ask({ do: 'fini', s }); if (!q.ok) return; good(); tip(`${usd(q.n)} ${q.noir ? 'en cash' : 'sur ton compte'}. ${q.sign ? q.jours >= FARM ? `${FARM} jours ! Demande ton visa dans « Ma vie ».` : `${q.jours} jours sur ${FARM}.` : q.noir ? 'Sans papiers, ces jours ne comptent pas.' : 'Le patron n’a pas signé : ces jours ne comptent pas.'}`, 6000); setTimeout(() => employer(world.places.find(p => p.k === 'bus')), 600);
  }

  /* ---------- a place of your own ---------- */
  function rent(s) {
    const v = V(), S = SIZE[s.taille ?? 1], n = ceil(S.p * max(0, v.due - v.t) / WEEK), id = 'loyer:' + s.id;
    if (homes(v, who()).includes(s.id)) return panel(s.n, 'Tu n’as pas payé ton loyer, la serrure a changé. Tes affaires sont toujours dedans.', [{ n: 'Payer le loyer', s: 'La porte se rouvre tout de suite', tag: usd(v.du[id].p), pic: '#2f7d4f', ic: '$', act: async () => { if ((await ask({ do: 'payer', k: id })).ok) { good(); tip('La porte est rouverte', 3000); } return true; } }]);
    panel(s.n, `${S.n} : ${usd(S.p)} tous les 7 jours. Coffre pour ${usd(S.cash)} et ${S.of} objets, une place de voiture.`, [{ n: 'Louer', s: n < S.p ? `Jusqu’à la prochaine facture, dans ${days(v.due - v.t)}` : 'Les 7 premiers jours', tag: usd(n), pic: '#24425a', ic: 'H', act: async () => { if ((await ask({ do: 'louer', id: s.id })).ok) { good(); tip(`${s.n} : c’est chez toi`, 4000); online.fresh?.(); return true; } } }]);
  }
  function safe(s) {
    const v = V(), S = SIZE[s.taille ?? 1], c = v.coffre[s.id] ?? { n: 0, sac: {} }, k = Object.values(c.sac).reduce((a, b) => a + b, 0), cash = inv().jetons ?? 0, f = () => safe(s), move = m => async () => { if ((await ask({ do: 'coffre', id: s.id, ...m })).ok) { city.snd.play('click', .7); again(f); } }, G = '#2f7d4f', O = '#8d5a1f';
    if (!homes(v, who()).includes(s.id)) return tip('Ce coffre n’est pas à toi', 2500);
    panel('Le coffre', `${usd(c.n)} sur ${usd(S.cash)}, ${k} objet${k > 1 ? 's' : ''} sur ${S.of}. Personne d’autre ne peut l’ouvrir.`, [...(cash ? [{ n: 'Mettre tout mon cash', tag: usd(cash), pic: G, ic: '↓', act: move({ in: 1, n: '*' }) }] : []), ...(cash > 1000 ? [{ n: 'Mettre 1 000 $', tag: '', pic: G, ic: '↓', act: move({ in: 1, n: 1000 }) }] : []), ...(c.n > 1000 ? [{ n: 'Prendre 1 000 $', tag: '', pic: O, ic: '↑', act: move({ in: 0, n: 1000 }) }] : []), ...(c.n ? [{ n: 'Prendre tout le cash', tag: usd(c.n), pic: O, ic: '↑', act: move({ in: 0, n: '*' }) }] : []), ...Object.entries(inv().sac ?? {}).filter(([g]) => GOODS[g]).map(([g, n]) => ({ n: `${GOODS[g].n} × ${n}`, s: 'Ranger', tag: '', pic: G, ic: '↓', act: move({ in: 1, g }) })), ...Object.entries(c.sac).filter(([g]) => GOODS[g]).map(([g, n]) => ({ n: `${GOODS[g].n} × ${n}`, s: 'Reprendre', tag: '', pic: O, ic: '↑', act: move({ in: 0, g }) }))]);
  }
  function park() {
    const v = V(), c = cars(inv(), who()), N = k => city.fleet.name(k), cut = late(v, 'parking'), f = () => again(park), go = m => async () => { const r = await ask(m); if (r.ok) { if (r.n) tip(`Place louée : ${usd(r.n)}`, 2500); online.fresh?.(); f(); } };
    panel('Tes voitures', `Une seule voiture par planque. Pour les autres, une place de parking : ${usd(PRICE.parking)} chacune tous les 7 jours.${cut ? ' Parking impayé : ces voitures sont bloquées.' : ''}`, [...c.home.map(k => ({ n: N(k), s: 'À ta planque', tag: 'Incluse', pic: '#2f7d4f', ic: 'H', act: () => {} })), ...c.paid.flatMap(k => [{ n: N(k), s: cut ? 'Bloquée' : 'Au parking. Toucher pour rendre la place', tag: usd(PRICE.parking), pic: cut ? '#c8242b' : '#1d4f91', ic: 'P', act: go({ do: 'place', car: k, on: 0 }) }, ...(c.home.length && !cut ? [{ n: `Garer la ${N(k)} à la planque`, s: 'Elle prend la place gratuite', tag: '', pic: '#5b6470', ic: '↔', act: go({ do: 'garer', car: k }) }] : [])]), ...c.none.map(k => ({ n: N(k), s: 'Sans place, tu ne peux pas la prendre', tag: 'Louer', pic: '#5b6470', ic: '+', act: go({ do: 'place', car: k, on: 1 }) }))]);
  }

  /* ---------- the bills ---------- */
  online.bill = r => { if (r.miss.length) { city.snd.play('click', .8); tip(`Pas assez sur ton compte. À payer sous 3 jours : ${r.miss.join(', ')}. Va dans « Ma vie » sur ton téléphone.`, 9000); } else if (r.paid) tip(`Factures payées : ${usd(r.paid)} pris sur ton compte`, 5000); };
  function invoice() { const v = V(), L = Object.entries(v.du), B = bills(inv(), who(), world.places), all = L.reduce((s, [, d]) => s + d.p, 0); panel('Factures', `Prochain prélèvement dans ${days(v.due - v.t)} : ${usd(B.reduce((s, b) => s + b.p, 0))}. Tu as ${usd(inv().banque ?? 0)} sur ton compte.`, [...(L.length > 1 ? [{ n: 'Tout payer', s: 'En retard', tag: usd(all), pic: '#c8242b', ic: '!', act: async () => { if ((await ask({ do: 'payer', k: '*' })).ok) { good(); again(invoice); } } }] : []), ...L.map(([k, d]) => ({ n: d.n, s: late(v, k) ? 'Coupé. Payer pour rétablir' : `En retard, encore ${days(d.t + GRACE - v.t)}`, tag: usd(d.p), pic: '#c8242b', ic: '!', act: async () => { if ((await ask({ do: 'payer', k })).ok) { good(); again(invoice); } } })), ...B.filter(b => !v.du[b.k]).map(b => ({ n: b.n, s: 'Au prochain prélèvement', tag: usd(b.p), pic: '#5b6470', ic: '$', act: () => {} }))]); }
  // the page in the phone: [name, small line, [label, action, hot]]
  function page(ph) {
    const v = V(), out = [], R = (...a) => out.push(ph.row(...a)), L = f => ph.leave(f), b = bed(v), H = homes(v, who()), n = Object.keys(v.du).length, c = cars(inv(), who()), re = () => setTimeout(() => ph.show('vie', true), 500);
    R(expired(v) ? 'Visa fini' : `Visa : encore ${days(v.fin - v.t)}`, expired(v) ? 'Plus de travail déclaré. Fais tes jours pour en avoir un autre.' : `${v.an}${v.an > 1 ? 'e' : 're'} année. Le temps ne passe que quand tu joues.`, v.jours >= FARM && ['Demander un an de plus', async () => { const r = await ask({ do: 'visa' }); if (r.refus) { city.snd.play('click', 1); tip(`Dossier refusé : ils ont repéré tes fausses fiches de paie. ${usd(r.n)} de perdus, et il te reste ${r.jours} jours.`, 9000); } else if (r.ok) { good(); tip('Visa accordé : un an de plus en Australie !', 6000); } re(); }, 1]);
    R(`Ferme : ${v.jours} jours sur ${FARM}`, v.jours >= FARM ? `C’est fait. La demande coûte ${usd(VISA)}.` : 'Pour rester un an de plus. Tu n’es pas obligé.', v.jours < FARM && ['Y aller', L(lead(spots('bus')[0]))]);
    if (!v.sim) R('Carte SIM', 'À la réception d’un hostel ou chez Mickey', ['Y aller', L(lead(spots('hostel')[0])), 1]); if (!v.compte) R('Compte en banque', 'À ouvrir dans une agence, c’est gratuit', ['Y aller', L(lead(spots('banque')[0])), 1]); if (v.tfn === null) R('Numéro fiscal (TFN)', 'Pour être payé en entier', ['Demander', async () => { if ((await ask({ do: 'tfn' })).ok) tip('Demande envoyée. Il arrive dans six heures de jeu.', 4500); re(); }, 1]); else if (v.tfn > v.t) R('Numéro fiscal (TFN)', `Il arrive dans ${ceil((v.tfn - v.t) / 60e3)} min`);
    R(n ? `${n} facture${n > 1 ? 's' : ''} en retard` : 'Factures', `Prochain prélèvement dans ${days(v.due - v.t)}`, ['Voir', L(invoice), n > 0]); R('Boulots', `Énergie : ${force()} sur 100. ${force() < 50 ? 'Mange un peu, ou va dormir.' : 'Plonge, livraison, chantier, ferme'}`, ['Annonces', L(ads), 1]);
    out.push(...(city.ombre?.rows(ph) ?? []));
    R(b ? name(b.id) : 'Hostel', b ? `Ton lit : encore ${days(b.fin - v.t)}` : 'À partir de 40 $ la nuit', ['Y aller', L(lead(b ? world.places.find(p => p.id === b.id) : spots('hostel')[0]))]);
    for (const id of H) R(name(id), `${usd(SIZE[world.places.find(p => p.id === id)?.taille ?? 1].p)} les 7 jours${shut(v, id) ? '. Serrure changée' : ''}`, ['Rendre les clés', async () => { if ((await ask({ do: 'rendre', id })).ok) { tip('Clés rendues', 2500); online.fresh?.(); } re(); }], ['Itinéraire', L(lead(world.places.find(p => p.id === id)))]);
    if (c.all.length) R('Voitures et parking', `${c.home.length} à la planque, ${c.paid.length} au parking, ${c.none.length} sans place`, ['Gérer', L(park)]); return out;
  }
  city.fleet.near.unshift(() => trip && !me.ride && hypot(trip.p.p[0] - me.x, trip.p.p[1] - me.z) < 9 ? ['Livrer le repas', give] : null);
  let k = 0; city.hooks.push(() => { if (k++ % 15) return; pill.hidden = !trip; if (trip) { const s = ceil((trip.end - performance.now()) / 1e3); pill.textContent = s > 0 ? `Livraison : ${floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Livraison en retard'; } });
  return city.vie = { ask, desk, sleep, bedHere, noodles, ads, employer, rent, safe, park, invoice, page, account: async () => { if ((await ask({ do: 'compte' })).ok) { good(); tip('Ton compte est ouvert', 3500); return true; } }, phone: () => !V() || phone(V()), shut: id => shut(V(), id), mine: id => homes(V(), who()).includes(id), get state() { return V(); }, get trip() { return trip; }, DAY, WEEK, note: () => { const v = V(); if (!v) return ''; const n = Object.keys(v.du).length; return n ? `${n} facture${n > 1 ? 's' : ''} en retard` : expired(v) ? 'Visa fini' : `Visa : ${days(v.fin - v.t)}`; } };
}
