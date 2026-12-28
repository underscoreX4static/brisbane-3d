// The police: a patrol that cruises around, suspicion that grows with what people see you do, cars and officers that come for you, an arrest, and now and then a simple check.
// Everything here happens on this player's screen; the fine and the seized goods are the server's business (message "flics").
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, Geo, clamp } from './kit.js';
import { makeSedan } from './berlines.js';
import { makeHero } from './hero.js';
import { panel } from './inside.js';
import { fine } from './trade.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, random, ceil, round, floor } = Math, wrap = a => atan2(sin(a), cos(a)), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, usd = n => `${n.toLocaleString('fr')} $`;
export const CRIMES = { shot: 9, hurt: 16, kill: 30, cop: 40, punch: 8, rob: 14, parcel: 12, boom: 45, louche: 26, deal: 24, auto: 24 }, stars = h => h <= 0 ? 0 : min(5, ceil(h / 20));

export function start(city) {
  const { me, drive, scene, tip, snd, garage } = city, fight = city.play.fight, W = city.play.w, online = () => city.online, wild = () => !!city.race?.now;
  let heat = 0, seen = 0, away = 0, T = 0, held = 0, busy = false, check = null, calm = 90, gone = 0, told = ''; const units = [], last = { x: me.x, z: me.z };      // last: where they saw you, which is where they go
  const spot = () => { seen = T; last.x = me.x; last.z = me.z; }, stop = new THREE.Vector3(), clear = (a, b, c, d) => W.clear(a, b, c, d);
  /* ---------- the car: white, blue checks, lights on the roof ---------- */
  // two lights for the whole police, always there: one more or one less light in the city makes the graphics card build every surface again
  const halos = city.small ? [] : [0, 1].map(() => { const h = new THREE.PointLight('#4f7dff', 0, 26, 1.6); scene.add(h); return h; });
  let model = null; const blue = new THREE.MeshBasicMaterial({ color: '#2b6bff' }), red = new THREE.MeshBasicMaterial({ color: '#ff2b2b' }), paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 });
  let trim = null, vests = null; const lamp = new THREE.BoxGeometry(.46, .10, .22);      // made once, shared by every car and every officer
  function make(lone) {
    model ??= makeSedan('pol'); const o = model.clone(true); o.shell = o.children[model.children.indexOf(model.body)]; o.rims = model.wheels.map(w => o.children[model.children.indexOf(w)]); if (!trim) { const g = new Geo(), B = col('#1c56b8'), F = col('#ffffff'); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) for (const j of [0, 1]) g.box(s * .925, .66 + j * .11, -1.1 + i * .19, .012, .11, .19, (i + j) % 2 ? B : F); g.box(0, 1.475, -.35, 1.12, .05, .26, col('#17191c')); trim = g.build(); } o.shell.add(new THREE.Mesh(trim, paint));
    const L = [-1, 1].map(s => { const m = new THREE.Mesh(lamp, s < 0 ? red : blue); m.position.set(s * .30, 1.545, -.35); o.shell.add(m); return m; }); void lone; scene.add(o); return { o, L };
  }
  function body() {
    const b = makeHero({ jacket: '#14233f', jean: '#111a2b', hair: '#15181d', skin: ['#c98f6c', '#e0b08c', '#8a5a3c'][floor(random() * 3)], short: 1, hat: 1, fem: random() < .35 }); scene.add(b); if (!vests) { const vest = new Geo(); vest.box(0, .06, .125, .30, .34, .03, col('#0b1424')); vest.box(0, .14, .143, .20, .05, .01, col('#ffffff')); vest.box(0, .10, -.135, .30, .40, .03, col('#0b1424')); vest.box(0, .16, -.153, .22, .06, .01, col('#ffffff')); vests = vest.build(); } const bone = b.chest ?? b.hips; if (bone) { const m = new THREE.Mesh(vests, paint); bone.add(m); } return b;
  }
  function officer(x, z, y, h) {
    const b = body(), n = { cop: 1, o: { look: { size: 1 }, busy: true, x, z }, i: -1, b, x, z, y, h, sp: 0, hp: 110, max: 110, brave: true, st: 'cop', cool: 1 + random(), act: null, hit: 0, t: 0, push: [0, 0], shot: true, tag: el('span', { hidden: true }, el('i', {}, el('b'))) }; fight.tags.append(n.tag); fight.L.push(n); return n;
  }
  /* ---------- driving along real streets ---------- */
  function route(u, x, z) { const p = city.plan(u.x, u.z, x, z, true, u.chase); if (!p || p.length < 2) return false; let s = 0; u.path = p.map((q, i) => { if (i) s += hypot(q.x - p[i - 1].x, q.z - p[i - 1].z); return [q.x, q.z, q.y, s]; }); u.len = s; u.s = 0; u.i = 0; return true; }
  const at = (u, d) => { const P = u.path; d = clamp(d, 0, u.len); let i = u.i; while (i < P.length - 2 && P[i + 1][3] < d) i++; const A = P[i], B = P[i + 1], t = clamp((d - A[3]) / (B[3] - A[3] || 1), 0, 1); return { i, x: A[0] + (B[0] - A[0]) * t, z: A[1] + (B[1] - A[1]) * t, y: A[2] + (B[2] - A[2]) * t, h: atan2(B[0] - A[0], B[1] - A[1]) }; };
  function spawn(near, far, chase) {
    for (let k = 0; k < 30; k++) { const a = random() * 6.28, r = near + random() * (far - near), q = city.play.w.near?.(me.x + sin(a) * r, me.z + cos(a) * r); if (!q || hypot(q.x - me.x, q.z - me.z) < near * .8) continue; const u = { x: q.x, z: q.z, y: q.y, h: 0, v: 0, s: 0, crew: [], out: 0, chase, id: ++serial, plan: 0, side: random() < .5 ? -1 : 1 }; if (!route(u, chase ? me.x : me.x + (random() - .5) * 260, chase ? me.z : me.z + (random() - .5) * 260) || u.len < 25 || chase && k < 20 && u.len > 330) continue; Object.assign(u, make()); u.h = at(u, 1).h; units.push(u); return u; } return null;
  }
  /* ---------- one police for the whole town: every patrol belongs to the player it follows, and everybody else sees it, can be caught by it, and can shoot at it ---------- */
  let serial = 0, told_ = 0, quiet = true, other = false, heard = null; const theirs = new Map(), near = (x, z, r) => { let b = null, m = r; for (const [i, G] of theirs) for (const [k, q] of G.U) { const d = hypot(q.x - x, q.z - z); if (d < m) { m = d; b = { i, k, q }; } } return b; };
  const erase = q => { q.o.removeFromParent(); for (const c of q.crew) { c.b.removeFromParent(); c.b.free(); } }, r2 = v => +v.toFixed(2);
  function share() {
    if (T - told_ < .2 || !online()?.players?.size) return; told_ = T; if (!units.length && !heat) { if (quiet) return; quiet = true; } else quiet = false;
    online().send('flics', { l: stars(heat), u: units.slice(0, 4).map(u => [u.id, r2(u.x), r2(u.y), r2(u.z), r2(u.h), r2(u.v), u.chase ? 1 : 0, u.crew.filter(n => fight.L.includes(n)).slice(0, 2).map(n => [r2(n.x), r2(n.y), r2(n.z), r2(n.h), n.dead || n.st === 'down' ? 1 : 0, r2(n.aim ?? 0)])]) });
  }
  const fair = L => Array.isArray(L) && L.every(Number.isFinite);
  const listen = net => { heard = net; net.on('flics', (d, p) => {
    if (!d) return; if (d.to !== undefined) { if (d.to !== online().id) return; const u = units.find(u => u.id === d.k); if (!u) return; if (d.want && !u.chase && !u.crew.length) { drop(u); gone = 15; } const n = d.hurt && u.crew[d.n]; if (n && fight.L.includes(n) && fair([d.x, d.z, d.hurt])) { other = true; fight.shot(n, ['head', 'body', 'leg'].includes(d.zone) ? d.zone : 'body', { x: d.x, y: 0, z: d.z }, { x: n.x, y: n.y + 1.2, z: n.z }, clamp(d.hurt, 0, 4)); other = false; } return; }
    p.lv = clamp(d.l | 0, 0, 5); if (!Array.isArray(d.u)) return; const G = theirs.get(p.id) ?? theirs.set(p.id, { U: new Map() }).get(p.id), left = new Set(G.U.keys()); G.at = T;
    for (const [k, x, y, z, h, v, on, crew] of d.u.slice(0, 4)) { if (!fair([k, x, y, z, h, v]) || hypot(x - me.x, z - me.z) > 420) continue; left.delete(k); let q = G.U.get(k); if (!q) G.U.set(k, q = { ...make(true), x, y, z, h, crew: [] }); Object.assign(q, { to: [x, y, z, h], v, chase: !!on }); const C = (Array.isArray(crew) ? crew : []).slice(0, 2).filter(fair); while (q.crew.length > C.length) { const c = q.crew.pop().b; c.removeFromParent(); c.free(); } C.forEach((c, i) => { const n = q.crew[i] ??= { b: body(), x: c[0], y: c[1], z: c[2], h: c[3], sp: 0, recoil: 0 }; n.to = c; n.down = !!c[4]; n.aim = c[5]; }); }
    for (const k of left) { erase(G.U.get(k)); G.U.delete(k); }
  }); };
  function others(dt) {
    if (online() && heard !== online()) listen(online());
    for (const [i, G] of theirs) { if (T - G.at > 3 || !online()?.players?.has(i)) { for (const q of G.U.values()) erase(q); theirs.delete(i); const p = online()?.players?.get(i); if (p) p.lv = 0; continue; }
      const k = min(1, dt * 7); for (const q of G.U.values()) { q.to[0] += sin(q.to[3]) * q.v * dt; q.to[2] += cos(q.to[3]) * q.v * dt; q.x += (q.to[0] - q.x) * k; q.y += (q.to[1] - q.y) * k; q.z += (q.to[2] - q.z) * k; const turn = wrap(q.to[3] - q.h) * k; q.h += turn; q.o.position.set(q.x, q.y, q.z); q.o.rotation.set(0, q.h, 0); q.o.rims.forEach((w, j) => { w.rotation.y = j < 2 ? clamp(turn / max(.01, dt) * .2, -.45, .45) : 0; w.children[0].rotation.x += q.v * dt / .34; }); const f = q.chase && (T * 5 % 1) < .5; q.L[0].material = f ? red : dull; q.L[1].material = q.chase && !f ? blue : dull;
        for (const n of q.crew) { const ox = n.x, oz = n.z; n.x += (n.to[0] - n.x) * k; n.y += (n.to[1] - n.y) * k; n.z += (n.to[2] - n.z) * k; n.h += wrap(n.to[3] - n.h) * k; n.sp += (hypot(n.x - ox, n.z - oz) / max(dt, .004) - n.sp) * k; n.b.position.set(n.x, n.y + (n.down ? .12 : 0), n.z); n.b.rotation.set(n.down ? -PI / 2 : 0, n.h, 0, 'YXZ'); n.b.pose(dt, n.down ? 0 : n.sp, 0, 0, T); if (!n.down) pose(n); } } }
  }
  // the player in charge of the quiet patrol when several are close to each other
  const lead = () => { const P = online()?.players; if (P) for (const [i, p] of P) if (p.x !== undefined && i < online().id && !p.st?.away && hypot(p.x - me.x, p.z - me.z) < 230) return false; return true; };
  const targets = f => { for (const [i, G] of theirs) for (const [k, q] of G.U) q.crew.forEach((n, c) => { if (!n.down) f(n, { cop: { to: i, k, n: c } }); }); };
  const wound = (h, zone, d, hurt) => { online().send('flics', { ...h.cop, hurt: r2(hurt), zone, x: r2(d.x), z: r2(d.z) }); crime(zone === 'head' ? 'cop' : 'hurt'); };
  const drop = u => { u.o.removeFromParent(); for (const n of u.crew) if (fight.L.includes(n)) fight.free(n); units.splice(units.indexOf(u), 1); };
  function roll(u, dt) {
    const d = hypot(u.x - me.x, u.z - me.z), chase = u.chase = heat > 0; u.plan -= dt; if (chase && u.plan < 0 && !u.crew.length && d > 9) { const lost = T - seen > 3, there = hypot(u.x - last.x, u.z - last.z) < 25; if (!lost || !there || u.s > u.len - 6) { u.plan = 2.2; route(u, last.x + (lost && there ? (random() - .5) * 160 : 0), last.z + (lost && there ? (random() - .5) * 160 : 0)); } } else if (!chase && u.s > u.len - 6 && u.plan < 0) { u.plan = 3; route(u, me.x + (random() - .5) * 320, me.z + (random() - .5) * 320); }
    const p = at(u, u.s), q = at(u, u.s + 7 + u.v * .5), bend = abs(wrap(q.h - p.h)), left = u.len - u.s; let want = u.crew.length ? 0 : chase ? me.car ? min(34, max(15, abs(drive.v) + 5)) : 19 : 8.5; want = min(want, bend > .5 ? 7.5 : bend > .2 ? 12 : 99, chase && (!me.car || abs(drive.v) < 3) ? max(0, (d - (me.car ? 6.5 : 7)) * 1.4) : 99, left < 8 ? left : 99); if (check?.u === u) want = 0;
    for (const c of city.cars.a) if (c.x != null) { const ax = c.x - u.x, az = c.z - u.z, f = ax * sin(u.h) + az * cos(u.h), s = abs(ax * cos(u.h) - az * sin(u.h)); if (f > 0 && f < 16 && s < 3.4) { if (chase) { c.stun = max(c.stun || 0, .6); if (f < 9) city.flow.gone(c); } else if (f < 9 && s < 2) want = min(want, max(0, f - 5.5)); } }
    u.v += clamp(want - u.v, -11 * dt, 6.5 * dt); u.s = min(u.len, u.s + u.v * dt); const r = at(u, u.s); u.i = r.i; const k = min(1, dt * 7), off = u.side0 ?? 1.7, X = r.x - cos(r.h) * off, Z = r.z + sin(r.h) * off; u.x += (X - u.x) * k; u.z += (Z - u.z) * k; const turn = wrap(r.h - u.h) * min(1, dt * 5); u.h += turn; u.y = city.height(u.x, u.z, r.y + 1); const g = e => city.height(u.x + sin(u.h) * e, u.z + cos(u.h) * e, u.y);
    u.o.position.set(u.x, u.y, u.z); u.o.rotation.set(-atan2(g(1.2) - g(-1.2), 2.4), u.h, 0, 'YXZ'); u.o.rims.forEach((w, i) => { w.rotation.y = i < 2 ? clamp(turn / max(.01, dt) * .2, -.45, .45) : 0; w.children[0].rotation.x += u.v * dt / .34; });
    const on = chase || check?.u === u, f = on && (T * 5 % 1) < .5; u.L[0].material = f ? red : dull; u.L[1].material = on && !f ? blue : dull; const h = halos[units.indexOf(u)]; if (h) { h.intensity = on ? 60 : 0; h.color.set(f ? '#ff3b3b' : '#3b6bff'); h.position.set(u.x, u.y + 2.1, u.z); }
    // their bumper against yours
    if (me.car) { const ax = u.x - drive.x, az = u.z - drive.z, fw = ax * sin(drive.h) + az * cos(drive.h), sd = ax * cos(drive.h) - az * sin(drive.h); if (abs(fw) < 4.5 && abs(sd) < 1.95) { const side = abs(sd) / 1.95 > abs(fw) / 4.5 * .8, n = side ? [cos(drive.h) * Math.sign(sd), -sin(drive.h) * Math.sign(sd)] : [sin(drive.h) * Math.sign(fw), cos(drive.h) * Math.sign(fw)], deep = side ? 1.95 - abs(sd) : 4.5 - abs(fw); drive.x -= n[0] * deep * .5; drive.z -= n[1] * deep * .5; drive.vx *= .985; drive.vz *= .985; if (T - (u.bang ?? -9) > .6) { u.bang = T; snd.play(abs(drive.v) > 6 ? 'crash' : 'scrape', .5); } } }
    // out of the car when you are on foot, or stopped
    const still = me.car ? abs(drive.v) < 2.2 : true; if (chase && !u.crew.length && d < (me.car ? 13 : 20) && u.v < 5 && still && clear(u.x, u.z, me.x, me.z)) { const s = [1, -1].map(e => [u.x + cos(u.h) * 1.6 * e, u.z - sin(u.h) * 1.6 * e]); u.crew = s.filter(([x, z]) => !W.solidAt(x, z)).map(([x, z]) => officer(x, z, u.y, u.h)); if (u.crew.length) { u.side0 = 1.7; snd.play('door', .7); shout('Police ! On ne bouge plus !'); } }
    if (u.crew.length && u.crew.every(n => !fight.L.includes(n) || n.dead || n.st !== 'down' && hypot(n.x - me.x, n.z - me.z) > 38)) { for (const n of u.crew) if (!n.dead && fight.L.includes(n)) fight.free(n); if (u.crew.some(n => n.dead)) { u.dead = true; u.crew = u.crew.filter(n => n.dead); } else u.crew = []; u.plan = 0; }
    if (d > 330 || u.dead && d > 90) drop(u);
  }
  const dull = new THREE.MeshBasicMaterial({ color: '#3a3f46' });
  /* ---------- officers on foot: called by fight.js for each of them ---------- */
  function walk(n, dt, dx, dz, d, a) {
    n.h += wrap(a - n.h) * min(1, dt * 8); if (heat <= 0 || busy || fight.ko) return; const sees = d < 45 && clear(n.x, n.z, me.x, me.z); if (sees) spot();
    const lv = stars(heat), v = (n.limp ? 1.5 : 5.3) * (n.hit > .3 ? .3 : 1), gun = lv >= 3 && sees && d > 4 && d < 34; if (gun) { n.aim = min(1, (n.aim ?? 0) + dt * 2); if ((n.cool -= dt) < 0 && n.aim > .9) { n.cool = .9 + random() * .9; n.recoil = 1; const hit = random() < clamp(.62 - d * .014 - me.sp * .045 - (me.car ? .25 : 0), .06, .6), A = new THREE.Vector3(n.x + sin(n.h) * .6, n.y + 1.42, n.z + cos(n.h) * .6), B = new THREE.Vector3(me.x + (hit ? 0 : (random() - .5) * 2.2), me.y + 1.1 + (hit ? 0 : random() * .8), me.z + (hit ? 0 : (random() - .5) * 2.2)); city.play.tracer(A, B); snd.play('shot', .5 / (1 + d / 18)); if (hit) fight.take((me.car ? 5 : 9) + random() * (me.car ? 4 : 7), [dx / d, dz / d], true); } } else n.aim = max(0, (n.aim ?? 0) - dt * 2);
    n.recoil = max(0, (n.recoil ?? 0) - dt * 6); if (d > (gun ? 9 : .95)) { const k = v * dt; if (!fight.step(n, dx / d * k, dz / d * k)) { n.way ??= random() < .5 ? 1 : -1; if (!fight.step(n, dz / d * k * n.way, -dx / d * k * n.way)) n.way *= -1; } }
    if (d < (me.car ? 3 : 2) && (me.car ? abs(drive.v) < 2 : me.sp < 3.2) && n.st === 'cop') { held += dt * 1.4; }
  }
  const pose = n => { const k = n.aim ?? 0; if (k <= 0) return; const J = n.b.J; J[-1].sh.rotation.set((-PI / 2 - n.recoil * .15) * k, .10, 0); J[-1].el.rotation.set(-.05, 0, 0); J[1].sh.rotation.set(-1.32 * k, -.62 * k, 0); J[1].el.rotation.set(-.42 * k, 0, 0); };

  /* ---------- suspicion ---------- */
  const shout = t => { bub.textContent = t; bub.hidden = false; bub.till = T + 2.6; };
  function crime(k, x = me.x, z = me.z) {
    if (other || wild() || busy || city.room) return; let eyes = 0; for (const o of city.peds.a) if (o.x != null && hypot(o.x - x, o.z - z) < 24) eyes++; for (const o of city.peds.still) if (o.x != null && !o.hidden && hypot(o.x - x, o.z - z) < 20) eyes++; const seer = near(x, z, 65), cop = units.some(u => hypot(u.x - x, u.z - z) < 65) || !!seer; const was = heat; heat = min(100, heat + CRIMES[k] * (cop ? 1.3 : eyes ? min(1, .55 + eyes * .12) : .25)); away = 0; if (seer && !seer.q.chase && !seer.q.crew.length) take(seer); if (cop || eyes || !was) { seen = T; last.x = x; last.z = z; } if (!was && heat > 0 && stars(heat) < 2) tip(eyes || cop ? 'On t’a vu. Ne traîne pas ici.' : 'Personne n’a rien vu… ou presque.', 2500);
  }
  // the patrol of somebody else saw it: from now on it is yours
  function take({ i, k, q }) { online().send('flics', { to: i, k, want: 1 }); const u = { ...make(), x: q.x, z: q.z, y: q.y, h: q.h, v: q.v, s: 0, crew: [], out: 0, chase: true, id: ++serial, plan: 0, side: 1 }; if (route(u, me.x, me.z)) units.push(u); else u.o.removeFromParent(); erase(q); theirs.get(i)?.U.delete(k); }
  const forget = () => { heat = held = 0; check = null; for (const u of [...units]) drop(u); paintHud(); };
  async function bust(quiet) {
    if (busy) return; busy = true; const lv = max(1, stars(heat)), B = fight.black; B.querySelector('p').textContent = 'ARRÊTÉ'; B.hidden = false; snd.play('door', .8); if (me.car) city.leaveCar(true); city.play.set(null); const r = await online()?.call?.({ t: 'flics', do: 'bust', level: lv, calm: !!quiet }); await new Promise(q => setTimeout(q, 1500)); const n = online()?.carry?.('police'); forget(); B.hidden = true; B.querySelector('p').textContent = 'K.O.'; busy = false; fight.life = 100; const bank = city.money?.bank ?? 0; tip(`${n ?? 'Au poste'}. Amende : ${usd(r?.n ?? 0)}${r?.k ? `, et ils ont saisi ${r.k} objet${r.k > 1 ? 's' : ''} volé${r.k > 1 ? 's' : ''}` : ''}.${bank < 0 ? ` Tu es à découvert de ${usd(-bank)}.` : ''}`, 8000);
  }
  function desk(n) { if (heat <= 0) return panel(n, '« Rien contre toi aujourd’hui. Circule. »', []); const lv = stars(heat); panel(n, '« On te cherche justement. »', [{ n: 'Se rendre', s: 'Amende à moitié prix, objets volés saisis', tag: usd(fine(lv, true)), pic: '#12386f', ic: '✓', act: () => { setTimeout(() => bust(true)); return true; } }]); }
  // a check, very seldom: they ask, you choose
  const bagOf = () => Object.values(online()?.me?.inv?.sac ?? {}).reduce((s, n) => s + n, 0);
  function control(u) {
    check = { u }; const armed = city.play.mode === 'gun', n = bagOf(); if (me.car) { drive.vx = drive.vz = drive.v = 0; } snd.siren?.(.3); panel('Contrôle de police', armed ? '« Pose ton arme et montre ton sac. »' : '« Bonjour. Simple contrôle. Tu as quoi dans ton sac ? »', [
      { n: 'Ouvrir ton sac', s: n ? `Il y a ${n} chose${n > 1 ? 's' : ''} à cacher dedans` : 'Tu n’as rien à te reprocher', tag: '', pic: '#2f7d4f', ic: 'O', act: async () => { check = null; calm = 420; if (!n) { tip('« C’est bon, bonne journée. »', 3500); return true; } const r = await online()?.call?.({ t: 'flics', do: 'search' }); tip(r?.ok ? `Ils saisissent tout ce que tu portes (${r.k})${r.n ? `, et l’amende est de ${usd(r.n)}` : ''}` : '« Circule. »', 4500); return true; } },
      { n: 'Baratiner', s: 'Une chance sur deux que ça passe', tag: '', pic: '#a87b1e', ic: 'B', act: () => { check = null; calm = 420; if (random() < .5) tip('« Mouais… allez, file. »', 3500); else { tip('« Il se moque de nous ! »', 3000); heat = 24; spot(); } return true; } },
      { n: 'Prendre la fuite', s: 'Ils vont te courir après', tag: '', pic: '#c8242b', ic: 'F', act: () => { check = null; calm = 420; heat = 30; spot(); u.plan = 0; return true; } }]);
    const D = document.getElementById('counter'); D.addEventListener('close', () => { if (check) { check = null; calm = 420; heat = max(heat, 22); spot(); tip('Tu pars sans répondre : ils te suivent', 3000); } }, { once: true });
  }
  /* ---------- on screen ---------- */
  const hud = el('div', { id: 'flics', hidden: true }, el('span'), el('i', {}, el('b'))), bub = el('p', { id: 'ordre', hidden: true }), cuffs = el('div', { id: 'menottes', hidden: true }, el('span', {}, 'On t’attrape ! Cours !'), el('i', {}, el('b'))); document.body.append(hud, bub, cuffs);
  function paintHud() { const lv = stars(heat), k = `${lv}|${round(heat)}|${seen > T - 1.5}`; if (k === told) return; told = k; hud.hidden = !lv; if (!lv) return; const hot = T - seen < 3 && units.some(u => u.chase); hud.children[0].textContent = '★'.repeat(lv) + '☆'.repeat(5 - lv); hud.classList.toggle('hot', hot); hud.setAttribute('aria-label', `Police : niveau ${lv} sur 5`); hud.querySelector('b').style.width = `${round(heat)}%`; }
  let siren = 0;
  function update(dt) {
    T += dt; if (city.room || busy) { if (heat > 0 && city.room) heat = max(0, heat - dt * 1.5); if (city.room) held = 0; hud.hidden = true; cuffs.hidden = true; if (!heat) told = ''; return; } if (wild()) { if (units.length || heat) forget(); return; }
    // how many come, and the lonely patrol of quiet times
    const lv = stars(heat), helped = lv ? [...theirs.values()].reduce((s, G) => s + [...G.U.values()].filter(q => q.chase && hypot(q.x - me.x, q.z - me.z) < 120).length, 0) : 0, want = lv ? max(1, [0, 1, 1, 2, 3, 3][lv] - helped) : lead() ? 1 : 0; if (units.length > want && !lv) { const u = units.find(u => hypot(u.x - me.x, u.z - me.z) > 110); if (u) drop(u); } if (units.filter(u => !u.dead && (!lv || hypot(u.x - me.x, u.z - me.z) < 190)).length < want && (gone -= dt) < 0 && (!lv || T - seen < 18)) { if (!spawn(lv ? 75 : 90, lv ? 170 : 230, !!lv)) gone = 3; else gone = lv ? 2.5 : 6; } if (lv && gone > 2.5) gone = 0;
    { for (const u of [...units]) { const d = hypot(u.x - me.x, u.z - me.z); if (heat > 0 && d < 60 && clear(u.x, u.z, me.x, me.z)) spot(); roll(u, dt); } }
    if (heat > 0) { away = T - seen; if (away > 20) heat -= dt * (away > 30 ? 5 : 2); if (heat <= 0) { heat = 0; tip('Tu les as semés.', 3500); snd.play('good', .6); for (const u of units) { u.plan = 0; for (const n of u.crew) if (fight.L.includes(n) && !n.dead) fight.free(n); u.crew = u.crew.filter(n => n.dead); } } }
    held = max(0, held - dt * .75); cuffs.hidden = held < .12; if (!cuffs.hidden) cuffs.querySelector('b').style.width = `${round(min(1, held / 1.6) * 100)}%`; if (held > 1.6 && !fight.ko) bust();
    // seldom, a patrol that passes close stops you
    calm -= dt; if (!heat && !check && calm < 0 && !me.ride && !document.querySelector('dialog[open]')) { const u = units.find(u => hypot(u.x - me.x, u.z - me.z) < 20 && clear(u.x, u.z, me.x, me.z)); if (u) { const p = (city.play.mode === 'gun' ? .30 : bagOf() > 3 ? .05 : .012) * dt; if (random() < p) control(u); } }
    // siren of the closest car on the way
    const u = units.filter(u => u.chase && !u.crew.length).sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0]; if (u && (siren -= dt) < 0) { siren = .62; const d = hypot(u.x - me.x, u.z - me.z), v = .16 / (1 + d / 28); if (snd.c?.state === 'running' && v > .008) { snd.tone(660, .30, v, 'triangle', 980); snd.tone(980, .30, v, 'triangle', 660, 0, .31); } }
    if (!bub.hidden) { const n = units.flatMap(u => u.crew).find(n => fight.L.includes(n) && n.st === 'cop'); if (T > bub.till || !n) bub.hidden = true; else { stop.set(n.x, n.y + 2.35, n.z).project(city.cam); bub.style.visibility = stop.z < 1 ? '' : 'hidden'; bub.style.transform = `translate(-50%,-100%) translate(${((stop.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - stop.y) / 2 * innerHeight).toFixed(1)}px)`; } } paintHud();
  }
  city.hooks.push(dt => { dt = min(dt, .06); for (const h of halos) h.intensity = 0; update(dt); others(dt); share(); });
  city.fleet?.near.push(() => heat > 0 && !busy && units.some(u => u.crew.some(n => n.st === 'cop' && fight.L.includes(n) && hypot(n.x - me.x, n.z - me.z) < 9)) ? ['Se rendre (amende à moitié prix)', () => bust(true)] : null);
  // one car and one officer, for boite.js to draw before they are needed
  const models = () => { const { o } = make(true); o.removeFromParent(); const b = body(); b.removeFromParent(); return [o, b]; };
  city.police = { models, crime, walk, pose, forget, bust, desk, control, spawn, units, theirs, targets, wound, get all() { return [...units, ...[...theirs.values()].flatMap(G => [...G.U.values()])]; }, get heat() { return heat; }, get watched() { const sees = (o, r) => !o.dead && hypot(o.x - me.x, o.z - me.z) < r && clear(o.x, o.z, me.x, me.z); return heat > 0 && units.some(u => sees(u, 60) || u.crew.some(n => sees(n, 45))); },      // right now, by an officer: being wanted is not enough
    set heat(v) { heat = v; }, get level() { return stars(heat); }, get held() { return held; }, get busy() { return busy; } };
}
