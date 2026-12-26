// The network on screen: who calls you and where to go, the den in its corner with its people, and the page in the phone. The rules are in four.js.
import { HIRE, LINE, LOOKOUTS, OPEN, SELLERS, SPOTS, STOCK, WAGE, count, quiet, rate, told } from './four.js';
import { DOPE } from './drogue.js';
import { GOODS } from './trade.js';
import { Crowd } from './people.js';
import { panel, shut } from './inside.js';
const { hypot, sin, cos, ceil, max, min, floor, random } = Math, usd = n => `${n.toLocaleString('fr')} $`, any = L => L[floor(random() * L.length)], s_ = n => n > 1 ? 's' : '', HUE = { dh: '#b3202a', gnole: '#8a6a2a', weed: '#3f7d3a', meth: '#3b7f9c', coke: '#8f8f96' };
const WHY = { far: 'Il faut être sur place', cash: 'Il te manque du cash sur toi', none: 'Rien à faire ici', have: 'Tu l’as déjà', told: 'Tes contacts sont déjà prévenus', nobody: 'Ton deuxième téléphone est vide : vends dans la rue pour remplir le répertoire', slow: 'Doucement', crowd: 'Ton four déborde déjà de clients', stock: 'Tu n’en as pas assez sur toi', room: `Le four est plein : ${STOCK} articles`, heavy: 'Tu portes déjà le maximum', full: 'L’équipe est au complet', full2: 'Vide d’abord la caisse et le stock', net: 'Pas de connexion, réessaie' };
const TALK = ['Ça tourne, chef.', 'Deux pour toi, circule.', 'T’as vu quelque chose, toi ?', 'Rien à signaler.', 'On va manquer, là.', 'Reste pas devant.'];

