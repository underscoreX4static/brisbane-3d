// The car collection: detailed models, each in its own small file that is only fetched when it is needed.
// To add a car: make its file with tools/cars.mjs, then add a line to CARS here and its author to credits.html.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { pbr, lam, patch, col } from './kit.js';
import { SEDANS, makeSedan } from './berlines.js';
const { min, PI } = Math;

// eye: the view over the bonnet, in front of the windscreen; acc, vmax (m/s), grip and red (rev limit) are how it drives; price in game money, 0 for the ones Pilote starts with
export const CARS = {
  m4: { name: 'BMW M4 Competition', sub: 'Six cylindres, 510 ch', color: '#1d4f91', plate: 'M4-BNE', eye: [0, 1.26, .78], acc: 8.6, vmax: 70, grip: 20, red: 7200 },
  amg: { name: 'Mercedes-AMG GT3', sub: 'V8 de course', color: '#b9bec3', plate: 'AMG-01', eye: [0, 1.12, .42], acc: 9.4, vmax: 74, grip: 24, red: 7500 },
  sls: { name: 'Mercedes SLS AMG GT3', sub: 'V8 atmosphérique', color: '#e2b21b', plate: 'SLS-63', eye: [0, 1.1, .32], acc: 9, vmax: 74, grip: 23, red: 7800 },
  r8: { name: 'Audi R8 LMS', sub: 'V10 de course', color: '#d8dadc', plate: 'R8-LMS', eye: [0, 1.14, .85], acc: 9.4, vmax: 75, grip: 24, red: 8400 },
  r8evo: { name: 'Audi R8 LMS Evo', sub: 'V10, la plus collée à la route', color: '#23272c', plate: 'R8-EVO', eye: [0, 1.14, .85], acc: 9.6, vmax: 75, grip: 25, red: 8500 },
  f458: { name: 'Ferrari 458 Spider', sub: 'V8 qui hurle à 9 000 tours', color: '#a50f12', plate: 'F458-IT', seat: [-.36, -.52, -.22], eye: [0, 1.12, .85], acc: 9.8, vmax: 82, grip: 21, red: 9000 },
  huracan: { name: 'Lamborghini Huracán GT3', sub: 'V10, large et basse', color: '#3f9b2e', plate: 'LAMBO', eye: [0, 1.1, .78], acc: 10, vmax: 78, grip: 25, red: 8500 },
};
for (const k in SEDANS) CARS[k] = SEDANS[k];                                // Mo's three and the hire cars, drawn by berlines.js instead of read from a file
const lamp = (key, k) => patch(lam(), { key, color: `glow=diffuseColor.rgb*mix(${k},uNight);` });
let M; const mats = () => M ??= { dark: pbr({ roughness: .62, metalness: .1, side: THREE.DoubleSide }), chrome: pbr({ roughness: .22, metalness: .9, envMapIntensity: 1.2, side: THREE.DoubleSide }), inside: pbr({ roughness: .85, side: THREE.DoubleSide }), glass: pbr({ vertexColors: false, color: '#0c1115', roughness: .03, metalness: .1, transparent: true, opacity: .62, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }), head: lamp('head2', '.45,3.'), tail: lamp('tail2', '.30,1.5'), wheel: pbr({ roughness: .5, metalness: .35, side: THREE.DoubleSide }) };
const paintOf = c => pbr({ color: c, vertexColors: false, roughness: .3, metalness: .45, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.15, side: THREE.DoubleSide });
const plate = t => { const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, 256, 80); x.strokeStyle = '#7a2030'; x.lineWidth = 5; x.strokeRect(3, 3, 250, 74); x.fillStyle = '#7a2030'; x.font = '700 52px Figtree,Arial'; x.textAlign = 'center'; x.fillText(t, 128, 58, 236); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return m; };

async function read(key) {
  const r = await fetch(new URL(`car-${key}.bin`, import.meta.url)); if (!r.ok) throw Error(`car-${key} ${r.status}`);
  let b = await r.arrayBuffer(); if (new Uint8Array(b, 0, 2).join() === '31,139') b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), at = 4 + n, geo = {};
  for (const p of head.parts) {
    const q = new Uint16Array(b, at + p.p, p.n * 3), P = new Float32Array(p.n * 3), c8 = new Uint8Array(b, at + p.c, p.n * 3), C = new Float32Array(p.n * 3), t = new THREE.Color(); for (let i = 0; i < p.n * 3; i++) P[i] = p.min[i % 3] + q[i] / 65535 * p.size[i % 3];
    for (let i = 0; i < p.n * 3; i += 3) { t.setRGB(c8[i] / 255, c8[i + 1] / 255, c8[i + 2] / 255, THREE.SRGBColorSpace); C[i] = t.r; C[i + 1] = t.g; C[i + 2] = t.b; }
    const g = geo[p.k] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, at + p.nn, p.n * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(p.wide ? new Uint32Array(b, at + p.i, p.t * 3) : new Uint16Array(b, at + p.i, p.t * 3), 1));
  }
  return { head, geo };
}
const loaded = new Map();
export const loadCar = key => { if (!loaded.has(key)) { const p = SEDANS[key] ? Promise.resolve().then(() => makeSedan(key)) : read(key).then(d => build(key, d)); p.catch(() => loaded.delete(key)); loaded.set(key, p); } return loaded.get(key); };      // the car, the same kind of object as in cars.js
function build(key, { head, geo }) {
  const D = CARS[key], { hub } = head, root = new THREE.Group(), body = new THREE.Group(), part = {}, m = { ...mats(), paint: paintOf(D.color) }; root.add(body);
  root.S = { L: head.L, hw: min(1, head.W / 2), front: hub.front.z, rear: hub.rear.z, R: hub.rear.R, track: hub.front.x, eye: D.eye, acc: D.acc, vmax: D.vmax, grip: D.grip, red: D.red, seat: D.seat, cock: D.seat };
  for (const k in geo) if (!k.startsWith('wheel')) { const o = part[k] = new THREE.Mesh(geo[k], m[k]); o.castShadow = k !== 'glass' && k !== 'inside'; o.receiveShadow = k !== 'glass'; if (k === 'glass') o.renderOrder = 6; body.add(o); }
  root.cockpit = () => {};                                                   // the view is over the bonnet: nothing to hide
  const t = new THREE.MeshLambertMaterial({ map: plate(D.plate) }); for (const [z, a, y] of [[-head.L / 2 - .012, PI, .42]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.37, .115), t); p.rotation.y = a; p.position.set(0, y, z); body.add(p); }
  root.wheels = [['front', 1], ['front', -1], ['rear', 1], ['rear', -1]].map(([k, s]) => { const h = hub[k], g = new THREE.Group(), spin = new THREE.Group(), w = new THREE.Mesh(geo['wheel_' + k], m.wheel); w.scale.x = s; w.castShadow = true; spin.add(w); g.add(spin); g.spin = spin; g.position.set(s * h.x, h.R, h.z); root.add(g); return g; }).sort((a, b) => b.position.z - a.position.z || a.position.x - b.position.x);
  root.body = body; root.paint = m.paint; root.key = key; root.triangles = head.parts.reduce((s, p) => s + p.t * (p.k.startsWith('wheel') ? 2 : 1), 0); return root;
}
