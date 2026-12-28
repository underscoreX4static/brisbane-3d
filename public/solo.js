// The same world without a server: speaks the protocol of server/index.js to online.js, and keeps the characters in this browser.
import { RICH, START, play, pockets } from './rules.js';
import { HOSPITAL, dopeFine, around, bill, deal, fine, gain, hasMoney, inPocket, openAccount, pieces, spend } from './trade.js';
import { work } from './travail.js';
import { begin, close, live, pass, rest } from './vie.js';
import { wheels } from './roues.js';
import { KEYS, file, number, settle, tels, works } from './telephone.js';
import { filon, pulse, raced } from './filons.js';
import { caught, net, run } from './four.js';
import { garage } from './tuning.js';
import { dope } from './drogue.js';
import { race } from './epreuves.js';
import { fait, lot } from './carriere.js';
import { PERSOS, restyle, till } from './persos.js';
import { shade } from './ombre.js';
import { shop, wear } from './mode.js';
import { Table21, tableAt } from './table21.js';
const KEY = 'brisbane.solo.2', RESPAWN = 10 * 60e3, rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), text = (v, n) => String(v ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }; let memory = null;
export function soloSocket(world, courses = []) {
  return class {
    constructor() { this.readyState = 0; this.all = memory ??= { players: {}, taken: {}, ...read() }; setTimeout(() => { this.readyState = 1; this.onopen?.(); }, 0); addEventListener('pagehide', () => { if (this.d) this.save(); }); }
    tell(m) { setTimeout(() => this.readyState === 1 && this.onmessage?.({ data: JSON.stringify(m) }), 0); }
    save() { try { localStorage.setItem(KEY, JSON.stringify(this.all)); } catch { /* private browsing: lasts for this visit */ } }
    mine() { const d = this.d; this.tell({ t: 'me', name: d.name, who: d.who, role: d.who === 'chauffeur' ? 'pilote' : 'joueur', look: d.look, hide: d.hide, guest: [], keys: d.keys, inv: d.inv, sms: d.sms ?? [], ibis: d.ibis, lent: {}, loan: null }); }
    close(code = 1000) { if (this.readyState > 1) return; this.readyState = 3; if (this.d) { this.table?.leave(this.k); this.save(); } setTimeout(() => this.onclose?.({ code }), 0); }
    send(raw) {
      if (raw === 'ping') return this.tell('pong'); const m = JSON.parse(raw), now = Date.now();
      if (m.t === 'join') { let k = m.token; if (k ? !this.all.players[k] : !text(m.name, 16)) return this.tell({ t: 'no', why: k ? 'token' : 'name' }); const made = !k; if (made) { k = 'solo-' + rnd(1e9).toString(36) + rnd(1e9).toString(36); this.all.players[k] = { name: text(m.name, 16), who: PERSOS[m.who] ? m.who : 'chauffeur', look: wear(m.look), hide: [], keys: [], inv: { jetons: START }, ibis: [], pos: null }; } this.k = k; this.d = this.all.players[k]; if (this.d.stake) { this.d.inv.jetons += this.d.stake; this.d.stake = 0; } const saved = openAccount(this.d.inv); begin(this.d.inv); settle(this.d.inv); number(this.d.inv.vie, () => false); restyle(this.d); this.aged = now; for (const i in this.all.taken) if (this.all.taken[i] < now) delete this.all.taken[i]; this.save(); this.tell({ t: 'welcome', id: k, token: made ? k : undefined, pos: this.d.pos, players: [], saved: saved || undefined, taken: Object.entries(this.all.taken).map(([i, t]) => [i, t - now]) }); return this.mine(); }
      const d = this.d; if (!d) return; const at = d.pos && [d.pos[0], d.pos[2]]; { const r = pass(d.inv, d.who, world.places, now - (this.aged ?? now)), ev = run(d.inv, at, world.places, now - (this.aged ?? now), now); this.aged = now; { const p = pulse(d.inv, now); if (p) { const i = tels(d.inv.vie).find(t => works(d.inv.vie, t.i))?.i ?? 1, L = p.sms.map(([num, x]) => file(d, { o: num, i, x, at: now, neuf: 1 })); this.save(); for (const e of L) this.tell({ t: 'sms', e }); this.mine(); if (p.ev.length) this.tell({ t: 'filon', ev: p.ev }); } } if (ev) { this.save(); this.mine(); this.tell({ t: 'rezo', ev }); } if (r) { this.save(); this.tell({ t: 'facture', ...r }); this.mine(); } }
      if (m.t === 'vie') { const r = live(d.inv, d.who, m, close(world.places, at), world.places, at, now); if (r.ok && KEYS.has(m.do)) number(d.inv.vie, () => false); if (r.ok) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      // money and tables, answered like the server does
      if (m.t === 'pay' || m.t === 'add') { const n = m.n, ok = Number.isInteger(n) && n > 0 && n <= 1e6 && (m.t === 'add' ? !!globalThis.__essai : n <= hasMoney(d.inv)); if (ok) { if (m.t === 'add') d.inv.jetons = Math.min(RICH, d.inv.jetons + n); else spend(d.inv, n); this.save(); } return this.tell({ t: 'cash', r: m.r, ok, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'ko') { rest(d.inv, 50); const n = bill(d.inv, HOSPITAL); this.save(); return this.tell({ t: 'cash', r: m.r, ok: true, n: 0, bill: n, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'flics') { const k = pieces(d.inv.sac), n = m.do === 'bust' ? bill(d.inv, fine(m.level, m.calm === true) + dopeFine(d.inv.sac)) : bill(d.inv, dopeFine(d.inv.sac)); d.inv.sac = {}; if (m.do === 'bust') { d.inv.vol = null; caught(d.inv); } this.save(); return this.tell({ t: 'cash', r: m.r, ok: true, n, k, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'rezo') { const L = close(world.places, at), r = net(d.inv, m, at, L.map(p => p.id), L.map(p => p.k), now); if (r.ok) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'dope') { const r = dope(d.inv, m, at, now); if (r.ok) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'roues') { const r = wheels(d.inv, m, around(world.places, at), now); if (r.ok) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'filon') { const r = filon(d.inv, d.who, m, close(world.places, at).map(p => p.id), world.places, at, now); if (r.ok || r.rep) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'tel' && m.do === 'lu') { for (const e of d.sms ?? []) if (e.o === m.to && e.i === (m.i ?? 1)) delete e.neuf; this.save(); return this.tell({ t: 'cash', r: m.r, ok: true, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'tel') return this.tell({ t: 'cash', r: m.r, ok: false, why: m.do === 'lu' ? 'none' : 'perdu', m: d.inv.jetons, inv: d.inv });
      if (m.t === 'gang') return this.tell({ t: 'gang', no: 'solo' });
      if (m.t === 'rob') { const rob = true, n = pockets(); d.inv.jetons = Math.max(0, Math.min(RICH, d.inv.jetons + (rob ? n : -n))); const g = rob ? inPocket() : null; gain(d.inv, g); this.save(); return this.tell({ t: 'cash', r: m.r, ok: true, n, g, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'deal') { const r = deal(d.inv, m, around(world.places, at), d.who); if (r.ok) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'course') { const r = race(d, m, now, courses.find(c => c.id === m.id)?.len); if (r.ok && m.do === 'end') r.filon = raced(d.inv, m.id, m.rank, now) ?? undefined; if (r.ok) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'garage') { const r = garage(d.inv, d.who, m, close(world.places, at)); if (r.ok) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'shop') { const r = shop(d.inv, d.who, m, close(world.places, at)); if (r.ok) { this.save(); if (m.do === 'auto' || m.do === 'reprise') this.mine(); } return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'ombre') { const r = shade(d.inv, m, close(world.places, at)); if (r.ok) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'job') { const r = work(d, m, now, at, around(world.places, at)); if (r.ok) this.save(); return this.tell({ t: 'cash', r: m.r, ok: !!r.ok, ...r, m: d.inv.jetons, inv: d.inv }); }
      if (m.t === 'play') { const g = String(m.g), r = play(g, d.play?.[g] ?? null, m.a, d.inv.jetons); if (!r.why) { d.inv.jetons = Math.max(0, Math.min(RICH, d.inv.jetons + r.delta)); (d.play ??= {})[g] = r.state; this.save(); } return this.tell({ t: 'cash', r: m.r, ok: !r.why, why: r.why, v: r.view, m: d.inv.jetons }); }
      if (m.t === 'tab') {
        if (m.do === 'sit') { const rule = tableAt(m.id, world.places, p => [].concat(p.for).includes(d.who) || d.keys.includes(p.id)); if (!rule) return this.tell({ t: 'tab', no: 'closed' }); this.table?.leave(this.k); const cash = () => { this.save(); this.tell({ t: 'cash', m: d.inv.jetons }); };
          this.table = new Table21(m.id, rule.min, { balance: () => d.inv.jetons, take: (i, n) => { if (d.inv.jetons < n) return false; d.inv.jetons -= n; d.stake = (d.stake ?? 0) + n; cash(); return true; }, give: (i, n) => { d.inv.jetons = Math.min(RICH, d.inv.jetons + n); cash(); }, done: () => { d.stake = 0; this.save(); }, tell: (i, v) => this.tell({ t: 'tab', v }), after: (ms, f) => { const k = setTimeout(f, ms); return () => clearTimeout(k); } }); this.table.sit(this.k, d.name); return; }
        if (m.do === 'leave') { this.table?.leave(this.k); return; } const no = this.table?.hear(this.k, m); if (no) this.tell({ t: 'tab', no }); return;
      }
      if (m.t === 'r' || m.t === 'st') return;
      if (m.t === 's') { d.pos = m.p.slice(0, 4); if (now - (this.at ?? 0) > 4000) { this.at = now; this.save(); } return; }
      if (m.t === 'look') { d.name = text(m.name, 16) || d.name; d.look = wear(m.look, d.inv); }
      else if (m.t === 'hide') { if (!at || d.hide.length >= 3) return; d.hide.push({ id: rnd(1e9).toString(36), n: text(m.n, 24) || 'Planque', x: d.pos[0], y: d.pos[1], z: d.pos[2], h: d.pos[3] }); }
      else if (m.t === 'unhide') d.hide = d.hide.filter(h => h.id !== m.id);
      else if (m.t === 'forget') { delete this.all.players[this.k]; this.d = null; this.save(); return this.close(4003); }
      else if (m.t === 'pick') { const bird = world.ibis.find(q => q.id === m.id), it = world.loot.find(q => q.id === m.id) ?? world.colis.find(q => q.id === m.id) ?? (([h, n]) => { const q = /^[0-3]$/.test(n ?? '') && world.halls.find(q => q.id === h); return q ? { id: m.id, p: q.p, hall: 1 } : undefined; })(String(m.id).split('-')); if (!at || dist(at, (bird ?? it)?.p ?? [1e9, 0]) > 6) return; if (bird) { if (d.ibis.includes(bird.id)) return; d.ibis.push(bird.id); this.tell({ t: 'got', k: 'ibis', n: d.ibis.length, of: world.ibis.length }); } else { if (this.all.taken[it.id] > now) return; this.all.taken[it.id] = now + RESPAWN; const g = it.k ? null : lot(d.inv, it.hall), carr = it.k ? null : fait(d.inv, 'colis'); if (it.k) d.inv.jetons = (d.inv.jetons ?? 0) + it.n; else gain(d.inv, g); this.tell({ t: 'taken', id: it.id, ms: RESPAWN }); this.tell({ t: 'got', k: it.k ?? 'colis', n: it.n, g, carr }); } }
      else if (m.t === 'caisse') { const r = till(d, at && world.places.find(p => p.k === 'ezymart' && dist(p.p, at) < 14), now); if (!r) return; if (r.n) d.inv.jetons = Math.min(RICH, d.inv.jetons + r.n); this.tell(r); }
      else return; this.save(); this.mine();
    }
  };
}
