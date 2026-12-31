// Where a game starts, and where one may be put later on. The only list there is: the town is loaded around these points first (carres.js), the rest after.
// When the game opens, the first of these that exists:
//   1. where one was      noted on the device every two seconds (here, in main.js); the server has the last word a moment later (online.js)
//   2. the hideout        a character who has one but never stood anywhere: Drice, Gas, Mo
//   3. Tequila Sunrise    everybody else: a guest gets off the bus there (decision of 27 December)
import { PERSOS } from './persos.js';
const { sin, cos, PI } = Math, STEP = 1.2;      // metres in front of the door
const front = p => { const a = p.door?.[2] ?? 0; return { x: p.p[0] + sin(a) * STEP, z: p.p[1] + cos(a) * STEP, yaw: a - PI, id: p.id, n: p.n }; };
export const NEW = 'tequila';
// who: the character this device plays, if it knows. last: [x, z, yaw] or nothing. ok(x, z): can one stand there
export function depart(places, { who, last, ok = () => true } = {}) {
  if (last && ok(last[0], last[1])) return { x: last[0], z: last[1], yaw: last[2], id: 'repris', n: 'Là où on était' };
  const own = PERSOS[who]?.planques ?? [], p = places.find(q => own.includes(q.id)) ?? places.find(q => q.id === NEW); return p ? front(p) : null;
}
// while playing: hospital after a K.O., police after an arrest, home. The nearest one each time (online.js)
export const retours = places => places.filter(p => /^(hopital|police|planque)$/.test(p.k)).map(front);
// the character this device played last
export function known() { try { const b = JSON.parse(localStorage.getItem('brisbane.persos.2')); return b?.keys?.[b.cur] ? b.cur : null; } catch { return null; } }
