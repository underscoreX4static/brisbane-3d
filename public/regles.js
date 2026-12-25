// The rules everybody plays by: who owns what, and the card and roulette tables. Used by the server and, when there is none, by solo.js.
// Nothing here touches the page or the network. Tokens are play money found in the streets: they cannot be bought or cashed.
export const has = (d, place) => [].concat(place.for).includes(d.role) || d.keys.includes(place.id);
export const owns = (persos, role, car) => { const c = persos[role]?.cars; return c === '*' ? !Object.values(persos).some(p => Array.isArray(p.cars) && p.cars.includes(car)) : !!c?.includes(car); };

/* ---------- cards: 0..51, four suits of thirteen, dealt from an endless shoe ---------- */
export const face = c => c % 13, total = L => { let s = 0, a = 0; for (const c of L) { const f = face(c); s += f === 0 ? 11 : Math.min(10, f + 1); if (f === 0) a++; } while (s > 21 && a) { s -= 10; a--; } return s; };
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
// each bet of the roulette: does it win on n, and how many times the stake comes back
export const BETS = { rouge: [n => RED.has(n), 2], noir: [n => n > 0 && !RED.has(n), 2], pair: [n => n > 0 && n % 2 === 0, 2], impair: [n => n % 2 === 1, 2], manque: [n => n > 0 && n < 19, 2], passe: [n => n > 18, 2], d1: [n => n > 0 && n < 13, 3], d2: [n => n > 12 && n < 25, 3], d3: [n => n > 24, 3] };
const isBet = k => k in BETS || /^(\d|[12]\d|3[0-6])$/.test(k), wins = (k, n) => k in BETS ? BETS[k][0](n) : +k === n, pays = k => k in BETS ? BETS[k][1] : 36;
export const LIMIT = { membre: 500, visiteur: 100 }, MIN = 5, ADVANCE = 200, WAIT = 5 * 60e3, TILL = 60, TILLWAIT = 8 * 60e3;
const whole = n => Number.isInteger(n) && n >= MIN;

/* One move of a player whose data is d. ctx: { place: where they stand, now, rnd: random integer below n }.
   Returns what to tell them, or null when the move is not allowed; d.inv.jetons is already up to date. */
export function play(d, m, { place, now, rnd }) {
  const purse = () => d.inv.jetons ?? 0, pay = n => { d.inv.jetons = purse() + n; }, no = why => ({ t: 'jeu', g: m.g, why });
  if (m.t === 'caisse') {                        // the manager empties the till of one of his shops
    if (place?.k !== 'ezymart' || !has(d, place)) return null; d.till ??= {}; const left = (d.till[place.id] ?? 0) - now; if (left > 0) return { t: 'caisse', ms: left }; d.till[place.id] = now + TILLWAIT; pay(TILL); return { t: 'caisse', n: TILL };
  }
  if (place?.k !== 'cercle') return null;
  if (m.g === 'avance') { if (purse() >= MIN * 2 || now < (d.advance ?? 0) || d.bj?.on) return no('attendre'); d.advance = now + WAIT; pay(ADVANCE); return { t: 'jeu', g: 'avance', n: ADVANCE }; }
  const most = has(d, place) ? LIMIT.membre : LIMIT.visiteur;
  if (m.g === 'roulette') {
    const L = Object.entries(m.b && typeof m.b === 'object' ? m.b : {}); if (!L.length || L.length > 16 || !L.every(([k, n]) => isBet(k) && whole(n) && n <= most)) return no('mise'); const sum = L.reduce((s, [, n]) => s + n, 0); if (sum > purse()) return no('jetons');
    const n = rnd(37), back = L.reduce((s, [k, v]) => s + (wins(k, n) ? v * pays(k) : 0), 0); pay(back - sum); return { t: 'jeu', g: 'roulette', n, back, sum };
  }
  if (m.g !== 'bj') return null;
  const card = () => rnd(52), see = (x = {}) => ({ t: 'jeu', g: 'bj', on: d.bj.on, me: d.bj.me, him: d.bj.on ? [d.bj.him[0], -1] : d.bj.him, n: d.bj.n, ...x });
  const end = () => { const b = d.bj, a = total(b.me), nat = L => L.length === 2 && total(L) === 21; if (a <= 21 && !nat(b.me)) while (total(b.him) < 17) b.him.push(card()); const h = total(b.him), r = a > 21 ? 'perdu' : nat(b.me) && !nat(b.him) ? 'blackjack' : nat(b.him) && !nat(b.me) ? 'perdu' : h > 21 || a > h ? 'gagne' : a === h ? 'egalite' : 'perdu', back = { perdu: 0, egalite: b.n, gagne: b.n * 2, blackjack: Math.floor(b.n * 2.5) }[r]; b.on = false; pay(back); return see({ r, back }); };
  if (m.a === 'voir') return d.bj?.on ? see() : null;
  if (m.a === 'mise') { if (d.bj?.on) return see(); if (!whole(m.n) || m.n > most) return no('mise'); if (m.n > purse()) return no('jetons'); pay(-m.n); d.bj = { on: true, n: m.n, me: [card(), card()], him: [card(), card()] }; return total(d.bj.me) === 21 ? end() : see(); }
  if (!d.bj?.on) return null;
  if (m.a === 'carte') { d.bj.me.push(card()); return total(d.bj.me) >= 21 ? end() : see(); }
  if (m.a === 'reste') return end();
  if (m.a === 'double') { if (d.bj.me.length !== 2 || purse() < d.bj.n) return no('jetons'); pay(-d.bj.n); d.bj.n *= 2; d.bj.me.push(card()); return end(); }
  return null;
}
