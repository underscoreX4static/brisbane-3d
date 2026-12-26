// A blackjack table shared by up to four players against one dealer. Pure rules and timing: the server runs it for everybody, solo.js for one.
// Six decks in a shoe, dealer stands on every 17 and looks under an ace or a ten, blackjack pays 3 to 2, double on two cards, one split, insurance.
import { dice, total } from './rules.js';
const { floor, min, max } = Math, TEN = c => c % 13 >= 9, whole = v => Number.isInteger(v) && v >= 0;
export const SEATS = 4, ORDER = [1, 2, 0, 3], PAIR = { parfaite: 25, couleur: 12, mixte: 6 }, THREE_ = { 'brelan de même couleur': 100, 'quinte flush': 40, brelan: 30, suite: 10, couleur: 5 };
const suit = c => floor(c / 13), red = c => suit(c) % 2;
// the first two cards; then those two with the dealer's first card
export const pairOf = (a, b) => a % 13 !== b % 13 ? null : suit(a) === suit(b) ? 'parfaite' : red(a) === red(b) ? 'couleur' : 'mixte';
export function threeOf(l) {
  const v = l.map(c => c % 13).sort((a, b) => a - b), flush = l.every(c => suit(c) === suit(l[0])), same = v[0] === v[2], run = v[1] === v[0] + 1 && v[2] === v[1] + 1 || v[0] === 0 && v[1] === 11 && v[2] === 12;
  return same && flush ? 'brelan de même couleur' : run && flush ? 'quinte flush' : same ? 'brelan' : run ? 'suite' : flush ? 'couleur' : null;
}
// where the tables are and what they ask for; null when there is no such table. open(place) tells whether this player is a member there
export function tableAt(id, places, open) {
  const m = /^([a-z0-9]{1,8}):([1-4])$/.exec(id ?? ''); if (!m) return null; if (m[1] === 'star') return { min: [10, 25, 50, 100][m[2] - 1] }; const p = places.find(p => p.id === m[1] && p.k === 'cercle'); if (!p || m[2] > 2) return null; return m[2] === '1' ? open(p) ? { min: 100 } : null : { min: 5 };
}
/* io: { take(id, n) -> bool, give(id, n), done(id) once nothing of theirs is on the table, balance(id), tell(id, view), after(ms, f) -> cancel } */
export class Table21 {
  constructor(id, least, io, times = {}) { Object.assign(this, { id, least, io, seats: Array(SEATS).fill(null), phase: 'bet', shoe: [], d: [], turn: null, round: 0, until: 0 }); this.T = { bet: 12e3, act: 25e3, ins: 10e3, card: 620, ...times }; }
  get players() { return this.seats.filter(s => s && !s.gone); }
  seatOf(id) { return this.seats.findIndex(s => s?.id === id && !s.gone); }
  draw() { if (!this.shoe.length) this.shuffle(); return this.shoe.pop(); }
  shuffle() { const s = Array.from({ length: 312 }, (_, i) => i % 52); for (let i = 311; i > 0; i--) { const j = dice(i + 1); [s[i], s[j]] = [s[j], s[i]]; } this.shoe = s; this.fresh = true; }
  timer(ms, f) { this.cancel?.(); this.until = Date.now() + ms; this.cancel = this.io.after(ms, () => { this.cancel = null; this.until = 0; f(); }); }
  stop() { this.cancel?.(); this.cancel = null; this.until = 0; }
  sit(id, name, at) { const had = this.seatOf(id); if (had >= 0) { this.tell(); return had; } const i = Number.isInteger(at) && this.seats[at] === null ? at : ORDER.find(i => !this.seats[i]); if (i === undefined) return -1; this.seats[i] = { id, name, bet: null, hands: [], side: {}, ins: null }; this.tell(); return i; }
  // getting up: before the cards the money comes back, afterwards the hand is played out standing
  leave(id) {
    const i = this.seatOf(id), s = this.seats[i]; if (!s) return; if (!s.bet || this.phase === 'bet') { if (s.bet) this.io.give(id, s.bet.m + s.bet.p + s.bet.t); this.seats[i] = null; this.io.done(id); if (this.phase === 'bet') this.waiting(); }
    else { s.gone = true; if (this.phase === 'ins' && s.ins === null) { s.ins = 0; this.insured(); } else if (this.phase === 'play') { for (const h of s.hands) h.done = true; if (this.turn?.[0] === i) this.next(); } }
    this.tell();
  }
  bet(id, b) {
    const s = this.seats[this.seatOf(id)]; if (!s) return 'seat'; if (this.phase !== 'bet' || s.bet) return 'move'; const { m, p = 0, t = 0 } = b ?? {}; if (![m, p, t].every(whole) || m < this.least || [p, t].some(v => v && v < 5) || m + p + t > 1e8) return 'bet';
    if (!this.io.take(id, m + p + t)) return 'money'; s.bet = { m, p, t }; this.waiting(); this.tell(); return null;
  }
  unbet(id) { const s = this.seats[this.seatOf(id)]; if (this.phase !== 'bet' || !s?.bet) return 'move'; this.io.give(id, s.bet.m + s.bet.p + s.bet.t); this.io.done(id); s.bet = null; this.waiting(); this.tell(); return null; }
  // the first bet starts the clock; when everybody seated has bet, the cards come at once
  waiting() { const L = this.players, n = L.filter(s => s.bet).length; if (!n) return this.stop(); if (n === L.length) return this.timer(L.length > 1 ? 700 : 60, () => this.deal()); if (!this.cancel || this.until - Date.now() < 1000) this.timer(this.T.bet, () => this.deal()); }
  deal() {
    if (this.shoe.length < 78) this.shuffle(); this.round++; this.d = []; const L = this.seats.filter(s => s?.bet); if (!L.length) return; for (const s of L) { s.hands = [{ c: [], bet: s.bet.m }]; s.side = {}; s.ins = null; } for (const j of [0, 1]) { for (const s of L) s.hands[0].c.push(this.draw()); this.d.push(this.draw()); }
    for (const s of L) { const [a, b] = s.hands[0].c, P = pairOf(a, b), Q = threeOf([a, b, this.d[0]]), pay = (k, name, x) => { if (!s.bet[k]) return; const w = name ? s.bet[k] * (x + 1) : 0; s.side[k] = { n: name, pay: w }; if (w) this.io.give(s.id, w); }; pay('p', P, PAIR[P]); pay('t', Q, THREE_[Q]); }
    this.phase = 'play'; this.turn = null; const show = (L.length * 2 + 2) * 300 + 900; if (this.d[0] % 13 === 0) { this.phase = 'ins'; for (const s of L) if (s.gone) s.ins = 0; this.timer(this.T.ins + show, () => { for (const s of L) s.ins ??= 0; this.insured(); this.tell(); }); this.insured(true); } else this.peek(show); this.tell();
  }
  insure(id, yes) { const s = this.seats[this.seatOf(id)]; if (this.phase !== 'ins' || !s?.bet || s.ins !== null) return 'move'; const n = floor(s.bet.m / 2); if (yes && (!n || !this.io.take(id, n))) return 'money'; s.ins = yes ? n : 0; this.insured(); this.tell(); return null; }
  insured(first) { const L = this.seats.filter(s => s?.bet); if (this.phase !== 'ins' || L.some(s => s.ins === null)) return; this.phase = 'play'; this.peek(first ? 1500 : 0); }
  peek(lead) { this.stop(); if ((TEN(this.d[0]) || this.d[0] % 13 === 0) && total(this.d).n === 21) return this.end(); this.lead = lead; this.next(); this.lead = 0; }
  next() {
    this.turn = null; for (let i = 0; i < SEATS && !this.turn; i++) { const s = this.seats[i]; if (s?.bet) for (const [k, h] of s.hands.entries()) if (!h.done && !s.gone && total(h.c).n < 21) { this.turn = [i, k]; break; } } if (!this.turn) return this.end();
    this.timer(this.T.act + (this.lead || 0), () => { const h = this.hand(); if (h) h.done = true; this.next(); this.tell(); });
  }
  hand() { return this.turn && this.seats[this.turn[0]].hands[this.turn[1]]; }
  can() { const h = this.phase === 'play' && this.hand(); if (!h) return []; const s = this.seats[this.turn[0]], two = h.c.length === 2, rich = this.io.balance(s.id) >= h.bet; return ['hit', 'stand', ...(two && rich ? ['double'] : []), ...(two && rich && s.hands.length === 1 && min(9, h.c[0] % 13) === min(9, h.c[1] % 13) ? ['split'] : [])]; }
  act(id, what) {
    const i = this.seatOf(id), h = this.hand(); if (!h || this.turn[0] !== i || !this.can().includes(what)) return 'move'; const s = this.seats[i];
    if (what === 'hit') h.c.push(this.draw()); else if (what === 'stand') h.done = true; else { if (!this.io.take(id, h.bet)) return 'money'; if (what === 'double') { h.bet *= 2; h.c.push(this.draw()); h.done = true; } else { const c = h.c.pop(), ace = c % 13 === 0; h.c.push(this.draw()); h.done = ace; s.hands.push({ c: [c, this.draw()], bet: h.bet, done: ace }); } }
    this.next(); this.tell(); return null;
  }
  end() {
    this.stop(); this.turn = null; this.phase = 'end'; const L = this.seats.filter(s => s?.bet), nat = (s, h) => s.hands.length === 1 && h.c.length === 2 && total(h.c).n === 21, dn = this.d.length === 2 && total(this.d).n === 21;
    if (!dn && L.some(s => s.hands.some(h => total(h.c).n <= 21 && !nat(s, h)))) while (total(this.d).n < 17) this.d.push(this.draw()); const D = total(this.d).n;
    for (const s of L) { let pay = 0; for (const h of s.hands) { const n = total(h.c).n, bj = nat(s, h); h.res = n > 21 ? 'bust' : bj && !dn ? 'blackjack' : dn && !bj ? 'lose' : D > 21 || n > D ? 'win' : n === D ? 'push' : 'lose'; h.pay = h.res === 'blackjack' ? h.bet + floor(h.bet * 1.5) : h.res === 'win' ? h.bet * 2 : h.res === 'push' ? h.bet : 0; pay += h.pay; } if (s.ins && dn) pay += s.ins * 3; if (pay) this.io.give(s.id, pay); this.io.done(s.id); }
    this.timer(4200 + this.d.length * this.T.card, () => { this.phase = 'bet'; this.d = []; this.seats = this.seats.map(s => !s || s.gone ? null : { ...s, bet: null, hands: [], side: {}, ins: null }); this.tell(); });
  }
  // what everybody around the table may see; the dealer's second card stays hidden until the end
  view() {
    const open = this.phase === 'end', d = this.d.length ? open ? this.d : [this.d[0], -1] : []; return { id: this.id, min: this.least, round: this.round, phase: this.phase, left: this.until ? max(0, this.until - Date.now()) : 0, d, dn: d.length ? total(open ? d : [d[0]]).n : 0, turn: this.turn, can: this.can(),
      seats: this.seats.map(s => s && { i: s.id, n: s.name, gone: s.gone, bet: s.bet, side: s.side, ins: s.ins, hands: s.hands.map(h => { const q = total(h.c); return { c: h.c, bet: h.bet, n: q.n, soft: q.soft, res: h.res, pay: h.pay }; }) }) };
  }
  tell() { const v = this.view(); for (const s of this.players) this.io.tell(s.id, v); }
  // a message from a player: { do, b: [main, pairs, 21+3] when betting, ... }; answers why not, or null
  hear(id, m) { return m.do === 'bet' ? this.bet(id, Array.isArray(m.b) ? { m: m.b[0], p: m.b[1], t: m.b[2] } : null) : m.do === 'unbet' ? this.unbet(id) : m.do === 'ins' ? this.insure(id, m.yes === true) : this.act(id, m.do); }
}