export function start(city, online, world) {
  const { me, tip, snd } = city, inv = () => online.me?.inv ?? {}, R = () => inv().rezo, place = id => world.places.find(p => p.id === id), good = () => snd.play('good', .7);
  const ask = async m => { const r = await online.call({ t: 'rezo', ...m }) ?? { ok: false, why: 'net' }; if (!r.ok) tip(WHY[r.why] ?? 'Impossible', 3500); paint(); return r; };
  const again = f => { const y = document.querySelector('#counter ul')?.scrollTop ?? 0; f(); const l = document.querySelector('#counter ul'); if (l) l.scrollTop = y; }, item = (g, k) => `${GOODS[g].n}${k > 1 ? ` × ${k}` : ''}`;
  let at = 0, seen = 0; const clock = () => (R()?.k ?? 0) + (performance.now() - at), sync = () => { const k = R()?.k ?? 0; if (k !== seen) { seen = k; at = performance.now(); } }, left = t => { const s = max(0, ceil((t - clock()) / 1e3)); return `${floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  /* ---------- what happens while you are elsewhere ---------- */
  online.rezo = ev => { for (const e of ev) {
    if (e.k === 'appel') { snd.play('good', .8); tip(`${e.n} : « ${item(e.g, e.q)}, devant ${place(e.at)?.n}. » ${usd(e.p)}. Voir « Réseau » dans ton téléphone.`, 7000); }
    if (e.k === 'rate') tip(e.out ? `${e.n} ne t’appellera plus.` : `${e.n} t’a attendu pour rien.`, 4000); if (e.k === 'vide') tip('Ton four n’a plus rien à vendre. Va le ravitailler.', 5000); if (e.k === 'part') tip('Un guetteur est parti : plus de quoi le payer.', 5000);
    if (e.k === 'alerte') { snd.play('click', 1); tip('Tes guetteurs : « ÇA DESCEND ! » Fais rentrer tout le monde.', 8000); } if (e.k === 'descente') { snd.play('kick', .8); tip(`Descente au four : ${usd(e.n)} et ${e.q} article${s_(e.q)} saisis, un vendeur arrêté.`, 9000); }
  } paint(); };
  const alarm = document.createElement('button'); alarm.id = 'descente'; alarm.hidden = true; document.body.append(alarm); alarm.onclick = hush; async function hush() { const r = await ask({ do: 'planque' }); if (r.ok) { good(); tip(r.saved ? 'Tout le monde est rentré à temps. Le four reprend dans 5 minutes.' : 'Le four est en pause 5 minutes.', 5000); } }

  /* ---------- the people of the den: light bodies, like the crowd ---------- */
  const team = []; let key = '';
  function paint() {
    sync(); const f = R()?.four, on = f && !quiet(f, clock()), buyers = on && f.vd && count(f.st) ? min(3, floor(f.hab / 5)) : 0, k = f ? `${f.id}|${on ? f.vd : 0}|${on ? f.gt : 0}|${buyers}` : ''; alarm.hidden = !f?.raid; if (f?.raid) alarm.textContent = `Ça descend ! Tout le monde rentre (${left(f.raid)})`; if (k === key) return; key = k; for (const o of team.splice(0)) { const i = city.peds.still.indexOf(o); if (i >= 0) city.peds.still.splice(i, 1); } if (!on) return; const S = SPOTS[f.id], t = [cos(S.a), -sin(S.a)];
    const add = (x, z, a, i, kind) => { const o = { x, z, a, y: city.height(x, z, city.groundY(x, z) + .4), t: i * .27, rue: 1, look: Crowd.look(7100 + i * 17), kind }; city.peds.still.push(o); team.push(o); }; for (let i = 0; i < f.vd; i++) { const e = (i % 2 ? 1 : -1) * (1.2 + 1.7 * (i >> 1)); add(S.x + t[0] * e, S.z + t[1] * e, S.a + (i % 2 ? .3 : -.3), i, ['wait', 'phone', 'talk', 'idle'][i]); } for (let i = 0; i < buyers; i++) { const e = (i - 1) * 1.5 + .3; add(S.x + sin(S.a) * (2 + .5 * (i % 2)) + t[0] * e, S.z + cos(S.a) * (2 + .5 * (i % 2)) + t[1] * e, S.a + Math.PI + (i - 1) * .2, 30 + i, i % 2 ? 'wait' : 'talk'); } for (let i = 0; i < f.gt; i++) { const [x, z] = S.g[i]; add(x, z, Math.atan2(x - S.x, z - S.z), 10 + i, i % 2 ? 'phone' : 'wait'); }
  }
  const at_ = (S, r = 4.5) => S && hypot(S.x - me.x, S.z - me.z) < r; let n = 0, chat = 8; city.hooks.push(dt => { if ((chat -= dt) < 0) { chat = 9 + random() * 10; const o = team.find(o => hypot(o.x - me.x, o.z - me.z) < 12); if (o && !me.car) city.rue?.say?.(o, any(TALK), 2.6); } if (n++ % 20 === 0) paint(); });
  function lead(S) { shut(); setTimeout(() => city.go({ x: S.x ?? S.p[0], z: S.z ?? S.p[1], n: S.n }), 60); return true; }
  const due = () => R()?.cmd.find(c => { const p = place(c.at); return p && hypot(p.p[0] - me.x, p.p[1] - me.z) < 9; });
  async function give(c) { const r = await ask({ do: 'livrer', id: c.id }); if (!r.ok) return; snd.play('chip', .7); city.play.fight.bend = .6; tip(`${c.n} : +${usd(r.n)}. « T’es le meilleur. »`, 3500); if (r.talk) city.police?.crime('deal'); if (city.route.path) document.getElementById('stop')?.click(); }
  const F = city.fleet.near; F.unshift(() => { if (me.car || me.ride || city.room) return null; const c = due(); return c ? [`Livrer ${c.n} : ${item(c.g, c.k).toLowerCase()}`, () => give(c)] : null; });
  F.push(() => { if (me.car || me.ride) return null; const r = R(), f = r?.four; if (f) return at_(SPOTS[f.id]) ? ['Gérer le four', den] : null; for (const [id, S] of Object.entries(SPOTS)) if (at_(S)) return ['Ouvrir un four ici', () => found(id)]; return null; });

  /* ---------- the den ---------- */
  function found(id) { const S = SPOTS[id]; panel('Ouvrir un four', `${S.n}. Un vendeur est prêt à commencer, il garde 20 %. Mais personne ne connaît l’endroit : il faudra ramener les clients.`, [{ n: 'Ouvrir ici', s: 'En cash', tag: usd(OPEN), pic: '#2f7d4f', ic: '✓', act: async () => { if (!(await ask({ do: 'ouvrir', id })).ok) return; good(); tip(R().cl.length ? 'Ton four est ouvert. Mets-y de quoi vendre, et préviens tes contacts.' : 'Ton four est ouvert. Mets-y de quoi vendre, et va chercher des clients dans la rue.', 6000); setTimeout(den); return true; } }]); }
  const flow = f => !f.hab ? 'Aucun client ne connaît l’endroit.' : `${f.hab} client${s_(f.hab)} ${f.hab > 1 ? 'viennent' : 'vient'} ici${f.vd && rate(f) > 45e3 / f.vd * 1.05 ? ', tes vendeurs attendent' : ''}.`, fresh = () => { const r = R(); return r?.four ? r.cl.filter(c => !c.o && c.m !== r.four.n0).length : 0; };
  async function spread() { const S = SPOTS[R().four.id], r = await ask({ do: 'message' }); if (!r.ok) return; snd.play('good', .8); tip(`« J’ai ouvert un four : ${S.n.replace('Le coin', 'au coin')}. Venez. » Envoyé à ${r.sent} contact${s_(r.sent)}, ${r.n} ${r.n > 1 ? 'arrivent' : 'arrive'}.`, 6500); return r; }
  function den() {
    const f = R()?.four; if (!f) return; const k = count(f.st), re = () => again(den), do_ = (m, t) => async () => { const r = await ask(m); if (!r.ok) return; snd.play('chip', .6); if (t) tip(t(r), 2500); re(); }, sac = Object.entries(inv().sac ?? {}).filter(([g, q]) => DOPE[g] && q > 0);
    panel(SPOTS[f.id].n, `${quiet(f, clock()) ? `En pause encore ${left(f.off)}. ` : ''}${k} article${s_(k)} sur ${STOCK} en stock. ${f.vd} vendeur${s_(f.vd)}, ${f.gt} guetteur${s_(f.gt)}. ${flow(f)} Déjà ${f.tot ?? 0} vente${s_(f.tot ?? 0)}.`, [
      ...(f.caisse ? [{ n: 'Prendre la caisse', s: 'Plus tu attends, plus tu risques de tout perdre', tag: usd(f.caisse), pic: '#2f7d4f', ic: '$', act: do_({ do: 'caisse' }, r => `+${usd(r.n)} en cash`) }] : []), ...sac.map(([g, q]) => ({ n: `Déposer : ${item(g, q)}`, s: 'De ton sac vers le four', tag: '', pic: HUE[g], ic: '↓', act: do_({ do: 'depot', g }) })), ...Object.entries(f.st).map(([g, q]) => ({ n: `Reprendre : ${item(g, q)}`, s: 'Du four vers ton sac', tag: '', pic: '#5b6470', ic: '↑', act: do_({ do: 'retrait', g }) })),
      ...(fresh() ? [{ n: 'Prévenir tous mes contacts', s: '« J’ai ouvert un four ici, venez. »', tag: `${fresh()}`, pic: '#6a3f9c', ic: '@', act: async () => { await spread(); again(den); } }] : []),
      ...(f.vd < SELLERS ? [{ n: 'Recruter un vendeur', s: `Il vend toute la journée. ${f.vd} sur ${SELLERS}`, tag: usd(HIRE), pic: '#1d4f91', ic: 'V', act: do_({ do: 'embaucher', k: 'vd' }, () => 'Il commence tout de suite') }] : []), ...(f.gt < LOOKOUTS ? [{ n: 'Prendre un guetteur', s: `Il prévient avant la police. ${usd(WAGE)} par jour de jeu, pris dans la caisse`, tag: usd(HIRE), pic: '#c98a12', ic: 'G', act: do_({ do: 'embaucher', k: 'gt' }, () => 'Il ouvre l’œil') }] : []),
      ...(f.vd > 1 ? [{ n: 'Renvoyer un vendeur', s: '', tag: '', pic: '#5b6470', ic: '−', act: do_({ do: 'virer', k: 'vd' }) }] : []), ...(f.gt ? [{ n: 'Renvoyer un guetteur', s: '', tag: '', pic: '#5b6470', ic: '−', act: do_({ do: 'virer', k: 'gt' }) }] : []), { n: 'Fermer le four', s: 'Pour en ouvrir un ailleurs. Vide-le d’abord', tag: '', pic: '#8d1f26', ic: '×', act: async () => { if ((await ask({ do: 'fermer' })).ok) { tip('Le four est fermé', 2500); return true; } } }]);
  }

  /* ---------- the page in the phone ---------- */
  function page(ph) {
    sync(); const r = R(), out = [], row = (...a) => out.push(ph.row(...a)), L = f => ph.leave(f), re = () => setTimeout(() => ph.show('reseau', true), 450), say = t => out.push(Object.assign(document.createElement('p'), { className: 'say', textContent: t })), c = r?.cl.length ?? 0;
    if (r?.four?.raid) row('ÇA DESCEND !', `Il te reste ${left(r.four.raid)}`, ['Tout le monde rentre', async () => { await hush(); re(); }, 1]);
    for (const q of r?.cmd ?? []) row(`${q.n} : ${item(q.g, q.k)}`, `${place(q.at)?.n}, ${usd(q.p)}, encore ${left(q.fin)}`, ['Refuser', async () => { await ask({ do: 'non', id: q.id }); re(); }], ['Y aller', L(() => lead(place(q.at))), 1]);
    row('Deuxième téléphone', c ? `${c} client${s_(c)} dans le répertoire sur ${LINE.max}` : 'Répertoire vide. Vends dans la rue : certains te demanderont ton numéro');
    if (r?.four) { const f = r.four, k = count(f.st); if (fresh()) row('Message à tous', `« J’ai ouvert un four ici, venez. » ${fresh()} contact${s_(fresh())} à prévenir`, ['Envoyer', async () => { await spread(); re(); }, 1]); row(SPOTS[f.id].n, `${flow(f)} ${usd(f.caisse)} en caisse, ${k} en stock, ${f.vd} vendeur${s_(f.vd)}, ${f.gt} guetteur${s_(f.gt)}${quiet(f, clock()) ? `. En pause, encore ${left(f.off)}` : ''}`, quiet(f, clock()) ? ['Reprendre', async () => { await ask({ do: 'reprendre' }); re(); }] : ['Pause', async () => { await hush(); re(); }], ['Y aller', L(() => lead(SPOTS[f.id])), 1]); }
    else { say(`Tu peux ouvrir un four quand tu veux : ${usd(OPEN)} en cash, à l’un de ces coins. ${c ? 'Tu préviendras tes contacts d’un seul message.' : 'Sans contacts, tu devras aller chercher les clients un par un.'}`); for (const S of Object.values(SPOTS)) row(S.n, `à ${ceil(hypot(S.x - me.x, S.z - me.z) / 10) * 10} m`, ['Y aller', L(() => lead(S))]); }
    if (c) { const b = r.cl.slice().sort((p, q) => q.f - p.f); for (const q of b) row(q.n, `${GOODS[q.g].n}, ${q.o ? 'vient au four' : ['', 'prêt à te lâcher', 'te teste', 'content', 'fidèle', 'très fidèle'][q.f]}`); } return out;
  }
  return city.reseau = { ask, page, den, hush, spread, lead, team, paint, note: () => { const r = R(), c = r?.cmd.length; return r?.four?.raid ? 'ÇA DESCEND !' : c ? `${c} commande${s_(c)}` : r?.four ? `${usd(r.four.caisse)} en caisse` : r?.cl.length ? `${r.cl.length} régulier${s_(r.cl.length)}` : 'À ton compte'; }, fetch: async () => ask({ do: 'rabattre' }), get state() { return R(); } };
}
