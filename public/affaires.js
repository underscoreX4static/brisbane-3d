// Business in the street: your bag of finds, selling it to Mo or at Mickey's, the gunsmiths' counter, and the parcels left at the doors.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, Geo, pbr } from './kit.js';
import { bag, panel, pay } from './inside.js';
import { AMMO, ARMS, CLOPES, GOODS, armed, bonus, rounds, worth } from './trade.js';
const { hypot, sin, cos, PI, max, min, round } = Math, usd = n => `${n.toLocaleString('fr')} $`, HUE = { elec: '#2b5d8f', luxe: '#a87b1e', divers: '#5b6470' }, a = (n, k) => `${n} ${k}${n > 1 ? 's' : ''}`;
const WHY = { money: 'Il te manque de l’argent', far: 'Rapproche-toi du comptoir', have: 'Tu l’as déjà', none: 'Rien à faire ici', net: 'Pas de connexion, réessaie' };

export function start(city, online, world, places) {
  const { me, tip, scene } = city, inv = () => online.me?.inv ?? {}, near = (k, r = 14) => world.places.some(p => p.k === k && hypot(p.p[0] - me.x, p.p[1] - me.z) < r);
  const ask = async m => { const r = await online.call({ t: 'deal', ...m }) ?? { ok: false, why: 'net' }; if (!r.ok) tip(WHY[r.why] ?? 'Impossible', 2500); return r; };
  // the same panel again after every sale, without jumping back to the top
  const again = f => { const y = document.querySelector('#counter ul')?.scrollTop ?? 0; f(); const l = document.querySelector('#counter ul'); if (l) l.scrollTop = y; };
  const stuff = () => Object.entries(inv().sac ?? {}).filter(([g, n]) => GOODS[g] && n > 0).sort((p, q) => GOODS[q[0]].p - GOODS[p[0]].p), count = () => stuff().reduce((s, [, n]) => s + n, 0);

  function sell(to) {
    const L = stuff(), v = inv(), who = to === 'mo' ? 'Mo' : 'Mickey', b = round(bonus(v.rep) * 100), all = L.reduce((s, [g, n]) => s + worth(v, to, g) * n, 0), next = b < 25 ? 2000 - (v.rep ?? 0) % 2000 : 0;
    const sold = r => { if (!r.ok) return; city.snd.play('good', .7); tip(`${who} te donne ${usd(r.n)}`, 2500); again(() => sell(to)); };
    panel(to === 'mo' ? 'Vendre à Mo' : 'Vendre à Mickey', !L.length ? 'Tu n’as rien à vendre. Fais des poches ou trouve des colis, puis reviens.' : `${to === 'mo' ? '« Fais voir ce que t’as. »' : '« Je paie mieux les bijoux et les montres. »'}${b ? ` Il te fait confiance : +${b} %.` : ''}${next ? ` Encore ${usd(next)} de ventes pour de meilleurs prix.` : ''}`,
      [...(L.length > 1 || L[0]?.[1] > 1 ? [{ n: 'Tout vendre', s: a(count(), 'objet'), tag: usd(all), pic: '#2f7d4f', ic: '$', act: async () => sold(await ask({ do: 'sell', to, g: '*' })) }] : []), ...L.map(([g, n]) => ({ n: GOODS[g].n + (n > 1 ? ` × ${n}` : ''), s: n > 1 ? 'Vendre un seul' : 'Vendre', tag: usd(worth(v, to, g)), pic: HUE[GOODS[g].k], ic: GOODS[g].n[0], act: async () => sold(await ask({ do: 'sell', to, g })) }))]);
  }
  function mickey() {
    const smokes = async () => { const r = await ask({ do: 'smokes' }); if (r.ok) { city.snd.play('chip', .5); tip(`Un paquet de clopes : ${usd(r.n)}`, 2500); again(mickey); } };
    const snack = (n, price, t, c, e) => ({ n, s: 'Tu cours plus vite un moment', price, pic: c, ic: n[0], act: async () => { if (bag.a.length >= 12) return tip('Ton sac de nourriture est plein', 2500); if (await pay(price, n)) bag.put({ n, t, c, e }); } });
    panel('Chez Mickey', '« Entre, entre. Clopes, boissons, et je rachète un peu de tout. On ne pose pas de questions. »', [{ n: 'Lui vendre des trucs', s: count() ? `${a(count(), 'objet')} dans ton sac` : 'Ton sac est vide', tag: '', pic: '#2f7d4f', ic: '$', act: () => { setTimeout(() => sell('mickey')); return true; } }, { n: 'Paquet de clopes', s: `Il t’en reste ${inv().clopes ?? 5}`, price: CLOPES.price, pic: '#8d1f26', ic: 'C', act: smokes }, snack('Soda bien frais', 5, 'drink', '#b3202a', 35), snack('Pie à la viande', 8, 'eat', '#b9803a', 50)]);
  }
  /* ---------- the gunsmith ---------- */
  const KINDS = ['Pistolets', 'Mitraillettes', 'Fusils à pompe', 'Fusils d’assaut', 'Snipers', 'Du lourd'];
  function shop() {
    const v = inv(), own = armed(v); panel('Armurerie', 'Choisis un rayon. Une arme achetée est à toi pour toujours, avec deux chargeurs offerts.', [{ n: 'Munitions', s: 'Pour toutes tes armes', tag: '', pic: '#a87b1e', ic: 'M', act: () => { setTimeout(ammo); return true; } }, ...KINDS.map(k => { const L = Object.entries(ARMS).filter(([, q]) => q.kind === k); return { n: k, s: `${L.filter(([g]) => own.includes(g)).length} sur ${L.length} à toi`, tag: '', pic: '#23272b', ic: k[0], act: () => { setTimeout(() => shelf(k)); return true; } }; })]);
  }
  const back = f => { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Retour'; b.onclick = f; return [b]; };
  const about = q => `${q.mag} coup${q.mag > 1 ? 's' : ''}, ${q.boom ? 'explose' : `dégâts ${round((q.hurt * (q.pellets ? q.pellets * .45 : 1)) * 36)}`}, ${AMMO[q.c].n.toLowerCase()}`;
  function shelf(k) {
    const own = armed(inv()); panel(k, `Tu as ${city.money.text()}`, Object.entries(ARMS).filter(([, q]) => q.kind === k).map(([g, q]) => own.includes(g) ? { n: q.n, s: about(q), tag: 'À toi', pic: '#2f7d4f', ic: '✓', act: () => { city.play.set('gun'); city.play.take(g); return true; } }
      : { n: q.n, s: about(q), price: q.price, pic: '#23272b', ic: q.n[0], act: async () => { const r = await ask({ do: 'gun', g }); if (!r.ok) return; city.snd.play('rack', .8); tip(`${q.n} : à toi !`, 3000); city.play.set('gun'); city.play.take(g); again(() => shelf(k)); } }), back(shop));
  }
  function ammo() {
    const v = inv(); panel('Munitions', `Tu as ${city.money.text()}. Le petit pistolet de départ tire sans compter.`, Object.entries(AMMO).flatMap(([c, q]) => [1, 5].filter(n => c !== 'rk' || n === 1).map(n => ({ n: `${q.n} × ${q.box * n}`, s: `Tu en as ${rounds(v, c)}`, price: q.price * n, pic: '#a87b1e', ic: String(q.box * n), act: async () => { const r = await ask({ do: 'ammo', g: c, n }); if (r.ok) { city.snd.play('click', .7); city.play.hud(); again(ammo); } } }))), back(shop));
  }
  /* ---------- the bank ---------- */
  const moved = (r, put, f) => { if (!r.ok) return; city.snd.play('chip', .7); tip(put ? `${usd(r.n)} à l’abri sur ton compte` : `${usd(r.n)} en cash sur toi`, 2500); again(f); };
  const sums = have => [...new Set([100, 500, 2000, 10000].filter(n => n < have))];
  function branch(name = 'Banque') {
    const v = inv(), c = v.jetons ?? 0, b = v.banque ?? 0, f = () => branch(name); panel(name, `Sur toi : ${usd(c)}. Sur ton compte : ${usd(b)}.${b < 0 ? ' Tu es à découvert : dépose du cash pour revenir à zéro.' : ''}`, [...(c ? [{ n: 'Tout déposer', s: 'Plus personne ne peut te le voler', tag: usd(c), pic: '#2f7d4f', ic: '↓', act: async () => moved(await ask({ do: 'put', n: '*' }), 1, f) }] : []), ...sums(c).map(n => ({ n: `Déposer ${usd(n)}`, s: '', tag: '', pic: '#2f7d4f', ic: '↓', act: async () => moved(await ask({ do: 'put', n }), 1, f) })), ...sums(b).map(n => ({ n: `Retirer ${usd(n)}`, s: '', tag: '', pic: '#8d5a1f', ic: '↑', act: async () => moved(await ask({ do: 'get', n }), 0, f) })), ...(b > 0 ? [{ n: 'Tout retirer', s: 'Attention à ton cash dans la rue', tag: usd(b), pic: '#8d5a1f', ic: '↑', act: async () => moved(await ask({ do: 'get', n: '*' }), 0, f) }] : [])]);
  }
  function clinic(n) { const L = round(city.play.fight.life); panel(n, L < 100 ? `Tu es à ${L} % de ta vie.` : 'Tu es en pleine forme.', L < 100 ? [{ n: 'Se faire soigner', s: 'Repartir à neuf', price: 80, pic: '#c8242b', ic: '+', act: async () => { if (!await pay(80, 'Soins')) return false; city.play.fight.life = 100; return true; } }] : []); }
  function atm() { const b = inv().banque ?? 0; panel('Distributeur', b > 0 ? `Sur ton compte : ${usd(b)}. Pour déposer, va dans une banque.` : 'Ton compte est vide. Dépose du cash dans une banque d’abord.', sums(b + 1).map(n => ({ n: `Retirer ${usd(n)}`, tag: '', s: '', pic: '#2f7d4f', ic: '$', act: async () => moved(await ask({ do: 'get', n, atm: 1 }), 0, atm) }))); }
  /* ---------- cash dropped by a player: a bundle on the ground, first come, first served ---------- */
  const note = (() => { const g = new Geo(); for (let i = 0; i < 5; i++) { const a = i * 1.3, x = i ? cos(a) * .22 : 0, z = i ? sin(a) * .22 : 0; g.add(new THREE.BoxGeometry(.17, .05, .08).rotateY(a).translate(x, .03 + (i ? 0 : .05), z), col('#5f9a63')); g.add(new THREE.BoxGeometry(.04, .054, .084).rotateY(a).translate(x, .03 + (i ? 0 : .05), z), col('#efe9d6')); } return g.build(); })(), drops = new Map(); let bundle = null;
  const drop = q => { if (drops.has(q.id)) return; const m = new THREE.Mesh(note, paper); m.castShadow = true; m.scale.setScalar(1.5); m.position.set(q.p[0], city.height(q.p[0], q.p[2], q.p[1] + .5) + .01, q.p[2]); scene.add(m); drops.set(q.id, { ...q, m }); }, undrop = i => { drops.get(i)?.m.removeFromParent(); drops.delete(i); if (bundle?.id === i) bundle = null; };
  /* ---------- your bag ---------- */
  function mine() {
    const L = stuff(), v = inv(), n = v.clopes ?? 5; panel('Ton sac', L.length ? `De quoi gagner ${usd(L.reduce((s, [g, k]) => s + worth(v, 'mo', g) * k, 0))} chez Mo.` : 'Vide pour l’instant. Les poches et les colis le remplissent.', [...(n ? [{ n: `Clopes × ${n}`, s: 'En griller une te remet d’aplomb', tag: '', pic: '#8d1f26', ic: 'C', act: async () => { if ((await ask({ do: 'smoke' })).ok) { city.play.fight.life = 100; city.snd.play('step', .4); tip('Une petite pause. Ta vie est remontée.', 2500); } return true; } }] : []), ...L.map(([g, k]) => ({ n: GOODS[g].n + (k > 1 ? ` × ${k}` : ''), s: `Mo en donne ${usd(worth(v, 'mo', g))}, Mickey ${usd(worth(v, 'mickey', g))}`, tag: '', pic: HUE[GOODS[g].k], ic: GOODS[g].n[0], act: () => { tip('Va voir Mo ou Mickey pour le vendre', 2500); return true; } }))]);
  }

  /* ---------- parcels at the doors ---------- */
  const box = (w, h, d, c) => { const g = new Geo(), t = col('#d9c08a'); g.box(0, h / 2, 0, w, h, d, col(c)); g.box(0, h + .001, 0, .055, .003, d + .004, t); g.box(0, h * .72, d / 2 + .001, .055, h * .56, .003, t); g.box(w * .25, h * .42, d / 2 + .002, w * .34, h * .34, .003, col('#f2efe8')); g.box(w * .25, h * .40, d / 2 + .004, w * .24, h * .06, .003, col('#22262a')); return g.build(); };
  const shapes = [box(.46, .32, .34, '#b98a56'), box(.34, .22, .28, '#a97a48'), box(.58, .44, .42, '#c0935f'), box(.40, .10, .30, '#c49a66')], paper = pbr({ roughness: .85 });
  const parcels = world.colis.map((q, i) => { const m = new THREE.Mesh(shapes[i % 4], paper); m.castShadow = m.receiveShadow = true; m.visible = false; m.position.set(q.p[0], city.groundY(...q.p) + .13, q.p[1]); m.rotation.y = q.a; scene.add(m); return { ...q, x: q.p[0], z: q.p[1], m }; }); let at = null, k = 0;
  const got = m => { if (m.k === 'cash') { city.snd.play('good', 1); tip(`Tu ramasses ${[m.n ? usd(m.n) : '', m.g ? a(m.g, 'objet') : ''].filter(Boolean).join(' et ')}`, 4000); return true; } if (m.k !== 'colis') return false; const q = GOODS[m.g]; city.snd.play(q?.p >= 700 ? 'good' : 'click', q?.p >= 700 ? 1 : .6); tip(!q ? 'Que du papier bulle…' : q.p >= 3000 ? `LE COLIS DE FOU : ${q.n} ! Ça vaut ${usd(worth(inv(), 'mo', m.g))} chez Mo.` : q.p >= 700 ? `Belle prise : ${q.n} ! ${usd(worth(inv(), 'mo', m.g))} chez Mo.` : `Dans le colis : ${q.n.toLowerCase()}`, q?.p >= 700 ? 6000 : 3000); return true; };
  city.hooks.push(() => { if (k++ % 10) return; const now = performance.now(); at = bundle = null; for (const q of drops.values()) if (hypot(q.p[0] - me.x, q.p[2] - me.z) < 2.4) bundle = q; let d0 = 1.9; for (const q of parcels) { const d = hypot(q.x - me.x, q.z - me.z); q.m.visible = d < 130 && !(online.taken?.get(q.id) > now); if (q.m.visible && d < d0) { d0 = d; at = q; } } });
  // the shopkeeper in front of his shop, or whoever plays him
  const atMo = () => { const K = city.friends?.keeper; return near('ezymart') && (K?.visible && hypot(K.at.x - me.x, K.at.z - me.z) < 2.4 || [...online.players.values()].some(p => p.who === 'epicier' && !p.car && p.x !== undefined && hypot(p.x - me.x, p.z - me.z) < 2.4)); };
  const F = city.fleet.near; F.unshift(() => me.car || me.ride ? null : bundle ? [`Ramasser (${[bundle.n ? usd(bundle.n) : '', bundle.k ? a(bundle.k, 'objet') : ''].filter(Boolean).join(' + ')})`, () => { city.play.fight.bend = 1; online.take(bundle.id); }] : at ? ['Voler le colis', () => { const q = at; if (!q) return; me.face = Math.atan2(q.x - me.x, q.z - me.z) + PI; city.play.fight.bend = 1; city.snd.play('step', .5); online.take(q.id); city.police?.crime('parcel'); }] : count() && atMo() ? [`Vendre à Mo (${count()})`, () => sell('mo')] : null);
  const go = q => city.go({ x: q.p[0], z: q.p[1], n: q.n }), to = (q, after) => { go(q); return after; }, close = k => world.places.filter(p => p.k === k).sort((p, q) => hypot(p.p[0] - me.x, p.p[1] - me.z) - hypot(q.p[0] - me.x, q.p[1] - me.z))[0];
  return { inv, sell, mickey, shop, mine, ammo, count, near, got, parcels, ask, branch, atm, drop, undrop, drops, open: s => s.k === 'mickey' ? mickey() : s.k === 'hopital' ? clinic(s.n) : s.k === 'police' ? city.police?.desk(s.n) : s.k === 'banque' ? branch(s.n) : shop(), lead: k => { if (k !== 'colis') { const q = close(k); return to(k === 'ezymart' ? { ...q, n: 'EzyMart de Mo' } : q, tip(`Suis la ligne rouge : ${q.n}, à ${round(hypot(q.p[0] - me.x, q.p[1] - me.z) / 10) * 10} m`, 4000)); } const now = performance.now(), q = parcels.filter(q => !(online.taken?.get(q.id) > now)).sort((p, q) => hypot(p.x - me.x, p.z - me.z) - hypot(q.x - me.x, q.z - me.z))[0]; q && city.go({ x: q.x, z: q.z, n: 'Un colis' }); } };
}
