// Your cars and how you get to them: the collection, the car park, and the e-scooters standing around town. Works alone; online.js adds who may take what.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { Geo, col, pbr } from './kit.js';
import { CARS, loadCar } from './collection.js';
import { dressing } from './habillage.js';
const { hypot, sin, cos, PI, min, exp } = Math, $ = id => document.getElementById(id);
const FIRST = { mx5: { name: 'Mazda MX-5', sub: 'Cabriolet, légère et joueuse' }, gr: { name: 'Toyota GR Corolla', sub: 'Trois cylindres turbo, quatre roues motrices' }, moto: { name: 'Moto', sub: 'Penche dans les virages, très rapide' } }, ALL = { ...FIRST, ...CARS };

export function start(city) {
  const { garage, me, scene, tip } = city; document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'garage.css' }));
  /* ---------- the collection ---------- */
  const fleet = city.fleet = {
    all: ALL, name: k => ALL[k]?.name ?? k, short: k => (ALL[k]?.name ?? k).replace(/ (Competition|GT3|Spider|Evo)$/, ''),
    keys: () => Object.keys(ALL).filter(k => city.online?.owns ? city.online.owns(k) : true), busy: k => city.online?.lentTo?.(k) || '',
    load: k => garage[k] ? Promise.resolve(garage[k]) : loadCar(k).then(c => { if (!garage[k]) { c.visible = false; c.position.set(0, -50, 0); scene.add(c); garage[k] = c; } return garage[k]; }),
    enter, near: [], rooms: {},
    // the same car again for somebody else, sharing its geometry
    copy(src) { const c = src.clone(true); c.shell = c.children[src.children.indexOf(src.body)]; c.rims = src.wheels.map(w => c.children[src.children.indexOf(w)]); c.S = src.S; for (const o of [...c.shell.children]) if (o.userData.hero) c.shell.remove(o); scene.add(c); return c; },
  };
  dressing(fleet);
  const box = $('garage').querySelector('div'); for (const k in CARS) { const b = document.createElement('button'), i = new Image(); b.dataset.car = k; i.alt = ''; i.loading = 'lazy'; i.src = new URL(`car-${k}.jpg`, import.meta.url); b.append(i, Object.assign(document.createElement('b'), { textContent: CARS[k].name }), Object.assign(document.createElement('small'), { textContent: CARS[k].sub })); b.onclick = () => { $('garage').close(); city.enterCar(k); }; box.append(b); }

  /* ---------- in and out of the car park ---------- */
  // two of them: the public car park, and the Hertz garage. A car stays in the one where it was last parked
  const DOOR = [-67.8, 1.4, -2.419], doors = { parking: DOOR }, LOOK = { hertz: { accent: '#ffd100', ink: '#111', title: 'Hertz, Charlotte Street', mark: 'HERTZ', row: 1, floor: '#5c5e60', wall: '#d6d5d0' } }, ready = fetch('world.json').then(r => r.json()).then(w => { for (const p of w.places) if (p.k === 'parking' || p.k === 'hertz') doors[p.id] = [...p.p, p.door[2]]; }).catch(() => 0);
  const LOTS = 'brisbane.garages'; let lots = {}; try { lots = JSON.parse(localStorage.getItem(LOTS)) || {}; } catch { /* private browsing */ }
  fleet.lot = k => lots[k] ?? ALL[k]?.lot ?? 'parking'; fleet.moved = (k, lot) => { if (fleet.lot(k) === lot) return; lots[k] = lot; try { localStorage.setItem(LOTS, JSON.stringify(lots)); } catch { /* private browsing */ } };
  async function enter(lot = 'parking') {
    const k = me.car, { makeParking } = await import('./parking.js'); await ready; if (me.car !== k) return; const car = k && garage[k]; if (k) { city.leaveCar(true); city.online?.stow?.(k); }
    if (!fleet.rooms[lot]) { tip(lot === 'hertz' ? 'Descente au garage Hertz' : 'Descente au parking', 1200); await new Promise(r => setTimeout(r, 30)); fleet.rooms[lot] = makeParking(city, fleet, { lot, dress: LOOK[lot], onLeave: k => {
      const D = doors[lot] ?? DOOR, q = k ? 4.5 : 1; me.x = D[0] + sin(D[2]) * q; me.z = D[1] + cos(D[2]) * q; me.yaw = D[2] + PI; me.face = me.yaw; me.y = me.ty = city.height(me.x, me.z, me.y); me.vx = me.vz = 0; if (k) { const c = garage[k]; c.visible = false; city.enterCar(k); } } }); }
    ctx.hidden = true; ride(false); fleet.rooms[lot].open(k, car);
  }

  /* ---------- e-scooters ---------- */
  function model() {
    const g = new Geo(), G = col('#7bd31f'), K = col('#1b1d1f'), S = col('#9da3a8'); g.box(0, .14, .02, .17, .05, .78, K); g.box(0, .172, .02, .15, .012, .7, col('#2c2f32')); g.add(new THREE.CylinderGeometry(.032, .038, 1.02, 14).rotateX(-.16).translate(0, .66, .46), G); g.box(0, 1.17, .38, .52, .035, .035, K); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(.021, .021, .12, 10).rotateZ(PI / 2).translate(s * .25, 1.17, .38), col('#0e0f10')); g.box(0, 1.2, .40, .09, .05, .06, S); g.box(0, .24, .47, .1, .16, .07, G); g.box(0, .27, -.40, .1, .05, .22, G); for (const z of [.55, -.42]) { g.add(new THREE.TorusGeometry(.088, .03, 10, 24).rotateY(PI / 2).translate(0, .118, z), col('#111')); g.add(new THREE.CylinderGeometry(.06, .06, .035, 16).rotateZ(PI / 2).translate(0, .118, z), S); }
    g.box(0, 1.12, .425, .05, .04, .02, col('#ffffff')); g.box(0, .24, -.515, .06, .03, .012, col('#c0251c')); return [g.build(), pbr({ roughness: .42, metalness: .15 })];
  }
  const shape = model(), LIFT = .17, mine = fleet.scooter = new THREE.Mesh(...shape); mine.castShadow = true; mine.visible = false; scene.add(mine); fleet.makeScooter = () => { const m = new THREE.Mesh(...shape); m.castShadow = true; m.visible = false; scene.add(m); return m; };
  const stand = []; { const far = []; for (const p of [{ x: DOOR[0] + 4, z: DOOR[1] - 3 }, ...city.places.filter(p => p.shop && p.r <= 2)]) { if (stand.length >= 46) break; if (far.some(q => hypot(q.x - p.x, q.z - p.z) < 75)) continue; for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 1.5 + i * .35, x = p.x + sin(a) * r, z = p.z + cos(a) * r; if (city.solidAt(x, z) || city.wet(x, z) || city.solidAt(x + .7, z) || city.solidAt(x - .7, z) || city.solidAt(x, z + .7) || city.solidAt(x, z - .7) || city.nearest(x, z, 4.5, w => w.drive)) continue; far.push(p); stand.push({ x, z, y: city.height(x, z, city.groundY(x, z) + .3), a: i * 1.7 }); break; } } }
  const park = new THREE.InstancedMesh(...shape, Math.max(1, stand.length)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), put = (s, i) => { park.setMatrixAt(i, M.compose(new THREE.Vector3(s.x, s.gone ? -99 : s.y, s.z), Q.setFromAxisAngle(UP, s.a), ONE)); park.instanceMatrix.needsUpdate = true; }; stand.forEach(put); park.castShadow = true; park.frustumCulled = false; scene.add(park); city.many?.add(park); fleet.stand = stand;
  function ride(on, s) {
    if (!!me.ride === !!on) return; me.ride = on ? s : null; document.body.classList.toggle('ride', !!on); mine.visible = !!on;
    if (on) { s.gone = true; put(s, stand.indexOf(s)); if (city.play.mode) city.play.set(null); tip('Trottinette : pouce gauche pour rouler. Touche « Laisser la trottinette » pour descendre.', 4500); } else { const i = stand.findIndex(q => q.gone), q = stand[i]; if (q) { Object.assign(q, { gone: false, x: me.x, z: me.z, y: me.y, a: (me.face ?? me.yaw) + PI }); put(q, i); } }
  }
  fleet.ride = ride; fleet.pose = (body, m, x, y, z, h) => { m.visible = true; m.position.set(x, y, z); m.rotation.y = h; body.position.y = y + LIFT; for (const s of [-1, 1]) { const J = body.J[s]; J.sh.rotation.set(-.82, 0, s * .10); J.el.rotation.set(-.42, 0, 0); J.hp.rotation.x = s * -.16; J.kn.rotation.x = .12; } };
  fleet.near.push(() => { if (me.ride) return ['Laisser la trottinette', () => ride(false)]; if (me.car || me.jy > 0) return null; const s = stand.find(s => !s.gone && hypot(s.x - me.x, s.z - me.z) < 1.9); return s && ['Prendre la trottinette', () => ride(true, s)]; });

  /* ---------- one button for whatever is in reach ---------- */
  const ctx = document.createElement('button'); ctx.id = 'ctx'; ctx.hidden = true; const two = document.createElement('button'); two.id = 'ctx2'; two.hidden = true; const both = document.createElement('div'); both.id = 'agir'; both.append(two, ctx); document.body.append(both); let act = null, other = null; ctx.onclick = () => act?.(); two.onclick = () => other?.();
  city.hooks.push(() => {
    if (city.room) return; if (me.ride) { if (me.car) ride(false); else fleet.pose(city.avatar, mine, me.x, me.y, me.z, (me.face ?? me.yaw) + PI); }
    // each one says [label, what it does, kind]. 'achat': buying something to eat, never while in danger and always after a door; 'bavard': talking, never while in danger; 'filon': the next step of a lead, before everything; 'auto': getting in or out of a car, last; 'perso': somebody who moves around, before a door. An empty label means: nothing now
    const L = []; if (!city.view.sky) for (const f of fleet.near) { const q = f(); if (!q) continue; if (!q[0]) { L.length = 0; L.push(q); break; } if ((q[2] === 'achat' || q[2] === 'bavard') && city.danger || L.some(o => o[0] === q[0])) continue; L.push(q); } const rank = q => q[2] === 'filon' ? -3 : q[2] === 'urgent' ? -2 : q[2] === 'perso' ? -1 : q[2] === 'auto' ? 2 : q[2] === 'achat' ? 1 : 0; L.sort((a, b) => rank(a) - rank(b));
    const [w, v] = L; act = w?.[1]; other = v?.[1]; ctx.hidden = !w; two.hidden = !v; ctx.classList.toggle('calme', w?.[2] === 'auto'); if (w && ctx.textContent !== w[0]) ctx.textContent = w[0]; if (v && two.textContent !== v[0]) two.textContent = v[0];
  });
}
