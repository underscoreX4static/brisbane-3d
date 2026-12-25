// The shared world: one Durable Object holds everyone who is connected, and remembers characters, hideouts, unlocks and loot.
import { DurableObject } from 'cloudflare:workers';
import world from '../public/world.json';
import { RICH, START, play } from '../public/rules.js';
import { v as VERSION } from '../dist/version.json';

const MAX_ONLINE = 24, MAX_PLAYERS = 500, MAX_HIDEOUTS = 3, NEAR = 6, PICK = 6, RESPAWN = 10 * 60e3;
/* The three characters. One player at a time has each; the driver is the one who owns cars ('pilote'). First names are never written here:
   the Worker's CAST secret may hold them, {"chauffeur":"…"}, and they are only sent when an INVITE code protects the city. */
const CAST = ['chauffeur', 'serveur', 'epicier'], roleOf = who => who === 'chauffeur' ? 'pilote' : 'joueur', KEPT = 3 * 86400e3;
const TOPICS = new Set(['ball', 'shot', 'hit', 'stow', 'cars']), CAR = /^[a-z0-9]{1,12}$/, SCOOTER = 'lime', TAXI = 'uber';
const LOOKS = { jacket: /^#[0-9a-f]{6}$/i, jean: /^#[0-9a-f]{6}$/i, hair: /^#[0-9a-f]{6}$/i };
const num = v => typeof v === 'number' && Number.isFinite(v), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const text = (v, n) => String(v ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const secret = n => hex(crypto.getRandomValues(new Uint8Array(n)).buffer);
const digest = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const cleanLook = l => Object.fromEntries(Object.entries(LOOKS).filter(([k, r]) => r.test(l?.[k])).map(([k]) => [k, l[k]]));

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/health') return Response.json({ online: true });
    if (url.pathname === '/api/cast') return Response.json(await env.WORLD.getByName('brisbane').cast(url.searchParams.get('code')), { headers: { 'Cache-Control': 'no-store' } });
    if (url.pathname === '/api/live') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
      const from = req.headers.get('Origin'); if (!from || new URL(from).host !== url.host) return new Response('Origine refusée', { status: 403 });
      return env.WORLD.getByName('brisbane').fetch(req);
    }
    return url.pathname.startsWith('/api/') ? new Response('Introuvable', { status: 404 }) : env.ASSETS.fetch(req);
  },
};

