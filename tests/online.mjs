// Two clients talk to a running server (npm run dev): presence, unlocks, hideouts, loot, persistence.
// node tests/online.mjs [http://localhost:8787]  Needs a world where nobody has played yet: delete .wrangler/state first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:8787', world = JSON.parse(readFileSync(new URL('../public/world.json', import.meta.url))), sleep = ms => new Promise(r => setTimeout(r, ms));
class Player {
  constructor(join, origin = base) { this.log = []; this.ws = new WebSocket(base.replace('http', 'ws') + '/api/live', { headers: { Origin: origin } }); this.closed = new Promise(r => { this.ws.onclose = e => r(e.code); }); this.ws.onerror = () => {}; this.ws.onmessage = e => { const m = JSON.parse(e.data); this.log.push(m); if (m.t === 'me') this.me = m; }; this.ws.onopen = () => this.say({ t: 'join', ...join }); }
  say(m) { this.ws.send(JSON.stringify(m)); }
  at([x, z], y = 5) { this.say({ t: 's', p: [x, y, z, 0, 0, '', 0, 0] }); }
  async get(t, ok = () => true) { for (let i = 0; i < 60; i++) { const m = this.log.find(m => m.t === t && ok(m)); if (m) return m; await sleep(50); } throw Error(`no "${t}" received`); }
}
const club = world.places.find(p => p.k === 'cercle'), park = world.places.find(p => p.k === 'parking'), step = s => console.log('ok', s);

const a = new Player({ name: ' Ana<b> ', who: 'chauffeur', look: { jacket: '#b3261e', evil: 'x' } }), wa = await a.get('welcome'); await a.get('me');
assert.equal(a.me.name, 'Anab'); assert.deepEqual(a.me.look, { jacket: '#b3261e' }); assert.ok(wa.token);
const b = new Player({ name: 'Bo', who: 'serveur', look: {} }), wb = await b.get('welcome'); assert.ok(wb.players.some(p => p.id === wa.id)); await a.get('in', m => m.o.id === wb.id); step('both see each other');
b.at([100, 100]); const s = await a.get('s', m => m.i === wb.id); assert.equal(s.p[0], 100); step('movement is relayed');
b.say({ t: 'st', at: 'Au cercle<b>', busy: false, away: false }); const st = await a.get('st', m => m.i === wb.id); assert.deepEqual(st.s, { at: 'Au cercleb', busy: false, away: false }); step('friends know what you are doing');
a.say({ t: 'call', to: wb.id }); const rung = await b.get('call'); assert.equal(rung.i, wa.id); b.say({ t: 'later', to: wa.id }); await a.get('later'); b.say({ t: 'st', at: '', busy: true }); a.say({ t: 'call', to: wb.id }); await a.get('cant', m => m.why === 'busy'); b.say({ t: 'st', at: '' }); step('calling a friend, unless they are busy');
b.say({ t: 's', p: [1, 2, 'x', 0, 0, '', 0, 0] }); b.say({ t: 's', p: [1, 2, 3, 0, 0, '<img>', 0, 0] }); b.say({ t: 'x', k: 'admin', d: 1 }); b.say({ t: 'x', k: 'ball', d: { p: [1, 2, 3] } }); await a.get('x', m => m.k === 'ball'); assert.equal(a.log.filter(m => m.t === 's' && m.i === wb.id).length, 1); assert.ok(!a.log.some(m => m.k === 'admin')); step('bad messages are ignored, the ball is relayed');

assert.ok(!a.me.keys.includes(club.id)); a.at(club.p); await sleep(1100); a.at(club.p); await sleep(300); assert.ok(!a.me.keys.includes(club.id), 'alone, the club stays shut');
b.at(club.p); await a.get('open'); await sleep(100); assert.ok(a.me.keys.includes(club.id)); step('a friend opens the club');
await sleep(1100); a.at(park.p); await sleep(100); b.at(park.p); await sleep(1100); a.at(park.p); await b.get('open'); step('the pilot opens the car park');

await sleep(1100); a.at([300, 300]); a.say({ t: 'hide', n: 'Base' }); await a.get('me', m => m.hide.length === 1); await sleep(100); assert.ok(!JSON.stringify(b.log).includes('Base'), 'a hideout stays secret'); b.at([301, 300]); await b.get('me', m => m.guest.length === 1); step('a hideout is shared only by visiting it together');
a.say({ t: 'unhide', id: a.me.hide[0].id }); await sleep(200); assert.equal(b.me.guest.length, 0); step('removing it hides it again');

const loot = world.loot.find(l => l.k === 'jetons'); a.say({ t: 'pick', id: loot.id }); await sleep(100); const had = a.me.inv.jetons; assert.equal(had, 1000, 'too far'); await sleep(200); a.at(loot.p); a.say({ t: 'pick', id: loot.id }); a.say({ t: 'pick', id: loot.id }); await sleep(300);
if (a.log.some(m => m.t === 'got')) { assert.equal(a.me.inv.jetons, 1000 + loot.n); await b.get('taken'); step('loot is taken once'); } else console.log('-- loot was already taken in this world, run on a fresh one');
a.at(world.ibis[0].p); a.say({ t: 'pick', id: world.ibis[0].id }); await a.get('me', m => m.ibis.length === 1); step('ibis found');

