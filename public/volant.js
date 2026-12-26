// At the wheel of what is not yours: renting by the day, stopping a car in the street or forcing a parked one, and the yard that buys them. The rules are in roues.js.
import { HUES, RENT, HOT, parse, rented, allowed } from './roues.js';
import { makeSedan, SEDANS } from './berlines.js';
import { makeMoto, makeScooter, makeVelo } from './moto.js';
import { loadCar } from './collection.js';
import { DAY } from './vie.js';
import { col } from './kit.js';
import { panel } from './inside.js';
const { hypot, sin, cos, PI, random, ceil, abs, max } = Math, usd = n => `${n.toLocaleString('fr')} $`, any = L => L[Math.floor(random() * L.length)], TWO = { moto: makeMoto, scooter: makeScooter, velo: makeVelo };
const WHY = { money: 'Il te manque de l’argent', far: 'Rapproche-toi', none: 'Impossible', slow: 'Une seconde', fast: 'La police la cherche encore. Attends un peu.', net: 'Pas de connexion, réessaie' }, HEY = ['Hé ! Ma voiture !', 'Au voleur !', 'Reviens ici !', 'Mais… c’est la voiture de ma femme !'];
export const nameOf = k => { const q = parse(k); return q ? RENT[q.model]?.n ?? SEDANS[q.model]?.name ?? 'Voiture' : null; };
// the vehicle behind a key, in its colour. Racing cars keep their own colour and share the model of the collection
export async function build(k, copy) { const q = parse(k), c = HUES[q.hue]; if (TWO[q.model]) return TWO[q.model](c); if (SEDANS[q.model]) { const o = makeSedan(q.model); o.paint.color.set(c); return o; } return copy(await loadCar(q.model)); }

