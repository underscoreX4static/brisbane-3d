// The shared world, seen from the player's side: other players, hideouts, places a friend opens for you, loot.
// main.js calls start(city) once the city is built. Without a server the game simply stays solo.
import { leanOf } from './moto.js';
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, clamp, Geo, pbr } from './kit.js';
import { character as makeHero } from './who.js';
import { PALETTE } from './look.js';
import { PERSOS, has, owns } from './persos.js';
import { creator } from './invite.js';
import { soloSocket } from './solo.js';
import { buildDoor } from './lieux.js';
import { start as working } from './boulots.js';
import { start as meeting } from './contacts.js';
import { start as hallways } from './halls.js';
import { start as schemes } from './combines.js';
import { start as feeling } from './energie.js';
import { start as racing } from './race.js';
import { start as business } from './affaires.js';
import { start as living } from './quotidien.js';
import { start as careers } from './carrieres.js';
import { start as lines } from './lignes.js';
import { start as resume } from './suite.js';
import { usable } from './vie.js';
import { wardrobe } from './habillage.js';
import { build as wheelsOf, start as wheeling } from './volant.js';
import { start as leads } from './filonier.js';
import { allowed, parse } from './roues.js';
import { start as network } from './reseau.js';
import { start as market } from './marche.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, round } = Math;
const LATE = 160;
const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const turn = (a, b, t) => a + atan2(sin(b - a), cos(b - a)) * t;
// one key per character, and the one being played; the single key of earlier versions is still understood
// the offline world has its own set, so that it never touches the keys of the shared world. A refused key goes to `lost`: it is the only way back to a character, so it is never thrown away
const keep = { at: 'brisbane.persos.2', read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  all(solo) {
    const v = this.read('brisbane.persos.2') || { keys: {}, cur: null }, own = k => typeof k === 'string' && k.startsWith('solo-'), only = f => Object.fromEntries(Object.entries(v.keys ?? {}).filter(([, k]) => f(k)));
    if (solo) { this.at = 'brisbane.persos.solo'; const s = this.read(this.at); if (s) return s; const keys = only(own); return { keys, cur: keys[v.cur] ? v.cur : Object.keys(keys)[0] ?? null }; }
    let old; try { old = localStorage.getItem('brisbane.token') ?? undefined; } catch { /* private browsing */ } const keys = only(k => !own(k)); return { ...v, keys, cur: keys[v.cur] ? v.cur : Object.keys(keys)[0] ?? null, old: v.old ?? old };
  },
  save(v) { try { localStorage.setItem(this.at, JSON.stringify(v)); if (this.at === 'brisbane.persos.2') localStorage.removeItem('brisbane.token'); } catch { /* private browsing: the characters last for this visit */ } } };
// is there a shared world here? Only an answer that says no (a plain file server) opens the offline one. Silence is asked again, then believed to be a bad connection: the socket keeps trying
async function offline() {
  for (let i = 0; i < 3; i++) { if (i) await new Promise(r => setTimeout(r, 700 * i)); try { const c = new AbortController(), k = setTimeout(() => c.abort(), 7000), r = await fetch('/api/health', { cache: 'no-store', signal: c.signal }); clearTimeout(k); if (r.status >= 500 || r.status === 429) continue; return !(r.ok && (await r.json().catch(() => null))?.online); } catch { /* asked again */ } }
  return !/\.workers\.dev$/.test(location.hostname) && !Object.keys(keep.all(false).keys).length && !keep.all(false).old;
}

