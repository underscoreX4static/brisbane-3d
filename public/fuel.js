// Petrol: a tank for every car, a gauge next to the speed, and eight service stations.
// There is no real one on this map (fuel price listings and Google Places, checked 27 December 2026: the closest is Liberty Highgate Hill, 22 Gladstone Road,
// about 120 m past the south edge), so the stations and their brand are invented, on ground that is empty in the map data.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, Geo, pbr, PAVE } from './kit.js';
import { el, panel, pay, picture, write } from './inside.js';
const { sin, cos, abs, min, max, hypot, ceil, PI } = Math, PRICE = 2, PER_M = .0033, SPEED = 14;      // dollars a litre, litres a metre (a full tank is about 15 km), litres a second at the pump
const SITES = [{ n: 'Croc Fuel, Mary Street', x: -284, z: 157, a: Math.atan2(.659, .752) }, { n: 'Croc Fuel, Main Street', x: 511, z: -30, a: PI / 2 },
  { n: 'Croc Fuel, Elizabeth Street', x: -367, z: -64.6, a: .715 }, { n: 'Croc Fuel, George Street', x: -668.1, z: 47.9, a: 2.272 }, { n: 'Croc Fuel, Alice Street', x: -234.5, z: 407.7, a: .724 },
  { n: 'Croc Fuel, Roma Street', x: -1170.2, z: -478.5, a: -.285 }, { n: 'Croc Fuel, Wickham Terrace', x: -456.1, z: -651.4, a: .158 }, { n: 'Croc Fuel, Wickham Street', x: 122.8, z: -1133.8, a: 1.631 }];      // a: the way the station faces, towards the road
const FAR = 420, once = {}, share = (k, f) => once[k] ??= f();      // past FAR metres a station is not drawn; signs and materials are made once for all of them
const tank = k => /^(moto|beta|lmoto|lscooter)/.test(k) ? 17 : 50;

