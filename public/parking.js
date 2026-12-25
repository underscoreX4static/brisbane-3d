// The underground car park: an indoor scene shown instead of the street. Every car in the garage has a bay.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, Geo, pbr, clamp } from './kit.js';
const { sin, cos, PI, min, exp, floor } = Math, W = 3.1, H = 2.9;

const board = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const letters = (s, bg, fg, w = 512, h = 128) => board(w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `700 ${h * .56}px Figtree,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, w / 2, h * .54, w * .92); });
// poured concrete: soft stains, tyre marks along the lane, joints
const concrete = (n, base, marks) => { const t = board(1024, 1024, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); let s = n; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { const X = r() * w, Y = r() * h, R = 20 + r() * 150, g = x.createRadialGradient(X, Y, 0, X, Y, R), d = r() < .6 ? '0,0,0' : '255,250,240'; g.addColorStop(0, `rgba(${d},${.02 + r() * .05})`); g.addColorStop(1, `rgba(${d},0)`); x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R); } for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},.05)`; x.fillRect(r() * w, r() * h, 2, 2); } if (marks) for (let i = 0; i < 7; i++) { x.strokeStyle = `rgba(20,20,22,${.05 + r() * .08})`; x.lineWidth = 9 + r() * 8; x.beginPath(); const y = h * (.35 + r() * .3); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + r() * 60 - 30, w * .6, y + r() * 90 - 45, w, y); x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export function makeParking(city, { onLeave }) {
  const keys = Object.keys(city.garage), n = keys.length, bays = Math.max(6, n + 2), L = bays * W + 3, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .1, 80), cars = [], x0 = i => (i - (bays - 1) / 2) * W, first = floor((bays - n) / 2);
  scene.background = col('#0d0f12'); scene.fog = new THREE.Fog('#0d0f12', 16, 46); scene.environment = city.scene.environment; scene.environmentIntensity = .28; scene.add(new THREE.HemisphereLight('#dfe8f0', '#4a453e', .7));
  const floorT = concrete(7, '#77756f', true), wallT = concrete(21, '#a9a69d'); floorT.repeat.set(L / 12, 1.4); wallT.repeat.set(L / 9, .35);
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; }, basic = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const wall = new THREE.MeshStandardMaterial({ map: wallT, roughness: .92 }), dark = new THREE.MeshStandardMaterial({ color: '#8b8881', roughness: .95 });
  add(new THREE.PlaneGeometry(L, 17).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: floorT, roughness: .42, metalness: .05 }), 0, 0, 2.5); add(new THREE.PlaneGeometry(L, 17).rotateX(PI / 2), dark, 0, H, 2.5);
  add(new THREE.PlaneGeometry(L, H), wall, 0, H / 2, -6); add(new THREE.PlaneGeometry(L, H).rotateY(PI), wall, 0, H / 2, 11); for (const s of [-1, 1]) add(new THREE.PlaneGeometry(17, H).rotateY(-s * PI / 2), wall, s * L / 2, H / 2, 2.5);
  add(new THREE.PlaneGeometry(L, .9), new THREE.MeshStandardMaterial({ color: '#d8542f', roughness: .7 }), 0, .85, -5.985);      // the coloured band that says which level you are on
  const g = new Geo(); for (let i = 0; i <= bays; i++) g.box((i - bays / 2) * W, .006, -3.2, .1, .008, 5.2, col('#e9e6dc'));
  for (let i = 0; i <= bays; i += 2) { const x = (i - bays / 2) * W; g.box(x, H / 2, -5.7, .5, H, .6, col('#b8b4aa')); g.box(x, .55, -5.7, .52, 1.1, .62, col('#e3b323')); for (const y of [.2, .6, 1]) g.box(x, y, -5.7, .525, .14, .625, col('#1c1c1c')); }
  for (let i = 0; i < bays; i++) g.box(x0(i), .06, -5.35, 1.7, .12, .16, col('#e3b323')); g.add(new THREE.CylinderGeometry(.09, .09, L, 12).rotateZ(PI / 2).translate(0, H - .28, 1.6), col('#b5342a')); g.box(0, H - .22, 6, L, .28, .5, col('#9da2a5')); for (let i = 0; i < 5; i++) g.box((i - 2) * L / 5, H - .09, 3.4, .16, .18, 15, col('#94918a'));
  add(g.build(), pbr({ roughness: .75 })); for (let i = 0; i < bays; i++) { const m = add(new THREE.PlaneGeometry(.72, .36), new THREE.MeshBasicMaterial({ map: letters(String(201 + i), '#d8542f', '#fff', 256, 128) }), x0(i), 1.92, -5.98); m.material.toneMapped = false; }
  add(new THREE.PlaneGeometry(2.4, .5), new THREE.MeshBasicMaterial({ map: letters('SORTIE  ↑', '#0d6b3d', '#fff', 614, 128) }), L / 2 - 3, H - .42, 4).rotation.y = 0; add(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: letters('-2', '#d8542f', '#fff', 256, 256) }), -L / 2 + 1.5, 1.95, -5.975);
  for (let i = 0; i < bays; i += 2) { const x = x0(i) + W / 2; for (const z of [-2.6, 4.6]) add(new THREE.BoxGeometry(1.5, .05, .12), basic('#f4f8ff'), x, H - .06, z); if (i % 4 === 0 || bays < 8) { const l = new THREE.PointLight('#eaf2ff', 15, 13, 1.7); l.position.set(x, H - .35, .6); scene.add(l); } }
  const shade = new THREE.MeshBasicMaterial({ map: board(128, 128, x => { const q = x.createRadialGradient(64, 64, 10, 64, 64, 64); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(.6, 'rgba(0,0,0,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false });
  keys.forEach((k, i) => { const c = city.garage[k].clone(true), ghosts = []; c.traverse(o => { if (o.userData.hero) ghosts.push(o); }); for (const o of ghosts) o.removeFromParent(); c.position.set(x0(first + i), 0, -3.1); c.rotation.set(0, 0, 0); c.visible = true; c.traverse(o => { o.castShadow = false; }); scene.add(c); add(new THREE.PlaneGeometry(2.5, 5.2).rotateX(-PI / 2), shade, x0(first + i), .012, -3.1); cars.push(c); });

  let at = 0, t = 0; const p = new THREE.Vector3(), look = new THREE.Vector3(), goal = new THREE.Vector3(); look.set(x0(first), .7, -3);
  const ui = document.createElement('div'); ui.id = 'parkui'; ui.innerHTML = '<p>Parking souterrain, niveau -2</p><strong></strong><div><button data-a="prev" aria-label="Voiture précédente">‹</button><button data-a="take">Sortir avec</button><button data-a="next" aria-label="Voiture suivante">›</button></div><button data-a="walk">Remonter à pied</button>';
  const name = () => { ui.querySelector('strong').textContent = document.querySelector(`[data-car="${keys[at]}"] b`)?.textContent ?? keys[at].toUpperCase(); }, turn = d => { at = (at + d + n) % n; t = 0; name(); };
  const close = car => { city.room = null; ui.remove(); document.body.classList.remove('inroom'); removeEventListener('keydown', onkey, true); onLeave(car); };
  const acts = { prev: () => turn(-1), next: () => turn(1), take: () => close(keys[at]), walk: () => close(null) }, onkey = e => { const a = { ArrowLeft: 'prev', ArrowRight: 'next', Enter: 'take', Escape: 'walk' }[e.code]; e.stopPropagation(); if (a) { e.preventDefault(); acts[a](); } };
  ui.onclick = e => acts[e.target.closest('button')?.dataset.a]?.(); let sx = null; ui.onpointerdown = e => { sx = e.target === ui ? e.clientX : null; }; ui.onpointerup = e => { if (sx !== null && Math.abs(e.clientX - sx) > 40) turn(e.clientX < sx ? 1 : -1); sx = null; };
  return {
    scene, cam,
    open() { document.body.append(ui); document.body.classList.add('inroom'); addEventListener('keydown', onkey, true); at = 0; t = 0; name(); cam.position.set(x0(first) + 5, 2.2, 7); city.room = this; },
    update(dt) {
      t += dt; const x = x0(first + at), a = .62 + sin(t * .22) * .34, tall = innerWidth < innerHeight, d = tall ? 7.6 : 5.9, e = 1 - exp(-dt * 3.2);
      goal.set(clamp(x + sin(a) * d, -L / 2 + .6, L / 2 - .6), 1.45 + sin(t * .3) * .15, -3.1 + cos(a) * d + 1.1); cam.position.lerp(goal, e); look.lerp(p.set(x, tall ? .5 : .62, -2.7), e); cam.lookAt(look); cam.aspect = innerWidth / innerHeight; cam.fov = tall ? 58 : 46; cam.updateProjectionMatrix();
    },
  };
}
