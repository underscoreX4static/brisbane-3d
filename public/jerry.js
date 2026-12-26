// Jerry, a mate with a jerrycan: call him when the tank is dry. He drives over, gets out, fills up your car, takes his money and leaves.
// Petrol costs what it costs at the pump (fuel.js), plus a fixed price for coming.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { character } from './who.js';
import { col, Geo, pbr } from './kit.js';
import { pay } from './inside.js';
import { spot, lead } from './friends.js';
import { build as wheelsOf } from './volant.js';
const { sin, cos, atan2, hypot, min, max, abs, round, ceil, floor, random, PI } = Math, wrap = a => atan2(sin(a), cos(a)), any = l => l[floor(random() * l.length)];
export const TRIP = 15, CAR = 'lx3c8', POUR = 4, SOON = 9, price = (litres, perLitre) => ceil(litres * perLitre) + TRIP;
const SAY = {
  yes: ['« Encore en rade ? Bouge pas, j’ai le jerrycan. »', '« Jerry à l’appareil. T’es à sec, c’est ça ? J’arrive. »', '« Panne sèche ? Mon plat préféré. Deux minutes. »'],
  here: ['Alors, on a oublié de regarder la jauge ?', 'Ambulance à essence, bonjour !', 'Ouvre-moi la trappe, je m’occupe du reste.'], pour: ['Et glou et glou et glou…', 'T’inquiète, je fume plus. Enfin, pas là.', 'Du 98, mon pote. Que du bon.'],
  bye: ['Le plein est fait. Fais gaffe à la jauge !', 'Allez, à la prochaine panne !', 'C’est bon, t’es reparti. File !'], poor: ['T’as pas de quoi payer ? Rappelle-moi quand t’as des sous.'], gone: '« T’es reparti sans moi ? Bon, je rentre. »',
};