export class World extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.live = new Map(); this.rate = new WeakMap();
    this.sql.exec('CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, tok TEXT UNIQUE, name TEXT, data TEXT, seen INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS taken (id TEXT PRIMARY KEY, until INTEGER)');
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(), kept = a && this.load(a.id); if (kept) this.live.set(a.id, { ws, id: a.id, p: a.p, at: 0, ...kept }); }   // back from hibernation
  }
  load(id) { const r = this.sql.exec('SELECT name, data FROM players WHERE id = ?', id).toArray()[0]; return r && { name: r.name, data: JSON.parse(r.data) }; }
  save(o) { o.data.pos = o.p?.slice(0, 4) ?? o.data.pos; this.sql.exec('UPDATE players SET name = ?, data = ?, seen = ? WHERE id = ?', o.name, JSON.stringify(o.data), Date.now(), o.id); }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch { /* the socket is closing */ } }
  all(m, but) { const s = JSON.stringify(m); for (const o of this.live.values()) if (o.id !== but) try { o.ws.send(s); } catch { /* closing */ } }
  card(o) { return { id: o.id, name: o.name, role: o.data.role, who: o.data.who ?? null, look: o.data.look, p: o.p }; }

  // What one player may know. Someone else's hideout is only listed once its owner has brought them there.
  mine(o) {
    const d = o.data, guest = [];
    for (const k of d.keys) if (k.startsWith('h:')) { const [, owner, hid] = k.split(':'), q = this.live.get(owner) ?? this.load(owner), h = q?.data.hide.find(h => h.id === hid); if (h) guest.push({ ...h, of: q.name }); }
    return { t: 'me', name: o.name, role: d.role, who: d.who ?? null, look: d.look, hide: d.hide, guest, keys: d.keys.filter(k => !k.startsWith('h:')), inv: d.inv, ibis: d.ibis, lent: d.lent ?? {}, loan: d.loan ?? null };
  }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 2000) return ws.close(1009, 'trop long');
    const now = Date.now(), r = this.rate.get(ws) ?? { n: 60, t: now }; r.n = Math.min(60, r.n + (now - r.t) * .04) - 1; r.t = now; this.rate.set(ws, r); if (r.n < 0) return;
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    const id = ws.deserializeAttachment()?.id, o = this.live.get(id);
    if (!id) return m.t === 'join' ? this.join(ws, m) : undefined;
    if (!o || o.ws !== ws) return;
    if (m.t === 's') return this.moved(o, m.p, now);
    if (m.t === 'x') { if (TOPICS.has(m.k)) this.all({ t: 'x', i: id, k: m.k, d: m.d }, id); return; }
    if (m.t === 'pay' || m.t === 'add') { const n = m.n, ok = Number.isInteger(n) && n > 0 && n <= 1e6 && (m.t === 'add' || n <= this.money(o)); if (ok) { this.gain(o, m.t === 'add' ? n : -n); this.save(o); } return this.send(ws, { t: 'cash', r: m.r, ok, m: this.money(o) }); }
    if (m.t === 'play') { const g = String(m.g), r = play(g, o.data.play?.[g] ?? null, m.a, this.money(o)); if (!r.why && (r.delta || m.a.do !== 'look')) { this.gain(o, r.delta); (o.data.play ??= {})[g] = r.state; this.save(o); } return this.send(ws, { t: 'cash', r: m.r, ok: !r.why, why: r.why, v: r.view, m: this.money(o) }); }
    if (m.t === 'pick') return this.pick(o, String(m.id), now);
    if (m.t === 'hide') return this.hide(o, m);
    if (m.t === 'unhide') { o.data.hide = o.data.hide.filter(h => h.id !== m.id); this.save(o); this.send(ws, this.mine(o)); for (const q of this.live.values()) if (q.data.keys.includes(`h:${id}:${m.id}`)) this.send(q.ws, this.mine(q)); return; }
    if (m.t === 'look') { o.name = text(m.name, 16) || o.name; o.data.look = cleanLook(m.look); this.save(o); this.send(ws, this.mine(o)); return this.all({ t: 'in', o: this.card(o) }, id); }
    if (m.t === 'who') return this.become(o, m.who);
    if (m.t === 'ask') return this.ask(o, m);
    if (m.t === 'lend') return this.lend(o, m);
    if (m.t === 'deny') { const q = this.live.get(m.to); if (q?.data.asked?.of === id) { q.data.asked = null; this.save(q); this.send(q.ws, { t: 'deny', by: o.name }); } return; }
    if (m.t === 'back') return this.back(o, m.car);
    if (m.t === 'forget') { if (o.data.loan) this.back(o, o.data.loan.car); for (const k of Object.keys(o.data.lent ?? {})) this.back(o, k); this.sql.exec('DELETE FROM players WHERE id = ?', id); this.live.delete(id); this.all({ t: 'out', i: id }); return ws.close(4003, 'effacé'); }
  }
  async join(ws, m) {
    let row, token; const tok = typeof m.token === 'string' && m.token.length < 100 ? await digest(m.token) : null;
    if (tok) { row = this.sql.exec('SELECT id FROM players WHERE tok = ?', tok).toArray()[0]; if (!row) return this.send(ws, { t: 'no', why: 'token' }); }
    else {
      const name = text(m.name, 16); if (!name) return this.send(ws, { t: 'no', why: 'name' });
      if (this.env.INVITE && m.code !== this.env.INVITE) return this.send(ws, { t: 'no', why: 'code' });
      if (this.sql.exec('SELECT COUNT(*) n FROM players').one().n >= MAX_PLAYERS) return this.send(ws, { t: 'no', why: 'full' });
      const who = CAST.includes(m.who) ? m.who : null; if (who && !this.claim(who)) { this.send(ws, { t: 'cast', c: this.cast(m.code) }); return this.send(ws, { t: 'no', why: 'taken' }); }
      token = secret(20); const th = await digest(token); row = { id: secret(5) };
      this.sql.exec('INSERT INTO players VALUES (?, ?, ?, ?, ?)', row.id, th, name, JSON.stringify({ role: roleOf(who), who, born: Date.now(), look: cleanLook(m.look), hide: [], keys: [], inv: { jetons: START }, ibis: [], pos: null }), Date.now());
    }
    const old = this.live.get(row.id); if (!old && this.live.size >= MAX_ONLINE) return this.send(ws, { t: 'no', why: 'full' });
    if (old) { this.live.delete(row.id); this.save(old); old.ws.close(4001, 'ouvert ailleurs'); }
    const o = { ws, id: row.id, p: null, at: 0, ...this.load(row.id) }; o.p = o.data.pos ? [...o.data.pos, 0, '', 0, 0] : null; ws.serializeAttachment({ id: o.id, p: o.p }); this.live.set(o.id, o);
    const now = Date.now(); this.sql.exec('DELETE FROM taken WHERE until < ?', now);
    this.send(ws, { t: 'welcome', v: VERSION, id: o.id, token, pos: o.data.pos, players: [...this.live.values()].filter(q => q !== o).map(q => this.card(q)), taken: this.sql.exec('SELECT id, until FROM taken').toArray().map(r => [r.id, r.until - now]) });
    this.send(ws, this.mine(o)); this.send(ws, { t: 'cast', c: this.cast(this.env.INVITE) }); this.all({ t: 'in', o: this.card(o) }, o.id);
  }
  // who has a character: whoever plays it now, or did in the last three days; someone who only had a look gives it back after a quarter of an hour
  holder(who) { for (const r of this.sql.exec("SELECT id, seen, json_extract(data, '$.born') born FROM players WHERE json_extract(data, '$.who') = ? ORDER BY seen DESC", who)) if (this.live.has(r.id) || r.seen > Date.now() - (r.seen - (r.born ?? 0) > 6e5 ? KEPT : 9e5)) return r.id; return null; }
  claim(who, me) { const h = this.holder(who); if (h && h !== me) return false; for (const r of this.sql.exec("SELECT id, data FROM players WHERE json_extract(data, '$.who') = ?", who).toArray()) if (r.id !== me) this.sql.exec('UPDATE players SET data = ? WHERE id = ?', JSON.stringify({ ...JSON.parse(r.data), who: null, role: 'joueur', lent: {} }), r.id); return true; }
  cast(code) { let names = {}; if (this.env.INVITE && code === this.env.INVITE) try { names = JSON.parse(this.env.CAST ?? '{}'); } catch { /* badly written secret */ } return Object.fromEntries(CAST.map(k => { const h = this.holder(k); return [k, { by: h, on: this.live.has(h), n: text(names[k], 16) || undefined }]; })); }
  become(o, who) {
    if (!CAST.includes(who) || o.data.who === who) return; if (!this.claim(who, o.id)) { this.send(o.ws, { t: 'cast', c: this.cast(this.env.INVITE) }); return this.send(o.ws, { t: 'cant', why: 'taken' }); }
    if (o.data.loan) this.back(o, o.data.loan.car); for (const k of Object.keys(o.data.lent ?? {})) this.back(o, k);
    o.data.who = who; o.data.role = roleOf(who); this.save(o); this.tellMine(o); this.send(o.ws, { t: 'became', who }); this.all({ t: 'in', o: this.card(o) }, o.id); this.all({ t: 'cast', c: this.cast(this.env.INVITE) });
  }
  // p = [x, y, z, heading, speed, car, jump, steer]
  moved(o, p, now) {
    if (!Array.isArray(p) || p.length !== 8 || !p.every((v, i) => i === 5 ? typeof v === 'string' && /^[a-z0-9]{0,12}$/.test(v) : num(v) && Math.abs(v) < 5000)) return;
    if (!this.may(o, p[5])) p = p.with(5, '');
    o.p = p; o.ws.serializeAttachment({ id: o.id, p }); this.all({ t: 's', i: o.id, p }, o.id);
    if (now - o.at < 1000) return; o.at = now; this.together(o); if (now - (o.saved ?? 0) > 60e3) { o.saved = now; this.save(o); }
  }
  /* Cars belong to a Pilote. Anyone else drives one only while its owner lends it; e-scooters are for everyone. */
  may(o, k) { return !k || k === SCOOTER || k === TAXI || (o.data.role === 'pilote' ? !o.data.lent?.[k] : o.data.loan?.car === k); }
  person(id) { const o = this.live.get(id); if (o) return o; const d = this.load(id); return d && { id, ...d }; }
  /* Play money: whole dollars. For now a player may create as much as they like ('add'); the games are decided here. */
  money(o) { return o.data.inv.jetons ?? 0; }
  gain(o, n) { o.data.inv.jetons = Math.max(0, Math.min(RICH, this.money(o) + n)); }
  tellMine(o) { if (o.ws) this.send(o.ws, this.mine(o)); }
  ask(o, m) {
    const q = this.live.get(m.to), no = why => this.send(o.ws, { t: 'cant', why }); if (typeof m.car !== 'string' || !CAR.test(m.car) || m.car === SCOOTER || m.car === TAXI || o.data.role === 'pilote') return; if (!q || q.data.role !== 'pilote') return no('away'); if (o.data.loan) return no('one'); if (q.data.lent?.[m.car]) return no('lent');
    o.data.asked = { of: q.id, car: m.car }; this.save(o); this.send(q.ws, { t: 'ask', i: o.id, name: o.name, car: m.car });
  }
  lend(o, m) {
    const q = this.live.get(m.to), a = q?.data.asked; if (!a || a.of !== o.id || a.car !== m.car || q.data.loan || o.data.role !== 'pilote' || o.data.lent?.[a.car]) return;
    q.data.asked = null; q.data.loan = { of: o.id, n: o.name, car: a.car }; o.data.lent = { ...o.data.lent, [a.car]: { id: q.id, n: q.name } }; this.save(o); this.save(q); this.tellMine(o); this.tellMine(q); this.send(q.ws, { t: 'lent', by: o.name, car: a.car });
  }
  back(o, k) {                                                               // the owner takes it back, or the friend returns it
    const mine = o.data.loan?.car === k, other = this.person(mine ? o.data.loan.of : o.data.lent?.[k]?.id), owner = mine ? other : o, friend = mine ? o : other; if (!mine && !o.data.lent?.[k]) return;
    if (owner?.data.lent) { const { [k]: _, ...rest } = owner.data.lent; owner.data.lent = rest; this.save(owner); this.tellMine(owner); } if (friend?.data.loan?.car === k) { friend.data.loan = null; this.save(friend); this.tellMine(friend); }
    if (other?.ws) this.send(other.ws, { t: 'back', by: o.name, car: k, mine: !mine });
  }
  has(o, place) { return place.for === o.data.role || o.data.keys.includes(place.id); }
  // Being at a place together with someone who has access opens it for good. A hideout only opens with its owner.
  together(o) {
    const at = q => q.p && [q.p[0], q.p[2]], near = [...this.live.values()].filter(q => q !== o && q.p && dist(at(q), at(o)) < NEAR * 2);
    const open = (q, by, key, name) => { if (q.data.keys.includes(key)) return; q.data.keys.push(key); this.save(q); this.send(q.ws, this.mine(q)); this.send(q.ws, { t: 'open', by: by.name, name }); this.send(by.ws, { t: 'opened', to: q.name, name }); };
    for (const q of near) for (const [a, b] of [[o, q], [q, o]]) {
      for (const s of world.places) if (this.has(a, s) && !this.has(b, s) && dist(at(a), s.p) < NEAR && dist(at(b), s.p) < NEAR) open(b, a, s.id, s.n);
      for (const h of a.data.hide) if (dist(at(a), [h.x, h.z]) < NEAR && dist(at(b), [h.x, h.z]) < NEAR) open(b, a, `h:${a.id}:${h.id}`, h.n);
    }
  }
  pick(o, id, now) {
    if (!o.p) return; const at = [o.p[0], o.p[2]], bird = world.ibis.find(q => q.id === id), it = world.loot.find(q => q.id === id);
    if (bird) { if (o.data.ibis.includes(id) || dist(at, bird.p) > PICK) return; o.data.ibis.push(id); this.save(o); this.send(o.ws, { t: 'got', k: 'ibis', n: o.data.ibis.length, of: world.ibis.length }); return this.send(o.ws, this.mine(o)); }
    if (!it || dist(at, it.p) > PICK) return; const was = this.sql.exec('SELECT until FROM taken WHERE id = ?', id).toArray()[0]; if (was && was.until > now) return;
    this.sql.exec('INSERT OR REPLACE INTO taken VALUES (?, ?)', id, now + RESPAWN); o.data.inv[it.k] = (o.data.inv[it.k] ?? 0) + it.n; this.save(o);
    this.all({ t: 'taken', id, ms: RESPAWN }); this.send(o.ws, { t: 'got', k: it.k, n: it.n }); this.send(o.ws, this.mine(o));
  }
  hide(o, m) {
    if (!o.p || o.data.hide.length >= MAX_HIDEOUTS) return; const [x, y, z, h] = o.p;
    o.data.hide.push({ id: secret(3), n: text(m.n, 24) || 'Planque', x, y, z, h }); this.save(o); this.send(o.ws, this.mine(o)); this.together(o);
  }
  gone(ws) { const id = ws.deserializeAttachment()?.id, o = this.live.get(id); if (!o || o.ws !== ws) return; this.save(o); this.live.delete(id); this.all({ t: 'out', i: id }); }
  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
}
