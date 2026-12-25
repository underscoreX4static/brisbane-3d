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
/* ---------- poker: Texas hold'em, no limit, against three players of the house; seat 0 is you, everybody sits down with 100 big blinds ---------- */
// best five of up to seven cards as one number, larger is better; kind: 0 high card .. 8 straight flush
export function best(c) {
  const n = Array(13).fill(0), f = [0, 0, 0, 0], v = k => (k % 13 + 12) % 13; for (const k of c) { n[v(k)]++; f[floor(k / 13)]++; }      // here 0 is the two, 12 the ace
  const run = has => { for (let t = 12; t >= 3; t--) if ([0, 1, 2, 3, 4].every(i => has(t - i < 0 ? 12 : t - i))) return t; return -1; }, num = (kind, l) => [0, 1, 2, 3, 4].reduce((a, i) => a * 13 + (l[i] ?? 0), kind), s = f.findIndex(q => q >= 5), S = s < 0 ? [] : c.filter(k => floor(k / 13) === s).map(v).sort((a, b) => b - a);
  if (S.length) { const t = run(q => S.includes(q)); if (t >= 0) return num(8, [t]); } const of = m => { const o = []; for (let i = 12; i >= 0; i--) if (n[i] === m) o.push(i); return o; }, [q4, q3, q2] = [of(4), of(3), of(2)], rest = (out, k) => { const o = []; for (let i = 12; i >= 0 && o.length < k; i--) if (n[i] && !out.includes(i)) o.push(i); return o; };
  if (q4.length) return num(7, [q4[0], ...rest([q4[0]], 1)]); if (q3.length && (q3.length > 1 || q2.length)) return num(6, [q3[0], max(q3[1] ?? -1, q2[0] ?? -1)]); if (S.length) return num(5, S.slice(0, 5)); const t = run(q => n[q] > 0); if (t >= 0) return num(4, [t]);
  if (q3.length) return num(3, [q3[0], ...rest([q3[0]], 2)]); if (q2.length > 1) return num(2, [q2[0], q2[1], ...rest([q2[0], q2[1]], 1)]); if (q2.length) return num(1, [q2[0], ...rest([q2[0]], 3)]); return num(0, rest([], 5));
}
export const kindOf = n => floor(n / 13 ** 5);
const chance = (hand, board, foes) => { let w = 0; const N = 70; for (let i = 0; i < N; i++) { const gone = new Set([...hand, ...board]), pull = () => { let k; do k = Math.floor(Math.random() * 52); while (gone.has(k)); gone.add(k); return k; }, B = [...board]; while (B.length < 5) B.push(pull()); const me = best([...hand, ...B]); let ok = 1; for (let f = 0; f < foes; f++) { const o = best([pull(), pull(), ...B]); if (o > me) { ok = 0; break; } if (o === me) ok = .5; } w += ok; } return w / N; };      // only guides the house players, never the cards
function poker(st, a, bal) {
  const seats = 4, TIGHT = [0, .06, -.03, -.11]; let delta = 0; const log = [], S = () => st.s, alive = () => S().filter(q => !q.out), can = q => !q.out && q.n > 0, after = i => [1, 2, 3, 4].map(k => (i + k) % seats), pot = () => S().reduce((t, q) => t + q.put, 0);
  const put = (i, n) => { const q = S()[i]; n = min(n, q.n); q.n -= n; q.bet += n; q.put += n; if (!i) delta -= n; return n; };
  const move = (i, k, to) => {
    const q = S()[i]; st.todo.shift(); if (k === 'fold') q.out = true; else if (k === 'call') { if (!put(i, st.top - q.bet)) k = 'check'; } else { put(i, to - q.bet); if (q.bet > st.top) { st.up = max(st.up, q.bet - st.top); st.top = q.bet; st.raises++; st.todo = after(i).filter(j => j !== i && can(S()[j])); } else k = 'call'; }
    log.push({ i, k: q.n || k === 'fold' ? k : 'all', bet: q.bet, pot: pot() });
  };
  const house = i => {
    const q = S()[i], need = min(q.n, st.top - q.bet), P = pot(), e = chance(q.c, st.board, alive().length - 1) + (Math.random() - .5) * .10, fair = 1 / alive().length, size = f => min(q.bet + q.n, max(st.top + st.up, st.top + floor((P + need) * f / st.bb) * st.bb)), t = TIGHT[i];
    if (need ? st.raises < 4 && e > fair + .22 + t && Math.random() < .65 : e > fair + .12 + t && Math.random() < .7 || Math.random() < .07 - t * .5) return move(i, 'raise', size(.45 + Math.random() * .45)); if (need && e < need / (P + need) + .02 + t + (need > 20 * st.bb ? .08 : 0) && !(st.street === 0 && need <= st.bb && Math.random() < .5)) return move(i, 'fold'); move(i, 'call');
  };
  const pay = () => {
    st.over = true; const q = S(), live = alive(), win = [0, 0, 0, 0]; if (live.length === 1) win[q.indexOf(live[0])] = pot(); else { for (const p of live) p.v = best([...p.c, ...st.board]); st.shown = true; let low = 0; const marks = [...new Set(live.map(p => p.put))].sort((x, y) => x - y); marks.forEach((m, k) => { const top = k === marks.length - 1 ? Infinity : m, sum = q.reduce((t, p) => t + min(p.put, top) - min(p.put, low), 0), in_ = live.filter(p => p.put >= m), hi = max(...in_.map(p => p.v)), w = in_.filter(p => p.v === hi); w.forEach((p, j) => win[q.indexOf(p)] += floor(sum / w.length) + (j < sum % w.length ? 1 : 0)); low = m; }); }
    q.forEach((p, i) => p.win = win[i]); delta += win[0];
  };
  const run = () => { while (!st.over) { if (alive().length === 1) { pay(); break; } if (st.todo.length) { if (st.todo[0] === 0) return; house(st.todo[0]); continue; } if (st.street === 3) { pay(); break; } st.street++; for (const q of S()) q.bet = 0; st.top = 0; st.up = st.bb; st.raises = 0; for (let k = st.street === 1 ? 3 : 1; k--;) st.board.push(draw(st, 1)); log.push({ k: 'board', n: st.board.length, pot: pot() }); st.todo = after(st.btn).filter(i => can(S()[i])); if (st.todo.length < 2) st.todo = []; } };
  if (a.do === 'deal') {
    if (st && !st.over) return { why: 'playing' }; const bb = a.bet; if (!whole(bb) || bb % 2 || bb > 1e4) return { why: 'bet' }; if (bal < bb * 2) return { why: 'money' }; const btn = st ? (st.btn + 1) % seats : dice(seats);
    st = { used: [], bb, btn, board: [], street: 0, raises: 0, top: bb, up: bb, s: Array.from({ length: seats }, (_, i) => ({ c: [], n: i ? bb * 100 : min(bal, bb * 100), bet: 0, put: 0 })) }; for (let k = 0; k < 2; k++) for (const i of after(btn)) st.s[i].c.push(draw(st, 1)); const [sb, big, ...o] = after(btn); put(sb, bb / 2); put(big, bb); log.push({ i: sb, k: 'blind', bet: st.s[sb].bet, pot: pot() }, { i: big, k: 'blind', bet: st.s[big].bet, pot: pot() }); st.todo = [...o, sb, big].filter(i => can(st.s[i])); run();
  } else if (a.do !== 'look') {
    if (!st || st.over || st.todo[0] !== 0) return { why: 'move' }; const q = S()[0], all = q.bet + q.n; if (a.do === 'raise') { if (!whole(a.to) || a.to > all || a.to <= st.top || a.to < st.top + st.up && a.to !== all) return { why: 'bet' }; move(0, 'raise', a.to); } else if (a.do === 'call' || a.do === 'fold') move(0, a.do); else return { why: 'move' }; run();
  }
  if (!st) return { state: null, delta: 0, view: { over: true } }; const q = S()[0], turn = !st.over;
  return { state: st, delta, view: { over: !!st.over, bb: st.bb, btn: st.btn, board: st.board, pot: pot(), log, shown: !!st.shown, s: S().map((p, i) => ({ c: !i || st.shown && !p.out ? p.c : null, n: p.n, bet: p.bet, out: !!p.out, win: p.win ?? 0, kind: p.v === undefined ? null : kindOf(p.v) })), put: q.put, ...(turn ? { need: min(q.n, st.top - q.bet), least: min(st.top + st.up, q.bet + q.n), most: q.bet + q.n } : {}) } };
}
/* ---------- greyhounds: eight runners of uneven strength; to win, or to finish in the first three ---------- */
export const DOGS = ['Turbo Mango', 'Ibis Express', 'Jacaranda', 'Poubelle Royale', 'Le Facteur', 'Sieste', 'Bitume', 'Tonnerre'];
export function odds(w) {                                                    // chances if each place goes to a dog in proportion to its strength, less the share of the house
  const all = w.reduce((a, b) => a + b, 0), o = p => max(1.05, floor(9.2 / p) / 10); return w.map((x, i) => { let three = x / all; w.forEach((y, j) => { if (j === i) return; three += y / all * x / (all - y); w.forEach((z, k) => { if (k !== i && k !== j) three += y / all * z / (all - y) * x / (all - y - z); }); }); return { win: min(80, o(x / all)), top: min(30, o(three)) }; });
}
function dogs(st, a, bal) {
  const card = () => { const bag = [30, 22, 16, 11, 8, 6, 4, 3], w = []; while (bag.length) w.push(bag.splice(dice(bag.length), 1)[0]); return { w }; }, show = s => odds(s.w); if (!st?.w) st = card(); if (a.do === 'look') return { state: st, delta: 0, view: { over: true, odds: show(st) } };
  if (a.do !== 'race' || !whole(a.dog + 1) || a.dog > 7 || !['win', 'top'].includes(a.kind)) return { why: 'bet' }; const why = stake(a.bet, bal); if (why) return { why }; const pool = st.w.map((w, i) => ({ w, i })), order = []; while (pool.length) { let n = dice(pool.reduce((t, q) => t + q.w, 0)), k = 0; while (n >= pool[k].w) n -= pool[k++].w; order.push(pool.splice(k, 1)[0].i); }
  const was = show(st), at = order.indexOf(a.dog), won = a.kind === 'win' ? at === 0 : at < 3, pay = won ? floor(a.bet * was[a.dog][a.kind] + 1e-9) : 0, next = card(); return { state: next, delta: pay - a.bet, view: { over: true, order, dog: a.dog, kind: a.kind, bet: a.bet, pay, odds: was, next: show(next) } };
}
/* ---------- roulette: one zero; a bet is a number or one of the groups below, and pays 36, 3 or 2 times the stake back ---------- */
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const GROUPS = { rouge: [n => RED.has(n), 2], noir: [n => n > 0 && !RED.has(n), 2], pair: [n => n > 0 && n % 2 === 0, 2], impair: [n => n % 2 === 1, 2], manque: [n => n > 0 && n < 19, 2], passe: [n => n > 18, 2], d1: [n => n > 0 && n < 13, 3], d2: [n => n > 12 && n < 25, 3], d3: [n => n > 24, 3] };
function roulette(st, a, bal) {
  if (a.do === 'look') return { state: null, delta: 0, view: { over: true } }; const L = Object.entries(a.bets && typeof a.bets === 'object' ? a.bets : {}), group = k => Object.hasOwn(GROUPS, k); if (a.do !== 'spin' || !L.length || L.length > 16 || !L.every(([k, n]) => (group(k) || /^(\d|[12]\d|3[0-6])$/.test(k)) && whole(n))) return { why: 'bet' };
  const bet = L.reduce((t, [, n]) => t + n, 0), why = stake(bet, bal); if (why) return { why }; const n = dice(37), pay = L.reduce((t, [k, v]) => t + (group(k) ? GROUPS[k][0](n) ? v * GROUPS[k][1] : 0 : +k === n ? v * 36 : 0), 0); return { state: null, delta: pay - bet, view: { over: true, n, pay, bet } };
}
const GAMES = { blackjack, baccarat, slots, keno, poker, dogs, roulette };
export const known = g => Object.hasOwn(GAMES, g);
export const play = (g, st, a, bal) => known(g) && a && typeof a === 'object' ? GAMES[g](st && structuredClone(st), a, bal) : { why: 'game' };
