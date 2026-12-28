// The shared world: one Durable Object holds everyone who is connected, and remembers characters, hideouts, unlocks and loot.
import { DurableObject } from 'cloudflare:workers';
import world from '../public/world.json';
import { RICH, START, play, pockets } from '../public/rules.js';
import { HOSPITAL, dopeFine, around, bill, collect, deal, fine, gain, hasMoney, inPocket, openAccount, pieces, spend, strip } from '../public/trade.js';
import { begin, close, live, pass, rest, usable } from '../public/vie.js';
import { KEYS, clean, file, number, settle, tels, works } from '../public/telephone.js';
import { allowed, parse, wheels } from '../public/roues.js';
import { shade } from '../public/ombre.js';
import { caught, net, run } from '../public/four.js';
import { dope } from '../public/drogue.js';
import courses from '../public/courses.json';
import { work } from '../public/travail.js';
import { race } from '../public/epreuves.js';
import { fait, lot } from '../public/carriere.js';
import { PERSOS, has, owns, restyle, till } from '../public/persos.js';
import { Table21, tableAt } from '../public/table21.js';
import { shop, wear } from '../public/mode.js';
import { garage, shown } from '../public/tuning.js';
import { filon, pulse, raced } from '../public/filons.js';
import { give } from './dons.js';
import { holds, spare } from './cles.js';
import * as dev from './dev.js';
import { v as VERSION } from '../dist/version.json';

const MAX_ONLINE = 24, MAX_PLAYERS = 500, MAX_HIDEOUTS = 3, NEAR = 6, PICK = 6, RESPAWN = 10 * 60e3, DROPLIFE = 5 * 60e3;
/* The three characters (persos.js). Everybody keeps a life of their own with each of them, but in the city there is only one of each at a time.
   The Worker's CAST secret may hold the names to show, {"chauffeur":"…"}; they are only sent when an INVITE code protects the city. */
