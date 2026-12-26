// Phones and numbers: up to four phones, each with its own SIM card, number and bill; contacts and text messages between players. Shared by the game, the server and solo.js: the server decides.
// The first phone is vie.sim and vie.num, the others are in vie.tels as { i, sim, num }. Contacts: vie.rep, { number: name }.
import { spend } from './trade.js';
import { GRACE } from './vie.js';
export const TEL = { max: 4, p: 60, sim: 30, ligne: 30, rep: 40, sms: 80, len: 160 }, RANG = ['', 'Téléphone perso', 'Deuxième téléphone', 'Troisième téléphone', 'Quatrième téléphone'];
// every EzyMart and 7-Eleven of the map (places.json), [x, z]
export const SUPERETTES = [[-13.0,-4.7],[-139.1,-25.1],[-97.0,-309.4],[-351.1,-42.8],[-121.1,-425.2],[-371.5,270.2],[-201.2,-465.6],[-508.3,-112.4],[-407.0,-326.0],[-517.5,-153.0],[30.6,-562.9],[-591.9,-186.5],[-620.0,-107.3],[117.0,-730.4],[-848.9,-195.8],[-399.0,-962.2],[-1010.4,-351.2],[-907.1,820.3],[-1017.7,952.4],[554.3,-1284.8],[-993.2,1046.8],[-350.5,1443.5],[294.1,-1514.5],[-1726.0,869.8],[1291.0,-1916.8],[-400.8,-26.4],[-228.7,260.9],[-305.4,90.2],[-48.5,-145.6],[-528.3,-35.5],[-583.5,108.2],[-667.6,1144.6],[351.9,-1426.7]];
export const isShop = n => /^(ezy ?mart|7-eleven)/i.test(n ?? ''), sells = (near, at) => near.some(p => ['hostel', 'mickey', 'ezymart'].includes(p.k)) || !!at && SUPERETTES.some(([x, z]) => Math.hypot(x - at[0], z - at[1]) < 20);
export const bill = i => i === 1 ? 'tel' : 'tel:' + i, tels = v => [{ i: 1, sim: v.sim, num: v.num ?? null }, ...(v.tels ?? [])], cut = (v, i) => { const d = v.du[bill(i)]; return !!d && d.t + GRACE < v.t; };
export const works = (v, i) => !!tels(v).find(t => t.i === i)?.sim && !cut(v, i);
// clients only ever get the number of another phone than the first one
export const pro = inv => !inv.vie || tels(inv.vie).some(t => t.i > 1 && works(inv.vie, t.i));
export const clean = n => { const s = String(n ?? '').replace(/\D/g, '').replace(/^61(?=\d{9}$)/, '0'); return /^0\d{9}$/.test(s) ? s : null; }, show = n => n ? `${n.slice(0, 4)} ${n.slice(4, 7)} ${n.slice(7)}` : '';
// Australian mobile numbers set aside for films and games, so that nobody real is ever rung; then a range that does not exist
const FILM = '570006 570156 570157 570158 570159 570110 570313 570737 571266 571491 571804 572549 572665 572983 573770 573087 574118 574632 575254 575789 576398 576801 577426 577644 578957 578148 578888 579212 579760 579455'.split(' ').map(n => '0491' + n);
const dice = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
export function fresh(taken) { const L = FILM.filter(n => !taken(n)); if (L.length) return L[dice(L.length)]; for (;;) { const n = '05915' + String(dice(1e5)).padStart(5, '0'); if (!taken(n)) return n; } }
// people who already had regulars keep them, and the phone that goes with them
export function settle(inv) { const v = inv.vie; if (!v || v.tels) return false; v.tels = inv.rezo?.cl?.length || inv.rezo?.four ? [{ i: 2, sim: 1, num: null }] : []; return true; }
// every SIM card gets its number here; true when something was given
export function number(v, taken) { let n = false; for (const t of tels(v)) if (t.sim && !t.num) { const k = fresh(taken); if (t.i === 1) v.num = k; else v.tels.find(q => q.i === t.i).num = k; n = true; } return n; }
export const KEYS = new Set(['sim', 'tel', 'jeter', 'contact', 'oublier']);
export function phones(inv, m, near, at) {
  const v = inv.vie, no = why => ({ why }), i = m.i ?? 1, t = tels(v).find(t => t.i === i); v.tels ??= [];
  if (m.do === 'sim') { if (!t) return no('none'); if (t.sim && !m.neuf) return no('have'); if (!sells(near, at)) return no('far'); if (!spend(inv, TEL.sim)) return no('money'); if (i === 1) { v.sim = 1; v.num = null; } else Object.assign(v.tels.find(q => q.i === i), { sim: 1, num: null }); delete v.du[bill(i)]; return { ok: true, n: TEL.sim, i }; }
  if (m.do === 'tel') { if (!sells(near, at)) return no('far'); const k = [2, 3, 4].find(k => !v.tels.some(q => q.i === k)); if (!k) return no('four'); if (!spend(inv, TEL.p + TEL.sim)) return no('money'); v.tels.push({ i: k, sim: 1, num: null }); v.tels.sort((a, b) => a.i - b.i); return { ok: true, n: TEL.p + TEL.sim, i: k }; }
  if (m.do === 'jeter') { if (!t || i === 1) return no('none'); v.tels = v.tels.filter(q => q.i !== i); delete v.du[bill(i)]; return { ok: true }; }
  const n = clean(m.num); if (!n) return no('num'); v.rep ??= {};
  if (m.do === 'contact') { const s = String(m.n ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 16); if (!s) return no('nom'); if (!v.rep[n] && Object.keys(v.rep).length >= TEL.rep) return no('plein'); v.rep[n] = s; return { ok: true }; }
  if (m.do === 'oublier') { delete v.rep[n]; return { ok: true }; }
  return no('none');
}
// one message more in a player's phones: o the other number, i which phone, out: sent by me
export const file = (d, e) => { d.sms = [...(d.sms ?? []), e].slice(-TEL.sms); return e; };
