// The car collection: detailed models, each in its own small file that is only fetched when it is needed.
// To add a car: make its file with tools/cars.mjs, then add a line to CARS here and its author to credits.html.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { pbr, lam, patch, col } from './kit.js';
import { SEDANS, makeSedan } from './berlines.js';
import { BETA, makeBeta } from './beta.js';
import { FarMesh, unpack } from './maille.js';
const { min, abs, PI } = Math;

// eye: the view over the bonnet, in front of the windscreen; acc, vmax (m/s), grip and red (rev limit) are how it drives; price in game money, 0 for the ones Pilote starts with
export const CARS = {
  m4: { name: 'BMW M4 Competition', sub: 'Six cylindres, 510 ch', color: '#1d4f91', plate: 'M4-BNE', eye: [0, 1.26, .78], acc: 8.6, vmax: 70, grip: 20, red: 7200 },
  amg: { name: 'Mercedes-AMG GT3', sub: 'V8 de course', color: '#b9bec3', plate: 'AMG-01', eye: [0, 1.12, .42], acc: 9.4, vmax: 74, grip: 24, red: 7500 },
  sls: { name: 'Mercedes SLS AMG GT3', sub: 'V8 atmosphérique', color: '#e2b21b', plate: 'SLS-63', eye: [0, 1.1, .32], acc: 9, vmax: 74, grip: 23, red: 7800 },
  r8: { name: 'Audi R8 LMS', sub: 'V10 de course', color: '#d8dadc', plate: 'R8-LMS', eye: [0, 1.14, .85], acc: 9.4, vmax: 75, grip: 24, red: 8400 },
  r8evo: { name: 'Audi R8 LMS Evo', sub: 'V10, la plus collée à la route', color: '#23272c', plate: 'R8-EVO', eye: [0, 1.14, .85], acc: 9.6, vmax: 75, grip: 25, red: 8500 },
  f458: { name: 'Ferrari 458 Spider', sub: 'V8 qui hurle à 9 000 tours', color: '#a50f12', plate: 'F458-IT', seat: [-.36, -.52, -.22], eye: [0, 1.12, .85], acc: 9.8, vmax: 82, grip: 21, red: 9000 },
  huracan: { name: 'Lamborghini Huracán GT3', sub: 'V10, large et basse', color: '#3f9b2e', plate: 'LAMBO', eye: [0, 1.1, .78], acc: 10, vmax: 78, grip: 25, red: 8500 },
  griffe: { name: 'Gaspish GT3', sub: 'Voiture de course, V8 atmosphérique, 565 ch', color: '#0b0c0e', plate: 'GASP-46', eye: [0, 1.12, .95], acc: 10.4, vmax: 80, grip: 26, red: 9000 },      // drawn by tools/griffe.mjs
};
for (const k in SEDANS) CARS[k] = SEDANS[k];                                // Mo's three and the hire cars, drawn by berlines.js instead of read from a file
// the trophy of the five races (epreuves.js), nobody has it to begin with: the body of the m4, same file and same geometry, in gold
CARS.or1 = { ...CARS.m4, of: 'm4', name: 'BMW Série 4 en or', sub: 'Le trophée des cinq courses, préparée pour gagner', color: '#f0cb92', metal: .36, wheel: '#e6c78f', plate: 'CHAMPION', acc: 9.6, vmax: 78, grip: 24, red: 8000 };
CARS.beta = BETA;                                                             // a motorbike among them: beta.js
const lamp = (key, k) => patch(lam(), { key, color: `glow=diffuseColor.rgb*mix(${k},uNight);` });
let M; const mats = () => M ??= { dark: pbr({ roughness: .62, metalness: .1, side: THREE.DoubleSide }), chrome: pbr({ roughness: .22, metalness: .9, envMapIntensity: 1.2, side: THREE.DoubleSide }), inside: pbr({ roughness: .85, side: THREE.DoubleSide }), glass: pbr({ vertexColors: false, color: '#0c1115', roughness: .03, metalness: .1, transparent: true, opacity: .62, envMapIntensity: 1.6, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }), head: lamp('head2', '.45,3.'), tail: lamp('tail2', '.30,1.5'), wheel: pbr({ roughness: .5, metalness: .35, side: THREE.DoubleSide }),
  rouge: pbr({ vertexColors: false, color: '#b3121a', roughness: .3, metalness: .15, clearcoat: 1, clearcoatRoughness: .04, side: THREE.DoubleSide }), argent: pbr({ vertexColors: false, color: '#9ca2a7', roughness: .3, metalness: .6, clearcoat: 1, clearcoatRoughness: .04, side: THREE.DoubleSide }), gloss: pbr({ roughness: .06, metalness: .1, envMapIntensity: 1.3, side: THREE.DoubleSide }),
  // woven carbon under varnish: a twill that fades out before it can shimmer
  carbon: pbr({ vertexColors: false, color: '#17191b', roughness: .34, metalness: .3, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide }, { rest: 1, key: 'carbone', head: 'varying vec3 vO;\n', color: 'vec3 cn=abs(normalize(cross(dFdx(vO),dFdy(vO))));vec2 cu=(cn.y>.6?vO.xz:cn.x>.6?vO.zy:vO.xy)*160.;float cq=max(fwidth(cu.x),fwidth(cu.y)),ct=mod(floor(cu.x)+floor(cu.y)*2.,4.)<2.?1.:0.;vec2 cf=fract(cu)-.5;diffuseColor.rgb*=mix(1.15,mix(.55,1.9,ct)*(1.-1.1*(ct>.5?cf.x*cf.x:cf.y*cf.y)),smoothstep(.75,.25,cq));' }) };