function station(city, S) {
  const { x, z, a } = S, all = S.all = new THREE.Group(), g = new Geo(), lit = new Geo(), deck = new Geo(), at = (s, o) => [x + cos(a) * s + sin(a) * o, z - sin(a) * s + cos(a) * o], y = city.groundY(x, z) + PAVE, green = col('#0f6b3c'), white = col('#f4f5f2'), grey = col('#b9bdbf'), dark = col('#24282b'), lime = col('#b9e234');
  const put = (s, h, o, w, t, d, c, G = g) => { const [px, pz] = at(s, o); G.box(px, y + h, pz, w, t, d, c, a); }, wall = (s0, o0, s1, o1, h) => { const [p, q] = at(s0, o0), [u, v] = at(s1, o1); city.play.w.walls.add(p, q, u, v, { s: [p, q, u, v], y: y + h }); }, block = (s, o, w, d, h) => { wall(s - w / 2, o - d / 2, s + w / 2, o - d / 2, h); wall(s - w / 2, o + d / 2, s + w / 2, o + d / 2, h); wall(s - w / 2, o - d / 2, s - w / 2, o + d / 2, h); wall(s + w / 2, o - d / 2, s + w / 2, o + d / 2, h); };
  { const c = [at(-11, -7.5), at(11, -7.5), at(11, 8), at(-11, 8)]; deck.poly(c.flat(), null, PAVE + .1, col('#8f9190')); for (const s of [-8.4, -2.6, 2.6, 8.4]) { const l = [at(s - .06, -2.6), at(s + .06, -2.6), at(s + .06, 5), at(s - .06, 5)]; deck.poly(l.flat(), null, PAVE + .125, lime); } }
  put(0, 5.0, 1.2, 15, .16, 8.4, white); put(0, 5.35, 1.2, 15.2, .62, 8.6, green); put(0, 5.12, 1.2, 15.24, .1, 8.64, lime); for (const s of [-5.5, 5.5]) { put(s, 2.3, 1.2, .42, 5.4, .42, white); put(s, .7, 1.2, .5, 1.4, .5, green); } for (const s of [-5, -1.7, 1.7, 5]) for (const o of [-1, 3.4]) put(s, 4.9, o, 1.1, .04, .5, col('#ffffff'), lit);
  const pumps = []; for (const s of [-5.5, 5.5]) for (const o of [-.9, 3.3]) { put(s, .09, o, 1.2, .2, 2.3, grey); put(s, 1.05, o, .62, 1.75, .95, white); put(s, 1.98, o, .7, .14, 1.02, green); for (const e of [-1, 1]) { put(s + e * .315, 1.5, o, .02, .34, .6, dark); for (let i = 0; i < 3; i++) { put(s + e * .33, .95, o - .28 + i * .28, .07, .3, .1, [green, col('#e3b323'), dark][i]); const [px, pz] = at(s + e * .42, o - .28 + i * .28); g.add(new THREE.TorusGeometry(.17, .014, 6, 14, PI).rotateZ(PI).rotateY(a).translate(px, y + .82, pz), dark); } } block(s, o, 1.1, 2.1, 2); pumps.push(at(s, o)); }
  put(0, 1.75, -5.7, 13, 3.5, 3.2, white); put(0, 3.62, -5.65, 13.3, .3, 3.5, green); put(0, 1.5, -4.08, 9.6, 2.5, .06, col('#3d5058')); for (let i = 0; i <= 6; i++) put(-4.8 + i * 1.6, 1.5, -4.03, .06, 2.6, .06, grey); for (let i = 0; i < 5; i++) put(-4 + i * 2, 1.0, -4.02, .9, .9, .02, [col('#b81d24'), col('#e3b323'), col('#2465b0'), lime, col('#e06a26')][i]); block(0, -5.7, 13, 3.2, 3.5);
  put(9.6, 2.6, 6.6, .5, 5.6, 1.7, green); block(9.6, 6.6, .5, 1.7, 5);
  const m = new THREE.Mesh(g.build(), share('body', () => pbr({ roughness: .5 }))); m.castShadow = m.receiveShadow = true; all.add(m); const f = new THREE.Mesh(deck.drape(.03, 2).build(), share('deck', () => pbr({ roughness: .9 }))); f.receiveShadow = true; all.add(f); const L = new THREE.Mesh(lit.build(), share('lit', () => new THREE.MeshBasicMaterial({ vertexColors: true }))); all.add(L); city.scene.add(all);
  const sheet = (w, h, t, s, hh, o, r = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), share(t.uuid, () => new THREE.MeshBasicMaterial({ map: t }))), [px, pz] = at(s, o); q.position.set(px, y + hh, pz); q.rotation.y = a + r; all.add(q); }, brand = share('brand', () => picture(512, 80, (c, W, H) => { c.fillStyle = '#0f6b3c'; c.fillRect(0, 0, W, H); write(c, 'CROC FUEL', W / 2, H / 2, W * .8, 62, '#fff'); })); sheet(3.6, .54, brand, 0, 5.37, 5.52); sheet(4.6, .28 * 2, brand, 0, 3.05, -4.03);
  const totem = share('totem', () => picture(260, 760, (c, W, H) => { c.fillStyle = '#0f6b3c'; c.fillRect(0, 0, W, H); write(c, 'CROC', W / 2, 74, W * .8, 74, '#fff'); write(c, 'FUEL', W / 2, 146, W * .8, 74, '#b9e234'); ['Unleaded 91', 'Premium 95', 'Premium 98', 'Diesel'].forEach((t, i) => { const q = 210 + i * 132; c.fillStyle = '#0a0c0b'; c.fillRect(18, q, W - 36, 116); write(c, t, W / 2, q + 28, W * .7, 26, '#fff'); write(c, ['199.9', '209.9', '217.9', '204.9'][i], W / 2, q + 78, W * .74, 62, '#ffb52e', '700 {}px ui-monospace,Menlo,monospace'); }); })); for (const e of [-1, 1]) sheet(1.6, 4.68, totem, 9.6 + e * .27, 2.95, 6.6, e * PI / 2);
  return pumps;
}

