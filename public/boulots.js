// Driving people around and missions on this player's screen: what Mo and Mickey ask for. What it pays is decided in travail.js, by the server.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { clamp } from './kit.js';
import { panel } from './inside.js';
import { makeHero } from './hero.js';
import { keep } from './reprise.js';
import { JOBS, MISSIONS, REST, done, openTo, payOf } from './travail.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, random, floor, round, ceil } = Math, el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, usd = n => `${n.toLocaleString('fr')} $`, clock = s => `${floor(max(0, s) / 60)}:${String(floor(max(0, s) % 60)).padStart(2, '0')}`, pickOf = a => a[floor(random() * a.length)];

export function start(city, online, world) {
  const { me, drive, scene, tip, snd } = city, F = city.fleet, fight = city.play.fight, inv = () => online.me?.inv ?? {}, here = p => hypot(p.x - me.x, p.z - me.z), put = q => ({ x: q.p[0], z: q.p[1], n: q.n });
  let R = null, uber = null, T = 0; const ask = async m => await online.call({ t: 'job', ...m }) ?? { ok: false, why: 'net' }, WHY = { far: 'Rapproche-toi de la porte', closed: 'Pas encore pour toi', rest: 'Reviens un peu plus tard', abn: 'Il te faut un ABN : téléphone, « Ma vie », « Mes papiers »', none: 'Ça n’a pas été compté', net: 'Pas de connexion, réessaie' };
  /* ---------- what shows where to go ---------- */
  const shade = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color('#ffb52e') } }, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;uniform vec3 c;void main(){gl_FragColor=vec4(c*1.5,pow(1.-h,2.2)*.62);}' }), beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 7, 32, 1, true).translate(0, 3.5, 0), shade); beam.visible = false; beam.renderOrder = 4; scene.add(beam);
  const strip = el('div', { id: 'job', hidden: true }, el('b'), el('span'), el('time'), el('button', { onclick: () => stop('Tu laisses tomber.') }, 'Arrêter')); document.body.append(strip);
  let goal = null; const aim = (p, r = 2.4) => { goal = p && { ...p, r }; beam.visible = !!p; if (!p) return; beam.position.set(p.x, city.height(p.x, p.z, me.y + 1), p.z); if (here(p) > 45) city.go({ x: p.x, z: p.z, n: p.n }); };
  // a spot on the pavement in front of some shop, that far from here
  function spot(a, b, from = me, road = false) { const L = city.places.filter(q => { const d = q.shop ? hypot(q.x - from.x, q.z - from.z) : 0; return d > a && d < b && !city.solidAt(q.x, q.z) && !city.wet(q.x, q.z) && (!road || city.nearest(q.x, q.z, 13, w => w.cnet && w.c !== 'service' && w.t !== 'd')); }); for (let k = 0; k < 40 && L.length; k++) { const q = pickOf(L), p = city.plan(from.x, from.z, q.x, q.z); if (p?.length) { let len = 0; for (let i = 1; i < p.length; i++) len += hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z); return { x: q.x, z: q.z, n: q.n, len }; } } return null; }
  const say = (b, s = '') => { strip.children[0].textContent = b; strip.children[1].textContent = s; };
  function begin(o) { R = o; strip.hidden = false; strip.children[2].textContent = ''; document.body.classList.add('working'); }
  function stop(why) { if (!R) return; for (const m of R.things ?? []) m.removeFromParent(); R.off?.(); if (R.server !== false) online.call({ t: 'job', do: 'drop', k: R.k }); R = null; keep.clear(); aim(null); strip.hidden = true; document.body.classList.remove('working'); if (city.route.path && !city.route.roam) document.getElementById('stop')?.click(); if (why) tip(why, 3500); }
  async function paid(q, word) { const o = R, r = await ask({ do: 'end', k: o.k, q }); if (R === o) { o.server = false; stop(); } if (!r.ok) return tip(WHY[r.why] ?? WHY.none, 3500); snd.play('good', 1); tip(`${word} +${usd(r.n)}${MISSIONS[o.k] ? ' en cash. Mets-le vite à l’abri.' : r.noir ? ' en cash. Papiers pas en règle : 40 % de moins.' : ' sur ton compte.'}${city.carriere?.word(r.carr) ?? ''}`, 5500); return r; }

  /* ---------- driving people around: on when you like, off when you like ---------- */
  function setUber(on) { if (!on) { uber?.body?.removeFromParent(); if (R?.k === 'uber') stop(); uber = null; document.body.classList.remove('taxi'); return tip('Tu n’es plus en ligne sur Uber.', 2500); } if (R) return tip('Finis d’abord ce que tu fais.', 2500); if (city.pistes && !city.pistes.open('uber')) return tip('Personne ne t’a encore parlé de ce boulot. Regarde les affiches sur les murs.', 4500); if (city.vie?.state && !city.vie.holds('abn')) { tip('Uber demande un ABN. Tout se fait ici, sur ton téléphone.', 5000); return setTimeout(() => { if (!city.tel?.open) city.tel?.toggle('papiers'); else city.tel.show('papiers'); }, 50); } uber = { wait: 1 }; tip(me.car ? 'Tu es en ligne. Une course arrive.' : 'Tu es en ligne. Monte dans une de tes voitures pour recevoir des courses.', 4000); }
  function ride() {
    for (let k = 0; k < 24; k++) { const a = random() * 6.283, l = 70 + random() * 170, q = city.nearest(me.x + sin(a) * l, me.z + cos(a) * l, 60, w => w.cnet && w.c !== 'service' && w.t !== 'd'); if (!q || hypot(q.x - me.x, q.z - me.z) < 45) continue; const p = city.plan(me.x, me.z, q.x, q.z, true); if (!p) continue; const w = (q.w.w ?? 7) / 2 + 1; for (const e of [1, -1]) { const x = q.x + cos(q.ang + PI / 2) * w * e, z = q.z + sin(q.ang + PI / 2) * w * e; if (city.solidAt(x, z) || city.wet(x, z)) continue; const fem = random() < .5, b = makeHero({ jacket: pickOf(['#7a3b4b', '#2f5d73', '#c9c2b4', '#3c4a3a', '#b5762f']), jean: pickOf(['#2b3442', '#51473c', '#1c1e22']), hair: pickOf(['#20160f', '#5b3a22', '#b08a55']), skin: pickOf(['#e0b08c', '#c98f6c', '#8a5a3c']), fem, long: fem, bag: random() < .4 }); b.position.set(x, city.height(x, z, me.y + 1) + .02, z); scene.add(b); return { x, z, n: pickOf(['Olivia', 'Jack', 'Chloe', 'Liam', 'Priya', 'Noah', 'Emma', 'Tom']), body: b }; } } return null;
  }
  function client() {
    const c = ride(); if (!c) { uber.wait = 5; return; } uber.body = c.body; begin({ k: 'uber', server: false, c, bumps: 0, near: () => null, off() { c.body.removeFromParent(); c.body.free?.(); if (uber) { uber.body = null; uber.wait = 6 + random() * 6; } },
      async tick(dt) {
        const o = R; if (!me.car) { o.out = (o.out ?? 0) + dt; if (o.out > 25) stop('Course annulée : tu as quitté ta voiture.'); return; } o.out = 0; const v = abs(drive.v); if (o.on && (o.pv ?? 0) - v > 6) o.bumps++; o.pv = v;
        if (!o.on) { const f = atan2(me.x - c.x, me.z - c.z); c.body.rotation.y = f; c.body.pose(dt, 0, 0, 0, T); if (here(c) < 45) { c.body.J[-1].sh.rotation.set(-2.7, 0, -.25 + .25 * sin(T * 7)); c.body.J[-1].el.rotation.set(-.35, 0, 0); } if (here(c) < 8 && v < 1.6 && !o.busy) { o.busy = true; const q = spot(300, 1100, me, true), r = q && await ask({ do: 'start', k: 'uber' }); if (R !== o) return; if (!r?.ok) return stop('La course a été annulée.'); o.on = true; o.server = true; o.busy = false; o.to = q; c.body.visible = false; snd.play('door', .7); say(`${c.n} est à bord`, `Vers ${q.n}`); aim(q, 4); } }
        else if (here(o.to) < 15 && v < 1.6 && !o.busy) { o.busy = true; snd.play('door', .7); const q = clamp(1 - o.bumps * .34, 0, 1), s = 5 - o.bumps; await paid(q, `${c.n} te met ${'★'.repeat(clamp(s, 1, 5))}.`); }
      } }); say('Uber', `${c.n} t’attend à ${round(here(c) / 10) * 10} m`); aim(c, 3); snd.play('good', .6);
  }

  /* ---------- missions ---------- */
  const G = { mickey: () => put(world.places.find(p => p.k === 'mickey')), ezymart: () => put(world.places.filter(p => p.k === 'ezymart').sort((a, b) => here(put(a)) - here(put(b)))[0]) }, NAME = { mickey: 'Mickey', ezymart: 'Mo' };
  // enemies wait there until you come close; they are taken from the crowd, like everybody one fights with
  function gang(p, n) { const L = []; for (let i = 0; i < n; i++) { const free = city.peds.a.filter(o => !o.busy), q = free.find(o => o.x == null || here(o) > 40) ?? free[0]; if (!q) continue; const a = i / n * 6.28; let x = p.x + sin(a) * 1.4, z = p.z + cos(a) * 1.4; if (city.solidAt(x, z)) { x = p.x; z = p.z; } Object.assign(q, { x, z, a: random() * 6 }); const e = fight.engage(q, true, true); e.hp = e.max = 75 + random() * 25; e.shot = e.robbed = true; L.push(e); } return L; }
  const STEPS = {
    paquet: b => { const q = spot(180, 420); return q && [{ p: q, t: 'Va chercher l’enveloppe', act: 'Ramasser l’enveloppe' }, { p: b, t: 'Rapporte-la à Mickey, sans traîner', act: 'Donner l’enveloppe', left: 240 }]; },
    ardoise: b => { const q = spot(120, 330); return q && [{ p: q, t: 'Trouve le mauvais payeur', foes: 1 }, { t: 'Fais-lui les poches', loot: true }, { p: b, t: 'Rapporte l’argent à Mickey', act: 'Donner l’argent' }]; },
    tournee: b => { const L = [spot(150, 450), spot(200, 600), spot(150, 500)]; return L.every(Boolean) && [...L.map((p, i) => ({ p, t: `Dépose la cartouche ${i + 1} sur 3`, act: 'Déposer la cartouche', left: i ? 0 : 420 })), { p: b, t: 'Retourne voir Mickey', act: 'Dire que c’est fait' }]; },
    stock: b => [{ p: put(world.places.find(p => p.k === 'depot')), t: 'Va prendre le carton au Dépôt', act: 'Prendre le carton' }, { p: b, t: 'Rapporte-le à l’EzyMart', act: 'Poser le carton' }],
    gars: b => { const q = spot(45, 170, b) ?? spot(45, 260, b); return q && [{ p: q, t: 'Trouve les trois types', foes: 3 }, { p: b, t: 'Va dire à Mo que c’est réglé', act: 'Dire que c’est réglé' }]; },
    coup: b => { const q = spot(260, 700); return q && [{ p: q, t: 'Trouve la mallette', foes: 3 }, { t: 'Prends la mallette', loot: true }, { t: 'Sème la police', heat: 58 }, { p: b, t: 'Rapporte la mallette à Mo', act: 'Donner la mallette' }]; },
  };
  async function mission(k) {
    if (R) return tip('Finis d’abord ce que tu fais.', 2500); const M = MISSIONS[k], b = G[M.who](), S = STEPS[k](b); if (!S) return tip('Rien pour l’instant. Reviens dans une minute.', 3000); const r = await ask({ do: 'start', k }); if (!r.ok) return tip(WHY[r.why], 3500); if (uber) setUber(false); snd.play('good', .7); play(k, S);
  }
  // from: where a mission cut short by a reload goes on
  function play(k, S, from) {
    const M = MISSIONS[k];
    begin({ k, S, i: (from?.i ?? 0) - 1, near() { const s = R.S[R.i]; if (!s) return null; if (s.act && here(s.p) < (me.car ? 7 : 3.2)) return [s.act, () => { if (me.car && abs(drive.v) > 3) return; if (!me.car) fight.bend = .8; snd.play('chip', .5); next(); }]; if (s.loot) { const n = R.foes?.find(n => n.st === 'down' && hypot(n.x - me.x, n.z - me.z) < 2.1); return n && !me.car && ['Fouiller', () => { fight.bend = 1; n.robbed = true; snd.play('chip', .6); next(); }]; } return null; },
      tick(dt) { const s = R.S[R.i]; if (!s) return; if (R.left > 0 && (R.left -= dt) <= 0) return stop('Trop tard. La mission est ratée.'); if (s.foes) { if (!R.foes && here(s.p) < 26 && !me.car) { const L = gang(s.p, s.foes); if (!L.length) return; R.foes = L; aim(null); say(M.n, s.foes > 1 ? 'Mets-les à terre' : 'Mets-le à terre'); } else if (R.foes) { for (const n of R.foes) if (n.st === 'down') n.t = min(n.t, 5); const up = R.foes.filter(n => fight.L.includes(n) && n.st !== 'down'); for (const n of up) if (n.st === 'flee' && !n.run) { n.run = true; } if (R.foes.every(n => !fight.L.includes(n))) return stop('Ils se sont enfuis. La mission est ratée.'); if (!up.length || up.every(n => hypot(n.x - me.x, n.z - me.z) > 60)) { if (!R.foes.some(n => fight.L.includes(n) && n.st === 'down')) return stop('Il s’est enfui. La mission est ratée.'); next(); } } } if (s.loot) for (const n of R.foes) if (n.st === 'down') n.t = min(n.t, 5); if (s.heat && city.police && city.police.heat <= 0 && R.hot) next(); if (s.loot && !R.foes.some(n => fight.L.includes(n))) stop('Tu es parti trop loin. La mission est ratée.'); } });
    const next = () => { R.tries = 0; const s = R.S[++R.i]; if (!s) return paid(1, `${NAME[M.who]} te paie.`); say(M.n, s.t); if (s.left) R.left = s.left; if (s.heat && city.police) { city.police.crime('kill'); city.police.heat = s.heat; R.hot = true; } aim(s.p ?? null, 3); note(); }; next(); if (from?.left > 0) R.left = max(20, from.left); note();
  }
  // written down every other second and at each step: if the page closes, nothing is lost. A fight starts again from its beginning
  let noted = 0; const note = () => { if (!R?.S) return; noted = T; let i = R.i; if (R.S[i]?.loot) while (i > 0 && !R.S[i].foes) i--; keep.save({ who: online.who?.(), k: R.k, S: R.S, i, left: R.left ?? 0, heat: city.police?.heat ?? 0, life: fight.life, n: R.tries ?? 0, p: [me.x, me.y, me.z, me.car ? drive.h : me.face ?? 0] }); };
  addEventListener('pagehide', note); addEventListener('coupure', note);
  function resume() {
    const o = keep.take(online.who?.()); if (!o || R || !MISSIONS[o.k] || !Array.isArray(o.S) || !o.S[o.i] || o.n > 3) { if (!R) keep.clear(); return false; } const [x, y, z, h] = o.p; if (o.p.every(Number.isFinite) && !me.car && !city.solidAt(x, z)) { me.x = x; me.z = z; me.y = me.ty = y; me.face = h; me.yaw = h; me.vx = me.vz = 0; }
    if (o.life > 0) fight.life = max(35, o.life); play(o.k, o.S, o); R.tries = (o.n ?? 0) + 1; note(); if (!o.S[o.i].heat && o.heat > 0 && city.police) city.police.heat = o.heat; tip('La page s’est rechargée. Ta mission reprend là où tu en étais.', 6000); return true;
  }
  // Mickey's and Mo's list
  function board(who) {
    city.pistes?.got(who === 'mickey' ? 'mickey' : 'mo', false);
    const v = inv(), now = Date.now(); panel(`Bosser pour ${NAME[who]}`, 'Payé en cash. Si tu finis à l’hôpital ou au poste, c’est raté.', Object.entries(MISSIONS).filter(([, m]) => m.who === who).map(([k, m]) => { const open = openTo(v, k), w = REST - (now - (done(v)[k]?.at ?? 0)); return { n: m.n, s: !open ? `Fais d’abord « ${MISSIONS[m.after].n} »` : w > 0 ? `Déjà fait. Reviens dans ${ceil(w / 60e3)} min` : `${m.sub}.${done(v)[k]?.n ? '' : ' Prime de première fois.'}`, tag: open ? usd(payOf(v, k)) : 'Fermé', pic: done(v)[k]?.n ? '#2f7d4f' : open ? '#e8432e' : '#8b9095', ic: done(v)[k]?.n ? '✓' : m.n[0], act: () => { if (!open || w > 0) return false; setTimeout(() => mission(k)); return true; } }; }));
  }
  const nearest = k => world.places.filter(p => p.k === k).sort((a, b) => here(put(a)) - here(put(b)))[0], lead = (k, why) => { const q = nearest(k); city.go(put(q)); tip(`${why} : ${q.n}, à ${round(here(put(q)) / 10) * 10} m. Suis la ligne rouge.`, 4500); };
  // from the phone: everything one can do for money
  function menu() {
    const v = inv(), go = (k, w) => () => { setTimeout(() => lead(k, w)); return true; }, left = who => Object.keys(MISSIONS).filter(k => MISSIONS[k].who === who && openTo(v, k) && Date.now() - (done(v)[k]?.at ?? 0) > REST).length; panel('Gagner de l’argent', 'Les missions sont payées en cash, les boulots sur ton compte si tes papiers sont en règle.', [
      ...(R ? [{ n: 'Arrêter ce que tu fais', s: strip.children[1].textContent, tag: '', pic: '#8b9095', ic: '×', act: () => { stop('Tu laisses tomber.'); return true; } }] : []),
      { n: 'Petites annonces', s: 'Plonge, chantier, livraison, ferme', tag: '15 à 220 $', pic: '#2c7da0', ic: 'P', act: () => { setTimeout(() => city.vie?.ads()); return true; } },
      ...[['uber', { n: uber ? 'Arrêter Uber' : 'Chauffeur Uber', s: uber ? 'Tu es en ligne' : JOBS.uber.sub, tag: '20 à 75 $', pic: '#15181b', ic: 'U', act: () => { setUber(!uber); return true; } }],
      ['mickey', { n: 'Missions de Mickey', s: `${left('mickey')} à faire`, tag: 'jusqu’à 2 700 $', pic: '#1f6b46', ic: 'M', act: go('mickey', 'Mickey t’attend') }], ['mo', { n: 'Missions de Mo', s: `${left('ezymart')} à faire, demande à la caisse`, tag: 'jusqu’à 6 000 $', pic: '#b81d24', ic: 'M', act: go('ezymart', 'Mo t’attend') }]].filter(([k]) => city.pistes?.open(k) !== false).map(q => q[1])]);
  }

  F.near.unshift(() => { if (city.room || !R?.near) return null; return R.near() || null; });
  let tried = false;
  city.hooks.push(dt => { dt = min(dt, .06); T += dt; if (!tried && T > .8 && online.me?.who && city.police) { tried = true; if (!city.room) resume(); } if (city.room) return; if (R && (fight.ko || city.police?.busy)) return stop('C’est raté.'); if (city.race?.now && R) return stop('Tu laisses tomber pour la course.'); if (uber && !R && me.car && !city.race?.now && (uber.wait -= dt) < 0) client(); if (!R) return; R.tick?.(dt); if (!R) return; if (R.S && T - noted > 2) note(); strip.children[2].textContent = R.left !== undefined ? clock(R.left) : ''; strip.classList.toggle('late', R.left !== undefined && R.left < 20); if (goal) beam.scale.set(1 + .06 * sin(T * 3), 1, 1 + .06 * sin(T * 3)); if (goal && here(goal) < 45 && here(goal) > 30 && !city.route.path) city.go({ x: goal.x, z: goal.z, n: goal.n }); });
  return { gang, menu, board, setUber, mission, resume, note, stop, lead, get now() { return R; }, get goal() { return goal; }, get uber() { return uber; }, client };
}
