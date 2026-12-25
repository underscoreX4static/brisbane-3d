// The shared world, seen from the player's side: other players, hideouts, places a friend opens for you, loot.
// main.js calls start(city) once the city is built. Without a server the game simply stays solo.
import { leanOf } from './moto.js';
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, clamp, Geo, pbr } from './kit.js';
import { character as makeHero } from './who.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, round } = Math;
const JACKETS = ['#2b3440', '#b3261e', '#1f5fa8', '#2f7d4f', '#e3a81c', '#7a3f8f', '#e9e4d8', '#d9578a'], GOLD = '#d4a017', KEY = 'brisbane.token', LATE = 160;
const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const turn = (a, b, t) => a + atan2(sin(b - a), cos(b - a)) * t;
const keep = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* private browsing: the character lasts for this visit */ } } };

export async function start(city) {
  const ok = await fetch('/api/health').then(r => r.ok && r.json()).catch(() => null); if (!ok?.online) return;
  const world = await (await fetch('world.json')).json(), { me, scene, cam, tip } = city, V = new THREE.Vector3();
  document.head.append(el('link', { rel: 'stylesheet', href: 'online.css' }));

  /* ---------- connection ---------- */
  const UBER = 'm4', SHOP = [-747, 1082], players = new Map(), heard = new Map(), taken = new Map(); let ws, id = null, mine = null, token = keep.get(), draft = null, wait = 1000, retry, stopped = false, code = null, first = true, lostAt = -1e9, alive = 0;
  const online = city.online = { players, get id() { return id; }, get me() { return mine; }, on: (k, f) => { (heard.get(k) ?? heard.set(k, []).get(k)).push(f); }, send: (k, d) => say({ t: 'x', k, d }) };
  const say = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  { const h = new URLSearchParams(location.hash.slice(1)); if (h.has('invite')) code = h.get('invite'); if (h.has('perso')) { token = h.get('perso'); keep.set(token); } if (h.has('invite') || h.has('perso')) history.replaceState(null, '', location.pathname + location.search); }
  function connect() {
    clearTimeout(retry); stopped = false; const old = ws, s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/live`); if (old?.readyState < 2) old.close();
    s.onopen = () => say({ t: 'join', token: token ?? undefined, code, ...draft }); s.onmessage = e => { alive = performance.now(); if (e.data !== 'pong' && s === ws) hear(JSON.parse(e.data)); };
    s.onclose = e => { if (s !== ws) return; const was = id; id = null; for (const k of [...players.keys()]) drop(k); badge(); if (e.code === 4001) { stopped = true; tip('Ton perso joue sur un autre appareil. Touche « Potes » pour le reprendre ici.'); } if (stopped || !(token || draft)) return; if (was) { lostAt = performance.now(); setTimeout(() => { if (!id && !stopped) tip('Connexion perdue, je réessaie'); }, 6000); } retry = setTimeout(connect, wait); wait = min(20000, wait * 1.7); };
  }
  setInterval(() => { if (ws?.readyState !== 1) return; const at = performance.now(), s = ws; s.send('ping'); setTimeout(() => { if (s === ws && alive < at && s.readyState === 1 && !document.hidden) { s.onclose({ code: 1006 }); s.close(); } }, 8000); }, 25000);      // a phone that changes network can keep a dead connection open
  addEventListener('visibilitychange', () => { if (!document.hidden && !stopped && (token || draft) && ws?.readyState > 1) { wait = 1000; connect(); } });
  const VERSION = document.querySelector('base')?.dataset.version, fresh = el('button', { id: 'fresh', hidden: true, onclick: () => location.reload() }, 'Nouvelle version, toucher pour recharger'); document.body.append(fresh);
  let calls = 0; const waiting = new Map(); online.call = m => new Promise(ok => { if (!id || ws?.readyState !== 1) return ok(null); const r = ++calls; waiting.set(r, ok); say({ ...m, r }); setTimeout(() => { if (waiting.delete(r)) ok(null); }, 8000); });      // a question to the server and its answer, null when it does not come
  const HEAR = {
    cash(m) { if (mine) mine.inv.jetons = m.m; waiting.get(m.r)?.(m); waiting.delete(m.r); changed(); },
    welcome(m) {
      if (VERSION && m.v && m.v !== VERSION) fresh.hidden = false; const back = !first && performance.now() - lostAt < 15000;
      id = m.id; wait = 1000; const born = !!m.token; if (m.token) { token = m.token; keep.set(token); } const draft0 = draft?.who; draft = null; for (const p of m.players) join(p); taken.clear(); for (const [k, ms] of m.taken) taken.set(k, performance.now() + ms); sent = null;
      if (first && m.pos && !me.car) { if (!city.solidAt(m.pos[0], m.pos[2])) teleport(m.pos[0], m.pos[1], m.pos[2], m.pos[3]); } first = false; badge(); if (crew.open && crew.querySelector('.perso')) crew.close(); if (born && draft0) setTimeout(() => begin(draft0), 600); else if (!back) tip(players.size ? `Tu es en ligne avec ${[...players.values()].map(p => p.name).join(', ')}` : 'Tu es en ligne. Invite un pote avec le bouton « Potes ».');
    },
    no(m) { stopped = true; ws.close(); if (m.why === 'token') { token = null; keep.set(null); } draft = null; form(); err.textContent = { token: 'Ce perso n’existe plus. Crée-en un nouveau.', name: 'Choisis un pseudo.', taken: 'Ce perso vient d’être pris. Choisis-en un autre.', code: 'Il faut le lien d’invitation pour entrer.', full: 'La ville est pleine pour l’instant.' }[m.why] ?? 'Impossible d’entrer.'; if (!crew.open) openCrew(); },
    me(m) { const old = mine; mine = m; dress(); sortCars(); if (!m.who && !chosen && !full()) { chosen = true; form(); openCrew(); } if (crew.open && !crew.querySelector('form')) home(); if (old && m.ibis.length === world.ibis.length && old.ibis.length < m.ibis.length) tip('Tous les ibis trouvés. La veste dorée est à toi, dans « Mon perso ».', 9000); },
    in(m) { const fresh = !players.has(m.o.id); join(m.o); if (fresh) tip(`${m.o.name} arrive en ville`); badge(); setTimeout(() => tellCars(), 400); }, out(m) { const p = players.get(m.i); if (p) tip(`${p.name} est parti`); drop(m.i); badge(); },
    s(m) { const p = players.get(m.i); if (p) heardAt(p, m.p); }, x(m) { const p = players.get(m.i); if (p) for (const f of heard.get(m.k) ?? []) try { f(m.d, p); } catch (e) { console.info('message ignoré', m.k, e); } },
    open(m) { tip(`${m.by} t’a ouvert ${m.name}. Tu peux y revenir quand tu veux.`, 8000); }, opened(m) { tip(`Tu as fait entrer ${m.to} : ${m.name}`, 6000); },
    taken(m) { taken.set(m.id, performance.now() + m.ms); }, got(m) { tip(m.k === 'ibis' ? `Ibis doré, ${m.n} sur ${m.of}` : `+${m.n} $`, 3000); },
  };
  const changed = () => { for (const f of heard.get('change') ?? []) f(); }, hear = m => { HEAR[m.t]?.(m); if (['welcome', 'me', 'in', 'out'].includes(m.t)) changed(); };

  /* ---------- the others ---------- */
  const tags = el('div', { id: 'tags' }); document.getElementById('labels').after(tags); const tag = c => { const s = el('span', { className: c, hidden: true }); tags.append(s); return s; };
  function join(o) {
    let p = players.get(o.id); if (p) { scene.remove(p.body); p.body.removeFromParent(); } else { p = { id: o.id, q: [], tag: tag(''), cars: {}, sp: 0 }; players.set(o.id, p); }
    Object.assign(p, { name: o.name, role: o.role, who: o.who, look: o.look, body: makeHero({ ...o.look, who: o.who }) }); p.body.visible = false; scene.add(p.body); if (o.p && !p.q.length) heardAt(p, o.p);
  }
  function heardAt(p, s) { const now = performance.now(), l = p.q.at(-1); if (l && (now - l.at > 1000 || hypot(s[0] - l.s[0], s[2] - l.s[2]) > 40)) p.q = hypot(s[0] - l.s[0], s[2] - l.s[2]) > 40 ? [] : [{ at: now - 100, s: l.s }]; p.q.push({ at: now, s }); if (p.q.length > 12) p.q.shift(); }
  function drop(k) { const p = players.get(k); if (!p) return; p.body.removeFromParent(); for (const c in p.cars) scene.remove(p.cars[c]); p.lime?.removeFromParent(); p.tag.remove(); players.delete(k); }
  function carOf(p, k) {                             // same model as in the garage, sharing its geometry
    if (p.cars[k]) return p.cars[k]; const model = k === 'uber' ? UBER : k, src = city.garage[model]; if (!src) { if (F.all[model]) F.load(model).catch(() => 0); return null; } const c = p.cars[k] = F.copy(src); c.visible = true; return c;
  }
  function show(p, dt, T) {
    const now = performance.now() - LATE, q = p.q; if (!q.length) return; while (q.length > 2 && q[1].at <= now) q.shift(); const a = q[0], b = q[1] ?? a, t = b === a ? 1 : clamp((now - a.at) / (b.at - a.at || 1), 0, 1), L = i => a.s[i] + (b.s[i] - a.s[i]) * t;
    const ox = p.x, oz = p.z; p.x = L(0); p.y = L(1); p.z = L(2); p.h = turn(a.s[3], b.s[3], t); p.v = L(4); p.car = b.s[5]; const jy = max(0, L(6)), st = L(7), v = ox === undefined ? 0 : hypot(p.x - ox, p.z - oz) / (dt || 1); p.sp += (min(v, 60) - p.sp) * min(1, dt * 10);
    const lime = p.car === 'lime', c = p.car && !lime ? carOf(p, p.car) : null; if (c) c.visible = true;
    if (c) {
      const f = 1.2, up = atan2(city.height(p.x + sin(p.h) * f, p.z + cos(p.h) * f, p.y) - city.height(p.x - sin(p.h) * f, p.z - cos(p.h) * f, p.y), 2 * f); c.position.set(p.x, p.y, p.z); p.lean = (p.lean || 0) + ((c.S.moto && Math.abs(p.v) > .6 ? leanOf(c.S, Math.abs(p.v), st) : 0) - (p.lean || 0)) * min(1, dt * 7); c.rotation.set(-up, p.h, p.lean, 'YXZ'); c.rims.forEach((w, i) => { w.rotation.y = i < 2 ? -st : 0; w.children[0].rotation.x += p.v * dt / c.S.R; });
      const seat = !!c.S.cock; p.body.visible = seat || !!c.S.moto; if (c.S.moto) { if (p.body.parent !== c.shell) c.shell.add(p.body); p.body.scale.setScalar(1); p.body.position.set(...c.S.seat); p.body.rotation.y = 0; p.body.ride(st, Math.abs(p.v) < 1.2 ? 1 : 0); } else if (seat) { if (p.body.parent !== c.shell) c.shell.add(p.body); p.body.scale.setScalar(.92); p.body.position.set(...c.S.seat || [-.36, -.45, -.52]); p.body.rotation.y = 0; p.body.pose(dt, 0, null, -st); }
    } else { if (p.body.parent !== scene) scene.add(p.body); p.body.visible = true; p.body.scale.setScalar(1); p.body.position.set(p.x, p.y + jy, p.z); p.body.rotation.y = p.h; p.body.pose(dt, lime ? 0 : p.sp, jy, 0, T); if (lime) F.pose(p.body, p.lime ??= F.makeScooter(), p.x, p.y, p.z, p.h); } if (!lime && p.lime) p.lime.visible = false;
    label(p.tag, p.x, p.y + jy + (c ? 1.9 : 2.05), p.z, p.name, 600);
  }
  function label(e, x, y, z, name, reach) {
    const d = hypot(x - me.x, z - me.z); V.set(x, y, z).project(cam); const on = d < reach && V.z < 1 && abs(V.x) < 1.05 && V.y > -1.05 && (1 - V.y) / 2 * innerHeight > 88; e.hidden = !on; if (!on) return;
    const s = d > 40 ? `${name}, ${round(d / 10) * 10} m` : name; if (e.textContent !== s) e.textContent = s; e.style.transform = `translate(${((V.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - V.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
  }

  /* ---------- where I am ---------- */
  let sent = null, sentAt = 0;
  function tell(now) {
    if (!id || city.room || now - sentAt < 100) return; const q = me.fare, car = me.car || (q ? 'uber' : me.ride ? 'lime' : ''), d = city.drive, r = v => Math.round(v * 100) / 100, s = [r(me.x), r(me.y), r(me.z), r(me.car ? d.h : q ? PI / 2 - q.a : (me.face ?? me.yaw) + PI), r(me.car ? d.v : q ? q.v : me.sp), car, r(me.car ? 0 : me.jy), r(me.car ? d.steer : 0)];
    if (sent && s.every((v, i) => typeof v === 'string' ? v === sent[i] : abs(v - sent[i]) < .015)) return; sent = s; sentAt = now; say({ t: 's', p: s });
  }
  function teleport(x, y, z, h) { if (me.car) city.leaveCar(true); if (city.route.path) document.getElementById('stop').click(); for (let k = 0; k < 8 && [...players.values()].some(p => hypot(p.x - x, p.z - z) < .9); k++) { const a = x + sin(k * .785) * 1.4, b = z + cos(k * .785) * 1.4; if (!city.solidAt(a, b) && !city.wet(a, b) && ![...players.values()].some(p => hypot(p.x - a, p.z - b) < .9)) { x = a; z = b; } } me.x = x; me.z = z; me.y = me.ty = city.height(x, z, y); F.ride(false); me.vx = me.vz = me.vy = me.jy = me.sp = 0; if (h !== undefined) { me.face = h - PI; me.yaw = h - PI; } city.setSky(false); }
  function joinFriend(p) { if (p.x === undefined) return; for (const [a, b] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [0, 0]]) if (!city.solidAt(p.x + a, p.z + b) && !city.wet(p.x + a, p.z + b)) return teleport(p.x + a, p.y, p.z + b, atan2(-a, -b)); }
  let dressed = '';
  function dress() { const look = { ...mine.look, who: mine.who }, k = JSON.stringify(look); if (k === dressed) return; dressed = k; const n = makeHero(look), old = city.avatar; for (const c of [...old.children]) old.remove(c); old.add(...n.children); for (const k of Object.keys(n)) if (typeof n[k] === 'function' || k === 'J') old[k] = n[k]; if (city.play?.mode === 'gun') old.J[-1].el.add(city.play.gun); if (city.play?.cell) old.J[1].el.add(city.play.cell); }

  /* ---------- places, loot and ibises ---------- */
  const spot = p => ({ x: p[0], z: p[1], y: city.groundY(p[0], p[1]) + .15 });
  const ring = new THREE.RingGeometry(1.25, 1.5, 48).rotateX(-PI / 2), ringM = { yes: new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: .85, depthWrite: false }), no: new THREE.MeshBasicMaterial({ color: '#e3a81c', transparent: true, opacity: .8, depthWrite: false }) };
  const places = world.places.map(s => { const o = { ...s, ...spot(s.p), tag: tag('place'), m: new THREE.Mesh(ring, ringM.no) }; o.m.position.set(o.x, o.y + .05, o.z); scene.add(o.m); return o; }), open = s => mine && (mine.role === s.for || mine.keys.includes(s.id));
  const chip = new Geo(); chip.add(new THREE.CylinderGeometry(.24, .24, .06, 28).rotateX(PI / 2), col('#b3261e')); chip.add(new THREE.CylinderGeometry(.15, .15, .066, 24).rotateX(PI / 2), col('#f4efe2')); for (let i = 0; i < 8; i++) chip.add(new THREE.BoxGeometry(.07, .05, .064).translate(0, .21, 0).rotateZ(i * PI / 4), col('#f4efe2'));
  const bird = new Geo(), w = '#ffffff'; bird.add(new THREE.SphereGeometry(.17, 18, 12).scale(.85, .8, 1.5).rotateX(-.25).translate(0, .5, 0), col(w)); bird.add(new THREE.ConeGeometry(.09, .22, 10).rotateX(-PI / 2 - .3).translate(0, .46, -.3), col(w)); for (const s of [-1, 1]) { bird.add(new THREE.CylinderGeometry(.013, .013, .4, 6).translate(s * .06, .2, 0), col(w)); bird.box(s * .06, .008, .04, .05, .015, .13, col(w)); }
  bird.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .56, .19], [0, .7, .29], [0, .82, .27], [0, .9, .32]].map(p => new THREE.Vector3(...p))), 14, .035, 8), col(w)); bird.add(new THREE.SphereGeometry(.058, 12, 10).scale(.85, .9, 1.15).translate(0, .91, .34), col(w)); bird.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .91, .38], [0, .89, .5], [0, .81, .6], [0, .71, .64]].map(p => new THREE.Vector3(...p))), 14, .013, 6), col('#6b5210'));
  const shape = { jetons: [chip.build(), pbr({ roughness: .5 })], ibis: [bird.build(), pbr({ color: '#ffc53d', roughness: .3, metalness: .45, emissive: '#7a4a00', emissiveIntensity: .55 })] };
  const things = [...world.loot, ...world.ibis.map(q => ({ ...q, k: 'ibis' }))].map((q, i) => { const m = new THREE.Mesh(...shape[q.k]); m.castShadow = true; m.visible = false; scene.add(m); return { ...q, ...spot(q.p), m, i, ask: 0 }; });
  function items(T, now) {
    for (const o of things) {
      const d = hypot(o.x - me.x, o.z - me.z), here = id && d < 140 && (o.k === 'ibis' ? !mine?.ibis.includes(o.id) : !(taken.get(o.id) > now)); o.m.visible = here; if (!here) continue;
      if (o.k === 'ibis') { o.m.position.set(o.x, o.y, o.z); o.m.rotation.y = o.i + sin(T * .6 + o.i) * .7; } else { o.m.position.set(o.x, o.y + .85 + sin(T * 2 + o.i) * .07, o.z); o.m.rotation.y = T * 1.6 + o.i; }
      if (d < (me.car ? 2.6 : 1.4) && abs(me.y - o.y) < 2.5 && now - o.ask > 1500) { o.ask = now; tellNow(); say({ t: 'pick', id: o.id }); }
    }
  }
  const tellNow = () => { sentAt = 0; tell(performance.now()); };
  const hint = {}; let what = null; const F = city.fleet; F.near.unshift(() => me.ride ? null : what);
  function nearby(T, now) {
    what = null; for (const s of places) { s.m.material = open(s) ? ringM.yes : ringM.no; s.m.visible = !!id; s.m.scale.setScalar(1 + sin(T * 2) * .05); if (!id) { s.tag.hidden = true; continue; } label(s.tag, s.x, s.y + 2.6, s.z, s.n, 90); if (hypot(s.x - me.x, s.z - me.z) > (me.car ? 7 : 4)) continue;
      if (!open(s)) { if (now > (hint[s.id] ?? 0)) { hint[s.id] = now + 30000; tip(s.k === 'cercle' ? 'Cercle privé. Reviens avec un pote qui y a ses entrées, il te l’ouvrira.' : 'Parking privé. Reviens avec un pote qui y a sa place.', 6000); } } else if (s.k === 'parking') what = ['Entrer au parking', enter]; else { if (now > (hint[s.id] ?? 0)) { hint[s.id] = now + 60000; tip(`${s.n} : tu as tes entrées. Amène un pote pour lui ouvrir.`, 5000); } what = ['Jouer au blackjack', () => city.tables.open('blackjack', { name: s.n })]; } }
    if (!what && !me.car && mine && !owner() && !mine.loan) for (const p of players.values()) for (const k in p.cars) { const c = p.cars[k]; if (c.visible && k !== p.car && hypot(c.position.x - me.x, c.position.z - me.z) < 3.6) what = [`Demander la ${F.short(k)} à ${p.name}`, () => ask(p, k)]; }
  }
  const enter = () => { tellNow(); F.enter(); };

  /* ---------- whose car is it ---------- */
  const owner = () => mine?.role === 'pilote', the = k => F.name(k);
  Object.assign(online, {
    owns: k => !id && !mine || owner() || mine.loan?.car === k, may: k => !id && !mine || (owner() ? !mine.lent[k] : mine.loan?.car === k), lentTo: k => owner() && mine.lent[k]?.n || '',
    refuse(k) { if (owner()) return tip(`Ta ${the(k)} est prêtée à ${mine.lent[k].n}. Reprends-la dans le téléphone, à « Voitures ».`, 5000); if (mine.loan) return tip(`Rends d’abord la ${the(mine.loan.car)} de ${mine.loan.n}.`, 4000); const p = [...players.values()].find(p => p.role === 'pilote'); p ? ask(p, k) : tip('Tu n’as pas de voiture. Demande au chauffeur quand il est en ville, ou prends une trottinette.', 6000); },
    stow: k => say({ t: 'x', k: 'stow', d: k }), ask: (i, k) => ask(players.get(i), k), back: k => say({ t: 'back', car: k }),
  });
  const ask = (p, k) => { if (!p) return; tellNow(); say({ t: 'ask', to: p.id, car: k }); tip(`Tu demandes la ${the(k)} à ${p.name}`, 4000); };
  online.on('stow', (k, p) => { if (p.cars[k]) p.cars[k].visible = false; });
  // where my cars stand: told when I leave one and when somebody arrives, so that friends see them even if they were not there
  const parked = () => Object.keys(city.garage).filter(k => k !== me.car && city.garage[k].visible && online.may(k) && !city.room).map(k => { const c = city.garage[k]; return [k, ...[c.position.x, c.position.y, c.position.z, c.rotation.y, c.rotation.x].map(v => Math.round(v * 100) / 100)]; });
  let wasIn = null; const tellCars = () => { if (id) say({ t: 'x', k: 'cars', d: parked() }); };
  city.hooks.push(() => { if (wasIn !== me.car) { const left = wasIn && !me.car; wasIn = me.car; if (left) tellCars(); } });
  online.on('cars', (list, p) => { if (Array.isArray(list)) for (const [k, x, y, z, h, up] of list.slice(0, 12)) if (F.all[k] && [x, y, z, h, up].every(Number.isFinite)) F.load(k).then(() => { const c = players.get(p.id) === p && p.car !== k && carOf(p, k); if (!c) return; c.visible = true; c.position.set(x, y, z); c.rotation.set(up, h, 0, 'YXZ'); }).catch(() => 0); });
  const card = el('div', { id: 'ask', hidden: true }); document.body.append(card); const asks = []; const nextAsk = () => { const m = asks[0]; card.hidden = !m; if (!m) return; const done = f => () => { f(); asks.shift(); nextAsk(); }; card.replaceChildren(el('p', {}, el('b', {}, m.name), ` te demande ta ${the(m.car)}`), button('Prêter', done(() => { if (me.car === m.car) city.leaveCar(); say({ t: 'lend', to: m.i, car: m.car }); }), 'go'), button('Non', done(() => say({ t: 'deny', to: m.i })))); city.snd.play('good', 1); };
  Object.assign(HEAR, {
    cast(m) { cast = m.c; redo?.(); }, became(m) { begin(m.who); },
    ask(m) { if (asks.some(a => a.i === m.i)) asks.splice(asks.findIndex(a => a.i === m.i), 1); asks.push(m); nextAsk(); }, deny(m) { tip(`${m.by} garde sa voiture`, 4000); }, cant(m) { tip({ away: 'Ce pote n’est plus en ligne.', one: 'Rends d’abord la voiture que tu as.', lent: 'Elle est déjà prêtée.', taken: 'Ce perso est déjà pris.' }[m.why], 4000); },
    lent(m) { tip(`${m.by} te prête sa ${the(m.car)}. Elle t’attend, touche « Conduire ».`, 7000); city.snd.play('good', 1); F.load(m.car).then(c => { if (mine.loan?.car !== m.car || me.car) return; const n = city.nearest(me.x, me.z, 120, w => w.drive && w.c !== 'service'); if (!n) return; c.position.set(n.x, city.groundY(n.x, n.z) + .02, n.z); c.rotation.set(0, PI / 2 - n.ang, 0, 'YXZ'); c.visible = true; }).catch(() => 0); },
    back(m) { tip(m.mine ? `${m.by} reprend sa ${the(m.car)}` : `${m.by} t’a rendu ta ${the(m.car)}`, 5000); },
  });
  // cars that are not mine to drive are not in my streets either
  function sortCars() { if (!mine) return; for (const k in city.garage) if (!online.may(k)) { if (me.car === k) city.leaveCar(); if (!city.room) city.garage[k].visible = false; } const d = document.getElementById('garage'); for (const b of d.querySelectorAll('[data-car]')) b.classList.toggle('no', !online.may(b.dataset.car)); }

  /* ---------- the "Potes" panel ---------- */
  const badgeN = el('b'), friends = el('button', { id: 'friends' }); friends.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2.300.8 3.500 2.700 3.500 5.500"/></svg>'; friends.append(el('span', {}, 'Potes '), badgeN); friends.setAttribute('aria-label', 'Potes'); document.getElementById('drive').after(friends);
  const badge = () => { badgeN.textContent = id ? players.size + 1 : ''; };
  const crew = el('dialog', { id: 'crew', tabIndex: -1 }), err = el('p', { className: 'err' }); crew.setAttribute('aria-label', 'Potes en ligne'); document.body.append(crew); for (const t of ['keydown', 'keyup']) crew.addEventListener(t, e => e.stopPropagation()); crew.onclick = e => { if (e.target === crew) crew.close(); };
  friends.onclick = () => { for (const k in city.keys) city.keys[k] = false; err.textContent = ''; if (id) home(); else if (token) { connect(); return tip('Je te reconnecte'); } else form(); openCrew(); };
  const openCrew = () => { crew.showModal(); crew.focus(); crew.scrollTop = 0; };
  const button = (s, f, c = '') => el('button', { type: 'button', className: c, onclick: f }, s), row = (name, sub, ...b) => el('li', {}, el('span', {}, name, ...(sub ? [el('br'), el('small', {}, sub)] : [])), ...b);
  const full = () => cast && Object.values(cast).every(c => c.by);
  let chosen = false, cast = null, redo = null; const CAST = online.cast = {
    chauffeur: { t: 'Le chauffeur', s: 'Toute la collection de voitures, au parking de Felix Street', from: () => F.enter() },
    serveur: { t: 'Le serveur', s: 'Au resto de The Star. Ses entrées dans tous les cercles de jeu', from: () => at(/the star/i) },
    epicier: { t: 'L’épicier', s: 'Il tient un EzyMart à South Bank. Il se sert gratis, et la réserve lui est ouverte', from: () => at(/^ezy ?mart/i, SHOP) },
  };
  // in front of a door of inside.js: the nearest one to a point, or the only one
  const at = (name, near = [0, 0]) => { const d = (city.inside?.doors ?? []).filter(d => name.test(d.place?.n ?? '')).sort((a, b) => hypot(a.x - near[0], a.z - near[1]) - hypot(b.x - near[0], b.z - near[1]))[0]; if (d) teleport(d.x + d.nx * 1.6, city.height(d.x, d.z, 9), d.z + d.nz * 1.6, atan2(d.nx, d.nz) + PI); };
  online.shop = SHOP; const alone = online.alone = k => mine?.who !== k && ![...players.values()].some(p => p.who === k); online.nameOf = k => cast?.[k]?.n ?? CAST[k].t; city.cast = k => alone(k) ? makeHero({ who: k }) : null; online.who = () => mine?.who ?? null;
  const begin = k => { const c = CAST[k]; if (!c) return; if (city.room) return; c.from(); tip({ chauffeur: 'Choisis ta voiture, puis remonte la rampe.', serveur: 'Ton service commence. The Star est devant toi.', epicier: 'Ton EzyMart est devant toi.' }[k], 6000); };
  function form() {                                  // create or change the character
    const now = mine && id, look = { ...(now ? mine.look : { jacket: JACKETS[Math.floor(Math.random() * JACKETS.length)] }) }; let who = now ? mine.who : null;
    const name = el('input', { type: 'text', maxLength: 16, value: now ? mine.name : '', autocomplete: 'off', placeholder: 'Ton pseudo' }), dots = el('div', { className: 'dots' }), legend = el('legend'), roles = el('fieldset', { className: 'cast' }, legend);
    const colours = [...JACKETS, ...(now && mine.ibis.length === world.ibis.length ? [GOLD] : [])]; for (const c of colours) { const b = button('', () => { look.jacket = c; mark(); }); b.style.setProperty('--c', c); b.dataset.c = c; b.setAttribute('aria-label', `Veste ${colours.indexOf(c) + 1}`); dots.append(b); }
    for (const k in CAST) { const b = button('', () => { if (b.disabled) return; who = k; err.textContent = ''; mark(); }, 'role'), i = new Image(); i.src = new URL(`who-${k}.webp`, import.meta.url); i.alt = ''; b.dataset.r = k; b.append(i, el('b', {}, CAST[k].t), el('small', {}, CAST[k].s), el('em')); roles.append(b); }
    const mark = () => { for (const b of dots.children) b.setAttribute('aria-pressed', b.dataset.c === look.jacket); for (const b of roles.querySelectorAll('button')) { const k = b.dataset.r, c = cast?.[k], gone = !!c?.by && c.by !== id; if (gone && who === k) who = null; b.disabled = gone; b.setAttribute('aria-pressed', k === who); b.querySelector('b').textContent = c?.n ? `${c.n}, ${CAST[k].t.toLowerCase()}` : CAST[k].t; b.querySelector('em').textContent = gone ? (c.on ? 'Pris, en ville maintenant' : 'Déjà pris') : ''; } legend.textContent = full() && !who ? 'Les trois persos sont pris. Tu peux entrer de passage.' : now ? 'Ton perso' : 'Qui es-tu ?'; };
    who ??= Object.keys(CAST).find(k => !cast?.[k]?.by) ?? null; mark(); redo = mark; fetch(`/api/cast${code ? `?code=${encodeURIComponent(code)}` : ''}`).then(r => r.json()).then(c => { cast = c; who ??= Object.keys(CAST).find(k => !c[k].by) ?? null; mark(); }).catch(() => 0);
    const f = el('form', { className: 'perso', onsubmit: e => { e.preventDefault(); const n = name.value.trim(); if (!n) { err.textContent = 'Choisis un pseudo.'; return name.focus(); } const o = { name: n, who, look }; if (now) { say({ t: 'look', ...o }); if (who && who !== mine.who) say({ t: 'who', who }); crew.close(); } else { draft = o; wait = 1000; connect(); } } }, roles, el('label', {}, 'Pseudo', name), el('div', {}, el('b', {}, 'Ta couleur'), dots), err, el('button', { className: 'go' }, now ? 'Enregistrer' : 'Entrer en ville'));
    const extra = el('div', { className: 'row' }, button(now ? 'Retour' : 'Jouer seul', () => now ? home() : crew.close(), 'quiet')); if (now) extra.append(button('Effacer mon perso', e => { const b = e.currentTarget; if (b.sure) { say({ t: 'forget' }); token = null; keep.set(null); mine = null; stopped = true; crew.close(); tip('Perso effacé'); } else { b.sure = true; b.textContent = 'Toucher encore pour tout effacer'; } }, 'quiet'));
    crew.replaceChildren(el('h2', {}, now ? 'Mon perso' : 'Rejoins la ville'), el('p', {}, now ? 'Tout le monde voit les changements tout de suite.' : 'Tu croises tes potes en direct dans les mêmes rues.'), f, extra);
  }
  const copy = async (s, done) => { try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ url: s }); else { await navigator.clipboard.writeText(s); tip(done); crew.close(); } } catch (e) { if (e.name !== 'AbortError') prompt('Copie ce lien', s); } };
  function home() {
    const list = (...x) => el('ul', {}, ...x), others = [...players.values()], p = (s) => el('p', {}, s);
    crew.replaceChildren(el('h2', {}, mine.name), p(`${city.money?.text() ?? 0} en poche, ${mine.ibis.length} ibis dorés sur ${world.ibis.length}`),
      el('h3', {}, 'En ville maintenant'), others.length ? list(...others.map(o => row(o.name, CAST[o.who]?.t ?? 'De passage', button('Rejoindre', () => { joinFriend(o); crew.close(); })))) : p('Personne d’autre pour l’instant.'), button('Inviter un pote', () => copy(location.origin + location.pathname + (code ? `#invite=${encodeURIComponent(code)}` : ''), 'Lien copié'), 'go'),
      el('h3', {}, 'Planques'), list(...mine.hide.map(h => row(h.n, 'À toi', button('Y aller', () => { teleport(h.x, h.y, h.z, h.h); crew.close(); }), button('Retirer', () => say({ t: 'unhide', id: h.id })))), ...mine.guest.map(h => row(h.n, `Planque de ${h.of}`, button('Y aller', () => { teleport(h.x, h.y, h.z, h.h); crew.close(); })))));
    if (mine.hide.length < 3) { const n = el('input', { type: 'text', maxLength: 24, placeholder: 'Nom de la planque', autocomplete: 'off' }); n.setAttribute('aria-label', 'Nom de la planque'); crew.append(el('form', { onsubmit: e => { e.preventDefault(); if (me.car || city.view.sky) { err.textContent = 'Descends d’abord dans la rue, à pied.'; return; } tellNow(); say({ t: 'hide', n: n.value }); } }, n, el('button', { className: 'go' }, 'Planque ici, où je suis'), err), el('p', { style: 'margin-top:12px' }, 'Personne ne voit tes planques, sauf les potes que tu y amènes. Évite de donner ta vraie adresse.')); }
    crew.append(el('h3', {}, 'Lieux'), list(...places.map(s => row(s.n, open(s) ? 'Ouvert pour toi' : s.k === 'cercle' ? 'Viens avec un pote qui a ses entrées' : 'Viens avec le chauffeur', button(open(s) ? 'Y aller' : 'Itinéraire', () => { crew.close(); open(s) ? teleport(s.x, s.y, s.z) : city.go({ x: s.x, z: s.z, n: s.n }); })))),
      el('div', { className: 'row' }, button('Mon perso', () => form(), 'quiet'), button('Continuer sur un autre appareil', () => copy(`${location.origin}${location.pathname}#perso=${token}`, 'Lien copié. Garde-le pour toi, il ouvre ton perso.'), 'quiet'), button('Fermer', () => crew.close(), 'quiet')));
  }

  /* What a phone or a menu needs, ready to display; every action is a function to call on tap.
     online.on('change', f) calls f whenever something here moved on. */
  online.phone = () => id && mine ? {
    me: { name: mine.name, role: mine.role, who: CAST[mine.who]?.t ?? 'De passage', jetons: mine.inv.jetons ?? 0, ibis: mine.ibis.length, ibisTotal: world.ibis.length }, loan: mine.loan,
    friends: [...players.values()].map(o => ({ id: o.id, name: o.name, role: o.role, car: o.car || null, x: o.x, z: o.z, metres: o.x === undefined ? null : round(hypot(o.x - me.x, o.z - me.z)), join: () => joinFriend(o), route: () => city.go({ x: o.x, z: o.z, n: o.name }) })),
    hideouts: [...mine.hide.map(h => [h, null]), ...mine.guest.map(h => [h, h.of])].map(([h, of]) => ({ id: h.id, name: h.n, owner: of, x: h.x, z: h.z, go: () => teleport(h.x, h.y, h.z, h.h), route: () => city.go({ x: h.x, z: h.z, n: h.n }), remove: of ? null : () => say({ t: 'unhide', id: h.id }) })),
    places: places.map(s => ({ id: s.id, name: s.n, kind: s.k, open: !!open(s), x: s.x, z: s.z, go: open(s) ? () => teleport(s.x, s.y, s.z) : null, route: () => city.go({ x: s.x, z: s.z, n: s.n }) })),
    canHide: mine.hide.length < 3, hide: n => { tellNow(); say({ t: 'hide', n }); },
  } : null;
  online.open = () => friends.onclick(); online.enterParking = () => open(places.find(s => s.k === 'parking')) ? enter() : tip('Parking privé. Va à l’entrée avec un pote qui y a sa place.', 6000);

  city.hooks.push((dt, T) => { const now = performance.now(); tell(now); if (city.room) return; for (const p of players.values()) show(p, dt, T); items(T, now); nearby(T, now); });
  import('./friends.js').then(m => m.start(city, online)).catch(e => console.error('friends.js', e));
  badge(); if (token) connect(); else { form(); openCrew(); }
}
