// The rules of the gambling tables, with play money only. The server runs them, so a page cannot choose its own cards; money.js runs them itself when playing alone.
// play(game, state, action, balance) -> { state, delta, view } or { why } when the move is not allowed. view is all the player may see.
const { floor, min, max } = Math;
export const START = 1000, RICH = 1e9;
export const dice = n => { const a = new Uint32Array(1), top = floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; };      // 0..n-1, every value as likely
const whole = v => Number.isInteger(v) && v > 0, stake = (v, bal) => !whole(v) ? 'bet' : v > bal ? 'money' : null;

/* ---------- cards: 0..51, value c % 13 (0 is the ace), suit floor(c / 13) ---------- */
const draw = (st, decks) => { const left = decks * 52 - st.used.length; let n = dice(left); for (const u of st.used) { if (n >= u) n++; else break; } st.used.push(n); st.used.sort((a, b) => a - b); return n % 52; };
export const total = c => { let n = 0, aces = 0; for (const k of c) { const v = k % 13; n += v === 0 ? 1 : min(10, v + 1); aces += v === 0; } return aces && n <= 11 ? { n: n + 10, soft: true } : { n, soft: false }; };
const natural = h => h.c.length === 2 && total(h.c).n === 21;

/* ---------- blackjack: six decks, dealer stands on all 17s, naturals pay 3 to 2, double on any two cards, one split ---------- */
function blackjack(st, a, bal) {
  let delta = 0, why; const live = st && !st.over, h = live && st.hands[st.at];
  const next = () => { while (st.at < st.hands.length && (st.hands[st.at].done || total(st.hands[st.at].c).n >= 21)) st.at++; if (st.at >= st.hands.length) end(); };
  const end = () => {
    st.over = true; const alive = st.hands.some(q => total(q.c).n <= 21 && !(natural(q) && st.hands.length === 1)); if (alive) while (total(st.d).n < 17) st.d.push(draw(st, 6));
    const D = total(st.d).n, dn = natural({ c: st.d }); for (const q of st.hands) { const n = total(q.c).n, bj = natural(q) && st.hands.length === 1; q.res = n > 21 ? 'bust' : bj && !dn ? 'blackjack' : dn && !bj ? 'lose' : D > 21 || n > D ? 'win' : n === D ? 'push' : 'lose'; q.pay = q.res === 'blackjack' ? q.bet + floor(q.bet * 1.5) : q.res === 'win' ? q.bet * 2 : q.res === 'push' ? q.bet : 0; delta += q.pay; }
  };
  const can = () => { if (!st || st.over) return ['deal']; const q = st.hands[st.at], left = bal + delta >= q.bet, two = q.c.length === 2; return ['hit', 'stand', ...(two && left ? ['double'] : []), ...(two && left && st.hands.length === 1 && min(9, q.c[0] % 13) === min(9, q.c[1] % 13) ? ['split'] : [])]; };
  if (a.do === 'deal') { if (live) return { why: 'playing' }; if (why = stake(a.bet, bal)) return { why }; st = { used: [], hands: [{ c: [], bet: a.bet }], d: [], at: 0 }; delta -= a.bet; const c = st.hands[0].c; c.push(draw(st, 6)); st.d.push(draw(st, 6)); c.push(draw(st, 6)); st.d.push(draw(st, 6)); if (natural(st.hands[0]) || natural({ c: st.d })) { st.hands[0].done = true; end(); } }
  else if (a.do !== 'look') {
    if (!live || !can().includes(a.do)) return { why: 'move' };
    if (a.do === 'hit') h.c.push(draw(st, 6)); else if (a.do === 'stand') h.done = true; else if (a.do === 'double') { delta -= h.bet; h.bet *= 2; h.c.push(draw(st, 6)); h.done = true; }
    else { delta -= h.bet; const c = h.c.pop(), ace = c % 13 === 0; h.c.push(draw(st, 6)); st.hands.push({ c: [c, draw(st, 6)], bet: h.bet, done: ace }); h.done = ace; }
    next();
  }
  return { state: st, delta, view: st ? { hands: st.hands.map(q => ({ c: q.c, bet: q.bet, n: total(q.c).n, soft: total(q.c).soft, res: q.res, pay: q.pay })), d: st.over ? st.d : [st.d[0], -1], dn: total(st.over ? st.d : [st.d[0]]).n, at: st.at, over: !!st.over, can: can() } : { over: true, hands: [], d: [], can: ['deal'] } };
}

