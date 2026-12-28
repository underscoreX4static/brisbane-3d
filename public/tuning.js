// Workshops: a new colour, a glow under the car, a better engine, tyres and brakes, and the police who no longer know the car. Prices and rules, shared by the game, the server and solo.js. Play money only.
import { spend } from './trade.js';
import { owns } from './persos.js';
export const PAINTS = { '#f3f3f0': 'Blanc', '#8d949a': 'Gris', '#0d0e10': 'Noir', '#5a0f18': 'Bordeaux', '#c4161c': 'Rouge', '#e8641e': 'Orange', '#f0b90b': 'Jaune', '#8bd12a': 'Citron', '#1f7a3f': 'Vert', '#0f8f86': 'Turquoise', '#3aa7e8': 'Bleu ciel', '#1746b5': 'Bleu', '#101f4a': 'Bleu nuit', '#6a2bb8': 'Violet', '#ef5fa7': 'Rose', '#a8743c': 'Bronze' };
export const FINISH = { brillant: { n: 'Brillant', p: 0 }, metal: { n: 'Métallisé', p: 600 }, mat: { n: 'Mat', p: 900 }, chrome: { n: 'Chromé', p: 4000 } };
export const NEONS = { '#ff2a2a': 'Rouge', '#ff8a1e': 'Orange', '#fff04a': 'Jaune', '#35ff5a': 'Vert', '#2ad4ff': 'Bleu glace', '#3a5bff': 'Bleu', '#b43aff': 'Violet', '#ff3ac0': 'Rose' };
export const PAINT = 800, NEON = 1500, WASH = 600;      // WASH: for each star
// three levels of each; k: the figure of the car it changes, by how much for one level
export const PARTS = { moteur: { n: 'Moteur', s: 'Accélère plus fort, roule plus vite', p: [3000, 8000, 20000] }, pneus: { n: 'Pneus', s: 'Tient mieux dans les virages', p: [1500, 4000, 10000] }, freins: { n: 'Freins', s: 'S’arrête plus court', p: [1000, 3000, 7000] } };
const KEY = /^[a-z0-9]{1,12}$/, MAX = 40, has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
// what the car becomes. The original figures are never changed
export const tuned = (S, t) => !t ? S : { ...S, acc: S.acc * (1 + .05 * (t.moteur ?? 0)), vmax: S.vmax * (1 + .025 * (t.moteur ?? 0)), grip: S.grip * (1 + .04 * (t.pneus ?? 0)), stop: (S.stop ?? 13) * (1 + .12 * (t.freins ?? 0)) };
// what a draft costs on top of what the car already has
export const quote = (t, d) => ((d.c ?? null) !== (t?.c ?? null) || (d.f ?? 'brillant') !== (t?.f ?? 'brillant') ? PAINT + FINISH[d.f ?? 'brillant'].p : 0) + ((d.neon ?? null) !== (t?.neon ?? null) && d.neon ? NEON : 0);
// what the others need to see
export const shown = inv => { const o = {}; for (const [k, t] of Object.entries(inv?.tune ?? {})) if (t.c || t.f || t.neon) o[k] = { c: t.c, f: t.f, neon: t.neon }; return o; };
// near: the places of world.json within reach
export function garage(inv, who, m, near) {
  const no = why => ({ why }); if (!near.some(p => p.k === 'garage')) return no('far');
  // any car will do, a stolen one too: other plates, and nobody looks for it any more
  if (m.do === 'semer') { const n = WASH * (Number.isInteger(m.lv) ? Math.min(5, Math.max(1, m.lv)) : 5); return spend(inv, n) ? { ok: true, n } : no('money'); }
  const k = m.k; if (typeof k !== 'string' || !KEY.test(k) || !owns(who, k, inv)) return no('mine'); const T = inv.tune ?? {}, t = Object.hasOwn(T, k) ? T[k] : null; if (!t && Object.keys(T).length >= MAX) return no('none');
  const keep = q => { (inv.tune ??= {})[k] = { ...t, ...q }; for (const i in inv.tune[k]) if (inv.tune[k][i] == null) delete inv.tune[k][i]; };
  if (m.do === 'peindre') {
    const d = { c: m.c ?? null, f: m.f ?? null, neon: m.neon ?? null }; if (d.c !== null && !has(PAINTS, d.c) || d.f !== null && !has(FINISH, d.f) || d.neon !== null && !has(NEONS, d.neon)) return no('none'); if (d.f === 'brillant') d.f = null;
    const n = quote(t, d); if (n && !spend(inv, n)) return no('money'); keep(d); return { ok: true, n };
  }
  if (m.do === 'piece') { if (!has(PARTS, m.p)) return no('none'); const lv = t?.[m.p] ?? 0, n = PARTS[m.p].p[lv]; if (!n) return no('full'); if (!spend(inv, n)) return no('money'); keep({ [m.p]: lv + 1 }); return { ok: true, n }; }
  return no('none');
}
