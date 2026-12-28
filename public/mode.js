// Shops: clothes and trainers kept in the wardrobe, second-hand and prestige cars, and the massage parlour. Prices and rules, shared by the game, the server and solo.js. Play money only.
import { spend } from './trade.js';
import { rest } from './vie.js';
import { owns } from './persos.js';
import { BASIC, cleanLook } from './look.js';
// slot: the part of the look it fills; v: the cut (look.js), then its two colours
const T = (n, v, jacket, top2, p) => ({ n, slot: 'haut', v, set: { jacket, top2 }, p }), B = (n, v, jean, bas2, p) => ({ n, slot: 'bas', v, set: { jean, bas2 }, p }), S = (n, v, shoe, shoe2, p) => ({ n, slot: 'pieds', v, set: { shoe, shoe2 }, p }), A = (n, v, p) => ({ n, slot: 'acc', v, set: {}, p });
export const CLOTHES = {
  run1: S('Runners blanches', 3, '#ece9e2', '#c9ced2', 160), run2: S('Runners noir et volt', 3, '#17181a', '#c8f02a', 210), run3: S('Runners rouge et noir', 3, '#b3261e', '#17181a', 220), run4: S('Runners bleu nuit', 3, '#24344d', '#ff7a2f', 240), hi1: S('Hautes rouge, blanc, noir', 4, '#ece9e2', '#b3261e', 290), hi2: S('Hautes bleu roi', 4, '#ece9e2', '#1f5fa8', 290), hi3: S('Hautes vert sapin', 4, '#17181a', '#2f7d4f', 320), hi4: S('Hautes noir et or, série limitée', 4, '#17181a', '#d8a92a', 950),
  sur1: T('Veste de survêt noire', 5, '#17181a', '#ece9e2', 130), sur2: T('Veste de survêt bleue', 5, '#1f3f94', '#ece9e2', 130), sur3: T('Veste de survêt bordeaux', 5, '#5a1f2a', '#e8c9a0', 140), pan1: B('Bas de survêt noir', 4, '#17181a', '#ece9e2', 95), pan2: B('Bas de survêt bleu', 4, '#1f3f94', '#ece9e2', 95), pan3: B('Bas de survêt bordeaux', 4, '#5a1f2a', '#e8c9a0', 100), dou1: T('Doudoune noire', 6, '#1b1d20', '#1b1d20', 380), dou2: T('Doudoune orange', 6, '#e0621c', '#17181a', 420),
  fac1: T('Blouson de fac noir et blanc', 7, '#17181a', '#ece9e2', 260), fac2: T('Blouson de fac vert et crème', 7, '#1f4a35', '#efe3c4', 280), mai1: T('Maillot violet et or', 8, '#4a2380', '#f0b429', 150), mai2: T('Maillot bordeaux', 8, '#6d1230', '#f0b429', 150), swe1: T('Sweat gris et noir', 9, '#8d9296', '#17181a', 140), swe2: T('Sweat crème et marron', 9, '#e9e0cc', '#6b4a33', 160), car1: B('Cargo noir', 5, '#1c1e20', '#17181a', 150), car2: B('Cargo kaki', 5, '#4a5238', '#3a4230', 150), car3: B('Cargo sable', 5, '#b3a37e', '#9c8c68', 160), chaine: A('Chaîne en or', 5, 1900),
};
export const SHOPS = { foot: { n: 'Foot Locker', L: ['run1', 'run2', 'run3', 'run4', 'hi1', 'hi2', 'hi3', 'hi4'] }, jd: { n: 'JD Sports', L: ['sur1', 'pan1', 'sur2', 'pan2', 'sur3', 'pan3', 'dou1', 'dou2', 'run2', 'run4'] }, kings: { n: 'Culture Kings', L: ['fac1', 'fac2', 'mai1', 'mai2', 'swe1', 'swe2', 'car1', 'car2', 'car3', 'hi3', 'hi4', 'chaine'] } };
export const DEALERS = { kev: { n: 'Occasions de Kev', back: .6, L: { moto: 6500, mx5: 9000, a45: 24000, gr: 29000, s4: 32000, x3: 34000 } }, prestige: { n: 'Prestige du Centre', back: .7, L: { m4: 62000, amg: 85000, r8: 110000, sls: 190000, f458: 210000, huracan: 240000, r8evo: 320000 } } };
export const SALON = 250, MODE = new Set(['mode', 'auto', 'salon']);
// a look with only what this player may wear: the ordinary cuts are free, the others must be in the wardrobe
export function wear(look, inv) { const o = cleanLook(look), G = (inv?.garde ?? []).map(k => CLOTHES[k]).filter(Boolean); for (const k in BASIC) if (o[k] >= BASIC[k] && !G.some(q => q.slot === k && q.v === o[k])) delete o[k]; return o; }
export const put = (look, id) => { const q = CLOTHES[id]; return { ...look, [q.slot]: q.v, ...q.set }; }, worn = (look, id) => { const q = CLOTHES[id]; return look[q.slot] === q.v && Object.entries(q.set).every(([k, c]) => look[k] === c); };
// near: the places of world.json within reach
export function shop(inv, who, m, near) {
  const at = k => near.find(p => p.k === k)?.shop, no = why => ({ why }), id = String(m.g);
  if (m.do === 'habit') { const s = SHOPS[at('mode')]; if (!s) return no('far'); if (!s.L.includes(id)) return no('none'); if (inv.garde?.includes(id)) return no('have'); if (!spend(inv, CLOTHES[id].p)) return no('money'); (inv.garde ??= []).push(id); return { ok: true, n: CLOTHES[id].p }; }
  if (m.do === 'auto') { const s = DEALERS[at('auto')]; if (!s) return no('far'); if (!Object.hasOwn(s.L, id)) return no('none'); if (owns(who, id, inv)) return no('have'); if (!spend(inv, s.L[id])) return no('money'); (inv.autos ??= []).push(id); return { ok: true, n: s.L[id] }; }
  // a dealer takes back the cars one has bought, never those a character came with
  if (m.do === 'reprise') { const s = DEALERS[at('auto')]; if (!s) return no('far'); if (!Object.hasOwn(s.L, id) || !inv.autos?.includes(id)) return no('none'); inv.autos = inv.autos.filter(k => k !== id); if (inv.tune) delete inv.tune[id]; const n = Math.round(s.L[id] * s.back); inv.banque = Math.min(1e9, (inv.banque ?? 0) + n); return { ok: true, n }; }
  if (m.do === 'salon') { if (!near.some(p => p.k === 'salon')) return no('far'); if (!spend(inv, SALON)) return no('money'); rest(inv); return { ok: true, n: SALON }; }
  return no('none');
}
