// Talal owns the EzyMart in Felix Street. He walks up and down the pavement between his shop and the Boardroom Cafe, always on the phone.
// Everybody sees him at the same spot: where he should be only depends on the time. You can talk to him; business comes later.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { character } from './who.js';
import { pbr } from './kit.js';
const { sin, cos, atan2, hypot, min, max, abs, PI, floor, random } = Math, wrap = a => atan2(sin(a), cos(a)), A = [-9.5, -6.4], B = [19.3, 25.9], LEN = hypot(B[0] - A[0], B[1] - A[1]), WAY = atan2(B[0] - A[0], B[1] - A[1]), PACE = .95, STOP = 14, MID = 7;
// metres from the shop at a moment t in seconds: there with a halt halfway, a wait at the café, back the same way, a wait at the shop
const LEG = LEN / PACE + MID, ROUND = 2 * (LEG + STOP), leg = u => { const h = LEN / 2 / PACE; return u < h ? u * PACE : u < h + MID ? LEN / 2 : min(LEN, (u - MID) * PACE); };
export const where = t => { const u = t % ROUND; return u < LEG ? leg(u) : u < LEG + STOP ? LEN : u < 2 * LEG + STOP ? LEN - leg(u - LEG - STOP) : 0; };
const CALL = ['Non non non, la livraison c’était ce matin, frère.', 'Combien ? Non. Dis-lui que non.', 'Attends, je te rappelle… non, reste en ligne.', 'Deux palettes, pas trois. DEUX.', 'Wallah je suis devant le magasin, là.', 'Oui, oui… oui… non.', 'Il m’a dit demain. Il dit toujours demain.', 'Je prends un café et j’arrive.'];
const HELLO = ['Deux secondes… Salut chef ! L’EzyMart, là, c’est chez moi.', 'Tu vois bien que je suis au téléphone. Ça va, toi ?', 'Tu cherches du boulot ? Repasse plus tard, on verra.', 'Moi c’est Talal. Si t’as besoin de quelque chose dans la rue, tu viens me voir.', 'Le café d’en bas est pas mal. Dis que tu viens de ma part.', 'Les affaires, on en parlera. Pas aujourd’hui.'];

export function start(city) {
  const { me, scene } = city, h = character({ peau: '#b98a62', hair: '#17120f', coupe: 2, barbe: 2, haut: 1, bas: 1, pieds: 1, jacket: '#20303f', jean: '#23272d', carrure: .62, poids: .35 }); h.visible = false; scene.add(h);
  const cell = new THREE.Mesh(new THREE.BoxGeometry(.072, .148, .010), pbr({ vertexColors: false, color: '#0d0f12', roughness: .2 })); h.J[-1].el.add(cell); cell.position.set(.012, -.335, .035); cell.rotation.set(.15, 0, .12);
  // for bullets and the crowd: somebody who shouts and is never killed (rue.js)
  const o = { x: A[0], z: A[1], y: 0, a: 0, t: 0, rue: 1, actor: 1, hidden: true, look: { size: 1 } }; city.peds.still.push(o);
  let s = where(Date.now() / 1000), v = 0, a = WAY, talk = 0, ear = 1, said = 0, next = 6, T = 0; const say = (t, d) => city.rue?.say?.(o, t, d);
  city.hooks.push(dt => {
    const far = hypot(o.x - me.x, o.z - me.z); if (city.room || far > 170) { h.visible = false; o.hidden = true; s = where(Date.now() / 1000); o.x = A[0] + (B[0] - A[0]) * s / LEN; o.z = A[1] + (B[1] - A[1]) * s / LEN; return; }
    T += dt; talk = max(0, talk - dt); if (far > 6) talk = min(talk, .4); const gap = where(Date.now() / 1000) - s, dir = Math.sign(gap), px = me.x - o.x, pz = me.z - o.z, block = !me.car && far < .95 && (px * sin(WAY) + pz * cos(WAY)) * dir > 0;
    const want = talk || block || abs(gap) < .12 ? 0 : min(1.7, max(.4, abs(gap) * 1.2)); v += (want - v) * min(1, dt * 5); s = min(LEN, max(0, s + dir * min(v * dt, abs(gap)))); const rest = v < .12;
    const aim = talk ? atan2(px, pz) : rest ? WAY + PI / 2 + .9 * sin(T * .23) : dir > 0 ? WAY : WAY + PI; a += wrap(aim - a) * min(1, dt * 4.5);
    o.x = A[0] + (B[0] - A[0]) * s / LEN; o.z = A[1] + (B[1] - A[1]) * s / LEN; o.y = city.height(o.x, o.z, 9); o.a = a; o.hidden = false; h.visible = true; h.position.set(o.x, o.y, o.z); h.rotation.y = a; h.pose(dt, rest ? 0 : v, 0, 0, T);
    // the phone at his ear, lowered while he talks to you; the free hand says the rest
    ear += ((talk ? 0 : 1) - ear) * min(1, dt * 5); const J = h.J, w = rest ? 1 : .25; J[-1].sh.rotation.set(-.55 - .90 * ear, -.60 * ear, -.10 - .04 * ear); J[-1].el.rotation.set(-1.25 - 1.22 * ear, 0, .10 + .25 * ear); if (w > .3) { J[1].sh.rotation.set(-.30 - .28 * max(0, sin(T * 1.7)), 0, .12); J[1].el.rotation.set(-.85 - .45 * sin(T * 1.7 + .8), 0, -.25); }
    if ((next -= dt) < 0) { next = 9 + random() * 9; if (!talk && far < 13 && !me.car) say(CALL[floor(random() * CALL.length)], 3.2); }
  });
  city.fleet?.near.push(() => h.visible && !me.car && !me.ride && hypot(o.x - me.x, o.z - me.z) < 2.6 ? ['Parler à Talal', () => { talk = 5; next = 11; say(HELLO[said++ % HELLO.length], 4.8); }, 'bavard'] : null);
  city.talal = { o, body: h, where, get talking() { return talk > 0; } };
}
