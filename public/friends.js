// The three characters stay in the city when nobody plays them. The driver works: he drives around in the traffic, picks you up when called and takes you
// where you want. The shopkeeper stands at his door, the waiter is at work in The Star (star.js puts him there). They are shown by role; names come from the server.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { character as makeHero } from './who.js';
const { sin, cos, atan2, hypot, min, max, abs, round, floor, random, PI } = Math, wrap = a => atan2(sin(a), cos(a)), el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
const TAXI = 'm4';

export function start(city, online) {
  const { flow, me, cam, tip, scene } = city, W = flow.w, F = city.fleet, V = new THREE.Vector3(), here = o => hypot(o.x - me.x, o.z - me.z);
  const box = el('div', { id: 'crewtags' }), tag = () => { const t = el('span', { hidden: true }); box.append(t); return t; }; document.getElementById('labels').after(box);
  const label = (t, on, x, y, z, name) => { const d = hypot(x - me.x, z - me.z); V.set(x, y, z).project(cam); on &&= d < 260 && V.z < 1 && abs(V.x) < 1 && abs(V.y) < 1 && !city.view.sky; t.hidden = !on; if (!on) return; const s = d > 40 ? `${name}, ${round(d / 10) * 10} m` : name; if (t.textContent !== s) t.textContent = s; t.style.transform = `translate(${((V.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - V.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; };

  /* ---------- the driver: one more car in the traffic, with errands ---------- */
  const M = new THREE.Matrix4(), mark = tag(), seat = { m: { geometry: W.cars.m.geometry, instanceMatrix: {}, setMatrixAt(i, m) { M.copy(m); }, getMatrixAt(i, m) { m.copy(M); }, setColorAt() {} } };
  const o = { ...seat, i: 0, k: 'car', T: { L: 2.4, w: .95, q: [-1.3, 1.3], hi: .8, tail: [.7, .86, -2.3], head: [.7, .7, 2.3] }, x: null, v: 0, lane: 1, brave: 1.05, stun: 0, wait: 0, ox: 0, oz: 0, kx: 0, kz: 0, spin: 0, ks: 0, own, aboard: false, path: null };
  let car = null, asked = false, goal = null, job = 'roam', rest = 0, stop = 0, tries = 0;                      // job: roam, wave (stopping beside me), come (called), wait (at the kerb), ride (I am in)
  let hired = false, wish = null; const named = () => online.alone('chauffeur'), free = () => named() || hired, who = () => named() ? online.nameOf('chauffeur') : 'Ton Uber', roads = flow.roads.filter(w => w.t === 'r' && w.len > 30 && !/motorway|trunk/.test(w.c)), P = w => W.along(w, w.len / 2);
  function put(near, lo, hi) {                                               // on some street between two distances of a point
    const l = roads.filter(w => { const d = hypot(w.mx - near.x, w.mz - near.z); return d > lo && d < hi; }), w = l[floor(random() * l.length)]; if (!w) return false; flow.take(o, null); Object.assign(o, { w, f: w.o || random() < .5 ? 1 : -1, s: w.len * .4, next: null, plan: null, path: null, a: null, x: null, v: 7, stun: 0, wait: 0, ox: 0, oz: 0, kx: 0, kz: 0, spin: 0, ks: 0, panic: 0 }); flow.step(o, 0); return true;
  }
  // shortest way there by the rules of the traffic; the goal is a street and a distance along it
  function target(p) { const q = W.nearest(p.x, p.z, 160, w => flow.ok(w) && w.t === 'r' && w.c !== 'service' && !/motorway|trunk/.test(w.c)); if (!q) return null; let s = 0, d = 1e9; for (let k = 0; k <= q.w.len; k += 1.5) { const a = W.along(q.w, k), e = hypot(a.x - p.x, a.z - p.z); if (e < d) { d = e; s = k; } } return { w: q.w, s: min(q.w.len - 3, max(3, s)) }; }
  function errand(p, name = '') {
    const g = target(p); if (!g) return false; g.at = { ...p, x: p.x, z: p.z }; g.name = name; const on = q => q.w === g.w ? (q.f > 0 ? g.s : g.w.len - g.s) : null, first = o.next && o.next !== 'none' ? { w: o.next.w, f: o.next.f, turn: o.next.turn } : null, from = { w: o.w, f: o.f }; if (on(from) !== null && on(from) - o.s > 12) { goal = g; o.path = [from]; return true; }
    const key = q => `${q.w.p[0]},${q.w.p[1]},${q.w.a},${q.w.b},${q.f}`, seen = new Map(), open = [first ? { q: first, d: 0, up: { q: from } } : { q: from, d: 0 }]; let end = null;
    for (let n = 0; open.length && n < 9000; n++) {
      let b = 0; for (let i = 1; i < open.length; i++) if (open[i].d < open[b].d) b = i; const c = open[b]; open[b] = open.at(-1); open.pop(); const k = key(c.q); if (seen.has(k)) continue; seen.set(k, 1); if (c.up && c.q.w === g.w) { end = c; break; }
      const id = c.q.f > 0 ? c.q.w.b : c.q.w.a, e = W.along(c.q.w, c.q.f > 0 ? c.q.w.len : 0), h = c.q.f > 0 ? e.a : e.a + PI; for (const w of W.nodes.get(id).e) { if (w === c.q.w || !flow.ok(w) || w.o && w.a !== id || w.c === 'service') continue; const f = w.a === id ? 1 : -1, p = W.along(w, f > 0 ? 0 : w.len), turn = wrap((f > 0 ? p.a : p.a + PI) - h); if (abs(turn) < 2.5) open.push({ q: { w, f, turn }, d: c.d + w.len + abs(turn) * 12, up: c }); }
    }
    if (!end) return false; const path = []; for (let c = end; c; c = c.up) path.unshift(c.q); o.path = path; o.plan = null; o.next = path[1] ?? null; goal = g; return true;
  }
  const left = () => { if (!goal || o.w !== goal.w) return 1e9; const d = (o.f > 0 ? goal.s : goal.w.len - goal.s) - o.s; return d < -4 ? 1e9 : max(0, d); };
  o.halt = () => job === 'wave' || job === 'wait' ? 0 : job === 'come' || job === 'ride' ? left() : 1e9;
  const roam = () => { if (!o.aboard) { hired = false; wish = null; } job = 'roam'; goal = o.path = null; rest = 0; };
  function own(dt) {
    if (!free()) { if (o.aboard) leave(); if (o.x != null) { flow.gone(o); if (car) car.visible = false; } roam(); return; }
    if (o.x == null && !put(me, 60, 700)) return; const lost = o.v < .3 && job !== 'wave' && job !== 'wait' ? stop += dt : stop = 0; if (lost > 45 && !o.aboard && here(o) > 90) { stop = 0; flow.gone(o); return; }
    flow.step(o, dt); if (o.x == null) { if (o.aboard) leave(); return; }
    if ((job === 'come' || job === 'ride') && left() < 1.5 && o.v < .3) { if (job === 'ride') { tip(`On y est. ${goal.name ?? ''}`.trim(), 4000); leave(goal); job = 'wait'; rest = 6; } else { job = 'wait'; rest = 60; flow.honk(o, .5); tip(`${who()} est là. Monte !`, 5000); } }
    else if (job === 'come' || job === 'ride') { if (!o.path.some(q => q.w === o.w) || goal.w === o.w && left() > 1e8 && o.s > 6) { if (++tries < 6) errand(goal.at, goal.name); else if (o.aboard) skip(); else roam(); } }
    else if (job === 'wait' || job === 'wave') { rest -= dt; if (rest < 0 || job === 'wave' && here(o) > 40) roam(); }
  }
  W.cars.a.push(o);
  const body_ = makeHero({ who: 'chauffeur' }), other = makeHero({ jacket: '#50565c', jean: '#22262c', hair: '#6a6560', peau: '#8a5a3c', coupe: 1, barbe: 2, haut: 3 }); for (const b of [body_, other]) { b.visible = false; scene.add(b); } let ox = 0;
  function draw(dt, T) {
    const d = o.x == null ? 1e9 : here(o); if (d < 330 && !car && !asked) { asked = true; F.load(TAXI).then(() => { car = F.copy(city.garage[TAXI]); }).catch(() => setTimeout(() => { asked = false; }, 15000)); }
    if (car) { car.visible = d < 420 && o.x != null; if (car.visible) { M.decompose(car.position, car.quaternion, V); const st = max(-.5, min(.5, wrap(o.a - ox) / max(dt, .001) * 2.7 / max(3, o.v))); ox = o.a; car.st = (car.st ?? 0) + (st - (car.st ?? 0)) * min(1, dt * 6); car.rims.forEach((w, i) => { w.rotation.y = i < 2 ? car.st : 0; w.children[0].rotation.x += o.v * dt / car.S.R; }); if (car.S.cock) { const body = named() ? body_ : other; (named() ? other : body_).visible = false; if (body.parent !== car.shell) { car.shell.add(body); body.scale.setScalar(.92); body.position.set(...car.S.seat || [-.36, -.45, -.52]); } body.visible = true; body.pose(dt, 0, null, car.st); } } }
    label(mark, o.x != null && !o.aboard, o.x, o.y + 1.9, o.z, who());
  }

  /* ---------- in the car as a passenger ---------- */
  const bar = el('div', { id: 'fare', hidden: true }), where = el('p'), out = el('button', { onclick: () => { leave(); job = 'wait'; rest = 5; } }, 'Descendre'), fast = el('button', { onclick: () => skip() }, 'Passer le trajet'), pick = el('button', { className: 'hot', onclick: () => ask() }, 'Destination'); bar.append(where, el('div', {}, out, fast, pick)); document.body.append(bar);
  const list = el('dialog', { id: 'trip' }); list.setAttribute('aria-label', 'Destination'); document.body.append(list); list.onclick = e => { if (e.target === list) list.close(); };
  const doorOf = n => { const d = (city.inside?.doors ?? []).filter(d => n.test(d.place?.n ?? '')).sort((a, b) => hypot(a.x - online.shop[0], a.z - online.shop[1]) - hypot(b.x - online.shop[0], b.z - online.shop[1]))[0]; return d && { x: d.x + d.nx * 1.6, z: d.z + d.nz * 1.6, nx: d.nx, nz: d.nz }; };
  function places() { const l = [['The Star, le casino', doorOf(/the star/i)], ['L’EzyMart de l’épicier', doorOf(/^ezy ?mart/i)], ['Felix Street, le parking', { x: -10.6, z: -14.9 }]]; if (city.route.to && !city.route.roam) l.unshift([city.route.to.n || 'Ton itinéraire', { x: city.route.to.x, z: city.route.to.z }]); return l.filter(q => q[1]); }
  function ask() { list.replaceChildren(el('h2', {}, 'On va où ?'), ...places().map(([n, p]) => el('button', { onclick() { list.close(); to(n, p); } }, n, el('small', {}, `${round(hypot(p.x - me.x, p.z - me.z) / 10) * 10} m`))), el('button', { onclick() { list.close(); roam(); where.textContent = `${who()} te promène en ville`; } }, 'Fais-moi faire un tour')); list.showModal(); }
  function to(n, p) { tries = 0; if (!errand(p, n)) return tip('Il ne peut pas y aller en voiture.'); job = 'ride'; where.textContent = `Vers ${n}`; }
  function board() { F.ride(false); if (city.play.mode) city.play.set(null); if (city.route.auto) city.setAuto(false); o.aboard = true; me.fare = o; job = 'wait'; rest = 1e9; bar.hidden = false; document.body.classList.add('fare'); where.textContent = named() ? 'C’est offert, entre potes' : 'Où est-ce qu’on va ?'; city.snd.play('door', .6); me.pitch = -.05; const g = wish; wish = null; if (g) to(g.n, g.p); else ask(); }
  function leave(g) {
    if (!o.aboard) return; o.aboard = false; me.fare = null; bar.hidden = true; if (list.open) list.close(); document.body.classList.remove('fare'); city.snd.play('door', .6); const at = g?.at; let best = null; for (const s of [1, -1]) for (const r of [2.2, 3.4, 5, 7]) for (const b of [0, -3, 3]) { const x = o.x + sin(o.a) * r * s + cos(o.a) * b, z = o.z - cos(o.a) * r * s + sin(o.a) * b; if (city.solidAt(x, z) || city.wet(x, z)) continue; const d = at ? hypot(x - at.x, z - at.z) : (s > 0 ? 0 : 20) + r; if (!best || d < best.d) best = { x, z, d }; }
    const p = at && hypot(at.x - o.x, at.z - o.z) < 45 && !city.solidAt(at.x, at.z) ? at : best ?? { x: o.x, z: o.z }; me.x = p.x; me.z = p.z; me.y = me.ty = city.height(p.x, p.z, o.y + 1); me.vx = me.vz = me.vy = me.sp = me.jy = 0; me.yaw = p.nx !== undefined ? atan2(p.nx, p.nz) : atan2(o.x - p.x, o.z - p.z); me.face = me.yaw; city.avatar.visible = true;
  }
  // straight to the last street of the trip
  function skip() { if (job !== 'ride') return ask(); const g = goal, q = o.path.find(q => q.w === g.w) ?? { w: g.w, f: 1 }; flow.take(o, null); Object.assign(o, { w: q.w, f: q.f, next: null, plan: null, path: [q], a: null, x: null, v: 6, stun: 0, ox: 0, oz: 0, kx: 0, kz: 0 }); o.s = max(0, (q.f > 0 ? g.s : g.w.len - g.s) - 16); flow.step(o, 0); }
  const eye = new THREE.Vector3(), cut = { d: 7 };
  function ridden(dt) {
    me.x = o.x; me.z = o.z; me.y = me.ty = o.y; me.vx = me.vz = me.vy = me.jy = me.sp = 0; me.go = false; city.avatar.visible = false; const h = atan2(-cos(o.a), -sin(o.a)); me.face = h; fast.hidden = job !== 'ride'; if (city.view.sky || me.cam === 'cine') return;
    if (!city.drag.on && o.v > 1) me.yaw += wrap(h - me.yaw) * min(1, dt * 1.6); if (!city.drag.on) me.pitch += (-.05 - me.pitch) * min(1, dt); const D = cut.d = cam.aspect < 1 ? 7.6 : 6.4, y = me.yaw; eye.set(o.x + sin(y) * D, max(o.y, W.groundY(o.x + sin(y) * D, o.z + cos(y) * D)) + max(.6, 2.0 - me.pitch * 4), o.z + cos(y) * D); cam.position.copy(eye); cam.lookAt(o.x - sin(y) * 5, o.y + 1.0, o.z - cos(y) * 5); cam.fov = (cam.aspect < 1 ? 74 : 58) + min(8, o.v * .4); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  F.near.push(() => { if (me.car || me.ride || o.aboard || o.x == null || !free()) return null; const d = here(o); if (d < 4.6 && o.v < 1.5) return [named() ? 'Monter avec le chauffeur' : 'Monter dans le Uber', board]; return d < 24 && job === 'roam' ? ['Faire signe au chauffeur', () => { job = 'wave'; rest = 20; tip(`${who()} s’arrête. Va à sa voiture.`, 3500); }] : null; });
  function call() {
    hired = !named(); if (me.car) return tip('Tu es déjà en voiture.'); if (o.aboard) return tip('Tu es déjà avec lui.'); if (o.x != null && here(o) < 14) { job = 'wave'; rest = 40; tip('Il est juste à côté de toi.'); return true; }
    let ok = false; for (let k = 0; k < 14 && !ok; k++) { if (o.x == null || here(o) > 330 || k) { if (!put(me, 90, 230 + k * 20)) continue; } ok = errand(me); if (ok) { let n = 0; for (const q of o.path) n += q.w.len; ok = n < 420 + k * 60; } } if (!ok) { roam(); tip('Il ne peut pas venir jusqu’ici. Va dans une rue.'); return false; }
    tries = 0; job = 'come'; tip(`${named() ? '« J’arrive, bouge pas. » ' : ''}${who()} est à ${round(here(o) / 10) * 10} m.`, 5000); return true;
  }
  // the phone: a price, an order, and how it is going
  const quote = p => { const d = hypot(p.x - me.x, p.z - me.z) * 1.35; return { km: (d / 1000).toFixed(1).replace('.', ','), min: max(1, round(d / 420)), price: named() ? 0 : round(6 + d / 1000 * 3.2) }; };
  async function order(n, p, price) { if (me.car) return tip('Tu es déjà en voiture.'); if (call() !== true) return; if (price && !await city.money?.pay(price, 'Uber')) { hired = false; if (!named()) roam(); return; } wish = { n, p }; }
  const status = () => o.aboard ? { title: 'En route', sub: goal?.name || 'Tu es à bord' } : job === 'come' || (job === 'wait' || job === 'wave') && (hired || wish) ? { title: job === 'come' ? `${who()} arrive` : `${who()} t’attend`, sub: `À ${round(here(o) / 10) * 10} m${wish ? `, puis ${wish.n}` : ''}` } : null;

  /* ---------- the shopkeeper at his door ---------- */
  let keeper = null; const sign = tag(), LINES = ['« Entre, il y a du frais. »', '« Le poker ? Je ne vois pas de quoi tu parles. Demande au fond. »', '« Si tu vois le chauffeur, dis-lui qu’il me doit un café. »', '« Ce soir ça joue derrière, si ça te dit. »']; let said = 0;
  function shop(dt, T) {
    const d = doorOf(/^ezy ?mart/i); if (!d) return; const x = d.x + d.nz * 1.7, z = d.z - d.nx * 1.7; if (!keeper) { keeper = makeHero({ who: 'epicier', jacket: '#b3202a' }); scene.add(keeper); } keeper.at = { x, z }; const m = hypot(x - me.x, z - me.z), on = online.alone('epicier') && m < 160; keeper.visible = on; if (on) { const h = m < 7 ? atan2(me.x - x, me.z - z) : atan2(d.nx, d.nz); keeper.rotation.y += wrap(h - keeper.rotation.y) * min(1, dt * 4); keeper.position.set(x, city.height(x, z, 9), z); keeper.pose(dt, 0, 0, 0, T); } label(sign, on && m < 90, x, keeper.position.y + 2.05, z, online.nameOf('epicier'));
  }
  F.near.push(() => keeper?.visible && !me.car && !me.ride && here(keeper.at) < 2.3 ? ['Parler à l’épicier', () => tip(LINES[said++ % LINES.length], 4500)] : null);

  /* ---------- for the phone and the map ---------- */
  city.tel.w.crew = () => {
    const l = [], add = (k, p, what, call) => { if (p && online.alone(k)) l.push({ k, name: online.nameOf(k), what, x: p.x, z: p.z, metres: round(hypot(p.x - me.x, p.z - me.z)), route: () => city.go({ x: p.x, z: p.z, n: online.nameOf(k) }), call }); };
    add('chauffeur', o.x == null || o.aboard ? null : o, job === 'come' ? 'Il vient te chercher' : job === 'wait' ? 'Il t’attend' : `Il roule${o.w?.n ? ` sur ${o.w.n}` : ' en ville'}`, call); add('serveur', doorOf(/the star/i), 'Au resto Pompette, à The Star', () => tip('« Je suis en salle. Passe, je te garde une table. »', 5000)); add('epicier', keeper?.at, 'Devant son EzyMart', () => tip('« La porte est ouverte. Prends-moi un café en venant. »', 5000)); return l;
  };
  city.hooks.push((dt, T) => { box.hidden = !!city.room; if (city.room) return; draw(dt, T); if (o.aboard) ridden(dt); shop(dt, T); });
  city.friends = { o, board, to, leave, skip, call: () => call(), places, quote, order, status, cancel() { if (o.aboard) { leave(); job = 'wait'; rest = 5; } else { wish = null; hired = false; roam(); } }, get free() { return named(); }, get job() { return job; }, get car() { return car; }, get goal() { return goal; } };
}