export function start(city) {
  const { me, tip } = city, pumps = SITES.flatMap(S => station(city, S).map(([x, z]) => ({ x, z }))), fuel = {}; try { Object.assign(fuel, JSON.parse(localStorage.getItem('essence') || '{}')); } catch { }
  for (const S of SITES) city.places.push({ n: S.n, c: 'fuel', x: S.x + sin(S.a) * 6, z: S.z + cos(S.a) * 6, shop: 1 });
  const left = k => Number.isFinite(fuel[k]) ? fuel[k] : fuel[k] = tank(k) * .7, save = () => { try { localStorage.setItem('essence', JSON.stringify(fuel)); } catch { } }, gauge = el('p', { id: 'fuel' }, 'Essence', el('i')); document.getElementById('dash').append(gauge);
  const close = () => { if (!me.car || abs(city.drive.v) > 1.5) return null; for (const p of pumps) if (hypot(p.x - me.x, p.z - me.z) < 4.2) return p; return null; }; let flow = null, warned = '', saved = 0, joined = false, tick = 0;
  function fill() {
    const k = me.car, need = tank(k) - left(k), go = (n, litres) => async () => { if (!await pay(n, 'Essence')) return false; if (me.car !== k) return true; flow = { k, left: litres, x: me.x, z: me.z }; city.snd.play('click', .6); tip('Le plein est en cours, reste à la pompe', 3000); return true; };
    if (need < 1) return tip('Ton réservoir est déjà plein', 2500); const full = ceil(need * PRICE); panel('Pompe Croc Fuel', `Il te manque ${Math.round(need)} litres, à ${PRICE} $ le litre.`, [{ n: 'Faire le plein', s: `${Math.round(need)} litres`, price: full, pic: '#0f6b3c', act: go(full, need) }, ...(full > 20 ? [{ n: 'Juste un peu', s: `${20 / PRICE} litres`, price: 20, pic: '#e3b323', act: go(20, 20 / PRICE) }] : [])]);
  }
  city.fuel = { left, tank, fill, pumps, price: PRICE, save, add: (k, n) => { fuel[k] = min(tank(k), left(k) + n); }, set: (k, n) => { fuel[k] = n; } };
  let look = 0; city.hooks.push(() => { if (look++ % 15 === 0) for (const S of SITES) { const e = city.cam.position; S.all.visible = hypot(S.x - e.x, S.z - e.z) < FAR; } });
  city.hooks.push(dt => {
    if (city.fleet && !joined) { joined = true; city.fleet.near.push(() => !flow && close() && left(me.car) < tank(me.car) - 1 ? ['Mettre de l’essence', fill] : null); }
    const k = me.car, d = city.drive; if (!k || city.room) { if (!k) flow = null; return; }
    gauge.hidden = !!d.car?.S.mute; if (gauge.hidden) { d.power = 1; return; }      // a bicycle
    if (city.race?.now) { gauge.hidden = true; flow = null; d.power = 1; return; }      // a race is run on skill: no gauge, nothing burnt, and the tank is as it was at the end
    if (flow) { if (flow.k !== k || hypot(me.x - flow.x, me.z - flow.z) > 3) { flow = null; tip('Tu es parti avant la fin du plein', 3000); save(); } else { const n = min(flow.left, SPEED * dt); fuel[k] = min(tank(k), left(k) + n); flow.left -= n; if (flow.left <= .001) { flow = null; save(); city.snd.play('good', .6); tip('C’est bon, bonne route', 2500); } } }
    else fuel[k] = max(0, left(k) - abs(d.v) * dt * PER_M * (k === 'moto' || k === 'beta' ? .5 : 1)); const q = left(k) / tank(k); d.power = q > 0 ? 1 : .08;
    if (q <= 0 && city.route.auto) city.setAuto(false); const w = q <= 0 ? 'vide' : q < .12 ? 'bas' : ''; if (w !== warned) { warned = w; if (w) { const s = SITES.reduce((a, b) => hypot(a.x - me.x, a.z - me.z) < hypot(b.x - me.x, b.z - me.z) ? a : b); tip(w === 'vide' ? `Panne d’essence. Ta voiture avance encore tout doucement, va chez ${s.n}, ou appelle Jerry dans tes potes : il vient te faire le plein.` : `Tu es sur la réserve. Cherche « ${s.n} » pour faire le plein.`, 6000); } }
    if (tick++ % 12 === 0) { gauge.style.setProperty('--f', `${(q * 100).toFixed(0)}%`); gauge.classList.toggle('low', q < .12); gauge.setAttribute('aria-label', `Essence, ${Math.round(q * 100)} %`); } if ((saved += dt) > 5) { saved = 0; save(); }
  });
}
