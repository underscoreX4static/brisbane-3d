// The black market in the street: the supplier in his corner, the people you can offer something to, and what the police make of it. The rules are in drogue.js.
import { DOPE, LOTS, corner, cost, left, street } from './drogue.js';
import { DOSES, GOODS, doses } from './trade.js';
import { character } from './who.js';
import { panel, shut } from './inside.js';
const { hypot, ceil, floor, random } = Math, usd = n => `${n.toLocaleString('fr')} $`, any = L => L[floor(random() * L.length)], HUE = { dh: '#b3202a', gnole: '#8a6a2a', weed: '#3f7d3a', meth: '#3b7f9c', coke: '#8f8f96' };
const WHY = { far: 'Rapproche-toi', trust: 'Il ne te fait pas encore confiance', heavy: `Tu ne peux pas porter plus de ${DOSES} articles. Range le reste dans le coffre de ta planque.`, cash: 'Il ne prend que du cash', slow: 'Doucement, reste discret', none: 'Tu n’en as plus', net: 'Pas de connexion, réessaie' };
const NON = ['Non merci.', 'Ça va pas, non ?', 'Pas pour moi, mate.', 'Je bosse, là.'], OUI = ['Nickel. On s’est jamais vus.', 'Cheers mate.', 'Vite, range ça.', 'Parfait, à la prochaine.'], CRI = ['J’appelle la police !', 'Hé ! Il vend de la drogue !'], HELLO = ['« Parle moins fort. Tu veux quoi ? »', '« T’es suivi ? Non ? Alors regarde. »', '« Demain je serai ailleurs. Décide-toi. »'];

export function start(city, online) {
  const { me, tip, scene } = city, inv = () => online.me?.inv ?? {}, mine = () => Object.keys(DOPE).filter(g => inv().sac?.[g] > 0), clock = () => Date.now();
  const ask = async m => { const r = await online.call({ t: 'dope', ...m }) ?? { ok: false, why: 'net' }; if (!r.ok) tip(WHY[r.why] ?? 'Impossible', 3000); return r; };
  /* ---------- the supplier ---------- */
  let body = null; const o = { x: 0, z: 0, y: 0, a: 0, t: .4, rue: 1, actor: 1, hidden: true, look: { size: 1 } }; city.peds.still.push(o); let T = 0;
  city.hooks.push(dt => { const [x, z, a] = corner(clock()), d = hypot(x - me.x, z - me.z); T += dt; if (city.room || d > 120) { o.hidden = true; if (body) body.visible = false; return; } if (!body) { body = character({ peau: '#c08a64', hair: '#17120f', coupe: 1, barbe: 3, haut: 1, bas: 0, pieds: 1, jacket: '#16181b', jean: '#24282e', carrure: .7, poids: .4 }); scene.add(body); } Object.assign(o, { x, z, a, y: city.height(x, z, 40), hidden: false }); body.visible = true; body.position.set(x, o.y, z); body.rotation.y = d < 5 ? Math.atan2(me.x - x, me.z - z) : a + Math.sin(T * .4) * .5; body.pose(dt, 0, 0, 0, T); });
  function supplier() {
    const v = inv(), sold = v.deal?.n ?? 0, now = clock(), n = doses(v.sac); panel('Le grossiste', `${any(HELLO)} Cash seulement. Tu portes ${n} article${n > 1 ? 's' : ''} sur ${DOSES}.`, Object.entries(DOPE).flatMap(([g, q]) => sold < q.need ? [{ n: GOODS[g].n, s: `Quand tu auras vendu pour ${usd(q.need)}. Tu en es à ${usd(sold)}`, tag: 'Pas encore', pic: '#5b6470', ic: '?', act: () => {} }] : LOTS.map(k => ({ n: `${GOODS[g].n} × ${k}`, s: `${usd(cost(g, now))} l’unité. Tu en as ${v.sac?.[g] ?? 0}`, tag: usd(cost(g, now) * k), pic: HUE[g], ic: GOODS[g].n[0], act: async () => { const r = await ask({ do: 'gros', g, n: k }); if (!r.ok) return; city.snd.play('chip', .6); tip(`${GOODS[g].n} × ${k} : ${usd(r.n)}`, 2500); const y = document.querySelector('#counter ul')?.scrollTop ?? 0; supplier(); const l = document.querySelector('#counter ul'); if (l) l.scrollTop = y; } }))));
  }
  const lead = () => { const [x, z] = corner(clock()); tip(`Le grossiste est là encore ${ceil(left(clock()) / 60e3)} min, puis il change de coin.`, 5000); city.go({ x, z, n: 'Le grossiste' }); };
  /* ---------- the buyers: anybody walking by, once each ---------- */
  const asked = new WeakMap(); let who = null, k = 0, selling = false; const say = (o, t) => city.rue?.say?.(o, t, 2.6);
  city.hooks.push(() => { if (k++ % 6) return; who = null; if (me.car || me.ride || city.room || city.view.sky || city.play.mode || selling || city.play.fight.ko || !mine().length) return; let m = 2.3; for (const L of [city.peds.a, city.peds.still]) for (const q of L) { if (q.x == null || q.hidden || q.busy || q.rue || q.fear > 0 || performance.now() < (asked.get(q) ?? 0)) continue; const d = hypot(q.x - me.x, q.z - me.z); if (d < m) { m = d; who = q; } } });
  async function offer(q, g) {
    selling = true; asked.set(q, performance.now() + 4 * 60e3); try { const r = await ask({ do: 'detail', g }); if (!r.ok) { asked.delete(q); return; } city.play.fight.bend = .6; if (r.non) { say(q, any(r.talk ? CRI : NON)); if (!r.talk) tip('Pas intéressé', 1800); } else { city.snd.play('chip', .6); say(q, any(r.talk ? CRI : OUI)); tip(r.sick ? `${GOODS[g].n} × ${r.k} : +${usd(r.n)}. Il en boit une gorgée et se sent très mal : quelqu’un appelle les secours, et la police.` : `${GOODS[g].n} × ${r.k} : +${usd(r.n)}`, r.sick ? 6500 : 3000); } if (r.talk || r.sick) city.police?.crime('deal'); } finally { selling = false; }
  }
  function choose(q) { const L = mine(), v = inv(), at = [me.x, me.z], now = clock(); if (L.length === 1) return offer(q, L[0]); panel('Proposer quoi ?', 'Les clopes sont toujours à 15 $. Pour le reste, le prix dépend du quartier et du jour, et il baisse quand tu vends toujours au même endroit.', L.map(g => ({ n: GOODS[g].n, s: `Il t’en reste ${v.sac[g]}`, tag: `${usd(street(v, g, at, now))} l’unité`, pic: HUE[g], ic: GOODS[g].n[0], act: () => { shut(); offer(q, g); return true; } }))); }
  const label = () => { const L = mine(); return L.length === 1 ? `Proposer : ${GOODS[L[0]].n.toLowerCase()} (${usd(street(inv(), L[0], [me.x, me.z], clock()))})` : 'Proposer quelque chose'; };
  city.fleet.near.push(() => { if (me.car || me.ride) return null; if (!o.hidden && hypot(o.x - me.x, o.z - me.z) < 2.8) return ['Parler au grossiste', supplier]; const q = who; return q ? [label(), () => choose(q)] : null; });
  return city.marche = { supplier, lead, offer, choose, mine, o, get who() { return who; }, get body() { return body; } };
}