/* ---------- baccarat: eight decks, banker pays 19 to 20, tie pays 8 to 1 ---------- */
function baccarat(st, a, bal) {
  if (a.do === 'look') return { state: null, delta: 0, view: { over: true } }; const bets = Object.fromEntries(['p', 'b', 't'].map(k => [k, a[k] ?? 0])), all = bets.p + bets.b + bets.t; if (a.do !== 'deal' || Object.values(bets).some(v => v !== 0 && !whole(v))) return { why: 'bet' }; const why = stake(all, bal); if (why) return { why };
  const s = { used: [] }, pt = c => c.reduce((n, k) => n + (k % 13 > 8 ? 0 : k % 13 + 1), 0) % 10, P = [], B = [], D = () => draw(s, 8); P.push(D()); B.push(D()); P.push(D()); B.push(D());
  if (pt(P) < 8 && pt(B) < 8) { let third = null; if (pt(P) <= 5) { P.push(D()); third = P[2] % 13 > 8 ? 0 : P[2] % 13 + 1; } const b = pt(B); if (third === null ? b <= 5 : b <= 2 || b === 3 && third !== 8 || b === 4 && third >= 2 && third <= 7 || b === 5 && third >= 4 && third <= 7 || b === 6 && (third === 6 || third === 7)) B.push(D()); }
  const p = pt(P), b = pt(B), won = p > b ? 'p' : b > p ? 'b' : 't', pay = won === 't' ? bets.t * 9 + bets.p + bets.b : won === 'p' ? bets.p * 2 : bets.b + floor(bets.b * .95); return { state: null, delta: pay - all, view: { over: true, P, B, p, b, won, pay, bet: all } };
}

/* ---------- slot machine: three reels, five lines ---------- */
export const SIGNS = ['cerise', 'mangue', 'jacaranda', 'ferry', 'ibis', 'sept'], REELS = ['010213012041035012', '021031042013021052', '103201402310210325'].map(s => [...s].map(Number));
export const LINES = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]], PAYS = [8, 18, 30, 60, 200, 300];
function slots(st, a, bal) {
  if (a.do === 'look') return { state: null, delta: 0, view: { over: true } }; if (a.do !== 'spin' || a.bet % 5) return { why: 'bet' }; const why = stake(a.bet, bal); if (why) return { why };
  const stops = REELS.map(r => dice(r.length)), at = (i, row) => REELS[i][(stops[i] + row) % REELS[i].length], one = a.bet / 5, wins = []; let pay = 0; LINES.forEach((l, i) => { const s = l.map((r, k) => at(k, r)); if (s[0] === s[1] && s[1] === s[2]) { wins.push({ i, s: s[0], pay: PAYS[s[0]] * one }); pay += PAYS[s[0]] * one; } });
  return { state: null, delta: pay - a.bet, view: { over: true, stops, wins, pay, bet: a.bet } };
}

/* ---------- keno: ten numbers at most, twenty drawn out of eighty ---------- */
export const KENO = { 1: [0, 3.5], 2: [0, 0, 14], 3: [0, 0, 2, 45], 4: [0, 0, 1, 6, 130], 5: [0, 0, 0, 3, 18, 700], 6: [0, 0, 0, 2, 8, 90, 1200], 7: [0, 0, 0, 1, 4, 25, 250, 4000], 8: [0, 0, 0, 0, 3, 12, 100, 1000, 15000], 9: [0, 0, 0, 0, 1, 6, 45, 350, 4500, 40000], 10: [0, 0, 0, 0, 0, 3, 25, 150, 1200, 10000, 100000] };
function keno(st, a, bal) {
  if (a.do === 'look') return { state: null, delta: 0, view: { over: true } }; const pick = Array.isArray(a.pick) ? [...new Set(a.pick)].filter(n => whole(n) && n <= 80) : []; if (a.do !== 'draw' || !pick.length || pick.length > 10) return { why: 'bet' }; const why = stake(a.bet, bal); if (why) return { why };
  const bag = Array.from({ length: 80 }, (_, i) => i + 1), out = []; while (out.length < 20) out.push(bag.splice(dice(bag.length), 1)[0]); const hit = pick.filter(n => out.includes(n)).length, pay = floor(a.bet * KENO[pick.length][hit]); return { state: null, delta: pay - a.bet, view: { over: true, out, pick, hit, pay, bet: a.bet } };
}
const GAMES = { blackjack, baccarat, slots, keno };
export const known = g => Object.hasOwn(GAMES, g);
export const play = (g, st, a, bal) => known(g) && a && typeof a === 'object' ? GAMES[g](st && structuredClone(st), a, bal) : { why: 'game' };