function jerrycan() {
  const g = new Geo(), R = col('#b3201c'), D = col('#8c1613'), K = col('#17181a'), s = new THREE.Shape(); s.moveTo(-.10, -.22); s.lineTo(.10, -.22); s.quadraticCurveTo(.125, -.22, .125, -.195); s.lineTo(.125, .14); s.lineTo(.06, .22); s.lineTo(-.10, .22); s.quadraticCurveTo(-.125, .22, -.125, .195); s.lineTo(-.125, -.195); s.quadraticCurveTo(-.125, -.22, -.10, -.22);
  g.add(new THREE.ExtrudeGeometry(s, { depth: .11, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -.055).rotateY(-PI / 2), R); for (const e of [-1, 1]) for (const a of [-1, 1]) g.add(new THREE.BoxGeometry(.008, .36, .022).rotateX(a * .56).translate(e * .072, -.01, 0), D);
  for (const x of [-.036, 0, .036]) { g.add(new THREE.CylinderGeometry(.009, .009, .15, 10).rotateX(PI / 2).translate(x, .285, -.02), R); for (const z of [-.09, .05]) g.add(new THREE.CylinderGeometry(.009, .009, .06, 10).translate(x, .258, z), R); } g.add(new THREE.CylinderGeometry(.017, .024, .16, 14).rotateX(.72).translate(0, .25, .15), K); g.add(new THREE.CylinderGeometry(.030, .030, .03, 16).rotateX(.72).translate(0, .20, .105), K);
  const m = new THREE.Mesh(g.build(), pbr({ roughness: .42, metalness: .2 })); m.castShadow = true; m.position.y = -.285; const root = new THREE.Group(); root.add(m); return root;      // hangs by its handle
}

export function start(city, online) {
  const { flow, me, tip, scene, garage } = city, W = flow.w, F = city.fleet, M = new THREE.Matrix4(), V = new THREE.Vector3(), here = o => hypot(o.x - me.x, o.z - me.z);
  const seat = { m: { geometry: W.cars.m.geometry, instanceMatrix: {}, setMatrixAt(i, m) { M.copy(m); }, getMatrixAt(i, m) { m.copy(M); }, setColorAt() {} } };
  const o = { ...seat, i: 0, k: 'car', T: { L: 2.4, w: .97, q: [-1.3, 1.3], hi: 1.0, tail: [.7, .95, -2.35], head: [.7, .85, 2.35] }, x: null, v: 0, lane: 1, brave: 1.2, stun: 0, wait: 0, ox: 0, oz: 0, kx: 0, kz: 0, spin: 0, ks: 0, own, path: null };
  const roads = flow.roads.filter(w => w.t === 'r' && w.len > 30 && !/motorway|trunk/.test(w.c)), h = character({ peau: '#dba483', hair: '#c9a052', coupe: 5, barbe: 3, haut: 1, bas: 1, pieds: 1, jacket: '#ef6a1a', jean: '#2f3b4c', carrure: .75, poids: .55 }), can = jerrycan(); h.visible = false; scene.add(h); h.J[-1].el.add(can); can.position.set(0, -.33, .02);
  // state: off, come (on his way), out (walking to the tank), pour, back (walking to his car), leave
  let state = 'off', goal = null, key = null, slot = null, t = 0, still = 0, car = null, asked = false, way = [], sp = 0, a = 0, up = 0, dose = 0, paying = false, ox = 0; const p = { x: 0, y: 0, z: 0 }, say = (s, d) => city.rue?.say?.(p, s, d);

  /* ---------- which car, and where it is ---------- */
  const where = k => { if (me.car === k) return { x: city.drive.x, z: city.drive.z, h: city.drive.h }; const c = garage[k]; return c?.visible ? { x: c.position.x, z: c.position.z, h: c.rotation.y } : null; }, mine = () => me.car ?? city.nearCar(45), need = k => city.fuel.tank(k) - city.fuel.left(k);
  const left = () => { if (!goal || o.w !== goal.w) return 1e9; const d = (o.f > 0 ? goal.s : goal.w.len - goal.s) - o.s - 6.8; return d < -9 ? 1e9 : max(0, d); };
  o.halt = () => state === 'come' ? left() : state === 'off' || state === 'leave' ? 1e9 : 0;
  function put(near, lo, hi) { const l = roads.filter(w => { const d = hypot(w.mx - near.x, w.mz - near.z); return d > lo && d < hi; }), w = any(l); if (!w) return false; flow.take(o, null); Object.assign(o, { w, f: w.o || random() < .5 ? 1 : -1, s: w.len * .4, next: null, plan: null, path: null, a: null, x: null, v: 8, stun: 0, wait: 0, ox: 0, oz: 0, kx: 0, kz: 0, spin: 0, ks: 0, panic: 0 }); flow.step(o, 0); return o.x != null; }
  function errand(q) { const g = spot(flow, q); if (!g || !lead(flow, o, g)) return false; goal = g; slot = q; return true; }
  // puts him on his way to the spot, that many metres before it
  function close(far) { const L = o.path, n = L.findIndex(q => q.w === goal.w); let i = n < 0 ? 0 : n, d = far - (L[i].f > 0 ? goal.s : goal.w.len - goal.s) + 6.8; while (d > 0 && i > 0) d -= L[--i].w.len; flow.take(o, null); Object.assign(o, { w: L[i].w, f: L[i].f, s: max(0, min(L[i].w.len - 1, -d)), next: L[i + 1] ?? null, plan: null, a: null, x: null, v: 14, stun: 0, wait: 0, ox: 0, oz: 0, kx: 0, kz: 0, spin: 0, ks: 0 }); flow.step(o, 0); return o.x != null; }
  // from some street around, by the shortest way, then only the end of it is driven
  function come(q) { for (let i = 0; i < 16; i++) if (put(q, 70, 240 + i * 20) && errand(q) && close(75)) return true; const g = spot(flow, q); if (!g) return false; goal = g; slot = q; o.path = [{ w: g.w, f: 1 }]; return close(min(75, g.s)); }      // a dead end or the edge of the map: he is simply in that street

  function call() {
    if (state === 'come') return tip(`Jerry arrive, il est à ${round(here(o) / 10) * 10} m.`, 3500); if (state !== 'off' && state !== 'leave') return tip('Il est là, juste à côté.', 3000);
    const k = mine(); if (!k) return tip('« Elle est où, ta voiture ? Mets-toi à côté et rappelle-moi. »', 5000); if (garage[k]?.S.mute) return tip('« De l’essence dans un vélo ? Pédale, frérot. »', 4500); const n = need(k); if (n < 3) return tip('« T’es presque plein, arrête de me faire marcher. »', 4500);
    const q = where(k); let r = q && W.nearest(q.x, q.z, 60, w => flow.ok(w) && w.t === 'r' && w.c !== 'service' && !/motorway|trunk/.test(w.c)), ok = r && come(q);
    if (!ok) { off(); return tip('« J’ai pas de route pour venir jusqu’à toi. Mets-toi dans une rue et rappelle-moi. »', 5500); }
    key = k; state = 'come'; t = still = 0; h.visible = false; city.snd.play('tap'); tip(`${any(SAY.yes)} Environ ${price(n, city.fuel.price)} $, dont ${TRIP} $ de déplacement.`, 6500);
  }
  function off() { state = 'off'; goal = o.path = null; h.visible = false; if (o.x != null) flow.gone(o); if (car) car.visible = false; }
  function quit(s) { if (s) tip(s, 4500); state = 'leave'; t = 0; goal = o.path = null; o.next = o.plan = null; h.visible = false; }

  /* ---------- his car ---------- */
  function own(dt) {
    if (state === 'off') return; if (o.x == null) { if (state === 'come' && where(key) && put(where(key), 90, 260) && errand(where(key))) return; return state === 'come' || state === 'leave' ? off() : 0; }
    if (state !== 'come' && state !== 'leave') { o.v = 0; o.wait = 0; flow.step(o, dt); return; }
    if (state === 'come') o.panic = .5; flow.step(o, dt); if (o.x == null) return; if (state === 'leave') { t += dt; if (here(o) > 170 || t > 60) off(); return; }      // in a hurry: no red light stops him
    const q = where(key); if (!q) return quit(SAY.gone); const d = hypot(o.x - q.x, o.z - q.z), park = me.car === key && abs(city.drive.v) > 1.5;
    // I can drive on meanwhile: he follows, and the ten seconds run from the moment I stop
    if (park) { t = 0; o.held = 0; if ((still += dt) > 2 && hypot(q.x - slot.x, q.z - slot.z) > 25) { still = 0; errand(q); } return; }
    if (hypot(q.x - slot.x, q.z - slot.z) > 8) { t = 0; if (d > 90 ? !come(q) : !errand(q) && !come(q)) return quit('« Là je peux pas venir. Mets-toi dans une rue et rappelle-moi. »'); return; }
    t += dt; if (o.v < .35 && (left() < 1.2 || d < 13)) { if ((o.held = (o.held ?? 0) + dt) > .3) { o.held = 0; return arrive(q); } } else o.held = 0;
    if (t > SOON) { if (d > 26) { errand(q); close(9); } arrive(q); } else if (left() > 1e8 && o.path && !o.path.some(s => s.w === o.w)) errand(q);
  }
  W.cars.a.push(o);
  const seen = flow.others; flow.others = () => { const l = seen?.() ?? []; return h.visible ? [...l, { x: p.x, z: p.z, y: p.y, r: .5 }] : l; };      // cars stop for him
  // the side of my car where the tank is nearest to him, going round the corners of both cars
  const door = () => [o.x - sin(o.a) * 1.55 + cos(o.a) * .3, o.z + cos(o.a) * 1.55 + sin(o.a) * .3];
  function route(q) {
    const S = garage[key].S, [dx, dz] = door(), at = (s, f) => [q.x + cos(q.h) * s + sin(q.h) * f, q.z - sin(q.h) * s + cos(q.h) * f], w = S.hw + .52, end = (dx - q.x) * sin(q.h) + (dz - q.z) * cos(q.h) > 0 ? 1 : -1, ahead = (q.x - o.x) * cos(o.a) + (q.z - o.z) * sin(o.a) > 0 ? 1 : -1;
    const make = s => { const L = [[dx, dz], [dx + cos(o.a) * 3.0 * ahead, dz + sin(o.a) * 3.0 * ahead], at(s * (w + .25), end * (S.L / 2 + .3)), at(s * w, S.moto ? 0 : S.rear - S.R - .15)]; let l = 0; for (let i = 1; i < L.length; i++) l += hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) + (city.solidAt(...L[i]) ? 20 : 0); return { L, l }; };
    const A = make(1), B = make(-1), r = A.l < B.l + 5 ? A : B;      // rather the side of the kerb: traffic keeps left
     r.L.aim = q; return r.L;
  }
  function arrive(q) { state = 'out'; slot = q; way = route(q); [p.x, p.z] = way.shift(); p.y = city.height(p.x, p.z, o.y + 1); a = o.a; sp = 0; up = 0; h.visible = true; flow.honk(o, .4); city.snd.play('door', .7); say(any(SAY.here), 3.6); }
  function walk(dt) {      // true once there
    const q = way[0]; if (!q) { sp = max(0, sp - dt * 6); return sp < .1; } const d = hypot(q[0] - p.x, q[1] - p.z), n = way.length > 1 ? .45 : .06; if (d < n) { way.shift(); return false; } const f = atan2(q[0] - p.x, q[1] - p.z); sp += ((way.length > 1 || d > .7 ? d > 5 ? 3.4 : 2.2 : .8) - sp) * min(1, dt * 5); const k = min(d, sp * dt); p.x += sin(f) * k; p.z += cos(f) * k; a += wrap(f - a) * min(1, dt * 8); return false;
  }
  function finish() { if (dose > 0) { city.fuel.add(key, dose); dose = 0; } city.fuel.save(); }
  async function deal() {
    const n = need(key), cost = price(n, city.fuel.price); paying = true; const ok = await pay(cost, 'Jerry, plein livré'); paying = false; if (state !== 'pour') return ok && city.fuel.add(key, n);
    if (!ok) { say(SAY.poor[0], 4); return back(); } dose = n; t = 0; say(any(SAY.pour), 3.4);
  }
  function back() { const L = route(slot).slice(0, 3).reverse(); way = L; state = 'back'; }
  function act(dt, T) {
    if (state === 'off' || state === 'come' || state === 'leave') return; const q = where(key), gone = q ? hypot(q.x - slot.x, q.z - slot.z) : 1e9, moved = gone > 22 || gone > 2.2 && me.car === key && abs(city.drive.v) > 4;
    if (!moved && gone > .8 && state === 'out') { slot = q; way = route(q).slice(way.length > 2 ? 2 : 3); }      // the car was nudged a little: he goes round to it
    else if (!moved && gone > .3 && state === 'pour') slot = q;
    if (state === 'out') { if (moved) { back(); tip('Reste garé, Jerry ne court pas après les voitures.', 4000); state = 'back'; way = [door()]; } else if (walk(dt)) { state = 'pour'; t = 0; deal(); } }
    else if (state === 'pour') { const f = atan2(slot.x - p.x, slot.z - p.z), S = garage[key].S, side = Math.sign((p.x - slot.x) * cos(slot.h) - (p.z - slot.z) * sin(slot.h)) || 1; a += wrap((S.moto ? f : slot.h - side * PI / 2) - a) * min(1, dt * 6); if (dose > 0) { t += dt; const n = min(dose, dt * city.fuel.tank(key) / POUR); city.fuel.add(key, n); dose -= n; if (floor(t * 2.4) !== floor((t - dt) * 2.4)) city.snd.tone?.(170 + 60 * random(), .10, .05, 'sine', 95); if (moved || dose <= .001) { finish(); city.snd.play('good', .6); say(any(SAY.bye), 3.6); tip('Jerry t’a fait le plein. Bonne route !', 3500); moved ? (state = 'back', way = [door()]) : back(); } } else if (!paying && (t += dt) > 6) back(); }
    else if (state === 'back' && walk(dt)) { city.snd.play('door', .7); quit(); return; }
    p.y = city.height(p.x, p.z, p.y + .8); h.position.set(p.x, p.y, p.z); h.rotation.y = a; h.pose(dt, sp, 0, 0, T); up += ((state === 'pour' && dose > 0 ? 1 : 0) - up) * min(1, dt * 3.5); const J = h.J;
    // one arm straight with the weight of the can; both hands on it when he pours
    J[-1].sh.rotation.set(-.82 * up + (1 - up) * .04 * sin(T * 3), 0, -.10 * (1 - up) + .12 * up); J[-1].el.rotation.set(-.10 - .50 * up, 0, 0); if (up > .02) { J[1].sh.rotation.set(mixTo(J[1].sh.rotation.x, -.86, up), 0, mixTo(J[1].sh.rotation.z, -.26, up)); J[1].el.rotation.set(mixTo(J[1].el.rotation.x, -.62, up), 0, mixTo(J[1].el.rotation.z, -.30, up)); } can.rotation.set(3.45 * up + .06, 0, 0);
  }
  const mixTo = (a, b, k) => a + (b - a) * k;
  function draw(dt) {
    const d = o.x == null ? 1e9 : here(o); if (state !== 'off' && !car && !asked) { asked = true; wheelsOf(CAR, F.copy).then(c => { car = c.shell ? c : F.copy(c); }).catch(() => setTimeout(() => { asked = false; }, 8000)); } if (!car) return; car.visible = d < 420; if (!car.visible) return;
    M.decompose(car.position, car.quaternion, V); const st = max(-.5, min(.5, wrap(o.a - ox) / max(dt, .001) * 2.7 / max(3, o.v))); ox = o.a; car.st = (car.st ?? 0) + (st - (car.st ?? 0)) * min(1, dt * 6); car.rims.forEach((w, i) => { w.rotation.y = i < 2 ? car.st : 0; w.children[0].rotation.x += o.v * dt / car.S.R; });
  }

  /* ---------- in the phone, and a button when the tank is dry ---------- */
  const was = city.tel.w.crew; city.tel.w.crew = () => [...(was?.() ?? []), { k: 'jerry', name: 'Jerry', what: state === 'come' ? `Il arrive avec son jerrycan, à ${round(here(o))} m` : state === 'off' || state === 'leave' ? `En panne d’essence ? Il vient te faire le plein (${city.fuel.price} $ le litre, plus ${TRIP} $ de déplacement)` : 'Il est à côté de ta voiture', call }];
  F.near.push(() => state === 'off' && me.car && !garage[me.car]?.S.mute && city.fuel.left(me.car) <= .01 && abs(city.drive.v) < 2 && !city.fuel.pumps.some(q => hypot(q.x - me.x, q.z - me.z) < 14) ? ['Appeler Jerry', call, 'urgent'] : null);
  city.hooks.push((dt, T) => { if (city.room) { h.visible = false; return; } draw(dt); if (state !== 'off' && state !== 'come' && state !== 'leave') h.visible = true; act(dt, T ?? 0); });
  city.jerry = { o, p, body: h, call, reset: off, get state() { return state; }, get car() { return car; } };
}