const CAST = Object.keys(PERSOS), roleOf = who => who === 'chauffeur' ? 'pilote' : 'joueur';
const TOPICS = new Set(['ball', 'shot', 'hit', 'act', 'stow', 'cars', 'flics', 'panier']), CAR = /^[a-z0-9]{1,12}$/, SCOOTER = 'lime', TAXI = 'uber';
/* A phone that falls asleep can leave a dead connection behind: every client pings every 25 s, and one that has been silent this long is gone. */
const SILENT = 150e3;
// four parcels in each entrance hall: h…-0 to h…-3
const inside = id => { const [h, n] = id.split('-'), q = /^[0-3]$/.test(n ?? '') && world.halls.find(q => q.id === h); return q ? { id, p: q.p, hall: 1 } : undefined; };
const num = v => typeof v === 'number' && Number.isFinite(v), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const text = (v, n) => String(v ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const secret = n => hex(crypto.getRandomValues(new Uint8Array(n)).buffer);
const digest = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/health') return Response.json({ online: true });
    if (url.pathname === '/api/cast') return Response.json(await env.WORLD.getByName('brisbane').cast(url.searchParams.get('code')), { headers: { 'Cache-Control': 'no-store' } });
    if (url.pathname === '/api/dev' && req.method === 'POST') { const m = await req.json().catch(() => null), r = typeof m?.code === 'string' && m.code.length < 100 && dev.master(env, await digest(m.code)) ? await env.WORLD.getByName('brisbane').dev(m.id, m.car) : null; return Response.json(r ?? {}, { status: r ? 200 : 403, headers: { 'Cache-Control': 'no-store' } }); }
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
    super(ctx, env); this.sql = ctx.storage.sql; this.live = new Map(); this.tables = new Map(); this.rate = new WeakMap();
    this.sql.exec('CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, tok TEXT UNIQUE, name TEXT, data TEXT, seen INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS loot (id TEXT PRIMARY KEY, x REAL, y REAL, z REAL, n INTEGER, sac TEXT, until INTEGER)');      // cash and goods lying in the street
    this.sql.exec('CREATE TABLE IF NOT EXISTS gangs (id TEXT PRIMARY KEY, name TEXT UNIQUE, data TEXT)');      // data: { c: colour, boss, m: [player ids] }
    this.sql.exec('CREATE TABLE IF NOT EXISTS taken (id TEXT PRIMARY KEY, until INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS lignes (num TEXT PRIMARY KEY, id TEXT)');      // which player a phone number belongs to
    try { give(this.sql); } catch (e) { console.error('dons.js', e); } spare(this.sql); dev.setup(this.sql);      // before anybody is loaded
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(), kept = a && this.load(a.id); if (kept) this.live.set(a.id, { ws, id: a.id, p: a.p, st: a.st, r: a.r, tab: null, at: 0, seen: Date.now(), ...kept }); }
    // only an idle table goes to sleep with the world: whoever sat there finds the same seat again
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(), o = a?.tab && this.live.get(a.id); if (o) this.sit(o, ...a.tab); }   // back from hibernation
  }
  load(id) { const r = this.sql.exec('SELECT name, data FROM players WHERE id = ?', id).toArray()[0]; return r && { name: r.name, data: JSON.parse(r.data) }; }
  save(o) { o.data.pos = o.p?.slice(0, 4) ?? o.data.pos; this.sql.exec('UPDATE players SET name = ?, data = ?, seen = ? WHERE id = ?', o.name, JSON.stringify(o.data), Date.now(), o.id); }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch { /* the socket is closing */ } }
  all(m, but) { const s = JSON.stringify(m); for (const o of this.live.values()) if (o.id !== but) try { o.ws.send(s); } catch { /* closing */ } }
  card(o) { return { id: o.id, name: o.name, role: o.data.role, who: o.data.who ?? null, look: o.data.look, p: o.p, st: o.st ?? null, r: o.r ?? null, gang: this.badge(o.data.gang), tune: shown(o.data.inv) }; }
  /* Gangs: a name, a colour, friends. Their bullets and fists do nothing to each other. */
  band(id) { const r = id && this.sql.exec('SELECT * FROM gangs WHERE id = ?', id).toArray()[0]; return r ? { id: r.id, n: r.name, ...JSON.parse(r.data) } : null; }
  badge(id) { const g = this.band(id); return g && { id: g.id, n: g.n, c: g.c }; }
  keepBand(g) { if (g.m.length) this.sql.exec('INSERT OR REPLACE INTO gangs VALUES (?, ?, ?)', g.id, g.n, JSON.stringify({ c: g.c, boss: g.boss, m: g.m })); else this.sql.exec('DELETE FROM gangs WHERE id = ?', g.id); for (const i of g.m) { const q = this.live.get(i); if (q) this.tellMine(q); } }
  quit(o) { const g = this.band(o.data.gang); o.data.gang = null; this.save(o); if (!g) return; g.m = g.m.filter(i => i !== o.id); if (g.boss === o.id) g.boss = g.m[0]; this.keepBand(g); }
  gang(o, m, now) {
    const no = why => this.send(o.ws, { t: 'gang', no: why }), seen = q => { if (!q.ws) return; this.tellMine(q); this.all({ t: 'in', o: this.card(q) }, q.id); }, g = this.band(o.data.gang);
    if (m.do === 'make') { const n = text(m.n, 18); if (g) return no('in'); if (n.length < 2) return no('name'); if (this.sql.exec('SELECT id FROM gangs WHERE name = ?', n).toArray().length) return no('taken'); const q = { id: secret(4), n, c: /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : '#e8432e', boss: o.id, m: [o.id] }; o.data.gang = q.id; this.save(o); this.keepBand(q); return seen(o); }
    if (m.do === 'invite') { const q = this.live.get(m.to); if (!g) return no('none'); if (!q) return no('away'); if (q.data.gang) return no('other'); if (g.m.length >= 12) return no('full'); (q.calls ??= new Map()).set(g.id, now); this.send(q.ws, { t: 'gang', ask: { id: g.id, n: g.n, c: g.c, by: o.name } }); return this.send(o.ws, { t: 'gang', sent: q.name }); }
    if (m.do === 'join') { const q = this.band(m.id); if (g) return no('in'); if (!q || now - (o.calls?.get(q.id) ?? 0) > 10 * 60e3) return no('late'); if (q.m.length >= 12) return no('full'); q.m.push(o.id); o.data.gang = q.id; this.save(o); this.keepBand(q); seen(o); for (const i of q.m) if (i !== o.id && this.live.has(i)) this.send(this.live.get(i).ws, { t: 'gang', new: o.name }); return; }
    if (m.do === 'leave') { this.quit(o); return seen(o); }
    if (m.do === 'kick') { const q = g?.boss === o.id && m.to !== o.id && g.m.includes(m.to) && this.person(m.to); if (!q) return no('none'); this.quit(q); if (q.ws) { this.send(q.ws, { t: 'gang', out: g.n }); seen(q); } return this.tellMine(o); }
  }
  note(o) { o.ws.serializeAttachment({ id: o.id, p: o.p, st: o.st, r: o.r, tab: o.tab }); }
  sweep(now = Date.now()) { const T = +(this.env.SILENT ?? SILENT); for (const o of [...this.live.values()]) { const at = Math.max(o.seen ?? 0, +(this.ctx.getWebSocketAutoResponseTimestamp(o.ws) ?? 0)); if (now - at < T) continue; this.gone(o.ws); try { o.ws.close(4000, 'silence'); } catch { /* already dead */ } } }
  async alarm() { this.sweep(); if (this.live.size) await this.ctx.storage.setAlarm(Date.now() + Math.min(60e3, +(this.env.SILENT ?? SILENT) / 2)); }

  // What one player may know. Someone else's hideout is only listed once its owner has brought them there.
  mine(o) {
    const d = o.data, guest = [];
    for (const k of d.keys) if (k.startsWith('h:')) { const [, owner, hid] = k.split(':'), q = this.live.get(owner) ?? this.load(owner), h = q?.data.hide.find(h => h.id === hid); if (h) guest.push({ ...h, of: q.name }); }
    return { t: 'me', name: o.name, role: d.role, who: d.who ?? null, look: d.look, hide: d.hide, guest, keys: d.keys.filter(k => !k.startsWith('h:')), inv: d.inv, sms: d.sms ?? [], ibis: d.ibis, lent: d.lent ?? {}, loan: d.loan ?? null, gang: (g => g && { id: g.id, n: g.n, c: g.c, boss: g.boss, m: g.m.map(i => ({ id: i, n: (this.live.get(i) ?? this.load(i))?.name ?? '?', on: this.live.has(i) })) })(this.band(d.gang)) };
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
    if (!o || o.ws !== ws) return; this.age(o, now); o.seen = now;
    if (m.t === 's') return this.moved(o, m.p, now);
    if (m.t === 'x') { if (m.k === 'hit' && o.data.gang && this.live.get(m.d?.to)?.data.gang === o.data.gang) return; if (m.k === 'hit' && this.live.has(m.d?.to) && m.d.d > 0) this.live.get(m.d.to).hitBy = { id, at: now }; if (m.k === 'panier') { const R = o.r?.[0]; if (R) for (const q of this.live.values()) if (q !== o && q.r?.[0] === R) this.send(q.ws, { t: 'x', i: id, k: m.k, d: m.d }); return; }      // the ball of a room only matters to those who are in it
      if (TOPICS.has(m.k)) this.all({ t: 'x', i: id, k: m.k, d: m.d }, id); return; }
    if (m.t === 'pay' || m.t === 'add') { const n = m.n, ok = Number.isInteger(n) && n > 0 && n <= 1e6 && (m.t === 'add' ? this.env.ESSAI === '1' : n <= hasMoney(o.data.inv)); if (ok) { if (m.t === 'add') this.gain(o, n); else spend(o.data.inv, n); this.save(o); } return this.send(ws, { t: 'cash', r: m.r, ok, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'rob') { const ok = now - (o.robbed ?? 0) > 2500 && !!o.p && !o.p[5]; if (!ok) return this.send(ws, { t: 'cash', r: m.r, ok, m: this.money(o) }); o.robbed = now; const n = pockets(), g = inPocket(); this.gain(o, n); gain(o.data.inv, g); this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok, n, g, m: this.money(o), inv: o.data.inv }); }
    // selling what you found, buying guns, rounds and cigarettes: trade.js knows the rules
    if (m.t === 'deal') { const r = deal(o.data.inv, m, around(world.places, o.p && [o.p[0], o.p[2]]), o.data.who); if (r.ok) this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    // knocked out: by a player, everything you carry falls to the ground, for whoever picks it up first; then the hospital sends its bill
    if (m.t === 'ko') {
      rest(o.data.inv, 50);
      if (now - (o.koed ?? 0) < 5000) return this.send(ws, { t: 'cash', r: m.r, ok: true, n: 0, m: this.money(o), inv: o.data.inv }); o.koed = now; const by = o.hitBy && now - o.hitBy.at < 20e3 ? this.live.get(o.hitBy.id) : null, q = by ? strip(o.data.inv) : null, k = q ? pieces(q.sac) : 0; o.hitBy = null; const bill_ = bill(o.data.inv, HOSPITAL); this.save(o);
      if (q && (q.n || k) && o.p) { const e = { id: 'd' + secret(6), p: [o.p[0], o.p[1], o.p[2]], n: q.n, k }; this.sql.exec('INSERT INTO loot VALUES (?, ?, ?, ?, ?, ?, ?)', e.id, ...e.p, q.n, JSON.stringify(q.sac), now + DROPLIFE); this.all({ t: 'drop', ...e, of: o.name }); } if (by) this.send(by.ws, { t: 'down', name: o.name, n: q.n, k });
      return this.send(ws, { t: 'cash', r: m.r, ok: true, n: q?.n ?? 0, k, bill: bill_, by: by?.name, m: this.money(o), inv: o.data.inv });
    }
    // arrested: a fine and the stolen goods; searched: only the goods
    if (m.t === 'flics') { if (now - (o.held ?? 0) < 3000 || !['bust', 'search'].includes(m.do)) return this.send(ws, { t: 'cash', r: m.r, ok: false, m: this.money(o) }); o.held = now; const k = pieces(o.data.inv.sac), n = m.do === 'bust' ? bill(o.data.inv, fine(m.level, m.calm === true) + dopeFine(o.data.inv.sac)) : bill(o.data.inv, dopeFine(o.data.inv.sac)); o.data.inv.sac = {}; if (m.do === 'bust') { o.data.inv.vol = null; caught(o.data.inv); } this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: true, n, k, m: this.money(o), inv: o.data.inv }); }
    // rent, bills, bed, jobs, farm, visa: vie.js knows the rules
    if (m.t === 'vie') { const at = o.p && [o.p[0], o.p[2]], r = live(o.data.inv, o.data.who, m, close(world.places, at), world.places, at, now); if (r.ok && KEYS.has(m.do)) this.lines(o); if (r.ok && (m.do !== 'tick' || r.keep)) this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'rezo') { const at = o.p && !o.p[5] ? [o.p[0], o.p[2]] : null, L = close(world.places, at), r = net(o.data.inv, m, at, L.map(p => p.id), L.map(p => p.k), now); if (r.ok) this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'dope') { const r = dope(o.data.inv, m, o.p && !o.p[5] ? [o.p[0], o.p[2]] : null, now); if (r.ok) this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'roues') { const r = wheels(o.data.inv, m, around(world.places, o.p && [o.p[0], o.p[2]]), now); if (r.ok) this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'tel') { const r = this.phone(o, m, now); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    // the people of the clubs and their leads: filons.js knows the rules
    if (m.t === 'filon') { const at = o.p && [o.p[0], o.p[2]], r = filon(o.data.inv, o.data.who, m, close(world.places, at).map(p => p.id), world.places, at, now); if (r.ok || r.rep) this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'gang') return this.gang(o, m, now);
    if (m.t === 'course') { const r = race(o.data, m, now, courses.find(c => c.id === m.id)?.len); if (r.ok && m.do === 'end') r.filon = raced(o.data.inv, m.id, m.rank, now) ?? undefined; if (r.ok) this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'garage') { const at = o.p && [o.p[0], o.p[2]], r = garage(o.data.inv, o.data.who, m, close(world.places, at)); if (r.ok) { this.save(o); if (m.do === 'peindre') this.all({ t: 'tune', i: id, v: shown(o.data.inv) }, id); } return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'shop') { const at = o.p && [o.p[0], o.p[2]], r = shop(o.data.inv, o.data.who, m, close(world.places, at)); if (r.ok) { this.save(o); if (m.do === 'auto' || m.do === 'reprise') this.tellMine(o); } return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'ombre') { const at = o.p && [o.p[0], o.p[2]], r = shade(o.data.inv, m, close(world.places, at)); if (r.ok) this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'job') { const at = o.p && [o.p[0], o.p[2]], r = work(o.data, m, now, at, around(world.places, at)); if (r.ok) this.save(o); return this.send(ws, { t: 'cash', r: m.r, ok: !!r.ok, ...r, m: this.money(o), inv: o.data.inv }); }
    if (m.t === 'play') { const g = String(m.g), r = play(g, o.data.play?.[g] ?? null, m.a, this.money(o)); if (!r.why && (r.delta || m.a.do !== 'look')) { this.gain(o, r.delta); (o.data.play ??= {})[g] = r.state; this.save(o); } return this.send(ws, { t: 'cash', r: m.r, ok: !r.why, why: r.why, v: r.view, m: this.money(o) }); }
    if (m.t === 'caisse') { const at = o.p && [o.p[0], o.p[2]], r = till(o.data, at && world.places.find(p => p.k === 'ezymart' && dist(p.p, at) < 14), now); if (!r) return; if (r.n) this.gain(o, r.n); this.save(o); this.send(ws, r); return this.send(ws, this.mine(o)); }
    if (m.t === 'pick') return this.pick(o, String(m.id), now);
    if (m.t === 'hide') return this.hide(o, m);
    if (m.t === 'unhide') { o.data.hide = o.data.hide.filter(h => h.id !== m.id); this.save(o); this.send(ws, this.mine(o)); for (const q of this.live.values()) if (q.data.keys.includes(`h:${id}:${m.id}`)) this.send(q.ws, this.mine(q)); return; }
    if (m.t === 'look') { o.name = text(m.name, 16) || o.name; o.data.look = wear(m.look, o.data.inv); this.save(o); this.send(ws, this.mine(o)); return this.all({ t: 'in', o: this.card(o) }, id); }
    if (m.t === 'who') return this.become(o, m.who);
    // what I am up to: where, and whether friends may call me
    if (m.t === 'st') { o.st = { at: text(m.at, 24), busy: m.busy === true, away: m.away === true }; this.note(o); return this.all({ t: 'st', i: id, s: o.st }, id); }
    // where I am inside a building: [room, x, z, heading, speed, seated]; only those in the same room follow every step
    if (m.t === 'r') { const p = m.p; if (p !== null && !(Array.isArray(p) && p.length === 6 && typeof p[0] === 'string' && /^[a-z0-9:.-]{1,32}$/.test(p[0]) && p.slice(1).every(v => num(v) && Math.abs(v) < 500))) return; const was = o.r?.[0], r = p?.[0]; o.r = p; if (was !== r) { this.note(o); return this.all({ t: 'r', i: id, p }, id); } for (const q of this.live.values()) if (q !== o && q.r?.[0] === r) this.send(q.ws, { t: 'r', i: id, p }); return; }
    if (m.t === 'tab') return this.table(o, m);
    if (m.t === 'call') { const q = this.live.get(m.to); if (!q || q === o) return this.send(ws, { t: 'cant', why: 'away' }); if (q.st?.busy) return this.send(ws, { t: 'cant', why: 'busy' }); if (now - (o.called ?? 0) < 4000) return; o.called = now; return this.send(q.ws, { t: 'call', i: id, name: o.name }); }
    if (m.t === 'later') { const q = this.live.get(m.to); if (q) this.send(q.ws, { t: 'later', by: o.name }); return; }
    if (m.t === 'ask') return this.ask(o, m);
    if (m.t === 'lend') return this.lend(o, m);
    if (m.t === 'deny') { const q = this.live.get(m.to); if (q?.data.asked?.of === id) { q.data.asked = null; this.save(q); this.send(q.ws, { t: 'deny', by: o.name }); } return; }
    if (m.t === 'back') return this.back(o, m.car);
    if (m.t === 'forget') { this.rise(o); if (o.data.gang) this.quit(o); if (o.data.loan) this.back(o, o.data.loan.car); for (const k of Object.keys(o.data.lent ?? {})) this.back(o, k); this.sql.exec('DELETE FROM players WHERE id = ?', id); this.sql.exec('DELETE FROM lignes WHERE id = ?', id); this.live.delete(id); this.all({ t: 'out', i: id }); return ws.close(4003, 'effacé'); }
  }
  // time spent in town: the bills come every seventh day of it
  age(o, now) { const r = pass(o.data.inv, o.data.who, world.places, now - (o.aged ?? now)), at = o.p && [o.p[0], o.p[2]], ev = run(o.data.inv, at, world.places, now - (o.aged ?? now), now); o.aged = now; this.news(o, now); if (ev) { this.save(o); this.tellMine(o); this.send(o.ws, { t: 'rezo', ev }); } if (r) { this.save(o); this.send(o.ws, { t: 'facture', ...r }); this.tellMine(o); } }
  // leads that ran out, and what the people of the clubs write
  news(o, now) { const r = pulse(o.data.inv, now), i = r && tels(o.data.inv.vie).find(t => works(o.data.inv.vie, t.i))?.i; if (!r) return; const L = i ? r.sms.map(([num, x]) => file(o.data, { o: num, i, x, at: now, neuf: 1 })) : []; this.save(o); for (const e of L) this.send(o.ws, { t: 'sms', e }); this.tellMine(o); if (r.ev.length) this.send(o.ws, { t: 'filon', ev: r.ev }); }
  async join(ws, m) {
    this.sweep();
    let row, token; const tok = typeof m.token === 'string' && m.token.length < 100 ? await digest(m.token) : null;
    if (tok) { row = holds(this.sql, tok) ?? dev.pass(this.sql, this.env, tok); if (!row) return this.send(ws, { t: 'no', why: 'token' }); }
    else {
      const name = text(m.name, 16); if (!name) return this.send(ws, { t: 'no', why: 'name' });
      if (this.env.INVITE && m.code !== this.env.INVITE) return this.send(ws, { t: 'no', why: 'code' });
      if (this.sql.exec('SELECT COUNT(*) n FROM players').one().n >= MAX_PLAYERS) return this.send(ws, { t: 'no', why: 'full' });
      const who = CAST.includes(m.who) ? m.who : null; if (who && this.kept(who)) return this.send(ws, { t: 'no', why: 'reserve' }); if (who && !this.claim(who)) { this.send(ws, { t: 'cast', c: this.cast(m.code) }); return this.send(ws, { t: 'no', why: 'taken' }); }
      token = secret(20); const th = await digest(token); row = { id: secret(5) };
      this.sql.exec('INSERT INTO players VALUES (?, ?, ?, ?, ?)', row.id, th, name, JSON.stringify({ role: roleOf(who), who, born: Date.now(), look: wear(m.look), hide: [], keys: [], inv: { jetons: START }, ibis: [], pos: null }), Date.now());
    }
    { const who = this.load(row.id).data.who, h = who && this.holder(who); if (h && h !== row.id) { this.send(ws, { t: 'cast', c: this.cast(m.code) }); return this.send(ws, { t: 'no', why: 'taken' }); } }
    const old = this.live.get(row.id); if (!old && this.live.size >= MAX_ONLINE) return this.send(ws, { t: 'no', why: 'full' });
    if (old) { this.rise(old); this.live.delete(row.id); this.save(old); old.ws.close(4001, 'ouvert ailleurs'); }
    { const d = this.load(row.id); if (d.data.stake && !this.tableOf(row.id)) { d.data.inv.jetons = Math.min(RICH, (d.data.inv.jetons ?? 0) + d.data.stake); d.data.stake = 0; this.sql.exec('UPDATE players SET data = ? WHERE id = ?', JSON.stringify(d.data), row.id); } }      // the world stopped in the middle of a hand: the bets come back
    const o = { ws, id: row.id, p: null, st: null, at: 0, seen: Date.now(), ...this.load(row.id) }; o.p = o.data.pos ? [...o.data.pos, 0, '', 0, 0] : null; this.note(o); this.live.set(o.id, o); if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + Math.min(60e3, +(this.env.SILENT ?? SILENT) / 2));
    const now = Date.now(); this.sql.exec('DELETE FROM taken WHERE until < ?', now); this.sql.exec('DELETE FROM loot WHERE until < ?', now); const saved = openAccount(o.data.inv), born = begin(o.data.inv), styled = restyle(o.data), kept = settle(o.data.inv), given = this.lines(o); if (saved !== false || born || styled || kept || given) this.save(o);
    this.send(ws, { t: 'welcome', v: VERSION, id: o.id, token, pos: o.data.pos, players: [...this.live.values()].filter(q => q !== o).map(q => this.card(q)), taken: this.sql.exec('SELECT id, until FROM taken').toArray().map(r => [r.id, r.until - now]), drops: this.sql.exec('SELECT * FROM loot').toArray().map(r => ({ id: r.id, p: [r.x, r.y, r.z], n: r.n, k: pieces(JSON.parse(r.sac)) })), saved: saved || undefined });
    this.send(ws, this.mine(o)); this.send(ws, { t: 'cast', c: this.cast(this.env.INVITE) }); this.all({ t: 'in', o: this.card(o) }, o.id);
  }
  /* Phone numbers: each SIM card has its own, known to the whole city, and it is free again once the card is thrown away. */
  lines(o) {
    const v = o.data.inv.vie, given = number(v, n => this.sql.exec('SELECT id FROM lignes WHERE num = ?', n).toArray().length > 0), L = tels(v).filter(t => t.sim).map(t => t.num), was = this.sql.exec('SELECT num FROM lignes WHERE id = ?', o.id).toArray().map(r => r.num);
    for (const n of was) if (!L.includes(n)) this.sql.exec('DELETE FROM lignes WHERE num = ?', n); for (const n of L) if (!was.includes(n)) this.sql.exec('INSERT OR REPLACE INTO lignes VALUES (?, ?)', n, o.id); return given;
  }
  // texting, ringing, giving one's number. Whoever receives something sees the number, and the name only if it is in their contacts
  phone(o, m, now) {
    const no = why => ({ why }), v = o.data.inv.vie, i = m.i ?? 1, t = v && tels(v).find(t => t.i === i);
    if (m.do === 'lu') { for (const e of o.data.sms ?? []) if (e.o === m.to && e.i === i) delete e.neuf; this.save(o); return { ok: true }; }
    if (!t || !works(v, i)) return no('ligne'); if (now - (o.dialed ?? 0) < 800) return no('slow'); o.dialed = now;
    if (m.do === 'donner') { const q = this.live.get(m.to), w = q?.data.inv.vie; if (!w || q === o) return no('away'); w.rep ??= {}; if (!w.rep[t.num]) { if (Object.keys(w.rep).length >= 40) return no('plein2'); w.rep[t.num] = o.name; this.save(q); this.tellMine(q); } this.send(q.ws, { t: 'num', by: o.name, num: t.num }); return { ok: true }; }
    const to = clean(m.to); if (!to || tels(v).some(q => q.num === to)) return no('num'); const row = this.sql.exec('SELECT id FROM lignes WHERE num = ?', to).toArray()[0], q = row && this.person(row.id), w = q?.data.inv.vie, l = w && tels(w).find(q => q.num === to); if (!l || !works(w, l.i)) return no('perdu');
    if (m.do === 'sms') { const x = text(m.x, 160); if (!x) return no('vide'); const sms = file(o.data, { o: to, i, x, at: now, out: 1 }), e = file(q.data, { o: t.num, i: l.i, x, at: now, neuf: 1 }); this.save(o); this.save(q); if (q.ws) this.send(q.ws, { t: 'sms', e }); return { ok: true, sms, on: !!q.ws }; }
    if (m.do === 'appel') { if (!q.ws) return no('away'); if (q.st?.busy) return no('busy'); if (now - (o.called ?? 0) < 4000) return no('slow'); o.called = now; this.send(q.ws, { t: 'call', i: o.id, name: w.rep?.[t.num] ?? t.num.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3') }); return { ok: true }; }
    return no('none');
  }
  // who is playing a character right now
  // a character of one's own: once somebody has it, nobody new can take it (their other phones come in with the private link)
  kept(who) { return !PERSOS[who].libre && this.sql.exec("SELECT id FROM players WHERE json_extract(data, '$.who') = ? LIMIT 1", who).toArray().length > 0; }
  holder(who) { if (PERSOS[who]?.libre) return null; for (const o of this.live.values()) if (o.data.who === who) return o.id; return null; }
  claim(who, me) { const h = this.holder(who); return !h || h === me; }
  cast(code) { this.sweep(); let names = {}; if (this.env.INVITE && code === this.env.INVITE) try { names = JSON.parse(this.env.CAST ?? '{}'); } catch { /* badly written secret */ } return Object.fromEntries(CAST.map(k => { const h = this.holder(k); return [k, { by: h, on: this.live.has(h), pris: this.kept(k) || undefined, n: text(names[k], 16) || undefined }]; })); }
  // dev mode (dev.js), the code is already checked: every character, or a pass for one of them. Nobody is thrown out of the game
  async dev(id, car) {
    this.sweep(); if (id === undefined) return { L: dev.list(this.sql, i => this.live.has(i)) };
    if (typeof id !== 'string' || !this.load(id)) return { why: 'token' };
    if (car) { const o = this.live.get(id); if (!o) return { why: 'net' }; if (!o.data.inv.autos?.includes(dev.CAR)) { (o.data.inv.autos ??= []).push(dev.CAR); this.save(o); this.tellMine(o); } return { ok: true }; }
    if (this.live.has(id)) return { why: 'taken' };
    const token = 'dev-' + secret(20); dev.give(this.sql, await digest(token), id); return { token };
  }
  become(o, who) {
    if (!CAST.includes(who) || o.data.who === who || o.data.who && !this.env.ESSAI) return; if (this.kept(who)) return this.send(o.ws, { t: 'cant', why: 'taken' }); if (!this.claim(who, o.id)) { this.send(o.ws, { t: 'cast', c: this.cast(this.env.INVITE) }); return this.send(o.ws, { t: 'cant', why: 'taken' }); }
    if (o.data.loan) this.back(o, o.data.loan.car); for (const k of Object.keys(o.data.lent ?? {})) this.back(o, k);
    o.data.who = who; o.data.role = roleOf(who); this.save(o); this.tellMine(o); this.send(o.ws, { t: 'became', who }); this.all({ t: 'in', o: this.card(o) }, o.id); this.all({ t: 'cast', c: this.cast(this.env.INVITE) });
  }
  // p = [x, y, z, heading, speed, car, jump, steer]
  moved(o, p, now) {
    if (!Array.isArray(p) || p.length !== 8 || !p.every((v, i) => i === 5 ? typeof v === 'string' && /^[a-z0-9]{0,12}$/.test(v) : num(v) && Math.abs(v) < 5000)) return;
    if (!this.may(o, p[5])) p = p.with(5, '');
    o.p = p; this.note(o); this.all({ t: 's', i: o.id, p }, o.id);
    if (now - o.at < 1000) return; o.at = now; this.together(o); if (now - (o.saved ?? 0) > 60e3) { o.saved = now; this.save(o); }
  }
  /* Each character has their own cars. Anyone else drives one only while its owner lends it; e-scooters are for everyone. */
  may(o, k) { return !k || (parse(k) ? allowed(o.data.inv, k) : false) || k === SCOOTER || k === TAXI || (owns(o.data.who, k, o.data.inv) ? !o.data.lent?.[k] && usable(o.data.inv, o.data.who, k) : o.data.loan?.car === k); }
  person(id) { const o = this.live.get(id); if (o) return o; const d = this.load(id); return d && { id, ...d }; }
  /* Tables played together. The money on the cloth is remembered as data.stake until the round is over. */
  tableOf(id) { for (const t of this.tables.values()) if (t.seats.some(s => s?.id === id)) return t; return null; }
  sit(o, id, at) {
    const rule = tableAt(id, world.places, p => has(o.data, p)); if (!rule) return false; let t = this.tables.get(id); if (!t) { const edit = (i, f) => { const q = this.person(i); if (!q) return false; f(q); this.save(q); if (q.ws) this.send(q.ws, { t: 'cash', m: this.money(q) }); return true; };
      this.tables.set(id, t = new Table21(id, rule.min, { balance: i => { const q = this.person(i); return q ? this.money(q) : 0; }, take: (i, n) => { const q = this.person(i); return !!q && this.money(q) >= n && edit(i, q => { this.gain(q, -n); q.data.stake = (q.data.stake ?? 0) + n; }); }, give: (i, n) => edit(i, q => this.gain(q, n)), done: i => { const q = this.person(i); if (q?.data.stake) { q.data.stake = 0; this.save(q); } }, tell: (i, v) => { const q = this.live.get(i); if (q) this.send(q.ws, { t: 'tab', v }); }, after: (ms, f) => { const k = setTimeout(f, ms); return () => clearTimeout(k); } })); }
    const seat = t.sit(o.id, o.name, at); if (seat < 0) return false; o.tab = [id, seat]; this.note(o); return true;
  }
  table(o, m) {
    if (m.do === 'sit') { if (o.tab && o.tab[0] !== m.id) this.rise(o); if (!this.sit(o, m.id)) this.send(o.ws, { t: 'tab', no: tableAt(m.id, world.places, p => has(o.data, p)) ? 'full' : 'closed' }); return; } if (!o.tab) return; if (m.do === 'leave') return this.rise(o);
    const no = this.tables.get(o.tab[0])?.hear(o.id, m); if (no) this.send(o.ws, { t: 'tab', no });
  }
  rise(o) { const t = o.tab && this.tables.get(o.tab[0]); o.tab = null; if (!t) return; t.leave(o.id); if (o.ws) try { this.note(o); } catch { /* closed */ } if (!t.players.length && !t.cancel) this.tables.delete(t.id); }
  /* Play money: whole dollars. Nobody can create any: 'add' only answers when the tests start the server with ESSAI=1; the games are decided here. */
  money(o) { return o.data.inv.jetons ?? 0; }
  gain(o, n) { o.data.inv.jetons = Math.max(0, Math.min(RICH, this.money(o) + n)); }
  tellMine(o) { if (o.ws) this.send(o.ws, this.mine(o)); }
  ask(o, m) {
    const q = this.live.get(m.to), no = why => this.send(o.ws, { t: 'cant', why }); if (typeof m.car !== 'string' || !CAR.test(m.car) || m.car === SCOOTER || m.car === TAXI || owns(o.data.who, m.car, o.data.inv)) return; if (!q || !owns(q.data.who, m.car, q.data.inv)) return no('away'); if (o.data.loan) return no('one'); if (q.data.lent?.[m.car]) return no('lent');
    o.data.asked = { of: q.id, car: m.car }; this.save(o); this.send(q.ws, { t: 'ask', i: o.id, name: o.name, car: m.car });
  }
  lend(o, m) {
    const q = this.live.get(m.to), a = q?.data.asked; if (!a || a.of !== o.id || a.car !== m.car || q.data.loan || !owns(o.data.who, m.car, o.data.inv) || o.data.lent?.[a.car]) return;
    q.data.asked = null; q.data.loan = { of: o.id, n: o.name, car: a.car }; o.data.lent = { ...o.data.lent, [a.car]: { id: q.id, n: q.name } }; this.save(o); this.save(q); this.tellMine(o); this.tellMine(q); this.send(q.ws, { t: 'lent', by: o.name, car: a.car });
  }
  back(o, k) {                                                               // the owner takes it back, or the friend returns it
    const mine = o.data.loan?.car === k, other = this.person(mine ? o.data.loan.of : o.data.lent?.[k]?.id), owner = mine ? other : o, friend = mine ? o : other; if (!mine && !o.data.lent?.[k]) return;
    if (owner?.data.lent) { const { [k]: _, ...rest } = owner.data.lent; owner.data.lent = rest; this.save(owner); this.tellMine(owner); } if (friend?.data.loan?.car === k) { friend.data.loan = null; this.save(friend); this.tellMine(friend); }
    if (other?.ws) this.send(other.ws, { t: 'back', by: o.name, car: k, mine: !mine });
  }
  // Being at a place together with someone who has access opens it for good. A hideout only opens with its owner.
  together(o) {
    const at = q => q.p && [q.p[0], q.p[2]], near = [...this.live.values()].filter(q => q !== o && q.p && dist(at(q), at(o)) < NEAR * 2);
    const open = (q, by, key, name) => { if (q.data.keys.includes(key)) return; q.data.keys.push(key); this.save(q); this.send(q.ws, this.mine(q)); this.send(q.ws, { t: 'open', by: by.name, name }); this.send(by.ws, { t: 'opened', to: q.name, name }); };
    for (const q of near) for (const [a, b] of [[o, q], [q, o]]) {
      for (const s of world.places) if (s.k !== 'ezymart' && has(a.data, s) && !has(b.data, s) && dist(at(a), s.p) < NEAR && dist(at(b), s.p) < NEAR) open(b, a, s.id, s.n);
      for (const h of a.data.hide) if (dist(at(a), [h.x, h.z]) < NEAR && dist(at(b), [h.x, h.z]) < NEAR) open(b, a, `h:${a.id}:${h.id}`, h.n);
    }
  }
  pick(o, id, now) {
    if (!o.p) return; const at = [o.p[0], o.p[2]]; if (id[0] === 'd') { const q = this.sql.exec('SELECT * FROM loot WHERE id = ?', id).toArray()[0]; if (!q || q.until < now || dist(at, [q.x, q.z]) > PICK) return; this.sql.exec('DELETE FROM loot WHERE id = ?', id); const sac = JSON.parse(q.sac); collect(o.data.inv, { n: q.n, sac }); this.save(o); this.all({ t: 'undrop', id }); this.send(o.ws, { t: 'got', k: 'cash', n: q.n, g: pieces(sac) }); return this.send(o.ws, this.mine(o)); }
    const bird = world.ibis.find(q => q.id === id), it = world.loot.find(q => q.id === id) ?? world.colis.find(q => q.id === id) ?? inside(id);
    if (bird) { if (o.data.ibis.includes(id) || dist(at, bird.p) > PICK) return; o.data.ibis.push(id); this.save(o); this.send(o.ws, { t: 'got', k: 'ibis', n: o.data.ibis.length, of: world.ibis.length }); return this.send(o.ws, this.mine(o)); }
    if (!it || dist(at, it.p) > PICK) return; const was = this.sql.exec('SELECT until FROM taken WHERE id = ?', id).toArray()[0]; if (was && was.until > now) return;
    this.sql.exec('INSERT OR REPLACE INTO taken VALUES (?, ?)', id, now + RESPAWN); const g = it.k ? null : lot(o.data.inv, it.hall), carr = it.k ? null : fait(o.data.inv, 'colis'); if (it.k) o.data.inv[it.k] = (o.data.inv[it.k] ?? 0) + it.n; else gain(o.data.inv, g); this.save(o);
    this.all({ t: 'taken', id, ms: RESPAWN }); this.send(o.ws, { t: 'got', k: it.k ?? 'colis', n: it.n, g, carr }); this.send(o.ws, this.mine(o));
  }
  hide(o, m) {
    if (!o.p || o.data.hide.length >= MAX_HIDEOUTS) return; const [x, y, z, h] = o.p;
    o.data.hide.push({ id: secret(3), n: text(m.n, 24) || 'Planque', x, y, z, h }); this.save(o); this.send(o.ws, this.mine(o)); this.together(o);
  }
  gone(ws) { const id = ws.deserializeAttachment()?.id, o = this.live.get(id); if (!o || o.ws !== ws) return; this.rise(o); this.save(o); this.live.delete(id); this.all({ t: 'out', i: id }); }
  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
}