export async function start(city) {
  const solo = await offline();
  const [world, courses] = await Promise.all(['world.json', 'courses.json'].map(u => fetch(u).then(r => r.json()))), Socket = solo ? soloSocket(world, courses) : WebSocket, bag = keep.all(solo), { me, scene, cam, tip } = city, V = new THREE.Vector3();
  document.head.append(el('link', { rel: 'stylesheet', href: 'online.css' }), el('link', { rel: 'stylesheet', href: 'hud.css' }));

  /* ---------- connection ---------- */
  const UBER = 'm4', SHOP = [-747, 1082], players = new Map(), heard = new Map(), taken = new Map(); let ws, id = null, mine = null, token = bag.keys[bag.cur] ?? bag.old ?? null, draft = null, wait = 1000, retry, stopped = false, fresh_ = false, code = null, first = true, lostAt = -1e9, alive = 0;
  const online = city.online = { players, get id() { return id; }, get me() { return mine; }, on: (k, f) => { (heard.get(k) ?? heard.set(k, []).get(k)).push(f); }, off: (k, f) => { const L = heard.get(k), i = L?.indexOf(f) ?? -1; if (i >= 0) L.splice(i, 1); }, send_: m => say(m), send: (k, d) => say({ t: 'x', k, d }), solo, style: look => say({ t: 'look', name: mine.name, look }) };
  const say = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  { const h = new URLSearchParams(location.hash.slice(1)); if (h.has('invite')) code = h.get('invite'); if (h.has('perso')) token = h.get('perso'); if (h.has('dev')) try { h.get('dev') ? localStorage.setItem('brisbane.dev', h.get('dev')) : localStorage.removeItem('brisbane.dev'); } catch { /* private browsing */ } if (h.has('invite') || h.has('perso') || h.has('dev')) history.replaceState(null, '', location.pathname + location.search); }
  const passing = () => !!token?.startsWith?.('dev-');      // playing with a pass of the dev mode
  function connect() {
    clearTimeout(retry); stopped = false; const old = ws, s = ws = new Socket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/live`); if (old?.readyState < 2) old.close();
    s.onopen = () => say({ t: 'join', token: token ?? undefined, code, ...draft }); s.onmessage = e => { alive = performance.now(); if (e.data !== 'pong' && s === ws) hear(JSON.parse(e.data)); };
    s.onclose = e => { if (s !== ws) return; const was = id; id = null; for (const k of [...players.keys()]) drop(k); badge(); if (e.code === 4001) { stopped = true; tip('Ton perso joue sur un autre appareil. Touche « Potes » pour le reprendre ici.'); } if (stopped || !(token || draft)) return; if (was) { lostAt = performance.now(); setTimeout(() => { if (!id && !stopped) tip('Connexion perdue, je réessaie'); }, 6000); } retry = setTimeout(connect, wait); wait = min(20000, wait * 1.7); };
  }
  setInterval(() => { if (ws?.readyState !== 1) return; const at = performance.now(), s = ws; s.send('ping'); setTimeout(() => { if (s === ws && alive < at && s.readyState === 1 && !document.hidden) { s.onclose({ code: 1006 }); s.close(); } }, 8000); }, 25000);      // a phone that changes network can keep a dead connection open
  addEventListener('visibilitychange', () => { if (!document.hidden && !stopped && (token || draft) && ws?.readyState > 1) { wait = 1000; connect(); } });
  const VERSION = document.querySelector('base')?.dataset.version, NEW = 'Nouvelle version', fresh = el('button', { id: 'fresh', hidden: true, onclick: () => { if (fresh.dataset.sure) return location.reload(); fresh.dataset.sure = 1; fresh.textContent = 'Toucher encore pour recharger'; setTimeout(() => { delete fresh.dataset.sure; fresh.textContent = NEW; }, 3500); } }, NEW); document.body.append(fresh);      // twice, so that a stray thumb never reloads the game
  let calls = 0; const waiting = new Map(); online.call = m => new Promise(ok => { if (!id || ws?.readyState !== 1) return ok(null); const r = ++calls; waiting.set(r, ok); say({ ...m, r }); setTimeout(() => { if (waiting.delete(r)) ok(null); }, 8000); });      // a question to the server and its answer, null when it does not come
  const HEAR = {
    cash(m) { if (mine && m.inv) mine.inv = m.inv; if (mine) mine.inv.jetons = m.m; waiting.get(m.r)?.(m); waiting.delete(m.r); changed(); },
    welcome(m) {
      if (VERSION && m.v && m.v !== VERSION) fresh.hidden = false; const back = !first && performance.now() - lostAt < 15000;
      id = m.id; wait = 1000; if (m.token) token = m.token; draft = null; for (const p of m.players) join(p); taken.clear(); for (const [k, ms] of m.taken) taken.set(k, performance.now() + ms); sent = null; gone = null;
      (online.later ??= []).push(...(m.drops ?? [])); if (online.trade) for (const q of online.later.splice(0)) online.trade.drop(q); if (m.saved) setTimeout(() => tip(`Nouveau : tu as un compte en banque. ${m.saved.toLocaleString('fr')} $ y sont déjà à l’abri, le reste est sur toi en cash.`, 9000), 5000);
      fresh_ = first && !m.pos; if (first && m.pos && !me.car) { const p = freeSpot(m.pos); if (p) teleport(...p); } first = false; badge(); pickBox.close(); if (crew.open && crew.querySelector('.perso')) crew.close(); if (!back) tip(players.size ? `Tu es en ligne avec ${[...players.values()].map(p => p.name).join(', ')}` : solo ? 'Bienvenue en ville' : 'Tu es en ligne. Invite un pote depuis le téléphone.');
    },
    no(m) { stopped = true; ws.close(); if (passing()) token = null; else if (m.why === 'token') { for (const k in bag.keys) if (bag.keys[k] === token) delete bag.keys[k]; if (token) (bag.lost = (bag.lost ?? []).filter(l => l.k !== token)).push({ k: token, id: bag.ids?.[bag.cur], who: bag.cur, at: Date.now() }); delete bag.old; keep.save(bag); token = null; } draft = null; choose(); pickErr.textContent = { token: 'Ce perso n’existe plus. Crée-en un nouveau.', name: 'Choisis un pseudo.', taken: 'Ce perso est déjà en ville avec un autre joueur. Prends-en un autre.', reserve: 'Ce perso est à quelqu’un. Crée le tien.', code: 'Il faut le lien d’invitation pour entrer.', full: 'La ville est pleine pour l’instant.' }[m.why] ?? 'Impossible d’entrer.'; },
    me(m) { const old = mine; mine = m; if (!m.who) { dress(); if (!pickBox.open) choose(); city.ready?.(); return; } if (!passing() && (token && bag.keys[m.who] !== token || bag.cur !== m.who)) { const k = bag.keys[m.who]; if (k && k !== token) (bag.lost ??= []).push({ k, id: bag.ids?.[m.who], who: m.who, at: Date.now() }); bag.keys[m.who] = token; bag.cur = m.who; (bag.ids ??= {})[m.who] = id; delete bag.old; keep.save(bag); } dress(); sortCars(); if (fresh_) { fresh_ = false; arrive(); } city.ready?.(); if (crew.open && !crew.querySelector('form')) home(); if (old && m.ibis.length === world.ibis.length && old.ibis.length < m.ibis.length) tip('Tous les ibis trouvés. La veste dorée est à toi, dans « Mon perso ».', 9000); },
    in(m) { const fresh = !players.has(m.o.id); join(m.o); if (fresh) { tip(`${m.o.name} vient de se connecter`, 5000); city.snd.play('good', .8); } badge(); setTimeout(() => tellCars(), 400); }, out(m) { const p = players.get(m.i); if (p) tip(`${p.name} s’est déconnecté`, 4000); drop(m.i); badge(); },
    tune(m) { const p = players.get(m.i); if (p) p.tune = m.v ?? {}; },
    st(m) { const p = players.get(m.i); if (p) p.st = m.s; badge(); }, tab(m) { for (const f of heard.get('tab') ?? []) f(m); }, r(m) { const p = players.get(m.i); if (p) { if (p.r?.[0] !== m.p?.[0]) p.rx = undefined; p.r = m.p; } }, later(m) { tip(`${m.by} ne peut pas venir tout de suite`, 4000); },
    call(m) { if (asks.some(a => a.call && a.i === m.i)) return; asks.push({ call: true, at: performance.now(), ...m }); city.snd.play('good', 1); if (city.room) tip(`${m.name} t’appelle. Sors pour le rejoindre.`, 6000); nextAsk(); },
    s(m) { const p = players.get(m.i); if (p) heardAt(p, m.p); }, x(m) { const p = players.get(m.i); if (p) for (const f of heard.get(m.k) ?? []) try { f(m.d, p); } catch (e) { console.info('message ignoré', m.k, e); } },
    open(m) { tip(`${m.by} t’a ouvert ${m.name}. Tu peux y revenir quand tu veux.`, 8000); }, opened(m) { tip(`Tu as fait entrer ${m.to} : ${m.name}`, 6000); },
    caisse(m) { m.n ? (tip(`Caisse relevée, +${m.n} $`, 3000), city.snd.play('good', 1)) : tip(`La caisse est vide. Repasse dans ${Math.ceil(m.ms / 60e3)} min.`, 3000); },
    facture(m) { online.bill?.(m); }, sms(m) { online.sms?.(m.e); }, num(m) { online.numero?.(m); }, rezo(m) { online.rezo?.(m.ev); }, filon(m) { online.filon?.(m.ev); }, taken(m) { taken.set(m.id, performance.now() + m.ms); }, gang(m) { if (m.ask) { online.asked = m.ask; city.snd.play('good', 1); tip(`${m.ask.by} t’invite dans le gang « ${m.ask.n} ». Réponds dans ton téléphone, rubrique « Gang ».`, 9000); } else tip(m.no ? { in: 'Tu as déjà un gang', name: 'Choisis un nom plus long', taken: 'Ce nom de gang est déjà pris', none: 'Impossible', away: 'Il n’est plus en ligne', other: 'Il a déjà un gang', full: 'Le gang est complet : 12 maximum', late: 'L’invitation a expiré', solo: 'Les gangs marchent sur l’adresse en ligne' }[m.no] ?? 'Impossible' : m.sent ? `Invitation envoyée à ${m.sent}` : m.new ? `${m.new} rejoint le gang !` : `Tu ne fais plus partie de « ${m.out} »`, 4000); changed(); }, drop(m) { online.trade?.drop(m); }, undrop(m) { online.trade?.undrop(m.id); }, down(m) { city.snd.play('good', 1); tip(m.n || m.k ? `${m.name} est à terre et lâche ${[m.n ? `${m.n.toLocaleString('fr')} $` : '', m.k ? `${m.k} objet${m.k > 1 ? 's' : ''}` : ''].filter(Boolean).join(' et ')}. Va ramasser !` : `${m.name} est à terre, sans un sou sur lui`, 6000); }, got(m) { if (online.trade?.got(m)) return; tip(m.k === 'ibis' ? `Ibis doré, ${m.n} sur ${m.of}` : `+${m.n} $`, 3000); },
  };
  const changed = () => { for (const f of heard.get('change') ?? []) f(); }, hear = m => { HEAR[m.t]?.(m); if (['welcome', 'me', 'in', 'out'].includes(m.t)) changed(); };

  /* ---------- the others ---------- */
  const tags = el('div', { id: 'tags' }); document.getElementById('labels').after(tags); const tag = c => { const s = el('span', { className: c, hidden: true }); tags.append(s); return s; };
  // each body is made for one player: its two shapes and its skeleton go with it (free, hero.js). Materials and cars are shared and stay
  function join(o) {
    let p = players.get(o.id); if (p) { p.body.removeFromParent(); p.body.free(); p.wet?.removeFromParent(); p.wet?.free?.(); p.wet = null; } else { p = { id: o.id, q: [], tag: tag(''), cars: {}, sp: 0 }; players.set(o.id, p); }
    Object.assign(p, { tune: o.tune ?? {}, gang: o.gang ?? null, st: o.st ?? null, r: o.r ?? null, name: o.name, role: o.role, who: o.who, look: o.look, body: makeHero({ ...o.look, who: o.who }) }); p.body.visible = false; scene.add(p.body); if (o.p && !p.q.length) heardAt(p, o.p);
  }
  function heardAt(p, s) { const now = performance.now(), l = p.q.at(-1); if (l && (now - l.at > 1000 || hypot(s[0] - l.s[0], s[2] - l.s[2]) > 40)) p.q = hypot(s[0] - l.s[0], s[2] - l.s[2]) > 40 ? [] : [{ at: now - 100, s: l.s }]; p.q.push({ at: now, s }); if (p.q.length > 12) p.q.shift(); }
  function drop(k) { const p = players.get(k); if (!p) return; p.body.removeFromParent(); p.body.free(); p.wet?.removeFromParent(); p.wet?.free?.(); for (const c in p.cars) scene.remove(p.cars[c]); p.lime?.removeFromParent(); p.tag.remove(); p.rtag?.remove(); players.delete(k); }
  function carOf(p, k) {                             // same model as in the garage, sharing its geometry
    if (p.cars[k]) return p.cars[k]; if (parse(k)) { if (!(p.wait ??= new Set()).has(k)) { p.wait.add(k); wheelsOf(k, F.copy).then(src => { if (players.get(p.id) !== p) return; for (const q in p.cars) if (parse(q)?.how === parse(k).how) { scene.remove(p.cars[q]); delete p.cars[q]; } const c = p.cars[k] = src.shell ? src : F.copy(src); c.visible = true; }).catch(() => 0).finally(() => p.wait.delete(k)); } return null; } const model = k === 'uber' ? UBER : k, src = city.garage[model]; if (!src) { if (F.all[model]) F.load(model).catch(() => 0); return null; } const c = p.cars[k] = F.copy(src); c.visible = true; return c;
  }
  function show(p, dt, T) {
    const now = performance.now() - LATE, q = p.q; if (!q.length) return; while (q.length > 2 && q[1].at <= now) q.shift(); const a = q[0], b = q[1] ?? a, t = b === a ? 1 : clamp((now - a.at) / (b.at - a.at || 1), 0, 1), L = i => a.s[i] + (b.s[i] - a.s[i]) * t;
    const ox = p.x, oz = p.z; p.x = L(0); p.y = L(1); p.z = L(2); p.h = turn(a.s[3], b.s[3], t); p.v = L(4); p.car = b.s[5]; const jy = max(0, L(6)), st = L(7), v = ox === undefined ? 0 : hypot(p.x - ox, p.z - oz) / (dt || 1); p.sp += (min(v, 60) - p.sp) * min(1, dt * 10);
    const lime = p.car === 'lime', c = p.car && !lime ? carOf(p, p.car) : null; if (c) c.visible = true;
    if (c) {
      const f = 1.2, up = atan2(city.height(p.x + sin(p.h) * f, p.z + cos(p.h) * f, p.y) - city.height(p.x - sin(p.h) * f, p.z - cos(p.h) * f, p.y), 2 * f); c.position.set(p.x, p.y, p.z); p.lean = (p.lean || 0) + ((c.S.moto && Math.abs(p.v) > .6 ? leanOf(c.S, Math.abs(p.v), st) : 0) - (p.lean || 0)) * min(1, dt * 7); c.rotation.set(-up, p.h, p.lean, 'YXZ'); c.rims.forEach((w, i) => { w.rotation.y = i < 2 ? -st : 0; w.children[0].rotation.x += p.v * dt / c.S.R; });
      const seat = !!c.S.cock; p.body.visible = seat || !!c.S.moto; if (c.S.moto) { if (p.body.parent !== c.shell) c.shell.add(p.body); p.body.scale.setScalar(1); p.body.position.set(...c.S.seat); p.body.rotation.y = 0; p.body.ride(st, Math.abs(p.v) < 1.2 ? 1 : 0); } else if (seat) { if (p.body.parent !== c.shell) c.shell.add(p.body); p.body.scale.setScalar(.92); p.body.position.set(...c.S.seat || [-.36, -.45, -.52]); p.body.rotation.y = 0; p.body.pose(dt, 0, null, -st); }
    } else { if (p.body.parent !== scene) scene.add(p.body); p.body.visible = true; p.body.scale.setScalar(1); p.body.position.set(p.x, p.y + jy, p.z); p.body.rotation.y = p.h; p.body.pose(dt, lime ? 0 : p.sp, jy, 0, T); city.play?.fight?.other(p, dt); if (p.r || p.st?.at) p.body.visible = false; if (lime) F.pose(p.body, p.lime ??= F.makeScooter(), p.x, p.y, p.z, p.h); } if (!lime && p.lime) p.lime.visible = false;
    p.tag.style.borderBottom = p.gang ? `3px solid ${p.gang.c}` : ''; label(p.tag, p.x, p.y + jy + (c ? 1.9 : 2.05), p.z, `${p.gang ? `[${p.gang.n}] ` : ''}${p.name}${p.lv ? ' ' + '★'.repeat(p.lv) : ''}${p.st?.at || p.st?.away || p.st?.busy ? ` (${state(p).t.toLowerCase()})` : ''}`, 4000);
  }
  function label(e, x, y, z, name, reach) {
    const d = hypot(x - me.x, z - me.z); V.set(x, y, z).project(cam); const on = d < reach && V.z < 1 && abs(V.x) < 1.05 && V.y > -1.05 && (1 - V.y) / 2 * innerHeight > 88; e.hidden = !on; if (!on) return;
    const s = d > 40 ? `${name}, ${round(d / 10) * 10} m` : name; if (e.textContent !== s) e.textContent = s; e.style.transform = `translate(${((V.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - V.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
  }

  /* ---------- where I am ---------- */
  let sent = null, sentAt = 0;
  function tell(now, inside) {
    if (!id || city.room && !inside || now - sentAt < 100) return; const q = me.fare, car = me.car || (q ? 'uber' : me.ride ? 'lime' : ''), d = city.drive, r = v => Math.round(v * 100) / 100, s = [r(me.x), r(me.y), r(me.z), r(me.car ? d.h : q ? PI / 2 - q.a : (me.face ?? me.yaw) + PI), r(me.car ? d.v : q ? q.v : me.sp), car, r(me.car ? 0 : me.jy), r(me.car ? d.steer : 0)];
    if (sent && s.every((v, i) => typeof v === 'string' ? v === sent[i] : abs(v - sent[i]) < .015)) return; sent = s; sentAt = now; say({ t: 's', p: s });
  }
  // where one left, or the closest place to stand when that is inside a wall or in the river (a room, a boat, a new building)
  function freeSpot([x, y, z, h]) {
    const free = (a, b) => !city.solidAt(a, b) && !city.wet(a, b);
    if (!city.solidAt(x, z)) return [x, y, z, h];
    for (let r = 1.5; r <= 45; r += 1.5) for (let k = 0; k < 16; k++) { const a = x + sin(k * .3927) * r, b = z + cos(k * .3927) * r; if (free(a, b)) return [a, y, b, h]; }
    return null;
  }
  function teleport(x, y, z, h) { if (me.car) city.leaveCar(true); if (city.route.path) document.getElementById('stop').click(); for (let k = 0; k < 8 && [...players.values()].some(p => hypot(p.x - x, p.z - z) < .9); k++) { const a = x + sin(k * .785) * 1.4, b = z + cos(k * .785) * 1.4; if (!city.solidAt(a, b) && !city.wet(a, b) && ![...players.values()].some(p => hypot(p.x - a, p.z - b) < .9)) { x = a; z = b; } } me.x = x; me.z = z; me.y = me.ty = city.height(x, z, y); F.ride(false); me.vx = me.vz = me.vy = me.jy = me.sp = 0; if (h !== undefined) { me.face = h - PI; me.yaw = h - PI; } city.setSky(false); }
  function joinFriend(p) { const up = /^(lina|met|prohib)$/.test(p.r?.[0]) && places.find(s => s.id === p.r[0]); if (up) return visit(up); if (p.x === undefined) return; for (const [a, b] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [0, 0]]) if (!city.solidAt(p.x + a, p.z + b) && !city.wet(p.x + a, p.z + b)) return teleport(p.x + a, p.y, p.z + b, atan2(-a, -b)); }
  // is a friend free, and what are they doing
  const state = p => p.st?.away ? { c: 'away', t: 'Absent' } : p.st?.busy ? { c: 'busy', t: 'Occupé' } : { c: 'free', t: p.st?.at || (p.car && p.car !== 'lime' ? 'En voiture' : p.car ? 'En trottinette' : 'Libre') };
  let busy = false, told = '', inside = '', insideId = ''; try { busy = localStorage.getItem('brisbane.busy') === '1'; } catch { /* private browsing */ }
  const IN = { parking: 'Au parking', hertz: 'Au garage Hertz', cercle: 'Au cercle', planque: 'Dans sa planque', hostel: 'À l’hostel', rooftop: 'Au Lina Rooftop', met: 'Au MET', club: 'Au Prohibition' }, doing = () => !city.room ? '' : document.body.classList.contains('attable') ? 'À une table de jeu' : city.room.door?.name ? `Dans ${city.room.door.name}` : IN[inside] || 'À l’intérieur';
  function tellState() { if (!id) { told = ''; return; } const s = { at: doing(), busy, away: document.hidden }, k = id + JSON.stringify(s); if (k !== told) { told = k; say({ t: 'st', ...s }); } }
  setInterval(() => { tellState(); badge(); }, 700); addEventListener('visibilitychange', tellState);
  /* inside a building: which room I am in and where, and the friends who are in there with me */
  const flat = city.inroomTags = el('div', { id: 'rtags' }); document.body.append(flat); let gone = null, goneAt = 0;
  function whereIn() {
    const top = city.room, R = top?.under ?? top; if (!R) return null; const r = v => Math.round(v * 100) / 100, W = R.walker, S = R.seated && top !== R ? R.seated : null;
    if (W) return S ? [insideId, r(S.x), r(S.z), r(S.h), 0, 1] : R.mode && R.mode !== 'foot' ? [insideId, 0, 0, 0, 0, 2] : [insideId, r(W.x), r(W.z), r(W.face), r(W.sp), R.doing?.() ?? 0];      // 4: in the water, 5: dancing
    if (R.p && R.door) { const s = R.seat, k = `${(R.door.name || 'x').toLowerCase().replace(/[^a-z]/g, '').slice(0, 12)}:${round(R.door.x)}.${round(R.door.z)}`; return s ? [k, r(s.x), r(s.z), r(s.yaw + PI), 0, s.high > .6 ? 3 : 1] : [k, r(R.p.x), r(R.p.z), r(R.p.face + PI), r(R.p.sp), 0]; } return null;
  }
  function tellRoom(now) { if (!id || now - goneAt < 100) return; const w = whereIn(), k = JSON.stringify(w); if (k === gone) return; gone = k; goneAt = now; say({ t: 'r', p: w }); }
  function together(dt, T) {
    const top = city.room, R = top?.under ?? top, w = top && whereIn(); for (const p of players.values()) {
      const q = p.r, here = w && top === R && q && q[0] === w[0] && q[5] !== 2; if (p.rtag) p.rtag.hidden = true; const swim = here && q[5] === 4; if (p.wet && !swim) p.wet.removeFromParent(); if (!here) { if (R && p.body.parent === R.scene) p.body.removeFromParent(); continue; }
      const first = p.rx === undefined, e = first ? 1 : min(1, dt * 9); if (first) { p.rx = q[1]; p.rz = q[2]; p.rh = q[3]; p.rs = 0; } p.rx += (q[1] - p.rx) * e; p.rz += (q[2] - p.rz) * e; p.rh = turn(p.rh, q[3], e); p.rs += (q[4] - p.rs) * e;
      if (p.body.parent !== R.scene) R.scene.add(p.body); p.body.visible = !swim; const B = swim ? p.wet ??= makeHero({ ...p.look, who: p.who, bain: 1 }) : p.body; if (swim && B.parent !== R.scene) R.scene.add(B); B.visible = true; B.scale.setScalar(1); B.rotation.set(0, p.rh, 0); const fy = R.floor?.(p.rx, p.rz) ?? 0; B.position.set(p.rx, fy + (q[5] === 3 ? .18 : 0), p.rz); if (q[5] > 3) R.guest?.(B, q[5], dt, p.rs); else q[5] ? B.sit?.(T, .5) : B.pose(dt, p.rs, 0, 0, T);
      const t = p.rtag ??= flat.appendChild(el('span')); V.set(p.rx, fy + (swim ? .72 : q[5] && q[5] < 4 ? 1.62 : 2.02), p.rz).project(R.cam); const on = V.z < 1 && abs(V.x) < 1.05 && abs(V.y) < 1; t.hidden = !on; if (on) { if (t.textContent !== p.name) t.textContent = p.name; t.style.transform = `translate(${((V.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - V.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; }
    }
  }
  const callFriend = p => { say({ t: 'call', to: p.id }); tip(`Tu appelles ${p.name}`, 3000); };
  let dressed = '';
  city.wear = look => { const k = JSON.stringify(look); if (k === dressed) return; dressed = k; const n = makeHero(look), old = city.avatar; old.free?.(); for (const c of [...old.children]) old.remove(c); old.add(...n.children); for (const f of Object.keys(n)) if (typeof n[f] === 'function' || f === 'J' || f === 'hips' || f === 'bones') old[f] = n[f]; if (city.play?.mode === 'gun') old.J[-1].el.add(city.play.gun); if (city.play?.cell) old.J[1].el.add(city.play.cell); };
  const dress = () => city.wear({ ...mine.look, who: mine.who });
  // a new character starts in front of their own door
  function arrive() { const guest = PERSOS[mine.who].libre, s = places.find(p => guest ? p.id === 'tequila' : PERSOS[mine.who].planques.includes(p.id)); if (s) { const a = s.door[2]; teleport(s.p[0] + sin(a) * 1.2, city.groundY(...s.p) + .2, s.p[1] + cos(a) * 1.2, a); } tip(guest ? `Bienvenue à Brisbane, ${mine.name}. Tu es devant l’hostel Tequila Sunrise : on y trouve un lit et une carte SIM.` : `${PERSOS[mine.who].titre}. Ta planque est juste derrière toi, le téléphone liste tous tes lieux.`, 7000); }

  /* ---------- places, loot and ibises ---------- */
  const spot = p => ({ x: p[0], z: p[1], y: city.groundY(p[0], p[1]) + .15 });
  const ring = new THREE.RingGeometry(1.25, 1.5, 48).rotateX(-PI / 2), ringM = { yes: new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: .85, depthWrite: false }), no: new THREE.MeshBasicMaterial({ color: '#e3a81c', transparent: true, opacity: .8, depthWrite: false }) };
  const places = world.places.map(s => { const o = { ...s, ...spot(s.p), tag: tag('place'), m: new THREE.Mesh(ring, ringM.no) }; o.m.position.set(o.x, o.y + .05, o.z); scene.add(o.m); return o; }), open = s => !!mine && has(mine, s), secret = s => s.vip && !open(s) && !mine?.inv.vie?.acces?.includes(s.id) || (s.k === 'planque' && !s.louer && !(mine?.inv.vie?.rendu ?? []).includes(s.id) || s.k === 'hertz') && !open(s) || s.k === 'ezymart' && !open(s); for (const s of places) s.o = buildDoor(city, s);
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
    what = null; for (const s of places) {
      const hid = !id || secret(s); s.m.material = open(s) ? ringM.yes : ringM.no; s.m.visible = !hid; if (hid) { s.tag.hidden = true; continue; } s.m.scale.setScalar(1 + sin(T * 2) * .05); const d = hypot(s.x - me.x, s.z - me.z); label(s.tag, s.x, s.y + (s.k === 'armurerie' || s.k === 'banque' ? 4.6 : 2.6), s.z, s.n, s.k === 'armurerie' ? 220 : 110); if (d < 3 || s.k === 'ezymart') s.tag.hidden = true;
      if (d > (me.car ? s.k === 'parking' || s.k === 'hertz' || s.k === 'garage' ? 9 : 7 : 3.2) || abs(me.y - s.y) > 3 || me.car && abs(city.drive.v) > 7) continue; if (VERB[s.k]) what = [VERB[s.k], () => go(s)];
    }
    if (!what && !me.car && mine && !mine.loan) for (const p of players.values()) for (const k in p.cars) { const c = p.cars[k]; if (c.visible && k !== p.car && !own(k) && hypot(c.position.x - me.x, c.position.z - me.z) < 3.6) what = [`Demander la ${F.short(k)} à ${p.name}`, () => ask(p, k)]; }
  }
  const VERB = { garage: 'Entrer au garage', loc: 'Louer un véhicule', casse: 'Parler au casseur', preteur: 'Voir Dennis', papiers: 'Entrer à l’imprimerie', mode: 'Entrer dans la boutique', auto: 'Entrer au showroom', salon: 'Entrer au salon', depot: 'Entrer au Dépôt', bijou: 'Entrer chez Valou', hostel: 'Entrer à l’hostel', rooftop: 'Prendre l’ascenseur', met: 'Entrer au MET', club: 'Entrer au Prohibition', cafe: 'Demander du boulot', chantier: 'Demander du boulot', bus: 'Prendre le car', mickey: 'Voir Mickey', banque: 'Entrer à la banque', hopital: 'Entrer à l’hôpital', police: 'Entrer au poste', armurerie: 'Entrer à l’armurerie', parking: 'Entrer au parking', hertz: 'Entrer au garage Hertz', cercle: 'Entrer au cercle', planque: 'Entrer dans la planque' }, rooms = {}; let going = false;
  // through a door: the room is made the first time, then kept
  async function go(s) {
    if (WALK.has(s.k)) { if (me.car) city.leaveCar(true); tellNow(); return online.trade.open(s); }
    if (s.k === 'planque' && mine.inv.vie && (city.vie.mine(s.id) ? city.vie.shut(s.id) : !mine.keys.includes(s.id))) { if (me.car) city.leaveCar(true); tellNow(); return city.vie.rent(s); }
    if (s.k === 'garage') { if (!me.car) return tip('Viens avec ta voiture : on la repeint, on la prépare, et la police l’oublie.', 5000); if (city.police?.watched) return tip('Un policier te voit. Tourne au coin et reviens : pas besoin de le semer.', 4500); if (city.race?.now) return; online.bay = me.car; }
    if (going || city.room) return; going = true; inside = s.k; insideId = s.id; try {
      if (city.route.path) document.getElementById('stop').click();
      if (s.k === 'parking' || s.k === 'hertz') { tellNow(); return await F.enter(s.id); } if (me.car) { city.leaveCar(true); if (s.k === 'garage') online.stow(online.bay); } if (!rooms[s.id]) { tip('Une seconde', 900); const { makeCercle } = s.k === 'cercle' ? await import('./cercle.js') : {}, { makePlanque } = s.k === 'planque' ? await import('./planque.js') : {}, { makeHostel } = s.k === 'hostel' ? await import('./hostel.js') : {}; const { makeLina } = s.k === 'rooftop' ? await import('./lina.js') : {}, { makeClub } = s.k === 'club' ? await import('./prohibition.js') : s.k === 'met' ? { makeClub: (await import('./met.js')).makeMet } : {}; const B = s.k === 'mode' || s.k === 'auto' ? await import('./boutique.js') : null, A = s.k === 'garage' ? await import('./atelier.js') : null; await new Promise(r => setTimeout(r, 30)); rooms[s.id] = (A ? A.makeAtelier : B ? s.k === 'mode' ? B.makeBoutique : B.makeShowroom : makeClub ?? makeLina ?? makeCercle ?? makePlanque ?? makeHostel)(city, s, online); }
      const a = s.door[2]; me.x = s.p[0] + sin(a) * .3; me.z = s.p[1] + cos(a) * .3; me.y = me.ty = city.height(me.x, me.z, s.y); me.vx = me.vz = 0; tellNow(); city.filons?.dress(rooms[s.id], s.id); city.pistes?.dress(rooms[s.id], s.id); rooms[s.id].enter(); me.face = me.yaw; rooms[s.id].walker.kept = { yaw: a + PI, pitch: -.08, face: a + PI };
    } catch (e) { console.error(e); tip('La porte coince. Réessaie.'); } finally { going = false; }
  }
  // from anywhere: straight to the door and in
  const visit = s => { if (city.room) return; teleport(s.p[0], s.y, s.p[1], s.door?.[2]); go(s); };
  city.arrived = (to, auto) => { const s = to.lieu && places.find(p => p.id === to.lieu); if (!s) return false; if (auto || me.car && (s.k === 'parking' || s.k === 'hertz' || s.k === 'garage')) setTimeout(() => go(s), 250); return true; };
  online.home = () => { const s = places.find(p => PERSOS[mine?.who]?.planques.includes(p.id)); if (s) teleport(s.p[0] + sin(s.door[2]) * 1.2, s.y, s.p[1] + cos(s.door[2]) * 1.2, s.door[2]); };
  online.taken = taken; online.ici = tellNow; online.take = i => { tellNow(); say({ t: 'pick', id: i }); }; online.trade = city.trade = business(city, online, world, places); living(city, online, world); careers(city, online); lines(city, online, world); market(city, online); network(city, online, world); wheeling(city, online); wardrobe(city, online); online.told = () => tellCars(); online.fresh = () => { sortCars(); changed(); }; for (const q of (online.later ?? []).splice(0)) online.trade.drop(q); setTimeout(() => { city.race = racing(city, online, courses); city.jobs = working(city, online, world); schemes(city, online); feeling(city, online); meeting(city, online); leads(city, online, world); hallways(city, online, world.halls); });
  // carried away: to the hospital or the police station that is closest
  online.carry = k => { const s = places.filter(p => p.k === k).sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0]; if (s) teleport(s.p[0] + sin(s.door[2]) * 1.2, s.y, s.p[1] + cos(s.door[2]) * 1.2, s.door[2]); return s?.n; };
  const enter = () => visit(places.find(p => p.k === 'parking'));

  /* ---------- whose car is it ---------- */
  const own = k => !!mine && owns(mine.who, k, mine.inv), placed = k => usable(mine.inv, mine.who, k), holder = k => [...players.values()].find(p => owns(p.who, k)), the = k => F.name(k);
  Object.assign(online, {
    owns: k => !mine || own(k) && placed(k) || mine.loan?.car === k, may: k => !mine || (parse(k) ? allowed(mine.inv, k) : own(k) ? !mine.lent[k] && placed(k) : mine.loan?.car === k), lentTo: k => own(k) && mine.lent[k]?.n || '', own, holder,
    refuse(k) { if (parse(k)) return tip(parse(k).how === 'l' ? 'Ta location est finie. Repasse à la boutique.' : 'Cette voiture n’est plus à toi.', 3500); if (own(k) && !placed(k)) { tip('Cette voiture n’a plus de place, ou le parking n’est pas payé.', 4500); return city.vie?.park(); } if (own(k)) return tip(`Ta ${the(k)} est prêtée à ${mine.lent[k].n}. Reprends-la dans le téléphone, à « Voitures ».`, 5000); if (mine.loan) return tip(`Rends d’abord la ${the(mine.loan.car)} de ${mine.loan.n}.`, 4000); const p = holder(k); p ? ask(p, k) : tip('Cette voiture n’est pas à toi. Demande à son propriétaire quand il est en ville, ou prends une trottinette.', 6000); },
    stow: k => say({ t: 'x', k: 'stow', d: k }), ask: (i, k) => ask(players.get(i), k), back: k => say({ t: 'back', car: k }),
  });
  const ask = (p, k) => { if (!p) return; tellNow(); say({ t: 'ask', to: p.id, car: k }); tip(`Tu demandes la ${the(k)} à ${p.name}`, 4000); };
  online.on('stow', (k, p) => { if (p.cars[k]) p.cars[k].visible = false; });
  // where my cars stand: told when I leave one and when somebody arrives, so that friends see them even if they were not there
  const parked = () => Object.keys(city.garage).filter(k => k !== me.car && city.garage[k].visible && online.may(k) && !city.room).map(k => { const c = city.garage[k]; return [k, ...[c.position.x, c.position.y, c.position.z, c.rotation.y, c.rotation.x].map(v => Math.round(v * 100) / 100)]; });
  let wasIn = null; const tellCars = () => { if (id) say({ t: 'x', k: 'cars', d: parked() }); };
  city.hooks.push(() => { if (wasIn !== me.car) { const left = wasIn && !me.car; wasIn = me.car; if (left) tellCars(); } });
  online.on('cars', (list, p) => { if (Array.isArray(list)) for (const [k, x, y, z, h, up] of list.slice(0, 12)) if ((F.all[k] || parse(k)) && [x, y, z, h, up].every(Number.isFinite)) (parse(k) ? Promise.resolve(carOf(p, k)).then(() => new Promise(r => setTimeout(r, 400))) : F.load(k)).then(() => { const c = players.get(p.id) === p && p.car !== k && carOf(p, k); if (!c) return; c.visible = true; c.position.set(x, y, z); c.rotation.set(up, h, 0, 'YXZ'); }).catch(() => 0); });
  const card = el('div', { id: 'ask', hidden: true }); document.body.append(card); const asks = []; const nextAsk = () => { while (asks[0]?.call && (performance.now() - asks[0].at > 120e3 || !players.has(asks[0].i))) asks.shift(); const m = asks[0]; card.hidden = !m; if (!m) return; const done = f => () => { f(); asks.shift(); nextAsk(); }; if (m.call) return card.replaceChildren(el('p', {}, el('b', {}, m.name), ' t’appelle'), button('Le rejoindre', done(() => { const p = players.get(m.i); if (p) joinFriend(p); }), 'go'), button('Plus tard', done(() => say({ t: 'later', to: m.i })))); card.replaceChildren(el('p', {}, el('b', {}, m.name), ` te demande ta ${the(m.car)}`), button('Prêter', done(() => { if (me.car === m.car) city.leaveCar(); say({ t: 'lend', to: m.i, car: m.car }); }), 'go'), button('Non', done(() => say({ t: 'deny', to: m.i })))); city.snd.play('good', 1); };
  Object.assign(HEAR, {
    cast(m) { cast = m.c; }, became() { arrive(); },
    ask(m) { if (asks.some(a => !a.call && a.i === m.i)) asks.splice(asks.findIndex(a => !a.call && a.i === m.i), 1); asks.push(m); nextAsk(); }, deny(m) { tip(`${m.by} garde sa voiture`, 4000); }, cant(m) { tip({ away: 'Ce pote n’est plus en ligne.', busy: 'Il ne veut pas être dérangé pour l’instant.', one: 'Rends d’abord la voiture que tu as.', lent: 'Elle est déjà prêtée.', taken: 'Ce perso est déjà pris.' }[m.why], 4000); },
    lent(m) { tip(`${m.by} te prête sa ${the(m.car)}. Elle t’attend, touche « Conduire ».`, 7000); city.snd.play('good', 1); F.load(m.car).then(c => { if (mine.loan?.car !== m.car || me.car) return; const n = city.nearest(me.x, me.z, 120, w => w.drive && w.c !== 'service'); if (!n) return; c.position.set(n.x, city.groundY(n.x, n.z) + .02, n.z); c.rotation.set(0, PI / 2 - n.ang, 0, 'YXZ'); c.visible = true; }).catch(() => 0); },
    back(m) { tip(m.mine ? `${m.by} reprend sa ${the(m.car)}` : `${m.by} t’a rendu ta ${the(m.car)}`, 5000); },
  });
  // cars that are not mine to drive are not in my streets either
  let sorted = null; function sortCars() { if (!mine) return; for (const k in city.garage) if (!online.may(k)) { if (me.car === k) city.leaveCar(); if (!city.room) city.garage[k].visible = false; } const d = document.getElementById('garage'); for (const b of d.querySelectorAll('[data-car]')) { const k = b.dataset.car; b.hidden = !own(k) && mine.loan?.car !== k; b.classList.toggle('no', !online.may(k)); } if (mine.who !== sorted) { sorted = mine.who; const L = PERSOS[mine.who]?.cars ?? [], at = L === '*' ? null : L.slice(0, 2); if (!at) { for (const k of ['mx5', 'gr', 'moto']) if (online.may(k) && me.car !== k) { const h = city.homes[k]; if (h) { const c = city.garage[k]; c.position.copy(h.p); c.rotation.copy(h.r); c.visible = true; } } } else at.forEach((k, i) => F.load(k).then(c => { const h = city.homes[['mx5', 'gr'][i]]; if (mine.who !== 'epicier' || me.car === k || city.room) return; c.position.copy(h.p); c.rotation.copy(h.r); c.visible = true; }).catch(() => 0)); } }

  /* ---------- the "Potes" panel ---------- */
  const badgeN = el('b'), friends = el('button', { id: 'friends' }); friends.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2.300.8 3.500 2.700 3.500 5.500"/></svg>'; friends.append(el('span', {}, 'Potes '), badgeN); friends.setAttribute('aria-label', 'Potes'); document.getElementById('drive').after(friends);
  // always on screen: who is in town, how far, and whether they are free
  const ville = el('button', { id: 'ville', hidden: true, onclick: () => city.tel ? city.tel.toggle('potes') : friends.onclick() }); ville.setAttribute('aria-label', 'Joueurs connectés'); document.body.append(ville); let shown = '';
  const far = p => p.x === undefined ? '' : (d => d < 1000 ? `${round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`)(hypot(p.x - me.x, p.z - me.z));
  const badge = () => {
    badgeN.textContent = id ? players.size + 1 : ''; ville.hidden = solo || !mine; if (ville.hidden) return; const L = [...players.values()].map(p => [p, state(p)]), k = !id ? 'off' : JSON.stringify(L.map(([p, s]) => [p.name, s, far(p)])); if (k === shown) return; shown = k;
    if (!id) return ville.replaceChildren(el('span', {}, el('i', { className: 'away' }), stopped ? 'Déconnecté' : 'Reconnexion')); if (!L.length) return ville.replaceChildren(el('span', {}, el('i', { className: 'away' }), 'Seul en ville'));
    ville.replaceChildren(...L.slice(0, 3).map(([p, s]) => el('span', {}, el('i', { className: s.c }), el('b', {}, p.name), el('small', {}, s.t === 'Libre' ? far(p) : s.t))), ...(L.length > 3 ? [el('span', {}, `et ${L.length - 3} autres`)] : []));
  };
  const crew = el('dialog', { id: 'crew', tabIndex: -1 }), err = el('p', { className: 'err' }); crew.setAttribute('aria-label', 'Potes en ligne'); document.body.append(crew); for (const t of ['keydown', 'keyup']) crew.addEventListener(t, e => e.stopPropagation()); crew.onclick = e => { if (e.target === crew) crew.close(); };
  friends.onclick = () => { for (const k in city.keys) city.keys[k] = false; err.textContent = ''; if (id) home(); else if (token) { connect(); return tip('Je te reconnecte'); } else return choose(); openCrew(); };
  const openCrew = () => { crew.showModal(); crew.focus(); crew.scrollTop = 0; };
  const button = (s, f, c = '') => el('button', { type: 'button', className: c, onclick: f }, s), row = (name, sub, ...b) => el('li', {}, el('span', {}, name, ...(sub ? [el('br'), el('small', {}, sub)] : [])), ...b);
  let cast = null; const CAST = online.cast = Object.fromEntries(Object.entries(PERSOS).map(([k, P]) => [k, { t: P.titre, s: P.sub }]));
  online.shop = SHOP; const alone = online.alone = k => mine?.who !== k && ![...players.values()].some(p => p.who === k); online.nameOf = k => cast?.[k]?.n ?? PERSOS[k].n; city.cast = k => alone(k) ? makeHero({ who: k }) : null; online.who = () => mine?.who ?? null;
  // a shop of mine: its till, emptied by talking to the cashier
  online.till = d => { const s = d && places.find(p => p.k === 'ezymart' && hypot(p.x - d.x, p.z - d.z) < 12); return s && open(s) ? s : null; }; online.collect = () => { sentAt = 0; tell(performance.now(), true); say({ t: 'caisse' }); };
  // who do you want to be? One tap and you are in town; each character keeps their own progress
  const pickBox = el('dialog', { id: 'persos', tabIndex: -1 }), pickErr = el('p', { className: 'err' }); pickBox.setAttribute('aria-label', 'Choisir ton personnage'); document.body.append(pickBox); pickBox.oncancel = e => { if (!id) e.preventDefault(); }; for (const t of ['keydown', 'keyup']) pickBox.addEventListener(t, e => e.stopPropagation());
  // the three characters of one person are only shown on that person's own devices (or while nobody has them yet); everybody else makes their own
  const offered = () => Object.keys(PERSOS).filter(k => bag.keys[k] || mine?.who === k || solo || (PERSOS[k].libre ? !Object.keys(bag.keys).length && !mine?.who : cast?.[k] && !cast[k].pris && !Object.keys(bag.keys).length && !mine?.who));
  const making = (o = {}) => { const edit = !!o.look; pickBox.replaceChildren(creator({ el, button, portrait: city.portrait }, { title: edit ? 'Ton look' : 'Bienvenue à Brisbane', go: edit ? 'Garder ce look' : 'C’est parti', done: (n, look) => { if (edit) { say({ t: 'look', name: n, look }); return pickBox.close(); } play_('invite', { name: n, look }); }, back: edit || offered().length > 1 ? () => edit ? pickBox.close() : choose() : null, ...o }), pickErr, ...(edit || devCode ? [] : already())); if (!pickBox.open) { pickBox.showModal(); pickBox.focus(); } };
  // dev mode (server/dev.js), opened once with #dev=<code>, closed with #dev= : every character of the city. A pass (dev-…) is never written over the keys of this device
  let devCode = null; try { devCode = solo ? null : localStorage.getItem('brisbane.dev'); } catch { /* private browsing */ }
  const devAsk = (id, car) => fetch('/api/dev', { method: 'POST', body: JSON.stringify({ code: devCode, id, car }) }).then(r => r.status === 403 ? { why: 'code' } : r.json()).catch(() => ({ why: 'net' }));
  online.triche = () => devCode && id && mine && !own('triche') ? async () => { const r = await devAsk(id, 1); tip(r.ok ? 'La Triche est à toi. Prends-la dans Téléphone > Voitures.' : DEVNO[r.why] ?? DEVNO.net, 5000); return !!r.ok; } : null;
  const DEVNO = { code: 'Le code du mode dev n’est plus bon.', net: 'Le serveur ne répond pas. Réessaie.', taken: 'Ce perso est en ville en ce moment.', token: 'Ce perso n’existe plus.' };
  // a game started elsewhere: the private link of a character, or the one of the dev mode, pasted here (a game installed on the home screen cannot open a link)
  function pasted() {
    pickErr.textContent = ''; const field = el('input', { type: 'text', id: 'lien', autocomplete: 'off', placeholder: 'Colle ton lien ou ton code' }); field.setAttribute('aria-label', 'Ton lien ou ton code'); field.setAttribute('autocapitalize', 'off'); field.setAttribute('spellcheck', 'false');
    pickBox.replaceChildren(el('h2', {}, 'J’ai déjà une partie'), el('form', { className: 'coller', onsubmit: e => {
      e.preventDefault(); const t = field.value.trim(), m = t.match(/[#&](dev|perso)=([\w-]+)/) ?? t.match(/^()([\w-]{20,})$/); if (!m) { pickErr.textContent = 'Ce lien n’est pas bon. Colle-le en entier.'; return field.focus(); }
      if (m[1] === 'perso' || m[2].startsWith('dev-')) return enterAs(m[2], null); devCode = m[2]; try { localStorage.setItem('brisbane.dev', devCode); } catch { /* private browsing */ } devList();
    } }, el('p', {}, 'Le lien se copie sur ton autre appareil : Potes, puis « Continuer sur un autre appareil ».'), field, el('div', { className: 'row' }, el('button', { className: 'go', type: 'submit' }, 'Reprendre'), button('Retour', () => id ? pickBox.close() : choose(), 'quiet'))), pickErr); if (!pickBox.open) pickBox.showModal(); field.focus();
  }
  const already = () => solo ? [] : [button('J’ai déjà une partie', pasted, 'quiet')];
  async function devList() {
    city.ready?.(); pickErr.textContent = ''; const why = pickErr, ul = el('ul', { className: 'tous' }), fresh = () => { const k = bag.keys.invite; if (k) { (bag.lost ??= []).push({ k, id: bag.ids?.invite, who: 'invite', at: Date.now() }); delete bag.keys.invite; keep.save(bag); } };
    pickBox.replaceChildren(el('h2', {}, 'Mode dev : tous les persos'), el('div', { className: 'row' }, button('Nouveau perso', () => making({ done: (name, look) => { fresh(); enterAs(null, { name, look, who: 'invite' }); }, back: () => devList() }), 'quiet'), ...(id ? [button('Retour', () => pickBox.close(), 'quiet')] : [])), why, ul); if (!pickBox.open) { pickBox.showModal(); pickBox.focus(); }
    const r = await devAsk(); if (!r.L) { why.textContent = DEVNO[r.why] ?? DEVNO.net; if (r.why === 'code') { devCode = null; try { localStorage.removeItem('brisbane.dev'); } catch { /* private browsing */ } ul.replaceWith(button('Continuer sans', () => token ? (pickBox.close(), connect()) : choose())); } return; }
    const cash = n => `${Math.round(n).toLocaleString('fr')} $`;
    ul.replaceChildren(...r.L.map(q => { const b = button(q.id === id ? 'Tu y es' : q.on ? 'En ville' : 'Jouer', async () => { b.disabled = true; const a = await devAsk(q.id); if (a.token) return enterAs(a.token, null); b.disabled = false; why.textContent = DEVNO[a.why] ?? DEVNO.net; }); b.disabled = q.on || q.id === id; return row(q.n, `${PERSOS[q.who]?.titre ?? 'Sans rôle'} · ${cash(q.cash)} sur lui · ${cash(q.banque)} en banque · ${q.autos} voiture${q.autos > 1 ? 's' : ''} achetée${q.autos > 1 ? 's' : ''} · vu le ${new Date(q.seen).toLocaleString('fr', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, b); }));
  }
  function choose() {
    if (devCode) return void devList();
    city.ready?.(); pickErr.textContent = ''; const ask = () => solo ? Promise.resolve() : fetch(`/api/cast${code ? `?code=${encodeURIComponent(code)}` : ''}`).then(r => r.json()).then(c => { cast = c; }).catch(() => 0), L = offered();
    if (L.length === 1 && L[0] === 'invite' && !bag.keys.invite && mine?.who !== 'invite') { making(); return void ask().then(() => { if (offered().length > 1 && pickBox.querySelector('#nom')?.value === '') cards_(); }); }
    cards_();
  }
  function cards_() {
    pickErr.textContent = ''; const marks = [], cards = el('div', { className: 'cards' }); for (const [k, P] of Object.entries(PERSOS)) { if (!offered().includes(k)) continue; const now = mine?.who === k && id, b = button('', () => play_(k), 'card'); b.dataset.who = k; const im = el('img', { alt: '' }); im.src = city.portrait(k === mine?.who ? mine.look : P.look); b.append(im, el('b', {}, now ? mine.name : P.n), el('small', {}, P.sub), el('span', {}, now ? 'Continuer' : bag.keys[k] ? 'Reprendre' : 'Commencer')); const mark = () => { const c = cast?.[k], gone = !!c?.by && c.by !== id && c.by !== bag.ids?.[k]; b.disabled = gone; if (c?.n && !now) b.querySelector('b').textContent = c.n; if (gone) b.querySelector('span').textContent = 'Déjà en ville'; }; mark(); marks.push(mark); cards.append(b); } cards.style.setProperty('--n', Math.max(2, cards.children.length));
    const there = el('p', { className: 'there', hidden: true }); marks.push(() => { const L = Object.keys(PERSOS).filter(k => cast?.[k]?.on && cast[k].by !== id && cast[k].by !== bag.ids?.[k]).map(online.nameOf); there.hidden = solo || !cast; there.textContent = L.length ? `En ville maintenant : ${L.join(', ')}` : 'Personne en ville pour l’instant'; });
    pickBox.replaceChildren(el('h2', {}, 'Tu joues qui ?'), there, cards, pickErr, ...already(), ...(id ? [button('Retour', () => pickBox.close(), 'quiet')] : [])); if (!pickBox.open) { pickBox.showModal(); pickBox.focus(); }
    if (!solo) fetch(`/api/cast${code ? `?code=${encodeURIComponent(code)}` : ''}`).then(r => r.json()).then(c => { cast = c; for (const f of marks) f(); }).catch(() => 0);
  }
  function play_(k, as) { if (id && mine?.who === k) return pickBox.close(); if (k === 'invite' && !as && !bag.keys.invite) return making(id && mine && !mine.who ? { name: mine.name } : {}); if (id && mine && !mine.who) { pickBox.close(); say({ t: 'look', name: as?.name ?? mine.name, look: as?.look ?? { ...PERSOS[k].look, ...mine.look } }); return say({ t: 'who', who: k }); } bag.keys[k] ? enterAs(bag.keys[k], null) : enterAs(null, { name: PERSOS[k].n, look: PERSOS[k].look, ...as, who: k }); }
  function enterAs(key, who) { if (me.car) city.leaveCar(true); wait = 1000; first = true; dressed = ''; token = key; draft = who; for (const c in city.garage) city.garage[c].visible = false; sorted = null; mine = null; connect(); }
  function form() {
    const name = el('input', { type: 'text', maxLength: 16, value: mine.name, autocomplete: 'off', placeholder: 'Ton pseudo' }), f = el('form', { className: 'perso', onsubmit: e => { e.preventDefault(); const n = name.value.trim(); if (!n) { err.textContent = 'Choisis un pseudo.'; return name.focus(); } say({ t: 'look', name: n, look: mine.look }); crew.close(); } }, el('label', {}, 'Pseudo', name), err, el('button', { className: 'go' }, 'Enregistrer')), home_ = places.find(p => p.k === 'planque' && open(p)); const free_ = PERSOS[mine.who]?.libre;
    crew.replaceChildren(el('h2', {}, 'Mon perso'), el('p', {}, 'Le visage, le corps et la tenue se changent devant le miroir de ta planque.'), ...(free_ && !home_ ? [button('Changer de look', () => { crew.close(); making({ name: mine.name, look: { ...mine.look } }); }, 'go')] : []), ...(home_ ? [button('Aller au miroir', () => { crew.close(); visit(home_); }, 'go')] : []), f, el('div', { className: 'row' }, button('Retour', () => home(), 'quiet'), ...(devCode || offered().length > 1 ? [button('Changer de perso', () => { crew.close(); choose(); }, 'quiet')] : []), ...(solo || devCode ? [] : [button('Reprendre une autre partie', () => { crew.close(); pasted(); }, 'quiet')]), ...(!solo && !free_ || passing() ? [] : [button('Effacer ce perso', e => { const b = e.currentTarget; if (b.sure) { say({ t: 'forget' }); delete bag.keys[mine.who]; bag.cur = null; keep.save(bag); token = null; mine = null; stopped = true; crew.close(); id = null; tip('Perso effacé'); choose(); } else { b.sure = true; b.textContent = 'Toucher encore pour tout effacer'; } }, 'quiet')])));
  }
  const copy = async (s, done) => { try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ url: s }); else { await navigator.clipboard.writeText(s); tip(done); crew.close(); } } catch (e) { if (e.name !== 'AbortError') prompt('Copie ce lien', s); } };
  function home() {
    const list = (...x) => el('ul', {}, ...x), others = [...players.values()], p = (s) => el('p', {}, s);
    crew.replaceChildren(el('h2', {}, mine.name), p(`${city.money?.text() ?? 0} en poche, ${mine.ibis.length} ibis dorés sur ${world.ibis.length}`),
      el('h3', {}, 'En ville maintenant'), others.length ? list(...others.map(o => row(o.name, CAST[o.who]?.t ?? 'De passage', button('Rejoindre', () => { joinFriend(o); crew.close(); })))) : p(solo ? 'Tu joues seul ici. Le jeu à plusieurs marche sur l’adresse en ligne.' : 'Personne d’autre pour l’instant.'), solo ? '' : button('Inviter un pote', () => copy(location.origin + location.pathname + (code ? `#invite=${encodeURIComponent(code)}` : ''), 'Lien copié'), 'go'),
      el('h3', {}, 'Planques'), list(...mine.hide.map(h => row(h.n, 'À toi', button('Y aller', () => { teleport(h.x, h.y, h.z, h.h); crew.close(); }), button('Retirer', () => say({ t: 'unhide', id: h.id })))), ...mine.guest.map(h => row(h.n, `Planque de ${h.of}`, button('Y aller', () => { teleport(h.x, h.y, h.z, h.h); crew.close(); })))));
    if (mine.hide.length < 3) { const n = el('input', { type: 'text', maxLength: 24, placeholder: 'Nom de la planque', autocomplete: 'off' }); n.setAttribute('aria-label', 'Nom de la planque'); crew.append(el('form', { onsubmit: e => { e.preventDefault(); if (me.car || city.view.sky) { err.textContent = 'Descends d’abord dans la rue, à pied.'; return; } tellNow(); say({ t: 'hide', n: n.value }); } }, n, el('button', { className: 'go' }, 'Planque ici, où je suis'), err), el('p', { style: 'margin-top:12px' }, 'Personne ne voit tes planques, sauf les potes que tu y amènes. Évite de donner ta vraie adresse.')); }
    crew.append(el('h3', {}, 'Lieux'), list(...places.filter(s => !secret(s)).map(s => row(s.n, SUB(s), button('Itinéraire', () => { crew.close(); city.go(aim(s)); }), ...(WALK.has(s.k) ? [] : [button('Entrer', () => { crew.close(); visit(s); })])))),
      el('div', { className: 'row' }, button('Mon perso', () => form(), 'quiet'), ...(solo ? [] : [button('Continuer sur un autre appareil', () => copy(`${location.origin}${location.pathname}#perso=${token}`, 'Lien copié. Garde-le pour toi, il ouvre ton perso.'), 'quiet')]), button('Fermer', () => crew.close(), 'quiet')));
  }
  const aim = s => ({ x: s.p[0], z: s.p[1], n: s.n, lieu: s.id }), WALK = new Set(['ezymart', 'mickey', 'armurerie', 'banque', 'hopital', 'police', 'cafe', 'chantier', 'bus', 'depot', 'bijou', 'salon', 'preteur', 'papiers', 'loc', 'casse']), SUB = s => s.k === 'garage' ? 'Peinture, tuning, et plus d’étoiles' : s.k === 'loc' ? 'Vélo, scooter, moto, voiture' : s.k === 'casse' ? 'Rachète les voitures, sans question' : s.k === 'preteur' ? 'Prête du cash, avec intérêts' : s.k === 'papiers' ? 'Impressions, et autres services' : s.k === 'mode' ? s.shop === 'foot' ? 'Baskets à essayer' : 'Vêtements à essayer' : s.k === 'auto' ? s.shop === 'kev' ? 'Voitures d’occasion, reprise de la tienne' : 'Voitures de luxe' : s.k === 'salon' ? 'Une heure pour souffler' : s.k === 'depot' ? 'Rachète surtout l’électronique' : s.k === 'bijou' ? 'Rachète montres et bijoux, au meilleur prix' : s.k === 'met' ? 'Salle française, techno, latino et balcon' : s.k === 'rooftop' ? 'Restaurant, bar et piscine au 12e étage' : s.k === 'hostel' ? 'Un lit, du boulot, du monde' : s.k === 'cafe' ? 'Plonge et livraisons' : s.k === 'chantier' ? 'Manœuvre, bien payé' : s.k === 'bus' ? 'Tes 88 jours de ferme' : s.k === 'planque' && !open(s) ? 'À louer' : s.k === 'mickey' ? 'Vend des clopes, rachète tes trouvailles' : s.k === 'hopital' ? 'Tu t’y réveilles après un K.O.' : s.k === 'police' ? 'À éviter quand on te cherche' : s.k === 'banque' ? 'Déposer et retirer ton argent' : s.k === 'armurerie' ? 'Armes et munitions' : s.k === 'cercle' ? open(s) ? 'Membre, la grande table t’est ouverte' : 'Blackjack et roulette, ouvert à tous' : s.k === 'hertz' ? 'Tes voitures de location, et de la place pour les autres' : s.k === 'parking' ? 'Tes voitures au même endroit' : s.k === 'planque' ? 'Lit, miroir, penderie' : 'Ta boutique. La caisse se relève auprès du caissier';

  /* What a phone or a menu needs, ready to display; every action is a function to call on tap.
     online.on('change', f) calls f whenever something here moved on. */
  online.phone = () => id && mine ? {
    me: { name: mine.name, role: mine.role, jetons: mine.inv.jetons ?? 0, ibis: mine.ibis.length, ibisTotal: world.ibis.length, who: mine.who, titre: CAST[mine.who]?.t ?? 'De passage', busy }, setBusy(v) { busy = v; try { localStorage.setItem('brisbane.busy', v ? '1' : '0'); } catch { /* private browsing */ } tellState(); changed(); }, invite: () => copy(location.origin + location.pathname + (code ? `#invite=${encodeURIComponent(code)}` : ''), 'Lien copié, envoie-le à ton pote'), loan: mine.loan, solo, soon: PERSOS[mine.who]?.bientot ?? [], change: choose,
    friends: [...players.values()].map(o => ({ id: o.id, name: o.name, role: o.role, gang: o.gang, mate: !!o.gang && o.gang.id === mine.gang?.id, titre: CAST[o.who]?.t ?? 'De passage', car: o.car || null, state: state(o).t, dispo: state(o).c, call: () => callFriend(o), x: o.x, z: o.z, metres: o.x === undefined ? null : round(hypot(o.x - me.x, o.z - me.z)), join: () => joinFriend(o), route: () => city.go({ x: o.x, z: o.z, n: o.name }) })),
    hideouts: [...mine.hide.map(h => [h, null]), ...mine.guest.map(h => [h, h.of])].map(([h, of]) => ({ id: h.id, name: h.n, owner: of, x: h.x, z: h.z, go: () => teleport(h.x, h.y, h.z, h.h), route: () => city.go({ x: h.x, z: h.z, n: h.n }), remove: of ? null : () => say({ t: 'unhide', id: h.id }) })),
    places: places.filter(s => !secret(s)).map(s => ({ id: s.id, name: s.n, kind: s.k, sub: SUB(s), open: open(s), x: s.x, z: s.z, go: WALK.has(s.k) ? null : () => visit(s), route: () => city.go(aim(s)) })),
    gang: mine.gang ?? null, asked: online.asked ?? null, band: (what, d = {}) => { say({ t: 'gang', do: what, ...d }); if (what === 'join') online.asked = null; }, me_: id,
    canHide: mine.hide.length < 3, hide: n => { tellNow(); say({ t: 'hide', n }); },
  } : null;
  online.open = () => friends.onclick(); online.enterParking = enter; online.look = () => mine?.look; Object.defineProperty(online, 'token', { get: () => token });

  city.hooks.push((dt, T) => { const now = performance.now(); tell(now); tellRoom(now); together(dt, T); if (city.room) return; for (const p of players.values()) show(p, dt, T); items(T, now); nearby(T, now); });
  import('./friends.js').then(m => m.start(city, online)).catch(e => console.error('friends.js', e));
  badge(); if (token && !devCode) connect(); else choose(); resume(city, online);
}