// money and tables: the server keeps the balance and the cards
let nr = 0; const put = async (p, m) => { const r = ++nr; p.say({ ...m, r }); return p.get('cash', q => q.r === r); }; let m0 = (await put(b, { t: 'add', n: 500 })).m; assert.equal((await put(b, { t: 'pay', n: 40 })).m, m0 - 40); m0 -= 40; for (const n of [-5, 0, 1.5, '9', 1e12, m0 + 1]) assert.equal((await put(b, { t: 'pay', n })).ok, false); assert.equal((await put(b, { t: 'add', n: -5 })).ok, false); step('paying, never more than you have');
let h = await put(b, { t: 'play', g: 'blackjack', a: { do: 'deal', bet: 100 } }); assert.ok(h.ok); if (!h.v.over) { assert.equal(h.m, m0 - 100); assert.equal(h.v.d[1], -1); assert.equal((await put(b, { t: 'play', g: 'blackjack', a: { do: 'deal', bet: 100 } })).why, 'playing'); while (!h.v.over) h = await put(b, { t: 'play', g: 'blackjack', a: { do: 'stand' } }); } assert.equal(h.m, m0 - h.v.hands[0].bet + h.v.hands[0].pay); assert.equal((await put(b, { t: 'play', g: 'blackjack', a: { do: 'deal', bet: 1e8 } })).why, 'money'); assert.equal((await put(b, { t: 'play', g: 'constructor', a: { do: 'x' } })).why, 'game'); assert.equal((await put(b, { t: 'play', g: 'slots', a: null })).ok, false); step('blackjack is dealt by the server');

// characters: one player each
const c0 = await (await fetch(base + '/api/cast?code=wrong')).json(); assert.equal(c0.chauffeur.by, wa.id); assert.equal(c0.epicier.by, null); assert.ok(!Object.values(c0).some(c => c.n), 'no first names without the code'); const late = new Player({ name: 'Late', who: 'chauffeur' }); assert.equal((await late.get('no')).why, 'taken'); late.ws.close(); b.say({ t: 'who', who: 'chauffeur' }); assert.equal((await b.get('cant')).why, 'taken'); assert.equal(b.me.role, 'joueur'); b.log = b.log.filter(m => m.t !== 'cant'); b.say({ t: 'who', who: 'epicier' }); await b.get('became'); assert.equal(b.me.who, 'epicier'); const c1 = await (await fetch(base + '/api/cast')).json(); assert.equal(c1.serveur.by, null); assert.equal(c1.epicier.by, wb.id); step('a character belongs to one player');
// cars: a Joueur drives one only while a Pilote lends it
const drives = (p, k) => p.say({ t: 's', p: [50, 5, 50, 0, 0, k, 0, 0] }), shown = async k => { drives(b, k); await sleep(120); a.log = a.log.filter(m => m.t !== 's'); drives(b, k); return (await a.get('s', m => m.i === wb.id)).p[5]; };
assert.equal(await shown('gr'), '', 'not his car'); assert.equal(await shown('lime'), 'lime'); assert.equal(await shown('uber'), 'uber', 'a passenger of the driver'); b.say({ t: 'role', role: 'pilote' }); b.say({ t: 'edit', role: 'pilote' }); await sleep(100); assert.equal(await shown('gr'), ''); a.say({ t: 'lend', to: wb.id, car: 'gr' }); await sleep(100); assert.equal(await shown('gr'), '', 'nobody asked'); step('a friend cannot take a car');
assert.equal(await shown('x3'), 'x3'); step('the shopkeeper drives his own cars'); h = await put(b, { t: 'play', g: 'roulette', a: { do: 'spin', bets: { rouge: 5, 17: 5 } } }); assert.ok(h.ok && h.v.n >= 0 && h.v.n < 37); assert.equal((await put(b, { t: 'play', g: 'roulette', a: { do: 'spin', bets: { 40: 5 } } })).why, 'bet'); step('the roulette is spun by the server');
b.say({ t: 'ask', to: wa.id, car: 'gr' }); await a.get('ask', m => m.i === wb.id && m.car === 'gr'); a.say({ t: 'lend', to: wb.id, car: 'm4' }); await sleep(100); assert.equal(b.me.loan, null, 'not the car that was asked for'); a.say({ t: 'lend', to: wb.id, car: 'gr' }); await b.get('lent'); await sleep(100); assert.equal(b.me.loan.car, 'gr'); assert.equal(a.me.lent.gr.id, wb.id); assert.equal(await shown('gr'), 'gr'); assert.equal(await shown('m4'), ''); step('the owner lends it');
b.say({ t: 'ask', to: wa.id, car: 'm4' }); assert.equal((await b.get('cant')).why, 'one'); a.say({ t: 'back', car: 'gr' }); await b.get('back'); await sleep(100); assert.equal(b.me.loan, null); assert.deepEqual(a.me.lent, {}); assert.equal(await shown('gr'), ''); step('the owner takes it back');
b.say({ t: 'ask', to: wa.id, car: 'f458' }); await a.get('ask', m => m.car === 'f458'); a.say({ t: 'deny', to: wb.id }); await b.get('deny'); a.say({ t: 'lend', to: wb.id, car: 'f458' }); await sleep(150); assert.equal(b.me.loan, null); step('a refusal stands');

const a2 = new Player({ token: wa.token }); await a2.get('welcome', m => m.id === wa.id); assert.equal(await a.closed, 4001); await a2.get('me'); assert.ok(a2.me.keys.includes(club.id)); assert.equal(a2.me.ibis.length, 1); step('the character follows to another device');
const bad = new Player({ token: 'nope' }); assert.equal((await bad.get('no')).why, 'token'); const alien = new Player({ name: 'X' }, 'https://evil.example'); await alien.closed; assert.equal(alien.log.length, 0); step('unknown token and foreign page refused');
a2.say({ t: 'forget' }); assert.equal(await a2.closed, 4003); const gone = new Player({ token: wa.token }); assert.equal((await gone.get('no')).why, 'token'); b.say({ t: 'forget' }); await b.closed; step('a character can be erased'); process.exit(0);