const paintOf = (c, metal = .45) => pbr({ color: c, vertexColors: false, roughness: .3, metalness: metal, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.15, side: THREE.DoubleSide });
const plate = t => { const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, 256, 80); x.strokeStyle = '#7a2030'; x.lineWidth = 5; x.strokeRect(3, 3, 250, 74); x.fillStyle = '#7a2030'; x.font = '700 52px Figtree,Arial'; x.textAlign = 'center'; x.fillText(t, 128, 58, 236); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return m; };

const files = new Map(), read = key => { if (!files.has(key)) { const p = fetchCar(key); p.catch(() => files.delete(key)); files.set(key, p); } return files.get(key); };      // two cars drawn from one file share it
async function fetchCar(key) {
  const light = await unpack(key); if (light) return light;      // the packed file, or else the one it was made from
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
// lettering and numbers, all on one sheet: the file says where each piece lies on the car
function letters(L) {
  const c = document.createElement('canvas'), S = 1024, x = c.getContext('2d'), p = [], n = [], uv = [], ix = [], font = s => `italic 800 ${s}px Figtree,Arial`; c.width = c.height = S; x.textAlign = 'center'; x.textBaseline = 'middle'; let X = 0, Y = 0, row = 0;
  for (const d of L) {
    const h = d.a < 2 ? 256 : 112, w = min(S, h * d.a); if (X + w > S) { X = 0; Y += row + 6; row = 0; } row = Math.max(row, h); x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X + w / 2, Y + h / 2);
    if (d.k === 'rond') { x.fillStyle = '#eef0f0'; x.beginPath(); x.arc(0, 0, h * .485, 0, 7); x.fill(); x.lineWidth = h * .022; x.strokeStyle = '#b3121a'; x.beginPath(); x.arc(0, 0, h * .445, 0, 7); x.stroke(); x.fillStyle = '#0b0c0e'; x.font = font(h * .60); x.fillText(d.t, -h * .015, h * .03); }
    else if (d.k === 'griffe') { x.fillStyle = '#eef0f0'; for (const k of [-1, 0, 1]) { x.beginPath(); const a = k * h * .26; x.moveTo(a + h * .20, -h * .42 + abs(k) * 14); x.quadraticCurveTo(a + h * .02, 0, a - h * .20, h * .42 - abs(k) * 14); x.quadraticCurveTo(a - h * .10, 0, a + h * .20, -h * .42 + abs(k) * 14); x.fill(); } }
    else { x.fillStyle = '#f1f3f3'; x.font = font(h * .86); x.letterSpacing = d.k === 'bandeau' ? '14px' : '4px'; x.fillText(d.t, 0, h * .05, w * .96); }
    x.restore(); const o = p.length / 3; p.push(...d.p); n.push(...d.n); for (let j = 0; j <= d.ny; j++) for (let i = 0; i <= d.nx; i++) { uv.push((X + i / d.nx * w) / S, 1 - (Y + (1 - j / d.ny) * h) / S); if (i < d.nx && j < d.ny) { const q = o + j * (d.nx + 1) + i; ix.push(q, q + 1, q + d.nx + 2, q, q + d.nx + 2, q + d.nx + 1); } } X += w + 6;
  }
  const g = new THREE.BufferGeometry(), t = new THREE.CanvasTexture(c); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(g, pbr({ map: t, vertexColors: false, transparent: true, depthWrite: false, roughness: .35, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.renderOrder = 7; o.receiveShadow = true; return o;
}
const loaded = new Map();
export const loadCar = key => { if (!loaded.has(key)) { const p = key === 'beta' ? Promise.resolve().then(() => makeBeta()) : SEDANS[key] ? Promise.resolve().then(() => makeSedan(key)) : read(CARS[key].of ?? key).then(d => build(key, d)); p.catch(() => loaded.delete(key)); loaded.set(key, p); } return loaded.get(key); };      // the car, the same kind of object as in cars.js
function build(key, { head, geo }) {
  const D = CARS[key], { hub } = head, root = new THREE.Group(), body = new THREE.Group(), part = {}, m = { ...mats(), paint: paintOf(D.color, D.metal) }; if (D.wheel) m.wheel = pbr({ color: D.wheel, roughness: .4, metalness: .5, side: THREE.DoubleSide }); root.add(body);
  root.S = { L: head.L, hw: min(1, head.W / 2), front: hub.front.z, rear: hub.rear.z, R: hub.rear.R, track: hub.front.x, eye: D.eye, acc: D.acc, vmax: D.vmax, grip: D.grip, red: D.red, seat: D.seat, cock: D.seat };
  for (const k in geo) if (!k.startsWith('wheel')) { const o = part[k] = new FarMesh(geo[k], m[k]); o.castShadow = k !== 'glass' && k !== 'inside'; o.receiveShadow = k !== 'glass'; if (k === 'glass') o.renderOrder = 6; body.add(o); }
  root.cockpit = () => {};                                                   // the view is over the bonnet: nothing to hide
  const t = new THREE.MeshLambertMaterial({ map: plate(D.plate) }); for (const [z, a, y] of [head.plaque ? [head.plaque[1], PI, head.plaque[0]] : [-head.L / 2 - .012, PI, .42]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.37, .115), t); p.rotation.y = a; p.position.set(0, y, z); body.add(p); }
  if (head.decals) body.add(letters(head.decals));
  root.wheels = [['front', 1], ['front', -1], ['rear', 1], ['rear', -1]].map(([k, s]) => { const h = hub[k], g = new THREE.Group(), spin = new THREE.Group(), w = new FarMesh(geo['wheel_' + k], m.wheel); w.scale.x = s; w.castShadow = true; spin.add(w); g.add(spin); g.spin = spin; g.position.set(s * h.x, h.R, h.z); root.add(g); return g; }).sort((a, b) => b.position.z - a.position.z || a.position.x - b.position.x);
  root.body = body; root.paint = m.paint; root.key = key; root.triangles = head.parts.reduce((s, p) => s + p.t * (p.k.startsWith('wheel') ? 2 : 1), 0); return root;
}