export function start(city, online) {
  const { me, tip, garage, scene, snd } = city, inv = () => online.me?.inv ?? {}, F = city.fleet, ask = async m => { const r = await online.call({ t: 'roues', ...m }) ?? { ok: false, why: 'net' }; if (!r.ok) tip(r.why === 'rest' ? `« Trop de bruit autour de moi. » Reviens dans ${ceil(r.ms / 60e3)} min.` : WHY[r.why] ?? 'Impossible', 3500); return r; };
  const shared = src => { const c = F.copy(src); return Object.assign(c, { body: c.shell, wheels: src.wheels.map(w => { const g = c.children[src.children.indexOf(w)]; g.spin = g.children[0]; return g; }), paint: src.paint, cockpit() { } }); };
  function away(k) { const c = garage[k]; if (!c) return; if (me.car === k) city.leaveCar(true); c.removeFromParent(); const own = !parse(k) || SEDANS[parse(k).model] || TWO[parse(k).model]; if (own) c.traverse(o => o.geometry?.dispose()); delete garage[k]; online.told?.(); }
  async function bring(k, at) { const c = garage[k] ?? await build(k, shared); if (!garage[k]) { scene.add(c); garage[k] = c; } if (at) { c.position.set(at.x, at.y, at.z); c.rotation.set(0, at.h, 0, 'YXZ'); c.visible = true; } return c; }
  // what the server no longer allows goes away; what it allows and is not there yet comes back when you ask for it
  const tidy = () => { for (const k in garage) if (parse(k) && !allowed(inv(), k)) { if (me.car === k) { if (abs(city.drive.v) > 1) continue; tip('Fin de la location : tu rends le véhicule', 4500); } away(k); } }; let n = 0; city.hooks.push(() => { if (n++ % 60 === 0 && !city.room) tidy(); });

  /* ---------- renting ---------- */
  const days = ms => { const d = ceil(ms / DAY); return `${d} jour${d > 1 ? 's' : ''}`; };
  function desk(s) {
    const v = inv(), L = rented(v); panel(s?.n ?? 'Location', L ? `Tu loues : ${nameOf(L.k)}, encore ${days(L.fin - (v.vie?.t ?? 0))} de jeu. En louer un autre rend celui-là.` : 'Prix pour un jour de jeu, soit 24 minutes. Rien à garer, rien à assurer.', [...(L ? [{ n: `Reprendre : ${nameOf(L.k)}`, s: 'On te l’amène devant la boutique', tag: 'Gratuit', pic: '#2f7d4f', ic: '✓', act: async () => { await deliver(L.k); return true; } }, { n: 'Rendre maintenant', s: 'Pas de remboursement', tag: '', pic: '#5b6470', ic: '×', act: async () => { if ((await ask({ do: 'rendre' })).ok) { tidy(); tip('Véhicule rendu', 2500); } return true; } }] : []), ...Object.entries(RENT).map(([id, q]) => ({ n: q.n, s: q.s, tag: `${usd(q.p)} par jour`, pic: q.p < 100 ? '#2f7d4f' : q.p < 1000 ? '#1d4f91' : '#8d1f26', ic: q.n[0], act: () => { setTimeout(() => days_(s, id)); return true; } }))]);
  }
  function days_(s, id) { const q = RENT[id]; panel(q.n, 'Combien de temps ?', [1, 3, 7].map(n => ({ n: `${n} jour${n > 1 ? 's' : ''}`, s: `${n * 24} minutes de jeu`, price: q.p * n, pic: '#1d4f91', ic: String(n), act: async () => { const r = await ask({ do: 'louer', id, n }); if (!r.ok) return; snd.play('good', .7); tidy(); await deliver(r.k); return true; } }))); }
  async function deliver(k) { if (garage[k] && me.car === k) return; if (parse(k).model.length > 1) tip('On te l’amène…', 1500); try { const c = await bring(k); c.visible = false; city.enterCar(k); setTimeout(() => tip(`${nameOf(k)} : à toi${RENT[parse(k).model]?.p > 1000 ? '. Ne la raye pas.' : ''}`, 3500), 600); } catch (e) { console.error(e); tip('Le véhicule n’arrive pas. Réessaie.', 3000); } }

  /* ---------- taking a car ---------- */
  const near = c => { const h = col(c).getHSL({}), L = HUES.map((q, i) => { const g = col(q).getHSL({}); return [abs(g.l - h.l) * 1.5 + abs(g.s - h.s) + (h.s > .2 && g.s > .2 ? Math.min(abs(g.h - h.h), 1 - abs(g.h - h.h)) * 3 : 0), i]; }); return L.sort((a, b) => a[0] - b[0])[0][1]; };
  const kinds = [...new Set(city.cars.a.filter(o => o.k === 'car').map(o => o.m))], MODEL = ['x3', 'a45', 's4', 'a45', 'x3'], PARK = ['#e8e8e4', '#e6e6e2', '#c4c9cc', '#8d9498', '#5b646b', '#23282c', '#1b1d20', '#7f1f1c', '#2f4f74', '#46543f'], C = col('#fff'); let target = null, busy = 0, k = 0;
  const bar = document.createElement('div'); bar.id = 'force'; bar.hidden = true; bar.innerHTML = '<span></span><i><b></b></i>'; document.body.append(bar);
  city.hooks.push(() => { if (k++ % 6) return; target = null; if (me.car || me.ride || city.room || city.view.sky || busy || city.play.fight.ko || me.jy > 0 || !online.me?.who) return; let m = 3; for (const o of city.cars.a) if (o.x != null && !o.own && ['car', 'ute', 'taxi'].includes(o.k) && o.v < 2.2) { const d = hypot(o.x - me.x, o.z - me.z); if (d < m) { m = d; target = { o }; } } for (const p of city.street.parked) if (!p.gone && !p.off && abs(p.x - me.x) < 3 && abs(p.z - me.z) < 3) { const d = hypot(p.x - me.x, p.z - me.z); if (d < m) { m = d; target = { p }; } } });
  const wait = (ms, text, still) => new Promise(done => { const t0 = performance.now(), x = me.x, z = me.z; bar.hidden = false; bar.firstChild.textContent = text; const f = () => { const u = (performance.now() - t0) / ms; bar.querySelector('b').style.width = `${Math.min(100, u * 100)}%`; if (hypot(me.x - x, me.z - z) > 1.6 || city.play.fight.ko || !still()) { bar.hidden = true; return done(false); } if (u >= 1) { bar.hidden = true; return done(true); } setTimeout(f, 50); }; f(); });
  async function steal(T = target) {
    if (!T || busy) return; busy = 1; const { o, p } = T; try {
      if (o) { o.stun = max(o.stun, 2.5); me.face = Math.atan2(o.x - me.x, o.z - me.z) + PI; if (!await wait(900, 'Tu sors le conducteur', () => o.x != null && hypot(o.x - me.x, o.z - me.z) < 5)) return; } else { me.face = Math.atan2(p.x - me.x, p.z - me.z) + PI; if (!await wait(2600, 'Tu forces la serrure', () => !p.gone)) return; }
      let model, hue, at; if (o) { model = o.k === 'car' ? MODEL[kinds.indexOf(o.m)] ?? 's4' : o.k === 'ute' ? 'x3' : 's4'; o.m.getColorAt(o.i, C); hue = near(`#${C.getHexString()}`); at = { x: o.x, y: o.y, z: o.z, h: PI / 2 - o.a }; } else { model = MODEL[Math.floor(p.c * 97) % 5]; hue = near(PARK[Math.floor(p.c * PARK.length)]); at = { x: p.x, y: city.groundY(p.x, p.z) + .02, z: p.z, h: p.h }; }
      const key = `v${model}c${hue}`, r = await ask({ do: 'voler', k: key }); if (!r.ok) return; for (const q in garage) if (parse(q)?.how === 'v') away(q); await bring(key, at);
      if (o) { city.flow.gone(o); o.idle = 6; out(at); } else hide(p); city.enterCar(key); city.police?.crime('auto'); if (!o && random() < .4) { let i = 0; const beep = () => { if (i++ < 9 && me.car === key) { snd.horn?.(.10, 0, .22); setTimeout(beep, 480); } }; beep(); tip('L’alarme !', 2500); }
      setTimeout(() => tip('Vends-la à la casse, ou garde-la tant que tu veux. Voir « À faire » dans ton téléphone.', 5500), 2600);
    } finally { busy = 0; }
  }
  // the driver ends up on the pavement and runs
  function out(at) { const q = city.peds.a.filter(o => !o.busy && !o.actor).find(o => o.x == null || hypot(o.x - me.x, o.z - me.z) > 45); if (!q) return; let x = at.x + cos(at.h) * 1.9, z = at.z - sin(at.h) * 1.9; if (city.solidAt(x, z)) { x = at.x - cos(at.h) * 1.9; z = at.z + sin(at.h) * 1.9; } Object.assign(q, { x, z, a: random() * 6 }); const n = city.play.fight.engage(q, false, true); if (n) { n.st = 'flee'; n.t = 0; city.rue?.say?.(n, any(HEY), 3); } }
  function hide(p) { p.gone = true; if (p.it) p.it.x = 1e7; const W = city.walls.m; for (const L of W.values()) for (let i = L.length - 1; i >= 0; i--) if (L[i].car && L[i].s && hypot((L[i].s[0] + L[i].s[2]) / 2 - p.x, (L[i].s[1] + L[i].s[3]) / 2 - p.z) < 2.3) L.splice(i, 1); }

  /* ---------- the yard ---------- */
  function yard(s) { const v = inv().vol, ok = v && allowed(inv(), v.k), there = ok && garage[v.k] && hypot(garage[v.k].position.x - me.x, garage[v.k].position.z - me.z) < 22; panel(s?.n ?? 'La casse', !ok ? '« T’as rien pour moi. Ramène-moi une voiture, n’importe laquelle, je pose pas de questions. »' : !there ? '« Et la voiture, elle est où ? » Gare-la devant.' : '« Pas mal. Je la découpe ce soir. »', there ? [{ n: `Vendre : ${nameOf(v.k)}`, s: Date.now() - v.at < HOT ? 'Encore trop chaude, reviens dans un instant' : 'Payé en cash', tag: usd(v.p), pic: '#2f7d4f', ic: '$', act: async () => { const k = v.k, r = await ask({ do: 'casse' }); if (!r.ok) return; away(k); snd.play('good', .8); tip(`${usd(r.n)} en cash. Cette voiture n’a jamais existé.`, 4000); return true; } }] : []); }
  F.near.push(() => target && !me.car && !me.ride ? [target.o ? 'Voler la voiture' : 'Forcer la voiture', () => steal()] : null);
  return city.roues = { desk, deliver, steal, yard, bring, away, tidy, build, shared, name: nameOf, get target() { return target; }, get mine() { const L = rented(inv()); return L && { k: L.k, n: nameOf(L.k), left: days(L.fin - (inv().vie?.t ?? 0)) }; } };
}
