// Brisbane à pied : a walkable 3D quarter built from open map data (city.json).
// Units are metres, x = east, z = south, origin = Felix Street.
import { still } from './zoom.js';
import { oops, prudent, start as blackBox, warm } from './boite.js';
import { depart, known } from './departs.js';
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { packing, squares, MAP, NORD, onMap, V3, col, clamp, PAVE, WATER, EYE, CAR, NOWALK, hash, Geo, pts, area, inside, inPoly, Grid, project, U, LOOK, GLSL, patch, lam, facade, facadeShadow, ground, river, plain, lamps, leaves, wear, reflective, pbr, TRAFFIC, setRelief, groundY } from './kit.js';
import { setStreets, buildStreets, startSwim, swim, waterAt } from './streets.js';
import { buildFelix, HAND, SHOPS } from './felix.js';
import { buildMary, prepare, MARY, find as findMary } from './mary.js';
import { buildLina } from './lina.js';
import { buildValley, extendRelief } from './valley.js';
import { buildMet } from './met.js';
import { buildWharf, patchMap } from './wharf.js';
import { buildLandmarks, FACADE, STORY, night, dot } from './landmarks.js';
import { makeCars, Drive } from './cars.js';
import { trafficSedan } from './berlines.js';
import { Traffic } from './traffic.js';
import { Tyres } from './feel.js';
import { Sound } from './audio.js';
import { Assist } from './assist.js';
import { Phone } from './phone.js';
import { makeHero, crowdPoses, Cine } from './hero.js';
import { Crowd } from './people.js';
import { loadPeople } from './bd.js';
import { bakePools, Glare, makeRain } from './mood.js';
import { Finish } from './post.js';
import { Beat, Pace } from './pace.js';
import { bakeLawn, makeGrass } from './grass.js';
import { prepareTown, species, figRoots, startTown, RIVER } from './brisbane.js';
import { prepareVille, buildVille } from './ville.js';
import { clock, skyAt, hhmm } from './temps.js';
import { start as startRue } from './rue.js';
import { PERSOS } from './persos.js';
import { furnish, liveIn } from './street.js';
import { Play } from './play.js';
import { buildSigns } from './signs.js';
import { bakeFine, textures, zone } from './fin.js';
import { bakeMaterials, bakeHeights, bakeLight, skyMaterial, Probe } from './surface.js';
import { buildCarDecks, carDeck, HIGH } from './decks.js';
import { murs } from './v3.js';
import { lazy, slim, settle, freed, SMALL, sharpest, release } from './leger.js';
import { Shadows } from './ombres.js';
import { FINE as FAR, Many } from './loin.js';
import { Details } from './details.js';
import { Squares } from './carres.js';

const $ = id => document.getElementById(id), { hypot, sin, cos, atan2, min, max, abs, PI, floor, round, random, exp } = Math;
/* ---------- data ---------- */
async function load() {
  const r = await fetch('city.json'), rd = r.body.getReader(), parts = []; let n = 0;
  if (!r.ok) throw Error('city.json ' + r.status);
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; $('msg').textContent = `Quartier de Felix Street, ${(n / 1e6).toFixed(1).replace('.', ',')} Mo reçus`; }
  const rl = await (await fetch('relief.json')).json(), north = await (await fetch('valley.json')).json(); setRelief(extendRelief(rl)); setStreets(await (await fetch('streets.json')).json()); PL = await (await fetch('places.json')).json(); doors = (await (await fetch('world.json')).json()).places.filter(p => p.door).map(p => [p.door[0] + sin(p.door[2]) * 3, p.door[1] + cos(p.door[2]) * 3, /parking|hertz/.test(p.k)]);
  const by = {}; for (const x of JSON.parse(await new Blob(parts).text()).concat(north)) (by[x.t] ??= []).push(x);
  patchMap(by, await (await fetch('wharf.json')).json());
  by.f = (by.f ?? []).filter(f => !doors.some(d => hypot(d[0] - f.p[0], d[1] - f.p[1]) < (d[2] ? 6.5 : 3.6)));      // nothing stands in front of a door
  return by;
}
let doors = [];

/* ---------- scene ---------- */
window.__debut = 1;      // every file is there (index.html)
// The town is smoothed in post.js: on a phone the page's own canvas goes without, it only took memory. The small portraits drawn straight on it are drawn twice as large instead
const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: !SMALL, powerPreference: 'high-performance' }); renderer.debug.checkShaderErrors = !!(window.__still || window.__essai) || /[?&]test=1/.test(location.search);      // asking the card about each shader makes it wait: only for the tests
// Samsung's Xclipse chips lose whole pieces of a front (columns, windows) when solid things are drawn one material after the other: there, they are drawn as they stand in the scene.
// Glass, sky and marks on the ground keep their order; other chips change nothing
const chip = (() => { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return window.__chip ?? String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); })();
if (/xclipse/i.test(chip)) renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder);
const phone = matchMedia('(pointer:coarse)').matches;
const small = SMALL, SHADOW = prudent ? 1024 : small ? 1536 : 2048; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.CustomToneMapping;
// iOS may drop the picture in the background: it is drawn again when the context comes back, and the page reloads if it never does
{ let lost = false; const wait = () => setTimeout(() => { if (lost && !document.hidden) location.reload(); }, 5000); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; dispatchEvent(new Event('coupure')); if (!window.coupe?.()) wait(); }); canvas.addEventListener('webglcontextrestored', () => lost = false); document.addEventListener('visibilitychange', () => { if (lost) wait(); }); }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, 1, .15, 3200);
scene.fog = new THREE.Fog('#cfe2ea', 350, 1500);
const sun = new THREE.DirectionalLight('#fff', 3), amb = new THREE.HemisphereLight('#fff', '#998', 1.5);
sun.castShadow = true; sun.shadow.mapSize.set(SHADOW, SHADOW); sun.shadow.bias = -.0005; sun.shadow.normalBias = .12; scene.add(sun, sun.target, amb);
const dome = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 20), skyMaterial()); dome.layers.enable(1); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
const beamL = new THREE.SpotLight('#fff3dc', 0, 70, .52, .6, 1.3); scene.add(beamL, beamL.target);
// what glossy surfaces mirror: the sky plus a rough ring of towers
const envScene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); let envRT = null;
{ const d = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), dome.material), g = new THREE.Mesh(new THREE.CircleGeometry(390, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#77756f' })); g.position.y = -4; envScene.add(d, g); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, h = 30 + 110 * hash(i), b = new THREE.Mesh(new THREE.BoxGeometry(26, h, 26), new THREE.MeshBasicMaterial({ color: ['#8c8578', '#4a5a66', '#a59c8b', '#6b7278'][i % 4] })); b.position.set(cos(a) * 150, h / 2 - 4, sin(a) * 150); b.lookAt(0, h / 2 - 4, 0); envScene.add(b); } }
function setEnv(L) { const k = 1 - L.night * .88; envScene.children.slice(1).forEach(m => { m.userData.c ??= m.material.color.clone(); m.material.color.copy(m.userData.c).multiplyScalar(k); }); const rt = pm.fromScene(envScene, .015, 1, 600); envRT?.dispose(); envRT = rt; for (const m of reflective) { if (!m.envMap) m.needsUpdate = true; m.envMap = rt.texture; } }
let look = 'jour', glare, rain, finish;
function setLook(k, auto) { if (!auto && window.city && set.heure) { set.heure = 0; applySet(); const e = document.querySelector('[data-set=heure]'); if (e) e.value = 0; } apply(LOOK[k], k, true); }
let sky = null, heavy = 0, litAt = new V3(), soft = 0;
// L: the light of the moment. all: also what is slow to make again, the shadows of the city and what glossy things mirror
function apply(L, k, all) {
  look = k; sky = L; U.uNight.value = L.night; U.uTop.value.set(L.top); U.uHor.value.set(L.hor); U.uSunC.value.set(L.sun); U.uCloud.value.set(L.cloud); U.uFog.value = L.fog; U.uWet.value = L.wet || 0; U.uRain.value = L.rain || 0; U.uVol.value = L.vol || 0; rain.visible = L.rain > .05; if (rain.material?.uniforms?.uFall) rain.material.uniforms.uFall.value = L.rain; U.uSun.value.set(...L.dir).normalize(); if (all) { if (finish && !set.heure) finish.k = 1; bakeLight(renderer); litAt.copy(U.uSun.value); if (probe) probe.at.x = 1e9; }
  sun.color.set(L.sun); sun.intensity = L.si; amb.color.set(L.ac || L.hor); amb.groundColor.set(L.ground); amb.intensity = L.amb; scene.fog.color.set(L.hor); renderer.toneMappingExposure = L.exp; if (all) { shadowAt.x = 1e9; setEnv(L); } for (const [o, a] of night) { o.visible = L.night > .2; o.material.opacity = a * L.night; }
  $('sky').lastElementChild.textContent = { jour: 'Soir', soir: 'Nuit', nuit: 'Pluie', pluie: 'Jour', orage: 'Jour' }[k];
}
// the hour goes by: colours follow all the time, the heavy part only when the sun has moved enough to be seen
function pass(dt, now) { if (!set.heure) return; if ((soft -= dt) > 0 && now === undefined) return; soft = .5; const c = clock(set.heure, now), L = skyAt(c); heavy += .5; const moved = litAt.angleTo(P1.set(...L.dir).normalize()), all = now !== undefined || heavy > 6 && (moved > .07 || heavy > 90); if (all) heavy = 0; apply(L, L.name, all); const b = $('heure'); if (b) b.textContent = hhmm(c.h); }
const shadowAt = new V3(1e9, 0, 0); let probe = null;
// how many pictures share the same shadows: more when the player stands still, or when the device is slow; fewer when only 30 pictures a second are asked for
const shadowEvery = () => {
  const n = me.car ? 3 : hypot(me.vx, me.vz) < .2 ? 6 : 4;
  return (set.cadence === 30 ? round(n / 2) + 1 : n) + (sharp.slow ? 2 : 0);
};
function moveSun() {
  const r = view.sky ? clamp(view.dist * 1.3, 120, 480) : me.car ? 75 : 70, live = !view.sky && tick % shadowEvery() === 0;
  if (hypot(me.x - shadowAt.x, me.z - shadowAt.z) < r * .12 && abs(shadowAt.y - r) < r * .1) { if (live) renderer.shadowMap.needsUpdate = true; return; }
  const k = view.sky ? 0 : r * .3, px = me.x - sin(me.yaw) * k, pz = me.z - cos(me.yaw) * k;      // look a little ahead
  shadowAt.set(me.x, r, me.z); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = 1500; c.updateProjectionMatrix();
  sun.target.position.set(px, me.y, pz); sun.position.copy(U.uSun.value).multiplyScalar(700).add(sun.target.position); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; U.uNear.value.set(px, pz, r);
}
const mesh = (g, m, cast = true, get = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = get; o.matrixAutoUpdate = false; scene.add(o); return o; };

const afar = [], thin = () => { const k = view.k > .1 ? 1 + view.dist / 160 : 1; if (window.city?.many) window.city.many.reach = k; for (const [o, x, z, d, n] of afar) { const q = hypot(x - me.x, z - me.z); o.visible = !o.userData.off && q < d * k && (n === undefined || q >= n * k); } };      // [thing, x, z, how far it is worth drawing]
const walls = new Grid(12), decks = new Grid(16), floors = new Grid(24), wayGrid = new Grid(24), nodes = new Map(), ways = [], places = [], streets = [];
let D; const lawns = [];

// what lies flat on the land, twice: as it is, and with the slopes a little simpler, seen from where that is less than a pixel (loin.js picks).
// low: how far the simple one sits under the real ground, so that paint, wear and kerbs stay above it
const lands = [];
function lay(L, mat, layer, low) {
  const near = new Map(), far = new Map(), all = []; for (const [g, tol, fine] of L) { g.drape(tol, fine, 90, near); g.drape(.25, 16, 90, far, 520); }
  const one = (g, y) => { const m = mesh(g.build(), mat, false); m.position.y = y; m.updateMatrix(); m.matrixAutoUpdate = false; if (layer) m.layers.enable(layer); all.push(m); return m; }, cells = new Map();
  for (const [k, g] of far) { const m = one(g, -low); m.visible = false; m.geometry.computeBoundingBox(); cells.set(k, { far: m, near: [], box: m.geometry.boundingBox, err: .2 + low }); } for (const [k, g] of near) { const [i, j] = k.split(',').map(v => Math.floor(v / 2)); cells.get(i + ',' + j).near.push(one(g, 0)); }
  lands.push(...cells.values()); return all;
}
function buildGround() {
  const K = { aK: 1 }, g = new Geo(K).open(), x = k => ({ aK: [k] }), asphalt = col('#5c5e61'), pave = col('#b9b1a5');
  const tar = new Geo(K).open(); for (const o of D.a) tar.poly(o.p, o.h, 0, asphalt, x(0));   for (const o of D.g) g.poly(o.p, o.h, PAVE, pave, x(1));
  const F = 4000, X = MAP.x1, Xw = MAP.x0, N = NORD.z, S = MAP.z1, out = col('#9aa58f');
  const far = new Geo(K).open(); for (const r of [[-F, -F, F, MAP.z0], [-F, MAP.z0, NORD.x0, N], [NORD.x1, MAP.z0, F, N], [-F, S, F, F], [-F, N, Xw, S], [X, N, F, S]]) far.poly([r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]], null, 0, out, x(9)); mesh(far.drape(2, 60, 500).build(), ground, false).layers.enable(1);
  const kc = col('#d3cdc2');
  const side = (p, lo, hi, c, k) => { for (let i = 0; i + 3 < p.length; i += 2) { const [a, b, d, e] = p.slice(i, i + 4), l = hypot(d - a, e - b); if (l < .02) continue; for (const s of [1, -1]) g.quad([a, lo, b], [d, lo, e], [d, hi, e], [a, hi, b], [(e - b) / l * s, 0, -(d - a) / l * s], c, [x(k), x(k), x(k), x(k)]); } };
  for (const o of D.k) side(o.p, 0, PAVE, kc, 9);
  for (const o of D.w) for (const r of [o.p, ...(o.h || [])]) side([...r, r[0], r[1]], -5, PAVE, col('#8f887c'), 9);
  for (const o of D.p || []) { g.poly(o.p, o.h, PAVE, col('#a58b6c'), x(3)); side([...o.p, o.p[0], o.p[1]], -.5, PAVE, col('#6d5a45'), 9); }
  lay([[tar, .035, 4], [g, .08, 7]], ground, 1, .25);
  const gc = { garden: '#6f9a4a', grass: '#86ad55', park: '#7fa850', wood: '#5d8342', pitch: '#79b055', playground: '#c9a877', flowerbed: '#a9925a', scrub: '#7c9150', dog_park: '#8fae5c' }, order = ['park', 'dog_park', 'grass', 'wood', 'scrub', 'garden', 'pitch', 'playground', 'flowerbed'];
  order.forEach((c, i) => { const v = new Geo(K).open(); for (const o of D.v) if (o.c === c) v.poly(o.p, o.h, PAVE + .08 + .006 * i, col(gc[c]), x(2)); if (v.p.length) { const m = ground.clone(); m.onBeforeCompile = ground.onBeforeCompile; m.customProgramCacheKey = ground.customProgramCacheKey; m.polygonOffset = true; m.polygonOffsetFactor = -i - 1; m.polygonOffsetUnits = -4 * (i + 1); const q = mesh(v.drape(.05, 6).build(), m, false); if (!/playground|flowerbed/.test(c)) lawns.push(q); } });
  const w = new Geo(); for (const o of D.w) w.poly(o.p, o.h, WATER, col('#fff')); mesh(w.build(), river, false, false);
}

function strip(g, p, w, y, c, off = 0) {     // flat ribbon along a 2D line
  for (let i = 0; i + 3 < p.length; i += 2) { const [a, b, d, e] = p.slice(i, i + 4), l = hypot(d - a, e - b); if (l < .05) continue; const nx = (e - b) / l, nz = -(d - a) / l, A = off - w / 2, B = off + w / 2; g.quad([a + nx * A, y, b + nz * A], [d + nx * A, y, e + nz * A], [d + nx * B, y, e + nz * B], [a + nx * B, y, b + nz * B], [0, 1, 0], c); }
}
const band2 = (g, p, w, y, c, off, k) => { const [a, b, d, e] = p, l = hypot(d - a, e - b); if (l < .05) return; const nx = (e - b) / l, nz = -(d - a) / l, A = off - w / 2, B = off + w / 2, L = { aT: [-1, k] }, R = { aT: [1, k] }; g.quad([a + nx * A, y, b + nz * A], [d + nx * A, y, e + nz * A], [d + nx * B, y, e + nz * B], [a + nx * B, y, b + nz * B], [0, 1, 0], c, [L, L, R, R]); };
// the name of a street, painted on the ground. On its own out here: written inside the loop below, each drawing kept everything that function had worked with, 28 MB
const ruler = document.createElement('canvas').getContext('2d'), INK = '700 52px Figtree,sans-serif', painted = n => { ruler.font = INK; const wide = floor(ruler.measureText(n).width + 16); return [wide, lazy(wide, 64, x => { x.font = INK; x.fillStyle = '#f3efe5'; x.textBaseline = 'middle'; x.fillText(n, 8, 34); })]; };
function buildRoads() {
  const worn = new Geo({ aT: 2 }).open(), tyre = col('#141517'), gut = col('#a7a39a'), yellow = col('#d9a92e');
  const paint = new Geo().open(), white = col('#ece9e0'), path = new Geo({ aK: 1 }).open(), named = new Map();
  const seg = o => { const p = [], y = []; if (o.c === 'motorway' && !o.n) o.w = 7.4; if (o.t === 'd' && o.c === 'service') o.w = 6; if (carDeck(o)) { for (let i = 0; i < o.p.length; i += 3) { if (i) { const [a, b, c, d, e, f] = o.p.slice(i - 3, i + 3), n = Math.ceil(hypot(d - a, e - b) / 5); for (let k = 1; k < n; k++) { p.push(a + (d - a) * k / n, b + (e - b) * k / n); y.push(c + (f - c) * k / n); } } p.push(o.p[i], o.p[i + 1]); y.push(o.p[i + 2]); } } else if (o.t === 'd') for (let i = 0; i < o.p.length; i += 3) { p.push(o.p[i], o.p[i + 1]); y.push(o.p[i + 2]); } else { p.push(...o.p); for (let i = 0; i < p.length; i += 2) y.push(groundY(p[i], p[i + 1]) + PAVE); } return [p, y]; };
  for (const o of [...D.r, ...D.d]) {
    const [p, y] = seg(o); let len = 0; for (let i = 0; i + 3 < p.length; i += 2) len += hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
    const w = { ...o, p, y, len, id: ways.length, ...(o.abs ? { src: o.p } : {}) }; ways.push(w);
    for (const [n, i] of [[o.a, 0], [o.b, p.length - 2]]) { if (!nodes.has(n)) nodes.set(n, { x: p[i], z: p[i + 1], y: y[i / 2], e: [] }); nodes.get(n).e.push(w); }
    for (let i = 0; i + 3 < p.length; i += 2) wayGrid.add(p[i], p[i + 1], p[i + 2], p[i + 3], { w, i, s: p.slice(i, i + 4) });
    if (o.t === 'd') continue;
    if (CAR.has(o.c) && len > 14 && !o.o && o.c !== 'living_street') for (let s = 7; s < len - 9; s += 6) { const a = along(w, s), b = along(w, s + 2.5); strip(paint, [a.x, a.z, b.x, b.z], .13, .015, white); }
    if (CAR.has(o.c) && o.o && len > 24 && o.w > 8) for (const f of [-o.w / 6, o.w / 6]) for (let s = 9; s < len - 11; s += 6) { const a = along(w, s), b = along(w, s + 2.5); strip(paint, [a.x, a.z, b.x, b.z], .13, .015, white, f); }
    if (CAR.has(o.c) && len > 26 && o.c !== 'living_street') {                // two wheel tracks and an oily middle in each lane, a gutter and a yellow line along the kerb
      const lanes = max(2, round(o.w / 3.5)), lw = o.w / lanes, park = o.w >= 11.8; const run = (w0, off, k, c, a = 6, b = 6, col2) => { for (let s = a; s < len - b - .1; s += 9) { const A = along(w, s), B = along(w, min(len - b, s + 9)); band2(worn, [A.x, A.z, B.x, B.z], w0, .012, c, off, k); } };
      for (let i = 0; i < lanes; i++) { if (park && (i === 0 || i === lanes - 1)) continue; const m = -o.w / 2 + lw * (i + .5); for (const e of [-.78, .78]) run(.62, m + e, 0, tyre, 0, 0); run(.7, m, 1, tyre, 3, 3); }
      for (const e of [-1, 1]) { run(.42, e * (o.w / 2 - .19), 2, gut, 9, 9); if (o.w < 11.8 || hash(o.id ?? w.id) < .3) for (let s = 11; s < len - 14; s += 9) { const A = along(w, s), B = along(w, min(len - 11, s + 9)); strip(paint, [A.x, A.z, B.x, B.z], .11, .015, yellow, e * (o.w / 2 - .56)); } }
    }
    if (o.x === 2) { strip(paint, p, .22, .015, white, 1.7); strip(paint, p, .22, .015, white, -1.7); }
    if (o.x === 1) for (let s = .8; s < len - .6; s += 1.1) { const a = along(w, s), b = along(w, s + .55); strip(paint, [a.x, a.z, b.x, b.z], 3, .015, white); }
    if (o.n && (CAR.has(o.c) || o.c === 'pedestrian') && len > 22) (named.get(o.n) || named.set(o.n, []).get(o.n)).push(w);
  }
  lay([[worn, .03, 5]], wear, 0, 0).forEach(m => m.renderOrder = 1);
  const pm = lam({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); for (let i = 1; i < paint.p.length; i += 3) paint.p[i] += .03; mesh(paint.drape(.03).build(), patch(pm, { key: 'plain' }), false);
  // street names painted on the carriageway
  for (const [n, ws] of named) {
    const spots = []; for (const w of ws.sort((a, b) => b.len - a.len)) for (let s = w.len > 120 ? 30 : w.len / 2; s < w.len; s += 90) { const a = along(w, s); if (spots.every(q => hypot(q.x - a.x, q.z - a.z) > 75)) spots.push(a); }
    if (!spots.length) continue; streets.push(...spots.map(s => ({ n, x: s.x, z: s.z, street: 1 })));
    const [wide, t] = painted(n);
    const m = new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 }), h = 1.9, wd = h * wide / 64;
    for (const s of spots) { const q = new THREE.Mesh(new THREE.PlaneGeometry(wd, h).rotateX(-PI / 2), m); let a = s.a; if (cos(a) < 0) a += PI; const e = [cos(a) * 2, sin(a) * 2]; q.position.set(s.x, groundY(s.x, s.z) + .09, s.z); q.rotation.set(0, -a, atan2(groundY(s.x + e[0], s.z + e[1]) - groundY(s.x - e[0], s.z - e[1]), 4), 'YXZ'); q.receiveShadow = true; scene.add(q); afar.push([q, s.x, s.z, 150]); }
  }
}
function along(w, s) {
  const p = w.p; for (let i = 0; ; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = hypot(dx, dz); if (s <= l || i + 5 >= p.length) { const t = l ? clamp(s / l, 0, 1) : 0; return { x: p[i] + dx * t, z: p[i + 1] + dz * t, y: w.t === 'd' ? w.y[i / 2] + (w.y[i / 2 + 1] - w.y[i / 2]) * t : groundY(p[i] + dx * t, p[i + 1] + dz * t) + PAVE, a: atan2(dz, dx) }; } s -= l; }
}

// bridges were drawn from level ground: carry each end up to the land it meets, and spread the difference along the spans
function liftDecks() {
  const N = [...nodes.values()].filter(n => n.e.some(w => w.t === 'd')); for (const n of N) { n.fix = n.e.some(w => w.t !== 'd') || n.e.length === 1 && n.y < 1; n.off = n.fix ? groundY(n.x, n.z) : 0; }
  for (let k = 0; k < 400; k++) for (const n of N) if (!n.fix) { let a = 0, b = 0; for (const w of n.e) { const m = nodes.get(w.a) === n ? nodes.get(w.b) : nodes.get(w.a), q = 1 / max(1, w.len); a += m.off * q; b += q; } n.off = a / b; }
  const lift = (y, o) => { const t = clamp((y - 10) / 17, 0, 1); return y + o * (1 - t * t * (3 - 2 * t)); };
  for (const w of ways) if (w.t === 'd') { const A = nodes.get(w.a).off, B = nodes.get(w.b).off; let s = 0; w.y = w.y.map((y, i) => { if (i) s += hypot(w.p[i * 2] - w.p[i * 2 - 2], w.p[i * 2 + 1] - w.p[i * 2 - 1]); return max(lift(y, A + (B - A) * s / (w.len || 1)), groundY(w.p[i * 2], w.p[i * 2 + 1]) + .2); }); }
  for (const n of N) n.y = lift(n.y, n.off);
}
function buildDecks() {
  liftDecks(); for (const w of ways) if (w.abs) { w.y = w.y.map((_, i) => w.src[i * 3 + 2]); for (const [n, i] of [[w.a, 0], [w.b, w.y.length - 1]]) nodes.get(n).y = w.y[i]; }
  const g = new Geo(), con = col('#bdb8ae'), top = col('#6b6d70'), wood = col('#b3aa9a'), steel = col('#8b959c');
  rails = buildCarDecks({ ways, nodes, decks, nearest, scene, g });
  for (const w of ways) if (w.t === 'd' && !carDeck(w) && !w.mute) {
    const big = w.w > 4, W2 = w.w / 2 + .3, p = w.p, y = w.y; let run = 12;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const [a, b, d, e] = p.slice(i, i + 4), l = hypot(d - a, e - b); if (l < .05) continue; const nx = (e - b) / l, nz = -(d - a) / l, y0 = y[i / 2] + .02, y1 = y[i / 2 + 1] + .02, th = big ? 1.3 : .4, h0 = y0 - groundY(a, b), h1 = y1 - groundY(d, e);
      decks.add(a, b, d, e, { s: [a, b, d, e], y0, y1, w: W2 }, W2);
      const q = (s, u, v) => [[a + nx * s, y0 + u, b + nz * s], [d + nx * s, y1 + u, e + nz * s], [d + nx * s, y1 + v, e + nz * s], [a + nx * s, y0 + v, b + nz * s]], T = q(-W2, 0, 0), S = q(W2, 0, 0);
      g.quad(T[0], T[1], S[1], S[0], [0, 1, 0], big ? top : wood);
      if (max(y0, y1) > .6 || true) { const lo = max(-th, .01 - min(h0, h1)); const A = q(-W2, lo, 0), B = q(W2, lo, 0); if (min(h0, h1) > 1.5) g.quad(A[0], A[1], B[1], B[0], [0, -1, 0], con); }
      if (max(h0, h1) > .9) for (const s of [-W2, W2]) for (const m of [1, -1]) { g.quad(...q(s, -min(th, max(.05, min(h0, h1))), big ? .9 : .06), [nx * m, 0, nz * m], con); if (!big) g.quad(...q(s, 1.0, 1.1), [nx * m, 0, nz * m], steel); }
      if (!big && h0 > .9) for (const s of [-W2, W2]) g.box(a + nx * s, y0 + .5, b + nz * s, .08, 1.1, .08, steel);
      run += l; if (run > (big ? 32 : 40) && h0 > 4 && ![...decks.at(a, b, 6)].some(q => q.car && project(a, b, q.s).d < q.w + 1.6)) { run = 0; g.box(a, y0 - th - (h0 - th + 5) / 2, b, big ? 2 : 1, h0 - th + 5, big ? w.w * .6 : 1, con, -atan2(e - b, d - a)); }
    }
  }
  storyBridge(g); mesh(g.build(), plain);
}
function storyBridge(g) {                      // the steel cantilever, drawn along the real carriageway
  const w = ways.filter(w => w.n === 'Bradfield Highway' && w.t === 'd' && w.y.some(y => y > 27)); if (!w.length) return;
  const zs = []; for (let z = -1000; z <= -540; z += 23) { let sx = 0, n = 0; for (const q of w) for (let i = 0; i + 3 < q.p.length; i += 2) { const [a, b, c, d] = q.p.slice(i, i + 4); if ((b - z) * (d - z) <= 0 && b !== d) { sx += a + (c - a) * (z - b) / (d - b); n++; } } if (n) zs.push([sx / n, z]); }
  if (zs.length < 6) return; const steel = col('#6f6a66'), T = [-906, -624], H = 9, deck = 28;
  const topY = z => { const [t0, t1] = T, m = (t0 + t1) / 2; if (z > t0 && z < t1) return deck + 9 + 33 * (abs(z - m) / (t1 - m)) ** 2.2; const d = z <= t0 ? t0 - z : z - t1; return deck + 7 + 35 * max(0, 1 - d / 95) ** 1.5; };
  const beam = (a, b, s) => { const A = new V3(...a), B = new V3(...b), l = A.distanceTo(B), q = new THREE.BoxGeometry(s, s, l); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), B.clone().sub(A).normalize())); q.translate(...A.add(B).multiplyScalar(.5).toArray()); g.add(q, steel); };
  for (const s of [-H, H]) for (let i = 0; i + 1 < zs.length; i++) { const [x0, z0] = zs[i], [x1, z1] = zs[i + 1]; beam([x0 + s, topY(z0), z0], [x1 + s, topY(z1), z1], 1.3); beam([x0 + s, deck - 2, z0], [x1 + s, deck - 2, z1], 1.3); beam([x0 + s, deck - 2, z0], [x0 + s, topY(z0), z0], .8); i % 2 ? beam([x0 + s, deck - 2, z0], [x1 + s, topY(z1), z1], .7) : beam([x0 + s, topY(z0), z0], [x1 + s, deck - 2, z1], .7); }
  for (const s of [-H, H]) for (let i = 0; i + 1 < zs.length; i++) for (let k = 0; k < 6; k++) { const z = zs[i][1] + (zs[i + 1][1] - zs[i][1]) * k / 6, x = zs[i][0] + (zs[i + 1][0] - zs[i][0]) * k / 6 + s; STORY.push([x, topY(z) + 1, z], [x, deck - 3, z]); }
  zs.forEach(([x, z], i) => i % 2 || beam([x - H, topY(z), z], [x + H, topY(z), z], .8));
}

/* ---------- buildings ---------- */
const PAL = { glass: ['#6d8896', '#55707c', '#7f959e', '#4a606e', '#728a86', '#8b9aa1', '#5d707b'], office: ['#d2cec6', '#b4b3b0', '#e2dfd8', '#a3a19d', '#c3b9aa', '#858a90', '#c9beb2', '#6e7276'], flats: ['#e6e3dc', '#d6d1c8', '#c4b8a8', '#e4e5e3', '#a9a49c', '#eae2d4', '#8d9194'], old: ['#8f5341', '#9a6650', '#cfc6b4', '#c2b59c', '#d9d1c0', '#a5583f', '#bdb7ab', '#a9a49a', '#d8d4ca', '#7d4a3c'] };
const styleOf = o => { const r = hash(o.s), h = o.y, c = o.c; if (o.fm === 'glass') return 0; if (o.fm === 'brick' || o.fm === 'stone') return 3; if (/apart|resid|hotel/.test(c)) return h > 14 ? 2 : r < .5 ? 3 : 2; if (h > 60) return c === 'office' || c === 'commercial' ? (r < .55 ? 0 : 1) : r < .3 ? 0 : r < .5 ? 1 : 2; if (h > 22) return r < .35 ? 0 : r < .8 ? 1 : 2; return r < .68 ? 3 : r < .85 ? 1 : 0; };
function buildBuildings() {
  const K = { aU: 2, aS: 4, aC: 3 }, cells = new Map(), awn = new Geo(), roofC = ['#b7b3ab', '#a3a19c', '#c6c1b7', '#8f8f8d', '#a9a498'], awC = ['#d5d2ca', '#4f5a5e', '#3f4548', '#8a8d8c', '#5a2f2a', '#6b7378', '#34433f'];
  const polysAt = new Grid(30); for (const o of D.b) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < o.p.length; i += 2) { a = min(a, o.p[i]); c = max(c, o.p[i]); b = min(b, o.p[i + 1]); d = max(d, o.p[i + 1]); } o.box = [a, b, c, d]; if (!o.m) polysAt.add(a, b, c, d, o); }
  solidAt = (x, z) => [...polysAt.at(x, z)].find(o => o.c !== 'roof' && inPoly(o, x, z));
  const level = o => { if (o.g !== undefined) return o.g; const mx = (o.box[0] + o.box[2]) / 2, mz = (o.box[1] + o.box[3]) / 2, u = o.m && [...polysAt.at(mx, mz)].find(q => q !== o && !q.m && inPoly(q, mx, mz)); if (u) { o.lo = level(u); return o.g = o.lo; } let s = 0, lo = 1e9; for (let i = 0; i < o.p.length; i += 2) { const h = groundY(o.p[i], o.p[i + 1]); s += h; lo = min(lo, h); } o.lo = lo; return o.g = s / (o.p.length / 2); };
  const hand = new Set(Object.values(HAND).map(([x, z, y]) => D.b.find(o => abs(o.y - y) < 1 && inPoly(o, x, z)))), wfp = D.b.find(o => o.n === 'Waterfront Place');
  const old = new Set(Object.values(MARY).map(q => findMary(D, q))); for (const o of old) hand.add(o); for (const o of D.b) if (o.fait) hand.add(o);
  for (const o of D.b) {
    if (hand.has(o)) { if (o.c !== 'roof') for (const r of [o.p, ...(o.h || [])]) for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; walls.add(r[i], r[i + 1], r[j], r[j + 1], { s: [r[i], r[i + 1], r[j], r[j + 1]], y: o.y + level(o), hand: 1, shops: old.has(o) }); } if (o.n) places.push({ n: o.n, c: 'building', x: (o.box[0] + o.box[2]) / 2, z: (o.box[1] + o.box[3]) / 2, top: o.y, r: 15, big: o.y > 40 }); continue; }
    const fo = FACADE[o.n] || (wfp && o.c === 'commercial' && o.y > 140 && hypot((o.box[0] + o.box[2]) / 2 - 42, (o.box[1] + o.box[3]) / 2 + 23) < 32 ? FACADE['Waterfront Place'] : null);
    const [bx, bz, cx, cz] = o.box, mx = (bx + cx) / 2, mz = (bz + cz) / 2, k = floor(mx / 220) + ',' + floor(mz / 220), g = cells.get(k) || cells.set(k, new Geo(K)).get(k);
    const G = level(o), base = o.m || 0, H = o.y, roof = o.c === 'roof', st = roof ? -1 : fo ? fo[0] : styleOf(o), sd = hash(o.s + 5), pick = a => a[floor(hash(o.s + 2) * a.length)];
    let c; try { c = col(roof ? '#d9d6ce' : pick([PAL.glass, PAL.office, PAL.flats, PAL.old][round(st)])); if (o.fc && /^#[0-9a-f]{6}$/i.test(o.fc)) c = col(o.fc); } catch { c = col('#ccc'); } if (fo) c = col(fo[1]);
    const aC = [mx, mz, hypot(cx - bx, cz - bz) / 2]; const gr = base < 1 && H > 5 && !roof ? 1 : 0, sg = [st, sd, H, gr], rs = { aU: [0, 0], aS: [-1, sd, H, 0], aC }, rc = col(roof ? '#d9d6ce' : pick(roofC));
    const pitched = o.rs && !o.h && o.p.length <= 16;
    [o.p, ...(o.h || [])].forEach((r, hi) => {
      const sgn = (area(r) > 0 ? 1 : -1) * (hi ? -1 : 1); let u = 0;
      for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length, a = r[i], b = r[i + 1], d = r[j], e = r[j + 1], l = hypot(d - a, e - b); if (l < .05) continue;
        const n = [(e - b) / l * sgn, 0, -(d - a) / l * sgn], y0 = base || 0, X = (s, y) => ({ aU: [s, y], aS: sg, aC });
        if (!base && !roof && o.lo < G - .02) g.quad([a, o.lo - .3, b], [d, o.lo - .3, e], [d, G, e], [a, G, b], n, col('#8b867c'), [rs, rs, rs, rs]); g.quad([a, y0 + G, b], [d, y0 + G, e], [d, H + G, e], [a, H + G, b], n, c, [X(u, y0), X(u + l, y0), X(u + l, H), X(u, H)]); u += l;
        const seg = { s: [a, b, d, e], y: H + G, g: G, f: roof ? null : { s: sg, c, u: u - l, y: G } }; if (o.po) seg.haut = 1; if ((base < 2.4 || o.po) && !roof) walls.add(a, b, d, e, seg);      // haut: a tower standing on its podium, no door and no sign there
       
        if (pitched) { const h = min(4, min(cx - bx, cz - bz) * .3), t = [mx, H + h + G, mz], N = new V3(d - a, 0, e - b).cross(new V3(mx - a, h, mz - b)).normalize(); if (N.y < 0) N.negate(); g.tri([a, H + G, b], [d, H + G, e], t, N.toArray(), col('#8d5a49'), [rs, rs, rs]); }
        if (gr && !hi && l > 6 && hash(o.s + i) < .62 ) {       // street awnings
          const px = (a + d) / 2 + n[0] * 2.8, pz = (b + e) / 2 + n[2] * 2.8;
          if (!solidAt(px, pz) && nearest(px, pz, 11, w => CAR.has(w.c) || w.c === 'pedestrian')) { seg.aw = 1; const A = -atan2(e - b, d - a), kx = (a + d) / 2 + n[0] * 1.25, kz = (b + e) / 2 + n[2] * 1.25; awn.box(kx, 3.62 + G, kz, l - .4, .26, 2.5, col(pick(awC)), A); }
        }
      }
    });
    if (!pitched) g.poly(o.p, o.h, H + G, rc, rs);
    if (roof && base > 2 && base < 9) { let q = null; for (let i = 0; i < o.p.length; i += 2) if (!q || hypot(o.p[i] - q[0], o.p[i + 1] - q[1]) > 6) { q = [o.p[i], o.p[i + 1]]; awn.box(q[0] + (mx - q[0]) * .04, base / 2 + G, q[1] + (mz - q[1]) * .04, .18, base, .18, col('#d9d6ce')); } }
    if (!roof && (base < 1 || o.po) && H > 16 && (cx - bx) * (cz - bz) > 260 && inPoly(o, mx, mz)) { const w = (cx - bx) * .3, d = (cz - bz) * .3, ds = [[1, 0], [-1, 0], [0, 1], [0, -1]]; if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([p, q]) => inPoly(o, mx + p * w / 2, mz + q * d / 2))) { const h = 2 + sd * 3, y = H + G + h; for (const [i, j] of ds) { const q = i ? [[mx + i * w / 2, mz - d / 2], [mx + i * w / 2, mz + d / 2]] : [[mx - w / 2, mz + j * d / 2], [mx + w / 2, mz + j * d / 2]]; g.quad([q[0][0], H + G, q[0][1]], [q[1][0], H + G, q[1][1]], [q[1][0], y, q[1][1]], [q[0][0], y, q[0][1]], [i, 0, j], col('#6f7274'), [rs, rs, rs, rs]); } g.poly([mx - w / 2, mz - d / 2, mx + w / 2, mz - d / 2, mx + w / 2, mz + d / 2, mx - w / 2, mz + d / 2], null, y, rc, rs); } }
    if (o.n) places.push({ n: o.n, c: 'building', x: mx, z: mz, top: H + G, r: aC[2], big: H > 40 });
  }
  for (const g of cells.values()) { const m = mesh(g.build(), facade); m.customDepthMaterial = facadeShadow; m.layers.enable(1); } mesh(awn.build(), plain);
}
let solidAt = () => null, rails;
function nearest(x, z, r, ok = () => true) {
  let best = null; for (const q of wayGrid.at(x, z, r)) { if (!ok(q.w)) continue; const h = project(x, z, q.s); if (h.d <= r && (!best || h.d < best.d)) best = { ...h, w: q.w, i: q.i, ang: atan2(q.s[3] - q.s[1], q.s[2] - q.s[0]) }; } return best;
}

/* ---------- trees, street furniture, traffic ---------- */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new V3(0, 1, 0), place = (im, i, x, y, z, a, s = 1, sy = s) => im.setMatrixAt(i, M.compose(new V3(x, y, z), Q.setFromAxisAngle(UP, a), new V3(s, sy, s)));
const inst = (g, m, n, cast = true) => { const o = new THREE.InstancedMesh(g.build(), m, n); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; };
const cyl = (r0, r1, h, y, n = 6) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, y, 0);
function buildThings() {
  const bark = col('#6f6456'), PV = new V3(), uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const kinds = [0, 1, 2, 3, 4, 5, 6].map(k => { if (k === 2 || k > 4) return species(k, small);        // every tree is modelled 1 m tall: a woody part and a cloud of leafy cards
    const g = new Geo(), f = new Geo({ uv: 2 });
    if (k === 2) { g.add(cyl(.022, .016, .86, .43, 9), bark); for (let i = 0; i < 26; i++) { const b = i * 2.4, up = .75 - 1.25 * (i / 26), n = 5; for (let j = 0; j < n; j++) { const P = (t, w) => { const l = .34 * t, y = .87 + up * l - .75 * l * t * .8, r = l * .95; return [cos(b) * r - sin(b) * w, y - abs(w) * .5, sin(b) * r + cos(b) * w]; }, w0 = .035 * sin(PI * (j / n * .9 + .1)), w1 = .035 * sin(PI * ((j + 1) / n * .9 + .1)), c = col(i % 2 ? '#5d8740' : '#77994c'); g.quad(P(j / n, -w0), P((j + 1) / n, -w1), P((j + 1) / n, 0), P(j / n, 0), [0, 1, 0], c); g.quad(P(j / n, 0), P((j + 1) / n, 0), P((j + 1) / n, w1), P(j / n, w0), [0, 1, 0], c); } } return [g, null]; }
    const big = k === 1, w = big ? 1.35 : 1, cs = [['#6f9450', '#86a862', '#5b7f42'], ['#4c7040', '#5d8049', '#3c5c33'], 0, ['#9a87cc', '#ae9cdd', '#8a76bd'], ['#5f8a45', '#74a052', '#4f7739']][k], H = k === 4 ? [[.02, .86, .02, .17], [.30, .70, .06, .17], [-.28, .72, -.12, .17], [-.10, .66, .30, .17], [.10, .69, -.31, .16], [.24, .82, -.18, .16], [-.22, .84, .16, .16], [.20, .76, .26, .16], [-.36, .62, .12, .13], [-.12, .78, -.28, .15], [.10, .64, .10, .13], [-.08, .66, -.10, .13]] : [[.02, .80, .01, .19], [.23, .66, .09, .16], [-.22, .69, -.10, .17], [-.05, .61, .24, .15], [.08, .65, -.24, .15], [.14, .77, -.08, .15], [-.13, .78, .10, .15]];
    if (k === 4) { const pale = col('#b5ab97'), lim = (a, b, r0, r1) => { const A = new V3(...a), B = new V3(...b), q = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), 7); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize())); g.add(q.translate(...A.add(B).multiplyScalar(.5).toArray()), pale); }; lim([0, 0, 0], [.012, .27, .006], .017, .013); H.forEach(([x, y, z], i) => { const m = [x * .32 + .012, .40 + .03 * (i % 3), z * .32]; if (i < 5) lim([.012, .26, .006], m, .0088, .0055); else if (i > 9) return; else m.splice(0, 3, H[i - 5][0] * .32 + .012, .40 + .03 * ((i - 5) % 3), H[i - 5][2] * .32); lim(m, [x * .7, y - .08, z * .7], .0048, .0018); }); }
    else g.add(cyl(big ? .055 : .03, big ? .03 : .018, .5, .25, 9), bark); if (k !== 4) for (const [x, y, z] of H.slice(1)) { const A = new V3(0, .38, 0), Bv = new V3(x * w * .8, y, z * w * .8), q = new THREE.CylinderGeometry(.007, .015, A.distanceTo(Bv), 6); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), Bv.clone().sub(A).normalize())); q.translate(...A.add(Bv).multiplyScalar(.5).toArray()); g.add(q, bark); }
    H.forEach(([cx, cy, cz, R], h) => { const n = (small ? 9 : 12) - (k === 4 ? 5 : 0); for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.4 + h, q = Math.sqrt(1 - y * y), N = [q * cos(a), y * .9 + .25, q * sin(a)], rr = R * (.72 + .3 * hash(i + h * 31)), C = [cx * w + N[0] * rr * w, cy + y * rr * .8, cz * w + N[2] * rr * w], s = R * (.66 + .3 * hash(i * 5 + h * 17)) * w, e = new THREE.Euler(hash(i + h) * 6.3, hash(i * 3 + h) * 6.3, hash(i * 7 + h) * 6.3), v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, t]) => { PV.set(p * s, t * s, 0).applyEuler(e); return [C[0] + PV.x, C[1] + PV.y, C[2] + PV.z]; }), c = col(cs[(i + h) % 3]).multiplyScalar(.72 + .38 * (y * .5 + .5)); for (const j of [0, 1, 2, 0, 2, 3]) f.v(v[j], N, c, { uv: uvs[j] }); } });
    if (big) figRoots(g); return [g, f];
  });
  const cardShadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaves.map, alphaTest: .4, side: THREE.DoubleSide });
  const cellsT = new Map(); D.t.forEach((t, i) => { const k = t.k + ',' + floor(t.p[0] / 260) + ',' + floor(t.p[1] / 260); (cellsT.get(k) || cellsT.set(k, []).get(k)).push([t, i]); });
  const built = kinds.map(a => a.map(g => g && g.build()));
  // seen from far away a tree keeps one leafy card in three, made larger: same outline, a third of the work
  const far3 = built.map(([, f], k) => { if (!f || k === 2) return null; const o = new THREE.BufferGeometry(), N = f.attributes.position.count / 6; for (const [name, a] of Object.entries(f.attributes)) { const S = a.itemSize, v = []; for (let q = 0; q < N; q += 3) { const at = q * 6 * S, w = Array.from(a.array.slice(at, at + 6 * S)); if (name === 'position') for (let e = 0; e < 3; e++) { const m = (w[e] + w[6 + e]) / 2; for (let i = 0; i < 6; i++) w[i * 3 + e] = m + (w[i * 3 + e] - m) * 1.62; } v.push(...w); } o.setAttribute(name, new THREE.Float32BufferAttribute(v, S)); } return o; }), LOD = small ? 230 : 340;
  // the woody parts: one mesh for each species, whose copies are chosen one by one (loin.js)
  built.forEach(([g], k) => { const T = D.t.map((t, i) => [t, i]).filter(([t]) => t.k === k); if (!g || !T.length) return; const m = new THREE.InstancedMesh(g, plain, T.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; Object.assign(m.userData, { many: true, unit: 9, max: 480 }); T.forEach(([t, i], n) => place(m, n, t.p[0], groundY(...t.p) + PAVE, t.p[1], hash(i) * 6.3, t.y * (t.k === 1 ? .95 : 1))); scene.add(m); });
  for (const [key, T] of cellsT) built[+key[0]].forEach((g, j) => { if (!g || !j) return; const m = new THREE.InstancedMesh(g, j ? leaves : plain, T.length); m.castShadow = m.receiveShadow = true; { const [, u, w] = key.split(','); const X = u * 260 + 130, Z = w * 260 + 130, F = j && far3[+key[0]]; afar.push([m, X, Z, F ? LOD : j ? 1150 : 480]); if (F) { const q = new THREE.InstancedMesh(F, leaves, T.length); q.instanceMatrix = m.instanceMatrix; q.receiveShadow = true; m.userData.far = q; afar.push([q, X, Z, 1150, LOD]); } } if (j) m.customDepthMaterial = cardShadow; T.forEach(([t, i], n) => { place(m, n, t.p[0], groundY(...t.p) + PAVE, t.p[1], hash(i) * 6.3, t.y * (t.k === 1 ? .95 : 1)); if (j) m.setColorAt(n, col('#fff').multiplyScalar(.82 + .32 * hash(i + 9))); }); m.computeBoundingSphere(); scene.add(m); const q = m.userData.far; if (q) { q.instanceColor = m.instanceColor; q.boundingSphere = m.boundingSphere; scene.add(q); } });
  furnish(scene, D.f, lamps, nearest);
  const carMat = pbr({ roughness: .24, metalness: .25, envMapIntensity: 1.05 }, TRAFFIC), taxi = trafficSedan('s4'); taxi.box(0, 1.53, -.55, .62, .14, .2, col('#e4662c')); taxi.box(.94, .80, -.2, .012, .24, 1.5, col('#e4552a')); taxi.box(-.94, .80, -.2, .012, .24, 1.5, col('#e4552a')); const tm = inst(taxi, carMat, 2); [30, 36.5].forEach((s, i) => { const [x, z] = front.at(s, 11.7); place(tm, i, x, .02, z, atan2(-front.n[1], front.n[0]) + PI); });
  flow = new Traffic({ cars, peds, ways, nodes, me, view, drive: () => drive, along, groundY, roadY, nearest, inst, mat: carMat, small, snd, D, U, CAR, PAVE, scene });
  // a soft dark patch where things touch the ground
  blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: dot(), color: '#000', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 }), 220); blobs.frustumCulled = false; blobs.renderOrder = 2; scene.add(blobs);
  peds.crowd = new Crowd(scene, crowdPoses(), small ? 60 : 90);
  const feet = peds.on = ways.filter(w => /footway|pedestrian|path/.test(w.c) && w.len > 8 );
  for (let i = 0; i < peds.n; i++) { const w = feet[floor(hash(i * 5 + 2) * feet.length)]; peds.a.push({ w, f: hash(i) < .5 ? 1 : -1, s: hash(i + 3) * w.len, v: 1 + hash(i) * .6, a: null, lane: (hash(i + 8) - .5) * 1.2 }); peds.a[i].look = Crowd.look(i); }
}
let flow, blobs; const cars = { n: 0, a: [], m: null }, peds = { n: small ? 100 : 170, a: [], still: [] };
const P1 = new V3(), E1 = new THREE.Euler(), ONE = new V3(1, 1, 1), S1 = new V3(), above = () => me.y - groundY(me.x, me.z);      // my height over the ground: more than 2 m means a bridge
function touch() {
  let n = 0; const blob = (x, y, z, a, w, l, tilt = 0) => { if (n < 220) blobs.setMatrixAt(n++, M.compose(P1.set(x, y, z), Q.setFromEuler(E1.set(tilt, a, 0, 'YXZ')), S1.set(w, 1, l))); };
  if (!me.car && !view.sky) blob(me.x, me.y + .03, me.z, 0, 1 - min(.5, me.jy * .4), 1 - min(.5, me.jy * .4)); for (const k in garage) { const c = garage[k]; if (c.visible && c.parent === scene && hypot(c.position.x - me.x, c.position.z - me.z) < 90) blob(c.position.x, c.position.y + .035, c.position.z, c.rotation.y, c.S.moto ? .9 : 2.6, c.S.moto ? 2.5 : c.S.L * 1.22, c.rotation.x); }
  for (const o of cars.a) if (o.x != null && hypot(o.x - me.x, o.z - me.z) < 120) { const e = [cos(o.a) * 1.3, sin(o.a) * 1.3], q = groundY(o.x + e[0], o.z + e[1]), r = groundY(o.x - e[0], o.z - e[1]); blob(o.x, o.y + .035, o.z, PI / 2 - o.a, o.k === 'bus' ? 3.4 : 2.7, o.T.L * 2.45, -atan2(q - r, 2.6)); }
  for (const o of peds.a) if (o.x != null && hypot(o.x - me.x, o.z - me.z) < 45) blob(o.x, (o.w.t === 'd' ? me.y : groundY(o.x, o.z) + (nearestRoad(o.x, o.z) ? .02 : PAVE)) + .03, o.z, 0, .95, .95);
  blobs.count = n; blobs.instanceMatrix.needsUpdate = true;
}
function traffic(dt, T) {
  const step = (o, i, G, car) => {
    if (o.busy) return; let v = o.v; if (o.stun > 0) { o.stun -= dt; v = 0; } if (car && hypot(o.x - me.x, o.z - me.z) < (me.car ? 11 : 9) && above() < 3) { const dx = me.x - o.x, dz = me.z - o.z; if (dx * cos(o.a) + dz * sin(o.a) > 0) v = 0; }
    o.stop = v < 1; o.s += v * dt;
    if (o.s > o.w.len) {
      const n = o.f > 0 ? o.w.b : o.w.a, ok = nodes.get(n).e.filter(e => e !== o.w && (car ? CAR.has(e.c) && e.t === 'r' && (!e.o || e.a === n) : !NOWALK.has(e.c) && /footway|pedestrian|path|steps/.test(e.c)));
      if (ok.length) { const e = ok[floor(random() * ok.length)]; o.f = e.a === n ? 1 : -1; o.w = e; o.s = 0; }
      else { o.f = -o.f; o.s = 0; }
    }
    const p = along(o.w, o.f > 0 ? o.s : o.w.len - o.s), a = o.f > 0 ? p.a : p.a + PI; if (o.a === null) { o.a = a; o.x = null; }
    o.a += atan2(sin(a - o.a), cos(a - o.a)) * min(1, dt * 5); let off = car ? (o.w.o ? (o.w.n === 'Felix Street' ? .9 : o.lane * o.w.w * .2) : o.w.w * .25) : o.lane; if (!car) { const d = hypot(o.x - me.x, o.z - me.z); o.dg = (o.dg || 0) + ((me.car && d < 7 && abs(drive.v) > 2 ? 2.4 * (((o.x - me.x) * sin(a) - (o.z - me.z) * cos(a)) > 0 ? 1 : -1) : 0) - (o.dg || 0)) * min(1, dt * 5); off += o.dg; }
    const x = p.x + sin(a) * off, z = p.z - cos(a) * off; if (o.x == null || hypot(x - o.x, z - o.z) > 15) { o.x = x; o.z = z; } const k = min(1, dt * 6); o.x += (x - o.x) * k; o.z += (z - o.z) * k;
    if (car) { const e = [cos(o.a) * 1.3, sin(o.a) * 1.3], a = groundY(o.x + e[0], o.z + e[1]), b = groundY(o.x - e[0], o.z - e[1]); G.m.setMatrixAt(i, M.compose(P1.set(o.x, (a + b) / 2 + .02, o.z), Q.setFromEuler(E1.set(-atan2(a - b, 2.6), PI / 2 - o.a, 0, 'YXZ')), ONE)); }
    else {
      const go = v > 2.4, L = o.look; o.ph = (o.ph ?? hash(i)) + v * dt / ((go ? 2.6 : 1.05 + .28 * v) * L.size);
      if (seen(o.x, o.z)) peds.crowd.put(L, o.x, o.w.t === 'd' ? p.y : groundY(o.x, o.z) + (nearestRoad(o.x, o.z) ? .02 : PAVE), o.z, PI / 2 - o.a, v < .1 ? 'idle' : go ? 'run' : 'walk', v < .1 ? (T / 14 + hash(i)) % 1 : o.ph % 1, hypot(o.x - cam.position.x, o.z - cam.position.z) > 26);
    }
  };
  flow.update(dt);
  // only people in front of the camera and close enough to be more than a dot are drawn
  const far = view.k > .3 || zoom > 1.9 ? 260 : 110, cx = cam.position.x, cz = cam.position.z, fx = -cam.matrixWorld.elements[8], fz = -cam.matrixWorld.elements[10], fl = hypot(fx, fz), seen = (x, z) => { const dx = x - cx, dz = z - cz, d = hypot(dx, dz); return d < far && (d < 12 || view.k > .1 || (dx * fx + dz * fz) / fl > d * .25); };
  // life follows the player: whoever is far behind comes back a few streets ahead, never in plain sight
  const again = (G, i, near, gone) => { const o = G.a[i]; if (!o || o.busy || o.x == null || hypot(o.x - me.x, o.z - me.z) < gone) return; for (let k = 0; k < 10; k++) { const w = G.on[floor(random() * G.on.length)], s = random() * w.len, p = along(w, s), d = hypot(p.x - me.x, p.z - me.z); if (d < near || d > gone * .85 || (d < 120 && seen(p.x, p.z))) continue; Object.assign(o, { w, f: w.o ? 1 : random() < .5 ? 1 : -1, s, a: null, x: null }); return; } };
  if (!view.sky) { again(peds, tick % peds.n, 25, 150); again(peds, (tick * 7 + 3) % peds.n, 25, 150); }
  peds.crowd.begin(cam, renderer.domElement.height); peds.a.forEach((o, i) => step(o, i, peds, false)); for (const o of peds.still) if (o.x != null && !o.hidden && !o.actor && seen(o.x, o.z)) peds.crowd.put(o.look, o.x, o.y, o.z, o.a, o.sit ? 'sit' : o.kind ?? (hash(o.t * 77) < .30 ? 'phone' : hash(o.t * 77) < .48 ? 'talk' : hash(o.t * 77) < .60 ? 'coffee' : hash(o.t * 77) < .74 ? 'wait' : 'idle'), o.kind === 'stagger' ? o.t % 1 : (T / (o.kind === 'talk' ? 5 : 14) + o.t) % 1, hypot(o.x - cx, o.z - cz) > 26); peds.crowd.end();
}

/* ---------- walking ---------- */
const me = { x: -2, z: -7, y: PAVE, yaw: 0, pitch: -.08, vx: 0, vz: 0, jy: 0, vy: 0, sp: 0, run: false, cam: 'dos' }, view = { sky: false, dist: 130, tilt: .95, k: 0 }, keys = {}, stick = { x: 0, y: 0 };
let ville, avatar, tyres, beacon, cine, play, signs, street, PL, wet = () => false;
function deckAt(x, z, y) { let best = null; for (const d of decks.at(x, z)) { const p = project(x, z, d.s); if (p.d > d.w) continue; const h = d.y0 + (d.y1 - d.y0) * p.t; if (h <= y + (d.car ? 1.1 : .9) && h > y - (d.car ? 2.6 : 1.6) && (best === null || h > best)) best = h; } for (const f of floors.at(x, z)) if (f.y <= y + .9 && f.y > y - 1.6 && (best === null || f.y > best) && onFloor(f, x, z)) best = f.y; return best; }
const onFloor = (f, x, z) => inPoly(f.p, x, z) && !f.no?.some(q => inPoly(q, x, z));      // the floors of The Star, in the open (wharf.js)
function tryMove(dx, dz) {
  let x = me.x + dx, z = me.z + dz;
  const low = above() < 2; if (low) for (let k = 0; k < 3; k++) for (const w of walls.at(x, z, .5)) { const p = project(x, z, w.s); if (p.d < .45) { const l = p.d || 1e-3, side = p.d > 1e-3 ? 1 : -1; x = p.x + (x - p.x) / l * .45 * side; z = p.z + (z - p.z) / l * .45 * side; } }
  for (let k = 0; k < 2; k++) for (const w of rails.at(x, z, .5)) { if (me.y > w.y - .2 || me.y < w.lo - .5) continue; const p = project(x, z, w.s); if (p.d < .4) { const l = p.d || 1e-3, o = project(me.x, me.z, w.s), nx = (me.x - o.x) / (o.d || 1), nz = (me.z - o.z) / (o.d || 1), sg = (x - p.x) * nx + (z - p.z) * nz < 0 ? -1 : 1; x = p.x + (x - p.x) / l * .4 * sg; z = p.z + (z - p.z) / l * .4 * sg; } }
  for (const k in garage || {}) { const o = garage[k]; if (!o.visible || k === me.car || abs(o.position.y - me.y) > 1.2) continue; const a = o.rotation.y, dx = x - o.position.x, dz = z - o.position.z, u = dx * cos(a) - dz * sin(a), v = dx * sin(a) + dz * cos(a), W = o.S.hw + .3, L = o.S.L / 2 + .3; if (abs(u) < W && abs(v) < L) { let nu = u, nv = v; W - abs(u) < L - abs(v) ? nu = Math.sign(u || 1) * W : nv = Math.sign(v) * L; x = o.position.x + nu * cos(a) + nv * sin(a); z = o.position.z - nu * sin(a) + nv * cos(a); } }
  const h = deckAt(x, z, me.y);
  if (h === null && (me.y - groundY(x, z) > 1.2 && waterAt(x, z) === null || wet(x, z))) return false; if (low && solidAt(x, z) && !solidAt(me.x, me.z)) return false;
  if (h === null && !onMap(x, z)) return false;
  me.x = x; me.z = z; me.ty = h ?? groundY(x, z) + (nearestRoad(x, z) ? 0 : PAVE); const w = h === null ? waterAt(x, z) : null; if (w !== null) me.ty = max(me.ty, w - 1.22); return true;
}
const nearestRoad = (x, z) => { const n = nearest(x, z, 7, w => CAR.has(w.c)); return n && n.d < n.w.w / 2; };
let drive, helper, tel, garage, front; const snd = new Sound(), chase = { yaw: 0, look: 0, idle: 0, d: 6.4 };
const pedal = { gas: 0, brake: 0, hand: 0 };
function driving(dt) {
  const k = (...a) => a.some(c => keys[c]) ? 1 : 0, I = drive.input, x = clamp(stick.x + steerBtn.v, -1, 1); I.gas = max(pedal.gas, k('KeyW', 'ArrowUp')); I.brake = max(pedal.brake, k('KeyS', 'ArrowDown')); I.hand = max(pedal.hand, k('Space')); I.steer = clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + Math.sign(x) * abs(x) ** 1.25, -1, 1);
  if (set.gazauto && !I.brake && !I.hand && !I.gas && (I.steer || chase.rolled || pedal.gas)) I.gas = drive.v < 13 ? .7 : 0; if (I.gas) chase.rolled = true; if (I.brake) chase.rolled = false;
  if (!route.auto) { if (set.suivi) helper.steer(I, dt); else { helper.turn = null; helper.name = ''; } unstick(I, dt); if (edgeAhead()) turnBack(); }
  if (route.auto && (I.gas || I.brake || abs(stick.x + steerBtn.v) > .3 || k('KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'))) setAuto(false);
  if (route.auto) {
    const at = s => onPath(min(route.len, s)), a = at(route.at + 4), b = at(route.at + 16), h0 = atan2(a.x - drive.x, a.z - drive.z), h1 = atan2(b.x - a.x, b.z - a.z), bend = abs(atan2(sin(h1 - drive.h), cos(h1 - drive.h))), clearAhead = ahead(), want = min(12.5 - 8 * min(1, bend), route.roam ? 99 : 2 + (route.len - route.at) * .5, max(0, (clearAhead - 7) * .9)), ov = drive.v;
    drive.v += clamp(want - drive.v, -9 * dt, 4 * dt); route.at = min(route.len, route.at + drive.v * dt); const q = at(route.at), e = min(1, dt * 7); drive.x += (q.x - drive.x) * e; drive.z += (q.z - drive.z) * e; const dh = atan2(sin(h0 - drive.h), cos(h0 - drive.h)); drive.h += dh * min(1, dt * 4.5); drive.steer += (clamp(-dh * 1.4, -.5, .5) - drive.steer) * min(1, dt * 6);
    drive.y += (roadY(drive.x, drive.z, drive.y) - drive.y) * min(1, dt * 12); drive.vx = sin(drive.h) * drive.v; drive.vz = cos(drive.h) * drive.v; drive.lat = 0; drive.pitch = (drive.v - ov) * .1; drive.roll = 0; drive.pose(dt);
  } else { drive.wet = (sky?.wet ?? 0) > .7; drive.update(dt); }
  if (chase.stop) { drive.v *= exp(-dt * 5); drive.vx *= exp(-dt * 5); drive.vz *= exp(-dt * 5); if (abs(drive.v) < 1.2) { chase.stop = false; leaveCar(); return; } } drive.y = max(drive.y, groundY(drive.x, drive.z) - .3); me.x = drive.x; me.z = drive.z; me.y = me.ty = drive.y; me.go = false; me.face = drive.h + PI;
  chase.idle = drag.on ? 0 : chase.idle + dt; if (chase.idle > 1.4 && abs(drive.v) > 1.5) chase.look *= exp(-dt * 2.6); if (chase.idle > 1.4 && !me.cockpit) me.pitch *= exp(-dt * 1.8);
  chase.back = drive.v < -1 ? (chase.back || 0) + dt : 0; chase.lead = (chase.lead || 0) + (clamp(-(drive.yr || 0) * .30, -.34, .34) - (chase.lead || 0)) * min(1, dt * 3);        // the camera looks into the bend before the car gets there
  const want = drive.h + (chase.back > .6 && !me.cockpit ? 0 : PI) + (me.cockpit ? 0 : chase.lead), dy = atan2(sin(want - chase.yaw), cos(want - chase.yaw)); chase.yaw += dy * (me.cockpit ? 1 : min(1, dt * 6)); me.yaw = chase.yaw + chase.look;
  if (drive.bump > 2.5 && T - (chase.hit || 0) > .25) { chase.hit = T; chase.shake = min(1, drive.bump / 12); snd.play(drive.bump > 5 ? 'crash' : 'scrape', min(1, drive.bump / 11)); navigator.vibrate?.(30); if (drive.hx !== undefined && hypot(drive.hx - drive.x, drive.hz - drive.z) < 4) { const p = new V3(drive.hx, drive.y + .55, drive.hz), n = new V3(drive.x - drive.hx, .5, drive.z - drive.hz).normalize(); play.fx.burst('metal', p, n, n.clone().negate()); if (drive.bump > 7) play.fx.burst('glass', p, n, n.clone().negate()); } }
  if (tick % 4 === 0) { $('kmh').textContent = round(abs(drive.v) * 3.6); $('gear').textContent = drive.gear; }
}
// the edge of the map: come back on the other side of the road
const edgeAhead = () => { const f = 9 + abs(drive.v) * .25, x = drive.x + sin(drive.h) * f, z = drive.z + cos(drive.h) * f; if (drive.v < 1) return false; for (const q of rails.at(x, z, 4)) if (q.end && drive.y < q.y && project(x, z, q.s).d < 4) return true; return deckAt(drive.x, drive.z, drive.y) === null && !onMap(x, z, 30); };
function turnBack() {
  chase.turns = T - (chase.turned ?? -99) < 12 ? (chase.turns || 0) + 1 : 0; chase.turned = T; const R = 28 + 45 * min(4, chase.turns), hx = sin(drive.h), hz = cos(drive.h), away = deckAt(drive.x, drive.z, drive.y) !== null, l = hypot(drive.x, drive.z) || 1, ux = away ? -hx : -drive.x / l, uz = away ? -hz : -drive.z / l, X = drive.x + ux * R, Z = drive.z + uz * R; let b = null;
  for (const q of wayGrid.at(X, Z, 60)) { const w = q.w; if (!CAR.has(w.c) && !HIGH.has(w.c)) continue; const p = project(X, Z, q.s), y = w.t === 'd' ? w.y[q.i / 2] + (w.y[q.i / 2 + 1] - w.y[q.i / 2]) * p.t : groundY(p.x, p.z); if (abs(y - drive.y) > (away ? 6 : 14) || solidAt(p.x, p.z)) continue; let a = atan2(q.s[2] - q.s[0], q.s[3] - q.s[1]); if (!w.o && sin(a) * ux + cos(a) * uz < 0) a += PI; const c = sin(a) * ux + cos(a) * uz, ex = p.x + sin(a) * 45, ez = p.z + cos(a) * 45, s = p.d + (c < .3 ? 60 : 0) + (!away && !onMap(ex, ez, 30) ? 200 : 0); if (!b || s < b.s) b = { s, x: p.x, z: p.z, y, a, w }; }
  if (!b) { drive.v = drive.vx = drive.vz = 0; return; } const v = min(9, abs(drive.v)); glide(); helper.turn = null; drive.enter(drive.car, b.x, b.z, b.a, b.y + .03); drive.v = v; drive.vx = sin(b.a) * v; drive.vz = cos(b.a) * v; chase.yaw = b.a + PI; chase.look = 0; tip('La carte s’arrête ici pour l’instant, demi-tour', 2500);
}
// stuck against something with the gas down: back onto the street, facing the right way
function unstick(I, dt) {
  chase.stuck = I.gas > .3 && !I.hand && abs(drive.v) < .8 ? (chase.stuck || 0) + dt : solidAt(drive.x, drive.z) && drive.y - groundY(drive.x, drive.z) < 1.5 ? (chase.stuck || 0) + dt * 4 : 0; if (chase.stuck < 2.2) return; chase.stuck = 0; const again = T - (chase.freed ?? -99) < 9; chase.freed = T; let L = null; for (const d of [2.5, 5, 8]) { const x = drive.x - sin(drive.h) * d, z = drive.z - cos(drive.h) * d; if (solidAt(drive.x, drive.z)) break; if (!L && !again && !solidAt(x, z) && drive.api.ok(x, z, drive.y) && !drive.hit(x, z) && !drive.hit(x - sin(drive.h) * 1.4, z - cos(drive.h) * 1.4)) L = { x, z, h: drive.h, y: roadY(x, z, drive.y) }; }
  const fine = q => q && drive.api.ok(q.x, q.z, q.y) && !solidAt(q.x, q.z) && !drive.hit(q.x, q.z) ? q : null; L = (!again && fine(helper.lane(4))) || L || fine(helper.lane(14)) || fine(helper.lane(60));
  if (!L) for (const R of [60, 200, 600]) { const n = nearest(clamp(drive.x, -740, 740), clamp(drive.z, -1500, 740), R, w => CAR.has(w.c) && w.t !== 'd'); if (n && (L = fine({ x: n.x, z: n.z, h: PI / 2 - n.ang, y: groundY(n.x, n.z) }))) break; } if (!L) return; glide(); drive.enter(drive.car, L.x, L.z, L.h, L.y + .02); chase.yaw = L.h + PI; tip('Remis sur la route', 1500);
}
const roadY = (x, z, y) => { let b = null; for (const d of decks.at(x, z)) { const p = project(x, z, d.s); if (p.d > d.w) continue; const h = d.y0 + (d.y1 - d.y0) * p.t; if (h <= y + 1.1 && (b === null || h > b)) b = h; } for (const f of floors.at(x, z)) if (f.y <= y + 1.1 && (b === null || f.y > b) && onFloor(f, x, z)) b = f.y; const g = groundAt(x, z); return b !== null && b > g - .3 ? b : g; };
const groundAt = (x, z) => groundY(x, z) + (nearestRoad(x, z) ? .02 : PAVE + .01);
function enterCar(k) {
  const C = window.city, on = C?.online; if (on?.may && !on.may(k)) return on.refuse(k); if (!garage[k]) { if (!C?.fleet) return; tip('La voiture arrive', 1500); C.fleet.load(k).then(() => enterCar(k)).catch(() => tip('La voiture n’a pas pu charger. Réessaie.')); return; }
  if (me.car) leaveCar(true); if (route.path) { const t = route.to, roam = route.roam; stopRoute(); if (!roam) setTimeout(() => go(t), 50); } const c = garage[k], near = c.visible && hypot(c.position.x - me.x, c.position.z - me.z) < 25;
  if (near) drive.enter(c, c.position.x, c.position.z, c.rotation.y, c.position.y); else { const lev = w => w.drive && (w.t !== 'd' || abs(w.y[w.y.length >> 1] - me.y) < 4), n = nearest(me.x, me.z, 200, w => lev(w) && w.c !== 'service') || nearest(me.x, me.z, 500, w => w.drive && w.t !== 'd'), f = n.ang + (n.w.o || cos(n.ang + PI / 2 - me.yaw - PI) > 0 ? 0 : PI); drive.enter(c, n.x, n.z, PI / 2 - f, n.w.t === 'd' ? me.y : groundY(n.x, n.z) + .02); }
  glide(); helper.turn = null; snd.unlock(); if (!c.S.moto) snd.play('door', .8); if (!c.S.mute) setTimeout(() => snd.play('start', .9), 330); chase.rolled = false; for (const o in garage) if (o !== k && hypot(garage[o].position.x - drive.x, garage[o].position.z - drive.z) < 4.3) garage[o].visible = false;
  me.car = k; me.cockpit = me.cam === 'yeux'; view.sky = false; chase.yaw = drive.h + PI; chase.look = 0; me.x = drive.x; me.z = drive.z; document.body.classList.add('car'); $('drive').lastElementChild.textContent = 'Descendre'; $('garage').close?.(); setSky(false); tip(phone ? 'Tu conduis : pouce gauche pour tourner, pouce droit pour le gaz et le frein' : 'ZQSD ou flèches pour conduire, espace pour le frein à main, C pour la caméra', 5000);
}
function leaveCar(quiet) {
  garage[me.car].cockpit(false); if (!quiet) glide();
  const h = drive.h; if (drive.car.S.moto) { drive.car.rotation.z = drive.car.S.stand; drive.car.position.y = drive.y; drive.car.rotation.x = -(drive.pitch || 0); } else snd.play('door', .8); me.car = null; me.y = me.ty = drive.y; const high = above() > 1.5; for (const d of high ? [1.45, -1.45, 0] : [1.7, -1.7, 2.6, -2.6]) { const x = drive.x + cos(h) * d, z = drive.z - sin(h) * d, D = deckAt(x, z, drive.y); if (high ? D !== null && ![...rails.at(x, z, 1)].some(q => project(x, z, q.s).d < .4) && (above() > 2 || ray(drive.x, drive.z, x, z) > .99) : !solidAt(x, z) && !wet(x, z) && ray(drive.x, drive.z, x, z) > .99) { me.x = x; me.z = z; break; } } tryMove(0, 0); me.yaw = me.face = h + PI; me.pitch = me.cam === 'yeux' ? 0 : -.08; me.cockpit = false; me.vx = me.vz = me.sp = me.jy = me.vy = 0; drive.v = drive.vx = drive.vz = 0; for (const k in pedal) pedal[k] = 0; document.body.classList.remove('car'); $('drive').lastElementChild.textContent = 'Conduire'; if (!quiet && route.path) { const t = route.to, roam = route.roam; stopRoute(); if (!roam) go(t); }
}
const ahead = () => { let m = 99; for (const o of cars.a) { if (o.x == null) continue; const dx = o.x - drive.x, dz = o.z - drive.z, a = dx * sin(drive.h) + dz * cos(drive.h), b = abs(dx * cos(drive.h) - dz * sin(drive.h)); const g = a - o.T.L + 2.15; if (a > 0 && g < m && b < 1.7) m = g; } return m; };      // distance to the car in front
function bumpOthers(d) { for (const k in garage) { const o = garage[k]; if (k === me.car || !o.visible || abs(o.position.y - d.y) > 2) continue; for (const q of [-1.15, 1.15]) for (const e of [-1.1, 1.1]) { const R = d.car.S.moto ? 1.4 : 1.95, x = d.x + sin(d.h) * q * (d.car.S.moto ? .5 : 1), z = d.z + cos(d.h) * q * (d.car.S.moto ? .5 : 1), dx = x - o.position.x - sin(o.rotation.y) * e, dz = z - o.position.z - cos(o.rotation.y) * e, l = hypot(dx, dz) || .01; if (l > R) continue; const nx = dx / l, nz = dz / l, vn = d.vx * nx + d.vz * nz; d.x += nx * (R - l); d.z += nz * (R - l); if (vn < 0) { d.vx -= vn * nx * 1.2; d.vz -= vn * nz * 1.2; d.bump = max(d.bump || 0, -vn); } } } for (const o of cars.a) { if (o.x == null || abs(o.x - d.x) > 12 || abs(o.z - d.z) > 12 || abs(o.y - d.y) > 2) continue; const m = d.car.S.moto, R = m ? 1.4 : 1.95; for (const q of m ? [-.6, .6] : [-1.15, 1.15]) for (const e of o.T.q) { const x = d.x + sin(d.h) * q, z = d.z + cos(d.h) * q, dx = x - o.x - cos(o.a + o.spin) * e, dz = z - o.z - sin(o.a + o.spin) * e, l = hypot(dx, dz) || .01; if (l > R) continue; const nx = dx / l, nz = dz / l, vn = (d.vx - cos(o.a) * o.v) * nx + (d.vz - sin(o.a) * o.v) * nz; d.x += nx * (R - l); d.z += nz * (R - l); if (vn < 0) { const k = o.k === 'bus' ? 1.15 : .75; d.vx -= vn * nx * k; d.vz -= vn * nz * k; d.bump = max(d.bump || 0, -vn); d.hx = (x + o.x + cos(o.a) * e) / 2; d.hz = (z + o.z + sin(o.a) * e) / 2; flow.hit(o, nx, nz, -vn); } } } }
const nearCar = (m = 5) => { let b = null; for (const k in garage) { const c = garage[k]; if (!c.visible) continue; const d = hypot(c.position.x - me.x, c.position.z - me.z); if (d < m && abs(c.position.y - me.y) < 2) { m = d; b = k; } } return b; };
function jump() { if (!me.car && !view.sky && me.jy <= 0) { me.vy = 4.3; me.jy = .001; } }
// inside a wall after a jump on the map or an unlucky corner: back to the nearest pavement
function rescue(dt) { me.jam = !view.sky && !route.auto && me.y - groundY(me.x, me.z) < 1.5 && solidAt(me.x, me.z) ? (me.jam || 0) + dt : 0; if (me.jam < .25) return; me.jam = 0; const n = nearest(me.x, me.z, 90, w => w.t !== 'd' && w.net && !solidAt(w.p[0], w.p[1])) || nearest(me.x, me.z, 300, w => w.t !== 'd' && CAR.has(w.c)); if (!n) return; glide(); me.x = n.x; me.z = n.z; if (solidAt(n.x, n.z)) { me.x = n.w.p[0]; me.z = n.w.p[1]; } me.vx = me.vz = 0; me.y = me.ty = groundY(me.x, me.z) + PAVE; }
function walk(dt) {
  if (me.car) return driving(dt); rescue(dt);
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x, l = hypot(f, s), run = (me.run || keys.ShiftLeft || keys.ShiftRight) && !window.city?.energy?.low;
  const turn = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); me.yaw -= turn * dt * 1.9; let sp = 0;
  if (l > .08) { if (route.auto) setAuto(false); sp = view.sky ? 9 : me.ride ? 2 + 8 * min(1, l) : run ? 7.4 : l > .93 ? 4.4 : .8 + l * 2.4; }
  if (me.deep > .25) sp *= me.swim ? .42 : .62;
  if (play.fight.ko) sp = 0; else if (play.fight.act || play.fight.guard > .5) sp = min(sp, 1.4); const ux = l ? (-sin(me.yaw) * f + cos(me.yaw) * s) / l * sp : 0, uz = l ? (-cos(me.yaw) * f - sin(me.yaw) * s) / l * sp : 0, a = min(1, dt * (me.jy > 0 ? 1.5 : sp ? 8 : 11)); me.vx += (ux - me.vx) * a; me.vz += (uz - me.vz) * a;
  const v = hypot(me.vx, me.vz), ox = me.x, oz = me.z; let bend = 0;
  if (!route.auto && v > .05) {
    const n = max(1, Math.ceil(v * dt / .35)), dx = me.vx * dt / n, dz = me.vz * dt / n; for (let i = 0; i < n; i++) if (!tryMove(dx, dz) && !tryMove(dx, 0)) tryMove(0, dz);
    if (sp) { bend = atan2(sin(atan2(-ux, -uz) - (me.face ?? me.yaw)), cos(atan2(-ux, -uz) - (me.face ?? me.yaw))); me.face = (me.face ?? me.yaw) + bend * min(1, dt * 10); const lag = atan2(sin(me.face - me.yaw), cos(me.face - me.yaw)); if (!drag.on && !view.sky && me.cam !== 'yeux' && phone && T - drag.end > 1.1 && abs(lag) < 2 && !play.ring) { me.yaw += clamp(lag, -.7, .7) * dt * 1.25; me.pitch += (-.08 - me.pitch) * min(1, dt * .9); } }
  }
  if (route.auto) { follow(dt); me.vx = (me.x - ox) / (dt || 1); me.vz = (me.z - oz) / (dt || 1); }
  if (play.mode === 'gun') me.face = me.yaw;
  me.sp += (hypot(me.x - ox, me.z - oz) / (dt || 1) - me.sp) * min(1, dt * 12); me.go = me.sp > .3; me.bend = bend; if (me.jy <= 0 && me.sp > .5 && !me.ride) { me.stride = (me.stride || 0) + me.sp * dt / (me.sp > 5 ? 1.45 : me.sp > 3 ? 1.05 : .72); if (me.stride > 1) { me.stride -= 1; snd.play('step', min(1, .35 + me.sp * .1)); } }
  if (me.jy > 0 || me.vy > 0) { me.vy -= 12.5 * dt; me.jy = max(0, me.jy + me.vy * dt); if (me.jy === 0) { snd.play('land', .5); me.vy = 0; } }
  me.y += ((me.ty ?? me.y) - me.y) * min(1, dt * 10); me.y = max(me.y, groundY(me.x, me.z) - .2);
}
function camera(T) {
  const sm = view.k = clamp(view.k + (view.sky ? .045 : -.06), 0, 1), k = sm * sm * (3 - 2 * sm), scope = play?.aiming && play.arm.scope && !me.car && !view.sky, eyes = me.cam === 'yeux' || scope, bob = me.go && eyes && !view.sky ? sin(T * 9) * .03 : 0;
  const d = view.dist * k, t = view.tilt, street = k < .5, film = me.cam === 'cine' && !view.sky && street; let D = 0;
  if (film) cine.update(cam, { x: me.x, y: me.y, z: me.z, h: me.car ? drive.h : (me.face ?? me.yaw) + PI, v: me.car ? abs(drive.v) : me.sp, car: !!me.car }, DT);
  else if (me.car && street) { cine.reset(); carCam(); }
  else {                                         // on foot, over the shoulder; it moves out to the sky view
    cine.reset(); const p = clamp(me.pitch, -1.1, .55), sy = sin(me.yaw), cy = cos(me.yaw), aim = play.mode === 'gun' && !view.sky, off = eyes ? 0 : aim ? .62 : .38, px = me.x + cy * off, pz = me.z - sy * off, want = eyes ? 0 : aim ? (play.aiming ? 1.25 : 2) : play.ring ? 5 : (3.4 + min(1, me.sp * .1)) * [.8, 1, 1.35][set.dist]; D = want;
    if (!eyes && above() < 2.5) D = want * max(.12, min(ray(me.x, me.z, px, pz), ray(px, pz, px + sy * (want + .35), pz + cy * (want + .35))) - .05); foot.d += (D - foot.d) * min(1, DT * (D < foot.d ? 28 : 4)); D = eyes ? 0 : foot.d;
    const y0 = me.y + (eyes ? EYE + bob : 1.44) + me.jy * .6, qx = px + sy * cos(p) * D, qz = pz + cy * cos(p) * D, qy = max(me.y + .22 + min(0, groundY(qx, qz) - me.y), groundY(qx, qz) + .3, y0 - sin(p) * D);
    cam.position.set(qx + (me.x + sy * cos(t) * d - qx) * k, qy + (me.y + EYE + sin(t) * d - qy) * k, qz + (me.z + cy * cos(t) * d - qz) * k); cam.rotation.set((eyes ? clamp(me.pitch, -1.2, 1.35) : p) * (1 - k) - t * k, me.yaw, 0, 'YXZ'); cam.fov = (cam.aspect < 1 ? 74 : 58) + min(6, me.sp * .7) * (1 - k) - 10 * k;
    zoom += ((play.aiming && !view.sky ? play.arm.zoom : 1) - zoom) * min(1, DT * 14); if (zoom > 1.01) cam.fov = 2 * Math.atan(Math.tan(cam.fov * PI / 360) / zoom) * 180 / PI;
  }
  if (route.mesh) route.mesh.visible = !film && !route.roam; beacon.visible = !!route.path && !film && !route.roam;
  cut.t = max(0, cut.t - DT / .55); if (!film && cut.t > 0) { const e = cut.t * cut.t * (3 - 2 * cut.t); cam.position.lerp(cut.p, e); cam.quaternion.slerp(cut.q, e); }
  if (street) cam.position.y = max(cam.position.y, groundY(cam.position.x, cam.position.z) + .25);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const seat = me.car && !me.cockpit && garage[me.car].S.cock && street; avatar.visible = seat || (!me.car && !(eyes && k < .03) && (k > .03 || film || D > .55));
  const ride = me.car && garage[me.car].S.moto && street && !me.cockpit; if (ride) { const b = garage[me.car], g = b.body; avatar.visible = true; if (avatar.parent !== g) { g.add(avatar); avatar.scale.setScalar(1); avatar.position.set(...b.S.seat); avatar.rotation.y = 0; } me.foot = (me.foot ?? 1) + ((abs(drive.v) < 1.2 ? 1 : 0) - (me.foot ?? 1)) * min(1, DT * 7); avatar.ride(drive.steer, me.foot); }
  else if (seat) { const g = garage[me.car].body; if (avatar.parent !== g) { g.add(avatar); avatar.scale.setScalar(.92); avatar.position.set(...garage[me.car].S.seat || [-.36, -.45, -.52]); avatar.rotation.y = 0; } avatar.pose(DT, 0, null, -drive.steer); }
  else { if (avatar.parent !== scene) scene.add(avatar); avatar.position.set(me.x, me.y + me.jy, me.z); avatar.rotation.y = (me.face ?? me.yaw) + PI; avatar.scale.setScalar(max(1, d / 38)); avatar.pose(DT * rush(), me.ride ? 0 : me.sp, me.jy, me.bend || 0, T); if (me.swim && me.jy <= 0) { avatar.position.y = me.water; swim(avatar, T, me.sp); } }
  U.uBase.value = groundY(me.x, me.z); U.uCut.value.set(me.x, me.z, Math.tan(min(t, 1.45)) * .6, k); if (sm > 0 && sm < 1) shadowAt.x = 1e9; const f = scene.fog; f.near = 350 + d * 1.6; f.far = 1500 + d * 2.6; cam.near = d > 30 ? 2 : me.cockpit ? .06 : .12; dome.position.copy(cam.position);
}

let zoom = 1; const camP = new V3(), foot = { d: 2.9 }, cut = { t: 0, p: new V3(), q: new THREE.Quaternion() }; let DT = 0;
const glide = () => { cut.p.copy(cam.position); cut.q.copy(cam.quaternion); cut.t = 1; };          // ease from the old view to the new one
const VIEWS = { dos: 'Caméra derrière toi', yeux: 'Vue à travers tes yeux', cine: 'Caméra cinéma' };
function setCam(v, quiet) { if (me.cam !== 'cine') glide(); me.cam = v; me.cockpit = !!me.car && v === 'yeux'; me.pitch = me.car || v === 'yeux' ? 0 : -.08; chase.look = 0; document.body.classList.toggle('cine', v === 'cine'); if (v !== 'cine') $('tip').classList.add('off'); if (!quiet) tip(me.car && v !== 'cine' ? (v === 'dos' ? garage[me.car].S.moto ? 'Caméra derrière la moto' : 'Caméra derrière la voiture' : 'Vue conducteur') : VIEWS[v], v === 'cine' ? 3500 : 1800); }

function carCam() {
  garage[me.car].cockpit(!!me.cockpit);
  const S = garage[me.car].S, v = abs(drive.v), h = drive.h;
  { const acc = clamp((drive.v - (chase.pv ?? drive.v)) / max(DT, .001), -16, 12), e = min(1, DT * 3.2); chase.pv = drive.v; chase.pull = (chase.pull || 0) + (clamp(acc * .10, -.9, 1.05) - (chase.pull || 0)) * e; chase.kick = (chase.kick || 0) + (clamp(acc * .55, -3, 5) - (chase.kick || 0)) * e; chase.roll = (chase.roll || 0) + (clamp((drive.yr || 0) * v * -.0032, -.045, .045) - (chase.roll || 0)) * min(1, DT * 4); }      // the camera is pulled back when the car leaps, catches up under braking and leans into bends
  if (me.cockpit) { const [ex, ey, ez] = S.eye; cam.position.set(drive.x + cos(h) * ex + sin(h) * ez, drive.y + ey, drive.z - sin(h) * ex + cos(h) * ez); cam.rotation.set(-.07 + clamp(me.pitch, -.6, .6) + (drive.pitch || 0) * .6, me.yaw, S.moto ? (drive.lean || 0) * -.55 : -(drive.roll || 0) * .5, 'YXZ'); cam.fov = 66 + min(10, v * .3); return; }
  chase.up = (chase.up || 0) + ((t => t * t * (3 - 2 * t))(clamp((v - 4) / 28, 0, 1)) - (chase.up || 0)) * min(1, DT * 2.2); const up = chase.up;      // the faster we go, the higher the camera and the more it tilts down: the road stays visible over the roof
  const far = [.85, 1, 1.3][set.dist], D = (cam.aspect < 1 ? 7.4 : 6.5) * far + min(1.6, v * .055) + chase.pull, y = me.yaw, lift = clamp((2.25 + up * 1.45) * far - me.pitch * 4, .5, 6); let k = 1; if (above() < 2.5) k = max(.35, ray(drive.x, drive.z, drive.x + sin(y) * (D + .5), drive.z + cos(y) * (D + .5)) - .06);
  chase.d += (D * min(1, k) - chase.d) * min(1, DT * (k < 1 ? 20 : 5)); camP.set(drive.x + sin(y) * chase.d, max(drive.y + lift + (1 - min(1, k)) * 1.2, groundY(drive.x + sin(y) * chase.d, drive.z + cos(y) * chase.d) + .6), drive.z + cos(y) * chase.d); cam.position.copy(camP); { const q = 5 + min(5, v * .3) + up * 2; cam.lookAt(drive.x - sin(y) * q, drive.y + 1.0 - up * .4, drive.z - cos(y) * q); } if (chase.shake > .01) { chase.shake *= exp(-DT * 7); cam.rotateZ(sin(T * 70) * .02 * chase.shake); cam.rotateX(sin(T * 57) * .02 * chase.shake); } cam.rotateZ(chase.roll); if (v > 14) { const q = min(1, (v - 14) / 30) * .011; cam.position.y += sin(T * 47) * q; cam.position.x += sin(T * 39) * q * .6; } cam.fov = (cam.aspect < 1 ? 74 : 56) + min(24, v * .62) + chase.kick;
}

/* ---------- route ---------- */
const route = { path: null, auto: false, to: null, mesh: null };
const footOK = w => !NOWALK.has(w.c);
function mainNet() { const seen = new Map(); let best = 0, id = 0, size = []; for (const s of nodes.keys()) { if (seen.has(s)) continue; let n = 0; const st = [s]; seen.set(s, id); while (st.length) { const v = st.pop(); n++; for (const e of nodes.get(v).e) if (footOK(e)) { const w = e.a === v ? e.b : e.a; if (!seen.has(w)) { seen.set(w, id); st.push(w); } } } size.push(n); if (n > size[best]) best = id; id++; } for (const w of ways) { w.net = seen.get(w.a) === best && footOK(w); w.drive = (CAR.has(w.c) || w.c === 'service' || NOWALK.has(w.c)) && onMap(w.p[0], w.p[1], 32) && onMap(w.p.at(-2), w.p.at(-1), 32); }
  // keep only streets a car can both reach and leave (one-way systems)
  const reach = back => { const st = [nodes.get(ways.find(w => w.n === 'Felix Street').a)], ok = new Set(st); while (st.length) for (const e of st.pop().e) if (e.drive) for (const [p, q] of [[e.a, e.b], [e.b, e.a]]) { if (e.o && (back ? p !== e.b : p !== e.a)) continue; const u = nodes.get(p), v = nodes.get(q); if (ok.has(u) && !ok.has(v)) { ok.add(v); st.push(v); } } return ok; }, A = reach(false), B = reach(true); for (const w of ways) w.cnet = w.drive && [w.a, w.b].every(n => A.has(nodes.get(n)) && B.has(nodes.get(n))); }
function plan(ax, az, bx, bz, car = false, free = false) {      // free: against the one-way signs too, for the police
  const one = car && !free;
  const ok = w => car ? w.cnet : w.net, A = nearest(ax, az, 160, ok), B = nearest(bx, bz, 300, w => ok(w) && (!car || w.c !== 'service' || w.len > 30)); if (!A || !B) return null;
  const pos = h => { let s = 0; for (let i = 0; i < h.i; i += 2) s += hypot(h.w.p[i + 2] - h.w.p[i], h.w.p[i + 3] - h.w.p[i + 1]); return s + hypot(h.x - h.w.p[h.i], h.z - h.w.p[h.i + 1]); }, sa = pos(A), sb = pos(B);
  const cut = (w, s0, s1) => { const o = [], n = max(1, Math.ceil(abs(s1 - s0) / 4)); for (let i = 0; i <= n; i++) { const p = along(w, s0 + (s1 - s0) * i / n); o.push({ x: p.x, z: p.z, y: p.y, w }); } return o; };
  if (A.w === B.w && !(one && A.w.o && sa > sb)) return cut(A.w, sa, sb);
  const cost = w => car ? ({ motorway: .55, trunk: .6, primary: .85, secondary: .9, service: 2.2 }[w.c] || 1) : (CAR.has(w.c) || w.c === 'service' ? 1.35 : w.c === 'steps' ? 1.2 : 1), dist = new Map([[A.w.b, (A.w.len - sa) * cost(A.w)], ...(one && A.w.o ? [] : [[A.w.a, sa * cost(A.w)]])]), from = new Map(), heap = [], end = new Map([[B.w.a, sb * cost(B.w)], ...(one && B.w.o ? [] : [[B.w.b, (B.w.len - sb) * cost(B.w)]])]);
  const push = (k, v) => { heap.push([k, v]); let i = heap.length - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const j = (i - 1) >> 1;[heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const j of [2 * i + 1, 2 * i + 2]) if (j < heap.length && heap[j][0] < heap[m][0]) m = j; if (m === i) break;[heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return r; };
  for (const [v, d] of dist) push(d, v); let best = 1e9, last = null;
  while (heap.length) { const [d, v] = pop(); if (d > dist.get(v)) continue; if (d >= best) break; if (end.has(v) && d + end.get(v) < best) { best = d + end.get(v); last = v; } for (const e of nodes.get(v).e) if (ok(e) && !(one && e.o && e.a !== v)) { const w = e.a === v ? e.b : e.a, c = d + e.len * cost(e); if (c < (dist.get(w) ?? 1e9)) { dist.set(w, c); from.set(w, [v, e]); push(c, w); } } }
  if (last === null) return null; let out = cut(B.w, last === B.w.a ? 0 : B.w.len, sb), v = last;
  while (from.has(v)) { const [u, e] = from.get(v); out = [...(e.a === u ? cut(e, 0, e.len) : cut(e, e.len, 0)), ...out]; v = u; }
  return [...cut(A.w, sa, v === A.w.a ? 0 : A.w.len), ...out].filter((p, i, a) => !i || hypot(p.x - a[i - 1].x, p.z - a[i - 1].z) > .05);
}
const arrow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -40, uniforms: U, vertexShader: 'attribute vec2 uvs;varying vec2 v;void main(){v=uvs;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 v;void main(){float a=fract(v.x/3.2-uTime*.7-abs(v.y)*.28),e=smoothstep(1.,.86,abs(v.y));float k=smoothstep(.32,.36,a)*smoothstep(.66,.62,a);gl_FragColor=vec4(mix(vec3(.91,.26,.18),vec3(1.,.95,.9),k),e*.94);\n#include <colorspace_fragment>\n}' });
function go(to) {
  const p = plan(me.x, me.z, to.x, to.z, !!me.car); stopRoute(); if (!p || p.length < 2) { tip(me.car ? 'Pas de route en voiture jusque-là' : 'Pas de chemin à pied jusque-là'); return; }
  let s = 0; p.forEach((q, i) => { if (i) s += hypot(q.x - p[i - 1].x, q.z - p[i - 1].z); q.s = s; }); Object.assign(route, { path: p, to, len: s, at: 0 });
  const names = p.map(q => q.w.n || null), turns = [], dir = (a, b) => atan2(b.z - a.z, b.x - a.x), at = s => p[max(0, p.findIndex(q => q.s >= s))] || p.at(-1);
  for (let i = 1; i < p.length - 1; i++) { const q = p[i]; if (q.s < 7 || s - q.s < 7) continue; const d = dir(q, at(q.s + 9)) - dir(at(q.s - 9), q), a = atan2(sin(d), cos(d)); if (abs(a) > .7) { const l = turns.at(-1); if (l && q.s - l.s < 14) { if (abs(a) > abs(l.a)) Object.assign(l, { s: q.s, a }); } else turns.push({ s: q.s, a }); } }
  for (const t of turns) { const i = p.findIndex(q => q.s >= t.s + 1), q = at(t.s + 12); let n = null; for (let j = i; j >= 0 && j < p.length && p[j].s < t.s + 25; j++) if (names[j]) { n = names[j]; break; } t.n = n || nearest(q.x, q.z, 14, w => w.n && CAR.has(w.c) && abs(sin(dir(at(t.s + 3), at(t.s + 16)) - atan2(w.p.at(-1) - w.p[1], w.p.at(-2) - w.p[0]))) < .5)?.w.n; } route.turns = turns;
  const P = [], uv = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], pr = p[max(0, i - 1)], nx = p[min(p.length - 1, i + 2)], off = (u, v) => { const l = hypot(v.x - u.x, v.z - u.z) || 1; return [(v.z - u.z) / l, -(v.x - u.x) / l]; }, A = off(pr, b), B = off(a, nx), c = (q, n, k) => [q.x + n[0] * k * R0, q.y + .16, q.z + n[1] * k * R0], R0 = me.car ? .8 : .55; for (const [q, n, k] of [[a, A, 1], [b, B, 1], [b, B, -1], [a, A, 1], [b, B, -1], [a, A, -1]]) { P.push(...c(q, n, k)); uv.push(q.s, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uvs', new THREE.Float32BufferAttribute(uv, 2)); route.mesh = new THREE.Mesh(g, arrow); route.mesh.renderOrder = 3; route.mesh.frustumCulled = false; scene.add(route.mesh);
  const e = p.at(-1); beacon.position.set(e.x, e.y, e.z); beacon.visible = true; $('route').hidden = false; $('uber').hidden = s < 150; $('uber').textContent = `Uber ${fare()} $`; $('tip').classList.add('off');
  if (!view.sky && !me.car) me.yaw = atan2(-(at(8).x - me.x), -(at(8).z - me.z)); hud();
}
/* A paid ride for when the way is long: 6 $ and up, never more than 30, and you are there. A car left behind stays where it was. */
const fare = () => clamp(round(6 + route.len / 90), 6, 30); let riding = false;
async function uber() {
  if (riding || !route.path || route.roam || view.sky || me.fare) return; if (window.city.vie && !window.city.vie.phone()) return tip(window.city.lignes?.why() ?? 'Pas de ligne', 6000); const { to } = route, end = route.path.at(-1), price = fare(), money = window.city.money, foot = !me.car; riding = true; setAuto(false); const box = document.createElement('div'); box.id = 'ride';
  try {
    if (!await money.pay(price, 'Uber')) return; box.innerHTML = '<p>Uber</p><strong></strong><i><b></b></i>'; box.querySelector('strong').textContent = to.n || 'Destination'; document.body.append(box); snd.play('door', .7); await new Promise(r => setTimeout(r, 900)); if (me.car) leaveCar(true); window.city.fleet?.ride(false); stopRoute();
    let at = to.lieu ? { x: to.x, z: to.z } : foot ? end : nearest(to.x, to.z, 160, w => w.net && !CAR.has(w.c)) ?? end; if (solidAt(at.x, at.z)) at = end; me.x = at.x; me.z = at.z; me.vx = me.vz = me.vy = me.jy = me.sp = 0; me.y = me.ty = at === end && end.y > groundY(end.x, end.z) + 1 ? end.y : groundY(at.x, at.z) + (nearestRoad(at.x, at.z) ? .02 : PAVE); glide(); window.city.shown?.();
    const h = hypot(to.x - at.x, to.z - at.z) > 1 ? atan2(to.x - at.x, to.z - at.z) : null; if (h !== null) { me.yaw = me.face = h + PI; } me.pitch = -.08; await new Promise(r => setTimeout(r, 1300)); snd.play('door', .7); tip(`Te voilà : ${to.n || 'arrivé'}`, 3000);
  } finally { box.classList.add('off'); setTimeout(() => box.remove(), 450); riding = false; }
}
function stopRoute() { if (route.mesh) { scene.remove(route.mesh); route.mesh.geometry.dispose(); } route.mesh = route.path = null; beacon.visible = false; $('route').hidden = true; setAuto(false); route.cut = null; }
let camBefore = null;
function setAuto(v) { if (v && !route.auto && me.car && me.cam !== 'cine') { camBefore = me.cam; setCam('cine', true); } if (!v && route.auto && camBefore) { if (me.cam === 'cine') setCam(camBefore, true); camBefore = null; } if (v) { route.cut = null; } else if (route.auto) route.cut = { roam: route.roam }; route.auto = v; if (!v) route.roam = false; document.body.classList.toggle('auto', v); for (const b of ['auto', 'roam']) $(b).setAttribute('aria-pressed', v); }
// no destination: pick somewhere pleasant to go, ahead if possible, and carry on from there
function wander() {
  const h = me.car ? drive.h : (me.face ?? me.yaw) + PI, far = me.car ? [220, 800] : [70, 320], L = places.filter(p => p.shop && p.n !== route.lastTo).map(p => ({ p, d: hypot(p.x - me.x, p.z - me.z), a: cos(atan2(p.x - me.x, p.z - me.z) - h) })).filter(q => q.d > far[0] && q.d < far[1]).map(q => ({ ...q, k: q.a + Math.random() * .8 })).sort((a, b) => b.k - a.k).slice(0, 14); let best = null, score = -9;
  for (const { p } of L) { const r = plan(me.x, me.z, p.x, p.z, !!me.car); if (!r || r.length < 3) continue; let q = r[0]; for (const c of r) { q = c; if (hypot(c.x - me.x, c.z - me.z) > 8) break; } const c = cos(atan2(q.x - me.x, q.z - me.z) - h); if (c > score) { score = c; best = p; } if (c > .8) break; }
  if (!best) { tip('Pas de balade possible depuis ici, avance un peu'); return; } go(best); if (!route.path) return; route.lastTo = best.n; route.at = progress()[0]; setAuto(true); route.roam = true;
}
const rush = () => route.auto && route.fast ? 3 : 1; function setFast(v) { route.fast = v; $('fast').setAttribute('aria-pressed', v); $('fast').textContent = v ? '×3' : '×1'; if (v) tip('Trajet en vitesse ×3', 1400); }
function toggleAuto() { if (route.auto) { const roam = route.roam; setAuto(false); if (roam) stopRoute(); } else if (route.path) { const roam = !!route.cut?.roam; route.at = progress()[0]; setAuto(true); route.roam = roam; if (me.car) tip(`Pilote auto vers ${route.to.n}. Touche une pédale ou le volant pour reprendre la main.`, 4000); } else { wander(); if (route.auto) tip(me.car ? 'Pilote auto. Touche une pédale ou le volant pour reprendre la main.' : 'Marche auto. Pousse le rond pour reprendre la main.', 3500); } }
function progress() { const p = route.path; let b = 1e9, s = 0; for (let i = 0; i + 1 < p.length; i++) { const h = project(me.x, me.z, [p[i].x, p[i].z, p[i + 1].x, p[i + 1].z]); if (h.d < b - .01) { b = h.d; s = p[i].s + h.t * (p[i + 1].s - p[i].s); } } return [s, b]; }
const onPath = s => { const p = route.path, i = clamp(p.findIndex(q => q.s >= s), 1, p.length - 1), a = p[i], b = p[i - 1], t = clamp((s - b.s) / (a.s - b.s || 1), 0, 1); return { x: b.x + (a.x - b.x) * t, y: b.y + (a.y - b.y) * t, z: b.z + (a.z - b.z) * t }; };
// walk on the footpath beside a street, not in the middle of it; keep to the line where there is no room
const sideOf = s => { const q = onPath(s), e = onPath(min(route.len, s + 1.5)), b = onPath(max(0, s - 1.5)), l = hypot(e.x - b.x, e.z - b.z), w = view.sky || !l || route.len - s < 5 ? null : nearest(q.x, q.z, 5, w => CAR.has(w.c)); if (!w || w.w.t === 'd' || q.y - groundY(q.x, q.z) > .9) return q; for (const m of [1, -1]) { const o = w.w.w / 2 + 1.5, x = q.x + (e.z - b.z) / l * o * m, z = q.z - (e.x - b.x) / l * o * m; if (!solidAt(x, z) && !wet(x, z) && ray(q.x, q.z, x, z) === 1) return { x, y: groundY(x, z) + PAVE, z }; } return q; };
function follow(dt) {
  route.at = min(route.len, route.at + dt * (view.sky ? 9 : me.run ? 6.6 : 1.9 + 1.2 * !route.roam)); const q = sideOf(route.at), n = sideOf(min(route.len, route.at + 3)), k = min(1, dt * 2.6); me.x += (q.x - me.x) * k; me.z += (q.z - me.z) * k; me.ty = q.y; me.go = true;
  const a = atan2(-(n.x - me.x), -(n.z - me.z)); if (route.len - route.at > 3) { const b = atan2(sin(a - (me.face ?? a)), cos(a - (me.face ?? a))); me.face = (me.face ?? a) + b * min(1, dt * 6); if (!drag.on) me.yaw += atan2(sin(a - me.yaw), cos(a - me.yaw)) * min(1, dt * 2.2); }
}
function hud() {
  const n = nearest(me.x, me.z, me.car ? 14 : 30, w => w.n && (CAR.has(w.c) || w.c === 'pedestrian' || w.t === 'd')) || nearest(me.x, me.z, 60, w => w.n), t = me.car && helper.name ? `Tu prends ${helper.name}` : n?.w.n || 'Brisbane'; if ($('where').textContent !== t) $('where').textContent = t; const q = suburb(me.x, me.z); if ($('where').dataset.q !== q) $('where').dataset.q = q;
  if (!route.path) return; const [s, d] = progress(); if (!route.auto) route.at = s; const left = route.len - s;
  if (left < (me.car ? 16 : 6) && d < 14) { const to = route.to, g = to.n, auto = route.auto; if (route.roam) return wander(); stopRoute(); if (window.city?.arrived?.(to, auto)) return; tip(me.car ? `Tu es arrivé : ${g}. Tu peux descendre.` : `Tu es arrivé : ${g}`); return; }
  if (d > (me.car ? 24 : 30) && !route.auto && T - (route.re || 0) > 2) { const cut = route.cut; route.re = T; go(route.to); if (route.path) route.cut = cut; return; }
  const N = route.turns.find(t => t.s > s + 1), m = v => v < 20 ? `${round(v)} m` : `${round(v / 10) * 10} m`; $('turn').textContent = N ? `${abs(N.a) > 2.6 ? 'Demi-tour' : N.a > 0 ? 'À droite' : 'À gauche'} dans ${m(N.s - s)}${N.n ? `, ${N.n}` : ''}` : `Tout droit, encore ${m(left)}`; $('eta').textContent = `${m(left)}, ${max(1, round(left / (me.car ? 420 : 80)))} min, ${route.to.n}`;
}

/* ---------- labels ---------- */
const FR = { restaurant: 'Restaurant', casual_eatery: 'Restaurant', fast_food_restaurant: 'Fast-food', cafe: 'Café', coffee_shop: 'Café', bar: 'Bar', pub: 'Pub', hotel: 'Hôtel', accommodation: 'Hébergement', bakery: 'Boulangerie', supermarket: 'Supermarché', grocery_store: 'Épicerie', convenience_store: 'Supérette', pharmacy: 'Pharmacie', bank_or_credit_union: 'Banque', gym: 'Salle de sport', library: 'Bibliothèque', museum: 'Musée', art_gallery: 'Galerie', theatre: 'Théâtre', performing_arts_venue: 'Salle de spectacle', park: 'Parc', garden: 'Jardin', train_station: 'Gare', bus_station: 'Gare routière', ferry_terminal: 'Embarcadère', place_of_worship: 'Lieu de culte', clothing_store: 'Vêtements', shopping_mall: 'Centre commercial', food_court: 'Food court', bookstore: 'Librairie', historic_site: 'Site historique', attraction: 'À voir', dessert_shop: 'Desserts', bottle_shop: 'Cave et bières', barber: 'Barbier', building: 'Immeuble', street: 'Rue' };
const EAT = /convenience|bottle|restaurant|cafe|coffee|bar|pub|eatery|bakery|hotel|food|dessert/, pool = [];
const ray = (ax, az, bx, bz) => { let best = 1; const n = Math.ceil(hypot(bx - ax, bz - az) / 6), seen = new Set(); for (let i = 0; i <= n; i++) for (const w of walls.at(ax + (bx - ax) * i / n, az + (bz - az) * i / n, 4)) { if (seen.has(w)) continue; seen.add(w); const [cx, cz, dx, dz] = w.s, rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, q = rx * sz - rz * sx; if (!q) continue; const t = ((cx - ax) * sz - (cz - az) * sx) / q, u = ((cx - ax) * rz - (cz - az) * rx) / q; if (t > 0 && t < best && u >= 0 && u <= 1) best = t; } return best; };
function buildPlaces() {
  const known = ['EzyMart', 'BWS', 'LR Sushi-Brisbane CBD', 'LR Sushi', 'Bogarts on Felix'], S = buildSigns({ scene, walls, solidAt, nearest, nodes, ways, deckAt, wet, known, home: front.at(20, 2), carMat: cars.m.material }, PL); signs = S;
  for (const [k, v] of Object.entries(PL.kinds)) FR[k] = v.label; places.push(...S.list);
  for (let i = 0; i < 26; i++) { const b = document.createElement('button'); b.hidden = true; b.onclick = () => b.it && !b.it.street && go(b.it); $('labels').append(b); pool.push(b); }
}
const P3 = new V3();
let slots = [];
function chooseLabels() {
  const W = innerWidth, H = innerHeight, c = [], sky = view.k > .5; const test = (o, y, d) => { y += o.top === undefined ? groundY(o.x, o.z) : 0; P3.set(o.x, y, o.z).project(cam); if (P3.z < 1 && abs(P3.x) < .96 && abs(P3.y) < .9) c.push({ o, y, d, sx: (P3.x + 1) / 2 * W, sy: (1 - P3.y) / 2 * H }); };
  for (const p of places) { const d = hypot(p.x - me.x, p.z - me.z); if (p.shop) { if (sky ? (view.dist < 170 || p.r < 2) && d < view.dist * (p.r < 2 ? 1.4 : .9) : !(p.sign && p.r > 1) && d < (me.car ? p.r < 2 ? 260 : p.b ? 130 : p.r < 3 ? 80 : 0 : p.r < 2 ? 90 : 40) && d > 3 && (!p.inn || d < 25) && ray(me.x, me.z, p.x, p.z) > .96) test(p, sky ? 6 : 4.6, d); } else if (p.big && (sky ? d < view.dist * 3 : false)) test(p, min(p.top, U.uBase.value + 8 + max(0, d - p.r) * U.uCut.value.z) + 4, 40 + d); }
  if (!sky) for (const s of streets) { const d = hypot(s.x - me.x, s.z - me.z); if (d > 12 && d < 140 && s.n !== $('where').textContent && ray(me.x, me.z, s.x, s.z) > .96) test(s, 5.5, d); }      // the streets around, as one walks or watches
  if (sky) for (const s of streets) { const d = hypot(s.x - me.x, s.z - me.z); if (d < view.dist * 1.8 && !ray3(s)) test(s, 1, d * .7); }
  c.sort((a, b) => a.d - b.d); const out = [], bx = []; for (const q of c) { const w = q.o.n.length * 8 + 26, r = [q.sx - w / 2, q.sy - 17, q.sx + w / 2, q.sy + 17]; if (r[0] < 4 || r[2] > W - 4 || r[1] < 104 || r[3] > H - (phone ? 175 : 50) || out.some(o => o.o.n === q.o.n) || bx.some(b => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1])) continue; bx.push(r); out.push(q); if (out.length >= (sky ? 22 : 7)) break; }
  slots = out; pool.forEach((b, i) => { const q = out[i]; b.hidden = !q; if (q && b.it !== q.o) { b.it = q.o; b.textContent = q.o.n; b.className = q.o.street ? 'street' : q.o.big ? 'big' : ''; } });
}
const ray3 = s => solidAt(s.x, s.z);
function moveLabels() { slots.forEach((q, i) => { P3.set(q.o.x, q.y, q.o.z).project(cam); const b = pool[i]; b.style.transform = `translate(${((P3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - P3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; b.style.visibility = P3.z < 1 ? '' : 'hidden'; }); }

/* ---------- interface ---------- */
// the new message is always on top; the one it replaces stays just below until its own time is over. Everything worth reading again is kept for the phone
let tipT, oldT; const journal = []; function tip(t, ms = 6000) {
  const e = $('tip'), b = $('tip2'), now = performance.now(), left = (tip.end || 0) - now; if (e.textContent && e.textContent !== t && left > 400 && !e.classList.contains('off')) { b.textContent = e.textContent; b.classList.remove('off'); clearTimeout(oldT); oldT = setTimeout(() => b.classList.add('off'), max(1800, left)); } else if (b.textContent === t) b.classList.add('off');
  e.textContent = t; e.classList.remove('off'); tip.end = now + ms; clearTimeout(tipT); tipT = setTimeout(() => e.classList.add('off'), ms); if (t && ms >= 2500 && journal[0]?.t !== t) { journal.unshift({ t, at: Date.now() }); journal.length = min(journal.length, 40); }
}
const plainText = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// street numbers: "26 felix", "26 Felix St, Brisbane", "Unit 4/26 Felix Street", "204 adelaide" (inside 200-208)
const ADR = [], SHORT = { st: 'street', str: 'street', rd: 'road', ln: 'lane', la: 'lane', av: 'avenue', ave: 'avenue', tce: 'terrace', ter: 'terrace', pde: 'parade', pl: 'place', sq: 'square', dr: 'drive', cres: 'crescent', cr: 'crescent', hwy: 'highway', bvd: 'boulevard', blvd: 'boulevard', ct: 'court', cct: 'circuit', qy: 'quay' };
fetch('addresses.json').then(r => r.json()).then(A => { for (const s of A.streets) { const words = plainText(s.n).split(/[^a-z0-9]+/), sub = A.suburbs[s.s]; for (let i = 0; i < s.a.length; i += 3) { const [lo, hi] = s.a[i].split('-').map(v => parseInt(v)); ADR.push({ n: `${s.a[i]} ${s.n}`, no: s.a[i].toLowerCase(), lo, hi: hi || lo, words, sub, c: 'address', x: s.a[i + 1], z: s.a[i + 2] }); } } }).catch(() => { });
// the number at the end, "felix 26". Written without a look-behind: iOS before 16.4 refuses the whole file for one
const endNumber = t => { const m = t.match(/\s((\d+[a-z]?)(?:-\d+[a-z]?)?)$/); return m && [m[1], m[2]]; };
function findAddress(text) {
  let t = plainText(text).replace(/\b(unit|apt|apartment|appartement|level|shop|lot)\s*\w+\s*[,/]?\s*(?=\d)/g, '').replace(/\b\w+\s*\/\s*(?=\d)/g, '').replace(/\b(brisbane( city)?|qld|queensland|australi[ae]|4\d{3})\b|,/g, ' ').replace(/\brue\b/g, ' ').replace(/(\d)\s*-\s*(\d)/g, '$1-$2').trim();
  const no = t.match(/^(\d+[a-z]?)(?:-\d+[a-z]?)?(?=\s|$)/) || endNumber(t), w = (no ? t.replace(no[0], ' ') : t).split(/[^a-z0-9]+/).filter(Boolean); if (!w.length) return [];
  const has = a => { const u = plainText(a.sub).split(' '); return a.words.some(k => k.startsWith(w[0])) && w.every(q => a.words.some(k => k.startsWith(q) || k === SHORT[q]) || u.some(k => k.startsWith(q))); }, all = ADR.filter(has), exact = all.filter(a => a.words[0] === w[0]), L = exact.length ? exact : all, near = a => hypot(a.x - me.x, a.z - me.z); if (!no) return L.sort((a, b) => near(a) - near(b)).slice(0, 12);
  const v = parseInt(no[1]), rank = a => a.no === no[1] || a.no === no[0] ? 0 : v >= a.lo && v <= a.hi && (a.hi === a.lo || (v - a.lo) % 2 === 0) ? 1 : 2 + min(abs(a.lo - v), abs(a.hi - v)), R = L.map(a => ({ a, r: rank(a) })).sort((p, q) => p.r - q.r || near(p.a) - near(q.a)); const good = R.filter(p => p.r < 2);
  return good.length ? good.slice(0, 8).map(p => p.a) : R.slice(0, 3).map(p => ({ ...p.a, say: `Numéro le plus proche du ${no[1]}` }));
}
// the suburb around a point: what most of the nearest addresses say, looked up again only after a few steps
const hood = { x: 1e9, z: 0, n: '' }; function suburb(x, z) { if (!ADR.length || hypot(x - hood.x, z - hood.z) < 30) return hood.n; const L = []; for (const a of ADR) { const d = hypot(a.x - x, a.z - z); if (L.length < 7 || d < L[6][0]) { L.push([d, a.sub]); L.sort((p, q) => p[0] - q[0]); L.length = min(L.length, 7); } } const k = {}; for (const [, s] of L) k[s] = (k[s] || 0) + 1; Object.assign(hood, { x, z, n: Object.keys(k).sort((p, q) => k[q] - k[p])[0].replace(/ \(.*/, '') }); return hood.n; }
const by = p => { let b = null, m = 30; for (const a of ADR) { const d = hypot(a.x - p.x, a.z - p.z); if (d < m) { m = d; b = a; } } return b; };
function found(text) {
  const O = window.city?.online?.phone?.(), mine = O ? [...O.places.map(p => ({ n: p.name, x: p.x, z: p.z, lieu: p.id, c: 'lieu' })), ...O.hideouts.map(h => ({ n: h.name, x: h.x, z: h.z, c: 'lieu' }))] : [], q = plainText(text.trim()), all = [...mine, ...(beach ? [{ n: 'Streets Beach, piscine de South Bank', x: -664, z: 878, c: 'lieu' }] : []), ...places, ...new Map(streets.map(s => [s.n, { ...s, c: 'street' }])).values()].map(p => ({ p, d: hypot(p.x - me.x, p.z - me.z), t: plainText(p.n + ' ' + (FR[p.c] || '')) }));
  const L = all.filter(a => q ? q.split(/\s+/).every(w => a.t.includes(w)) : EAT.test(a.p.c)).sort((a, b) => (q ? (b.t.startsWith(q) - a.t.startsWith(q)) : 0) || a.d - b.d).slice(0, 40); if (q) { const A = findAddress(q).map(p => ({ p, d: hypot(p.x - me.x, p.z - me.z) })); if (/\d/.test(q)) L.unshift(...A); else L.splice(L.findIndex(a => a.p.c === 'street') + 1 || L.length, 0, ...A); }
  return L;
}
const about = p => { const o = p.c === 'street' || p.c === 'address' ? null : /^ezymart/i.test(p.n) && hypot(p.x, p.z) < 40 ? { n: '26 Felix Street' } : by(p); return p.c === 'address' ? p.say || p.sub : (FR[p.c] || 'Lieu') + (o ? `, vers le ${o.n}` : ''); };
function fillList() {
  const L = found($('q').value);
  $('list').replaceChildren(...(L.length ? L.map(({ p, d }) => { const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span'), n = document.createElement('b'), c = document.createElement('small'), e = document.createElement('em'); n.textContent = p.n; c.textContent = about(p); e.textContent = `${round(d / 10) * 10} m`; s.append(n, c); b.append(s, e); b.onclick = () => { $('sheet').close(); go(p); }; li.append(b); return li; }) : [Object.assign(document.createElement('li'), { textContent: 'Rien trouvé ici. Essaie un nom ou une adresse, par exemple 145 Eagle Street.', style: 'padding:14px' })]));
}
function setSky(v) { view.sky = v; $('mode').setAttribute('aria-pressed', v); $('mode').lastElementChild.textContent = v ? (me.car ? 'Au volant' : 'Dans la rue') : 'Vue du ciel'; if (!v) me.pitch = me.cam === 'yeux' ? .03 : -.08; if (v) tip(phone ? 'Glisse pour tourner, pince pour zoomer, touche un endroit pour y aller' : 'Glisse pour tourner, molette pour zoomer, clique un endroit pour y aller'); }
// player settings, kept on the device
const set = { sens: 1, dist: 1, suivi: false, gazauto: false, btn: false, vol: 1, fps: false, cadence: 60, graph: 1, heure: 1, taille: 1, voile: 1, gaucher: false, courir: false, noms: 1, visee: 1, souris: true, etapes: true }, steerBtn = { v: 0 }; try { Object.assign(set, JSON.parse(localStorage.getItem('reglages') || '{}')); } catch { }
function applySet() { if ($('heure')) $('heure').hidden = !set.heure; document.body.classList.toggle('btnsteer', set.btn); $('fps').hidden = !set.fps; dispatchEvent(new Event('reglages')); snd.volume(me.mute ? 0 : set.vol); try { localStorage.setItem('reglages', JSON.stringify(set)); } catch { } }
function wireSettings() {
  $('tester').onclick = () => { $('tester').closest('dialog').close(); import('./essai.js').then(m => m.open(window.city)); };
  const box = $('settings'); $('opts').onclick = () => { box.showModal(); document.body.classList.remove('menu'); }; $('shut').onclick = () => box.close(); box.onclick = e => { if (e.target === box) box.close(); };
  for (const e of box.querySelectorAll('[data-set]')) { const k = e.dataset.set; if (k === 'heure') e.addEventListener('input', () => { set.heure = +e.value; $('heure').hidden = !set.heure; if (set.heure) pass(0, Date.now()); }); if (e.type === 'checkbox') { e.checked = set[k]; e.onchange = () => { set[k] = e.checked; applySet(); }; } else { e.value = set[k]; e.oninput = () => { set[k] = +e.value; applySet(); if (k === 'vol') snd.play('kick', .5); }; } }
  for (const [id, v] of [['left', -1], ['right', 1]]) { const b = $(id); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); steerBtn.on = v; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = () => { if (steerBtn.on === v) steerBtn.on = 0; b.classList.remove('on'); }; } applySet();
}
// what the ears get: the engine, tyres, the nearest car, water, trees, crossings
function hear(dt) {
  steerBtn.v += ((steerBtn.on || 0) - steerBtn.v) * min(1, dt * 7); if (tick % 6 === 0) { let m = 60, o = null; for (const c of cars.a) if (c.x != null) { const d = hypot(c.x - me.x, c.z - me.z); if (d < m && c.stun <= 0 | !c.stun) { m = d; o = c; } } hear.near = o ? exp(-m / 9) : 0; const a = o ? atan2(o.x - me.x, o.z - me.z) - me.yaw : 0; hear.pan = o ? clamp(-sin(a) * -1, -1, 1) * -.8 : 0; let w = 0; for (const d of [12, 30]) for (let k = 0; k < 6; k++) if (wet(me.x + cos(k) * d, me.z + sin(k) * d)) w = max(w, d < 20 ? 1 : .45); hear.water = w; const c = nearest(me.x, me.z, 22, q => q.x === 2); hear.cross = c && !me.car ? 1 - c.d / 22 : 0; hear.green = nearest(me.x, me.z, 25, q => q.c === 'path' || q.c === 'pedestrian') ? .8 : .2; }
  const v = me.car ? hypot(drive.vx, drive.vz) : 0; let rpm = 900, shift = false; const I = drive.input; if (me.car) { const held = I.hand && I.gas > .3 && abs(drive.v) < 1.5; hear.rev = max(900, (hear.rev || 900) + (held ? 9500 : -9000) * dt); hear.rev = min(hear.rev, drive.car.S.red + 20); rpm = max(drive.rpm(), hear.rev); if (drive.gear !== hear.gear) { if (hear.gear !== undefined && drive.v > 3) hear.sh = .11; hear.gear = drive.gear; } hear.sh = max(0, (hear.sh || 0) - dt); shift = hear.sh > 0; } hear.rpm = rpm;
  snd.frame(dt, { rpm, shift, kind: me.car, red: me.car ? drive.car.S.red : 7000, gas: me.car ? max(I.gas, route.auto ? .25 : 0) : 0, on: !!me.car && !drive.car.S.mute, v, skid: !me.car ? 0 : drive.car.S.moto ? v > 4 ? max(0, abs(drive.lat || 0) - .9) + (drive.input.hand ? 2 : 0) : 0 : route.auto ? 0 : (4.2 * max(drive.slipF, drive.slipR, max(drive.spinF, drive.spinR) * .8) + (drive.input.hand && v > 4 ? 2 : 0)) * (drive.wet ? .4 : 1), city: (me.car ? .5 : 1) * (LOOK[look].night === 1 ? .6 : 1) * (view.sky ? .5 : 1), near: hear.near || 0, pan: hear.pan || 0, water: hear.water || 0, night: look === 'nuit', rain: sky?.rain || 0, green: hear.green || 0, cross: hear.cross || 0 });
}
const drag = { end: -9, on: false, p: new Map(), moved: 0 };
function wire() {
  wireSettings();
  $('find').onclick = () => { $('q').value = ''; fillList(); $('sheet').showModal(); if (!phone) $('q').focus(); }; $('close').onclick = () => $('sheet').close(); $('q').oninput = fillList;
  $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); }; document.querySelector('form').onsubmit = e => { e.preventDefault(); $('list').querySelector('button')?.click(); };
  $('drive').onclick = () => { if (!me.car) { const k = nearCar(); return k ? enterCar(k) : $('garage').showModal(); } if (abs(drive.v) > 2) { if (route.auto) setAuto(false); chase.stop = true; } else leaveCar(); }; $('garage').onclick = e => { if (e.target === $('garage')) $('garage').close(); }; $('nocar').onclick = () => $('garage').close(); document.querySelectorAll('[data-car]').forEach(b => b.onclick = () => { $('garage').close(); enterCar(b.dataset.car); });
  $('cam').onclick = () => setCam({ dos: 'yeux', yeux: 'cine', cine: 'dos' }[me.cam]); $('run').onclick = () => { me.run = !me.run; $('run').setAttribute('aria-pressed', me.run); };
  $('snd').onclick = () => { me.mute = !me.mute; snd.volume(me.mute ? 0 : set.vol); $('snd').lastElementChild.textContent = me.mute ? 'Remettre le son' : 'Couper le son'; };
  // one thumb can slide from one pedal to the next without lifting
  { const box = $('pedals'), held = new Map(), ids = { gas: 'gas', brake: 'brake', hand: 'hand' }, sync = () => { for (const k in ids) { pedal[k] = [...held.values()].includes(k) ? 1 : 0; $(k).classList.toggle('on', !!pedal[k]); } }, at = e => { let b = null, m = 34; for (const k in ids) { const q = $(k).getBoundingClientRect(), d = hypot(max(q.left - e.clientX, 0, e.clientX - q.right), max(q.top - e.clientY, 0, e.clientY - q.bottom)); if (d < m) { m = d; b = k; } } return b; };
    box.onpointerdown = e => { e.preventDefault(); box.setPointerCapture(e.pointerId); held.set(e.pointerId, at(e)); sync(); }; box.onpointermove = e => { if (held.has(e.pointerId)) { held.set(e.pointerId, at(e) || held.get(e.pointerId)); sync(); } }; box.onpointerup = box.onpointercancel = box.onlostpointercapture = e => { held.delete(e.pointerId); sync(); }; }
  $('mode').onclick = () => setSky(!view.sky); $('sky').onclick = () => setLook({ jour: 'soir', soir: 'nuit', nuit: 'pluie', pluie: 'jour', orage: 'jour' }[look]); $('stop').onclick = () => stopRoute(); $('auto').onclick = $('roam').onclick = toggleAuto; $('uber').onclick = uber; $('fast').onclick = () => setFast(!route.fast);
  addEventListener('keydown', e => { if (document.querySelector('dialog[open]') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (!e.repeat && e.code === 'KeyC') $('cam').click(); if (!e.repeat && e.code === 'KeyF') toggleAuto(); if (!e.repeat && e.code === 'KeyX' && route.auto) setFast(!route.fast); if (!e.repeat && e.code === 'Space' && !play.ring) jump(); if (!e.repeat && e.code === 'KeyR' && play.mode === 'gun') play.refill(); else if (!e.repeat && (e.code === 'KeyR' && play.mode || play.ring && e.code === 'Space')) play.down(); if (!e.repeat && e.code === 'KeyB') $('ball').click(); if (!e.repeat && e.code === 'KeyG') $('gun').click(); if (!e.repeat && e.code === 'KeyV' && play.mode === 'ball') $('round').click();  keys[e.code] = true; if (/^Arrow|Space/.test(e.code) && e.target.tagName !== 'BUTTON') e.preventDefault(); }); addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyR') play.up(); }); addEventListener('blur', () => { free(); for (const k in keys) keys[k] = false; });
  // the stick comes to the thumb: touch anywhere low on the left
  const st = $('stick'), knob = st.firstElementChild, grab = { id: null, x: 0, y: 0 }, REACH = 58;
  const steer = e => { let x = e.clientX - grab.x, y = e.clientY - grab.y; if (me.car) y = 0; let l = hypot(x, y); if (!me.car && !set.courir) { me.run = l > REACH * (me.run ? 1.02 : 1.3); st.classList.toggle('sprint', me.run); const k = REACH * 1.55; if (l > k) { grab.x += x * (1 - k / l); grab.y += y * (1 - k / l); x *= k / l; y *= k / l; l = k; } if (l > REACH) { x *= REACH / l; y *= REACH / l; } } else if (l > REACH) { grab.x += x * (1 - REACH / l); if (!me.car) grab.y += y * (1 - REACH / l); x *= REACH / l; y *= REACH / l; } st.style.transform = `translate(${grab.x - grab.hx}px,${grab.y - grab.hy}px)`; knob.style.transform = `translate(${x}px,${y}px)`; const dead = v => abs(v) < .07 ? 0 : v; stick.x = dead(x / REACH); stick.y = dead(y / REACH); };
  const free = () => { grab.id = null; stick.x = stick.y = 0; if (!set.courir) me.run = false; st.classList.remove('sprint'); st.style.transform = knob.style.transform = ''; st.classList.remove('on'); };
  canvas.onpointerdown = e => {
    if (window.city?.ath?.mouse(e)) return;
    if (e.pointerType !== 'mouse' && !view.sky && grab.id === null && (set.gaucher ? innerWidth - e.clientX : e.clientX) < innerWidth * .46 && e.clientY > innerHeight * .34) { const q = st.getBoundingClientRect(); grab.id = e.pointerId; grab.hx = q.left + q.width / 2; grab.hy = q.top + q.height / 2; const near = hypot(e.clientX - grab.hx, e.clientY - grab.hy) < 50; grab.x = near ? grab.hx : e.clientX; grab.y = near ? grab.hy : e.clientY; canvas.setPointerCapture(e.pointerId); st.classList.add('on'); steer(e); return; }
    canvas.setPointerCapture(e.pointerId); drag.p.set(e.pointerId, [e.clientX, e.clientY]); drag.on = true; if (drag.p.size === 1) drag.moved = 0; };
  canvas.onpointermove = e => {
    if (e.pointerId === grab.id) return steer(e);
    const o = drag.p.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1];
    if (drag.p.size === 2) { const q = [...drag.p.entries()].find(([k]) => k !== e.pointerId)[1], a = hypot(o[0] - q[0], o[1] - q[1]), b = hypot(e.clientX - q[0], e.clientY - q[1]); if (view.sky && b > 5) view.dist = clamp(view.dist * a / b, 22, 700); drag.moved = 99; }
    else { drag.moved += abs(dx) + abs(dy); if (me.car && !view.sky) chase.look -= dx * .0062 * set.sens; else me.yaw += dx * (view.sky ? .0046 : -.0066 * set.sens * (play.mode === 'gun' ? .6 / zoom : 1)); if (view.sky) view.tilt = clamp(view.tilt + dy * .004, .35, 1.5); else me.pitch = clamp(me.pitch - dy * (play.mode === 'gun' ? .0028 / zoom : .0042) * set.sens, -1.2, 1.35); }
    drag.p.set(e.pointerId, [e.clientX, e.clientY]);
  };
  const up = e => { if (e.pointerId === grab.id) return free(); if (!drag.p.delete(e.pointerId)) return; drag.on = drag.p.size > 0; drag.end = T; if (e.type === 'pointerup' && e.pointerType === 'mouse' && play.mode === 'gun' && drag.moved < 5) { play.shoot(); return; } if (e.type === 'pointerup' && drag.moved < 8 && view.sky) { P3.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, .5).unproject(cam).sub(cam.position); const t = (me.y - cam.position.y) / P3.y; if (t > 0) { const x = cam.position.x + P3.x * t, z = cam.position.z + P3.z * t, w = nearest(x, z, 60, w => w.n); if (nearest(x, z, 200, w => w.net)) go({ x, z, n: w ? w.w.n : 'Point choisi' }); } } }; canvas.onpointerup = up; canvas.onpointercancel = up;
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (!view.sky) { if (e.deltaY > 0 && !me.car) { view.dist = 40; setSky(true); } } else view.dist = clamp(view.dist * Math.exp(e.deltaY * .0012), 22, 700); }, { passive: false });
  $('more').onclick = () => { const o = document.body.classList.toggle('menu'); $('more').setAttribute('aria-expanded', o); }; for (const id of ['mode', 'sky']) $(id).addEventListener('click', () => document.body.classList.remove('menu'));
  still(); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', size); size();
}
// sharpness follows the device: start crisp, ease off if frames get long
const sharp = new Pace(sharpest(innerWidth, innerHeight, min(devicePixelRatio || 1, phone ? 1.7 : 1.75)) * [1, .85, .7][prudent]);
function size() { renderer.setPixelRatio(sharp.ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
function pace(ms) { if (ms > 200) return; if (set.cadence === 30) sharp.known = true; if (set.fps && tick % 30 === 0) $('fps').textContent = `${round(1000 / max(1, ms))} images/s`; if (sharp.tick(ms, set.graph === 2)) size(); }

/* ---------- loop ---------- */
let T = 0, last = 0, tick = 0, even = .016; const hooks = [];      // hooks: online.js runs after each frame's update; city.room replaces the street with an indoor scene
// everything baked lives on the graphics card only: made at start-up, and again if the system took the card away (phone asleep, app in the background)
function bake() { bakeMaterials(renderer, small); if (!prudent && !/[?&]textures=0/.test(location.search)) { bakeFine(renderer, small); textures(true); } bakeHeights(renderer, scene, o => o === dome || o === avatar || o === beacon || o.material?.transparent || Object.values(garage).includes(o), small); bakePools(renderer, street.pools); bakeLawn(renderer, lawns, small); finish.reset(); }
canvas.addEventListener('webglcontextrestored', () => { if (!window.city) return; if (freed.any) return location.reload(); bake(); probe = new Probe(renderer, scene, small); U.uEnvOn.value = 0; if (set.heure) pass(0, Date.now()); else setLook(look); });
// refresh what glass and water mirror, one face per frame, when the player has moved on
function mirrorCity() { if (probe.face < 0 && hypot(me.x - probe.at.x, me.z - probe.at.z) > (me.car ? 45 : 22)) { probe.start(me.x, me.y + 14, me.z); if (!U.uEnvOn.value) probe.all(me.x, me.y + 14, me.z); } else if (tick % 2) probe.step(); }
function update(dt) { const n = rush(); DT = dt; pass(dt); for (let i = 0; i < n; i++) { T += dt; walk(dt); traffic(dt, T); if (i && tick % 4 === 0) hud(); } U.uTime.value = T; zone(me.x, me.z, small, plainly()); if (tick % 2 === 0) touch(); camera(T); play.update(dt); tyres.update(dt, me.car && !route.auto ? drive : null, me.car && drive.input.hand && drive.input.gas > .3 && abs(drive.v) < 1.5); hear(dt); tel?.update(tick); moveSun(); mirrorCity(); if (tick % 8 === 0) { thin(); street.update(cam, view.k > .1); glare.choose(cam.position); } glare.begin(); if (glare.on) { for (const o of cars.a) if (o.x != null) glare.car(o.x, o.y, o.z, PI / 2 - o.a, cam.position, o.brk > 0); if (me.car && !garage[me.car].S.moto) glare.car(drive.x, drive.y, drive.z, drive.h, cam.position, drive.input.brake > 0); } glare.end(); if (tick % 20 === 0) $('drive').lastElementChild.textContent = me.car ? 'Descendre' : nearCar() ? 'Monter' : 'Conduire'; if (U.uNight.value > .2 && me.car) { beamL.intensity = 160 * U.uNight.value; beamL.position.set(drive.x + sin(drive.h) * 2.4, drive.y + .8, drive.z + cos(drive.h) * 2.4); beamL.target.position.set(drive.x + sin(drive.h) * 14, drive.y - .3, drive.z + cos(drive.h) * 14); beamL.target.updateMatrixWorld(); } else beamL.intensity = 0; if (beacon.visible) beacon.children[0].position.y = 7 + sin(T * 2.4) * .5, beacon.scale.setScalar(max(1, view.dist * view.k / 70)); if (tick++ % 12 === 0) { chooseLabels(); hud(); } moveLabels(); for (const f of hooks) f(dt, T); }
const beat = new Beat();
function frame(t) { requestAnimationFrame(frame); if (window.city.essai || !beat.due(t, set.cadence)) return; const raw = min(.06, (t - last) / 1000 || 0), dt = even = abs(raw - even) < .006 ? even + (raw - even) * .15 : raw; pace(t - last); last = t; const room = window.city.room; try { if (room) { room.update(dt); for (const f of hooks) f(dt, T); } else update(dt); } catch (e) { oops(e); } try { paint(); } catch (e) { oops(e); } }      // one bad picture never stops the game (boite.js)
function paint() { const room = window.city.room; U.uLitOn.value = room ? 0 : 1; finish.level = quality(); finish.fast = me.car && me.cam !== 'cine' && !view.sky ? min(1, abs(drive.v) / 22) * .6 : 0; const out = room?.scope; if (out) U.uLitOn.value = 1; finish.draw(room && !out ? room.scene : scene, out || (room ? room.cam : cam), plainly(), !!room && !out); }
const plainly = () => set.graph === 0 || set.graph !== 2 && sharp.slow && sharp.ratio <= .86, quality = () => set.graph === 2 ? 2 : sharp.lite ? 1 : 2;      // a device that cannot keep up first loses the light in the air, then sharpness, then the rest
let studioScene;
function studio(k, ang = .57, h = 1.9) {        // one car on a plain ground, for the picker and for checking the models
  const sc = studioScene ??= new THREE.Scene(), c = new THREE.PerspectiveCamera(garage[k].S.moto ? 15 : 26, 1.75, .1, 50), g = garage[k], p = g.position.clone(), y = g.rotation.y, sh = renderer.shadowMap.enabled, lit = U.uLitOn.value; U.uLitOn.value = 0;
  if (!sc.children.length) { const l = new THREE.DirectionalLight('#fff', 3); l.position.set(3, 6, 4); sc.background = col('#e6e1d6'); sc.add(l, new THREE.HemisphereLight('#fff', '#998', 2.2)); const f = new THREE.Mesh(new THREE.PlaneGeometry(5, 6.4).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: dot(), color: '#000', transparent: true, opacity: .55 })); f.position.y = .01; sc.add(f); }
  renderer.setPixelRatio(SMALL ? 2 : 1); renderer.setSize(630, 360, false); c.position.set(sin(ang) * 8.8, h, cos(ang) * 8.8); c.lookAt(0, .58, 0); renderer.shadowMap.enabled = false; sc.add(g); g.position.set(0, 0, 0); g.rotation.y = 0; renderer.render(sc, c); scene.add(g); g.position.copy(p); g.rotation.y = y; renderer.shadowMap.enabled = sh; U.uLitOn.value = lit;
}
function portraits() { for (const k of ['mx5', 'gr', 'moto']) { studio(k); document.querySelector(`[data-car=${k}] img`).src = canvas.toDataURL('image/jpeg', .85); } }
let grass = null, beach = null, docks = []; const homes = {}, shots = new Map();
function portrait(look, w = 300, h = 380) {      // head and shoulders of a character, as a picture
  const key = JSON.stringify(look); if (shots.has(key)) return shots.get(key); const sc = new THREE.Scene(), c = new THREE.PerspectiveCamera(23, w / h, .1, 20), b = makeHero(look), l = new THREE.DirectionalLight('#fff1dd', 3.2), e = new THREE.DirectionalLight('#9fc0ff', 2), sh = renderer.shadowMap.enabled, lit = U.uLitOn.value, x = renderer.toneMappingExposure;
  l.position.set(2, 3, 4); e.position.set(-3, 2, -2); sc.background = col('#39424b'); sc.add(b, l, e, new THREE.HemisphereLight('#dfe8f2', '#5b5148', 1.3)); b.rotation.y = -.38; b.pose(0, 0, 0, 0, 1); c.position.set(0, 1.66, 1.98); c.lookAt(0, 1.555, 0); U.uLitOn.value = 0; renderer.shadowMap.enabled = false; renderer.toneMappingExposure = .82; renderer.setPixelRatio(SMALL ? 2 : 1); renderer.setSize(w, h, false); renderer.render(sc, c); const url = canvas.toDataURL('image/jpeg', .88); shots.set(key, url); b.free(); renderer.shadowMap.enabled = sh; U.uLitOn.value = lit; renderer.toneMappingExposure = x; size(); return url;
}
// bullets look for the surface of what is close to the start: its points stay readable (leger.js)
const touchable = o => o.parent === scene && (o.geometry.boundingSphere ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere), hypot(o.geometry.boundingSphere.center.x + o.position.x, o.geometry.boundingSphere.center.z + o.position.z) < 150 && o.geometry.boundingSphere.radius < 150);
// what the end of main() still has to cut into squares, or what moves, waits
const later = o => o === avatar || o === beacon || o.isMesh && o.parent === scene && o.geometry.attributes.position?.count > 60000 && (o.geometry.boundingSphere ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius > 700;
// what is built so far goes to the graphics card, then the phone gets a moment to throw away what it no longer needs
// where one stands, noted on the device: the town opens there even before the server has answered (it has the last word, online.js)
const here = {
  last() { try { const p = JSON.parse(localStorage.getItem('brisbane.ici')); return Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) ? p : null; } catch { return null; } },
  note() { const c = window.city; if (!c.online?.me?.who || c.room) return; const p = me.car ? [drive.x, drive.z, drive.h + PI] : [me.x, me.z, me.yaw]; try { localStorage.setItem('brisbane.ici', JSON.stringify(p.map(v => round(v * 100) / 100))); } catch { /* private browsing */ } },
};
// ?etapes=1: the town comes in steps. First what is around the place one starts from, the rest from the disk of the device while playing (departs.js, carres.js).
// Off for everybody else until it has been tried on a real phone
const STEPS = window.__etapes ?? /[?&]etapes=1/.test(location.search);
const details = new Details(sun), squares_ = new Squares(renderer, STEPS || (window.__carres ?? undefined));
let begin = null; const perPixel = () => 2 * Math.tan(cam.fov * PI / 360) / cam.zoom / renderer.domElement.height;
async function around(saved) { if (!STEPS) return; size(); const { places } = await (await fetch('world.json')).json(), l = here.last(); begin = saved?.me ?? depart(places, { who: known(), last: l && onMap(l[0], l[1]) ? l : null }); if (begin) squares_.from(begin, perPixel(), details, FAR); }
// what may leave and come back is written to the disk before its points are given to the graphics card (carres.js)
const keepAll = () => { for (const q of details.L) squares_.keep(q.g, q); for (const l of lands) for (const m of l.near) squares_.keep(m.geometry, null, l); return squares_.save(); };
// Safari only gives back what is no longer used when nothing runs for a moment: without these stops, a phone still held several hundred MB of it at the first picture
const breathe = () => new Promise(r => setTimeout(r, SMALL ? 350 : 30));
const stored = async () => { details.take(scene, later, touchable); slim(scene, later, touchable); murs?.capture(scene, details); await keepAll(); settle(renderer, scene, later, touchable); return breathe(); };
// where the start is, for index.html: written down before each big step, and a breath for the phone to write it and to throw away what it no longer needs
const mark = n => { window.etape?.(n); return new Promise(r => setTimeout(r, 0)); };
// The very first picture used to send everything in sight to the graphics card at once (about 95 MB of pictures, 35 MB of buffers, fifty materials to prepare), at the moment when
// what building the town took is not given back yet: there Safari closed the page on an iPhone. Now a few things at a time, a pause after each, all of it behind the film.
// Things are set aside with their layer, not with `visible`: lights stay, so materials are prepared once, for good. The picture one gets at the end is the same
async function firstPictures() {
  const pause = ms => new Promise(r => setTimeout(r, ms)), L = [], box = new THREE.Frustum(), M = new THREE.Matrix4(); await pause(SMALL ? 1500 : 30);
  try {
    update(1 / 60); cam.updateMatrixWorld(); box.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const see = o => { if (!o.visible) return; if (o.isMesh || o.isPoints || o.isLine || o.isSprite) L.push([o, o.layers.mask]); for (const c of o.children) see(c); }; see(scene);
    const sets = new Map(); for (const q of L) { const o = q[0]; if (o.isMesh && o.frustumCulled && !o.isSkinnedMesh && o.geometry.boundingSphere && !box.intersectsObject(o)) continue; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!sets.has(m)) sets.set(m, []); sets.get(m).push(q); }
    for (const [o] of L) o.layers.mask = 0; paint();
    const G = [...sets.values()], step = SMALL ? 4 : 16; for (let i = 0; i < G.length; i += step) { const now = G.slice(i, i + step).flat(); await (i % (step * 5) ? pause(SMALL ? 30 : 0) : mark(`images ${i} sur ${G.length}`)); for (const [o, k] of now) o.layers.mask = k; paint(); for (const [o] of now) o.layers.mask = 0; }
  } catch (e) { oops(e); } finally { for (const [o, k] of L) o.layers.mask = k; }
  await mark('image entière'); shadowAt.x = 1e9; update(1 / 60); paint(); await mark('image faite');
}
async function main(saved) {
  if (window.__stop) await window.__stop;      // the last two starts died: index.html shows where, and waits for a yes
  try {
    [D] = await Promise.all([load(), loadPeople(), Promise.race([document.fonts?.load('700 52px Figtree').catch(() => 0), new Promise(r => setTimeout(r, 4000))])]); $('msg').textContent = 'Construction des rues'; await new Promise(r => setTimeout(r, 30));
    await around(saved); prepare(D); prepareTown(D); prepareVille(D); await mark('sol'); buildGround(); await mark('routes'); buildRoads(); await mark('ponts'); buildDecks(); $('msg').textContent = 'Construction des immeubles'; await new Promise(r => setTimeout(r, 30)); await mark('immeubles'); buildBuildings(); await mark('immeubles, envoi'); await stored(); await mark('Felix Street'); front = buildFelix({ scene, D, mesh, walls }).front; buildMary({ scene, D, mesh }); await mark('monuments'); buildLandmarks({ scene, D, mesh, ways }); buildLina({ scene, D, mesh }); await mark('Valley'); buildValley({ scene, D, mesh, walls }); await mark('The MET'); const queue = buildMet({ scene, D, mesh, groundY }); await stored(); await mark('hostels et maisons'); ville = buildVille({ scene, D, mesh, walls, small, nearest, solidAt: (x, z) => !!solidAt(x, z), afar: (o, x, z, d) => afar.push([o, x, z, d]) }); await mark('hostels et maisons, envoi'); await stored(); await mark('South Bank'); beach = buildStreets({ scene, D, mesh, walls, small, people: ville.people, pools: ville.pools, lights: ville.lights, afar: (o, x, z, d) => afar.push([o, x, z, d]) }); await mark('The Star'); const star = buildWharf({ scene, D, mesh, walls, rails, decks, floors, small, people: ville.people, lights: ville.lights, afar: (o, x, z, d) => afar.push([o, x, z, d]) }); window.star_ = star; for (const p of [...ville.people, ...queue]) peds.still.push(p); $('msg').textContent = 'Préparation des voitures'; await stored(); await mark('mobilier et enseignes'); buildThings(); buildPlaces(); mainNet();
    for (const S of SHOPS) { const [x, z] = front.at((S.a + S.b) / 2, .7), t = { mart: ['EzyMart', 'convenience_store'], bws: ['BWS', 'bottle_shop'], sushi: ['LR Sushi', 'restaurant'], barber: ['Bogarts on Felix', 'barber'] }[S.k]; if (t) places.push({ n: t[0], c: t[1], x, z, shop: 1 }); }
    const wg = new Grid(40); for (const o of D.w) { for (const r of [o.p]) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < r.length; i += 2) { a = min(a, r[i]); c = max(c, r[i]); b = min(b, r[i + 1]); d = max(d, r[i + 1]); } wg.add(a, b, c, d, o); } } wet = (x, z) => [...wg.at(x, z)].some(o => inPoly(o, x, z)) && !D.p.some(o => inPoly(o, x, z));
    await breathe(); await mark('rue'); street = liveIn({ scene, ways, along, nearest, solidAt, wet, deckAt, signs, stops: PL.stops, furniture: D.f, front, lampMat: lamps, plain, carMat: cars.m.material, carGeo: flow.shapes, doors, peds, walls, small });
    docks = []; for (const p of PL.places) { if (p.k !== 'ferry' || !onMap(p.x, p.z) || docks.some(q => hypot(q.x - p.x, q.z - p.z) < 60)) continue; let b = null, N = null; for (let i = 1; i < RIVER.length; i++) { const [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i], l = hypot(bx - ax, bz - az), t = clamp(((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / l / l, 0, 1), dx = ax + (bx - ax) * t - p.x, dz = az + (bz - az) * t - p.z, d = hypot(dx, dz); if (!N || d < N.d) { const e = Math.sign(-(bz - az) * dx + (bx - ax) * dz) || 1; N = { d, a: atan2(-(bz - az) * e, (bx - ax) * e) }; } }
      for (const da of [0, .12, -.12]) { const a = N.a + da, s = sin(a), c = cos(a); for (let r = 4; r < 70; r += 3) if ([0, 8, 16].every(q => wet(p.x + s * (r + q), p.z + c * (r + q)))) { b ??= { r, a: N.a, s, c }; break; } } if (!b) continue; const X = p.x + b.s * (b.r + 9), Z = p.z + b.c * (b.r + 9); let q = 0; while (q < 70 && wet(p.x - b.s * q, p.z - b.c * q)) q += 1; if (q < 70 && q) q += 1; else q = 0; ville.dock(p.n, p.x - b.s * q, p.z - b.c * q, X, Z, b.a + PI / 2); docks.push({ n: p.n, x: X, z: Z, a: b.a }); } for (let i = peds.still.length - 1, L = ville.people; i >= 0 && L.length; i--) if (L.includes(peds.still[i])) peds.still.splice(i, 1); peds.still.push(...ville.people); ville.finish(); street.pools.push(...ville.pools); street.lights.push(...ville.lights); street.walls = () => { const o = new Set(); for (const L of walls.m.values()) for (const w of L) if (!w.car && w.s) o.add(w.s); return [...o]; };
    $('msg').textContent = 'Dernières finitions'; await stored();
    await breathe(); await mark('herbe et pluie'); glare = new Glare(scene); glare.fixed = street.lights; grass = makeGrass(scene, small); rain = makeRain(scene, small ? 900 : 1600); finish = new Finish(renderer, small, prudent);
    await mark('perso'); avatar = makeHero(PERSOS.chauffeur.look); scene.add(avatar); tyres = new Tyres(scene, U); play = new Play({ near: (x, z) => { const n = nearest(x, z, 120, w => w.cnet && w.t !== 'd' && w.c !== 'service'); return n && { x: n.x, z: n.z, y: groundY(n.x, n.z) }; },
      // somebody who was standing or sitting (at a stop, on a bench, at a café) starts to walk: they take the place of a walker who is out of sight
      rouse: s => { let o = null, m = 60; for (const q of peds.a) { if (q.busy) continue; const d = q.x == null ? 999 : hypot(q.x - me.x, q.z - me.z); if (d > m) { m = d; o = q; } } if (!o) return null; const h = nearest(s.x, s.z, 14, w => w.len > 8 && /footway|pedestrian|path/.test(w.c)); if (!h) { Object.assign(o, { x: s.x, z: s.z, a: PI / 2 - s.a, look: s.look, off: 1 }); } else { let t = hypot(h.x - h.w.p[h.i], h.z - h.w.p[h.i + 1]); for (let i = 0; i < h.i; i += 2) t += hypot(h.w.p[i + 2] - h.w.p[i], h.w.p[i + 3] - h.w.p[i + 1]); const p = along(h.w, t), f = (p.x + cos(p.a) - me.x) ** 2 + (p.z + sin(p.a) - me.z) ** 2 > (p.x - cos(p.a) - me.x) ** 2 + (p.z - sin(p.a) - me.z) ** 2 ? 1 : -1; Object.assign(o, { w: h.w, f, s: f > 0 ? t : h.w.len - t, x: s.x, z: s.z, a: PI / 2 - s.a, look: s.look, stun: 0, off: 0 }); } if (o.calm) { o.v = o.calm; o.calm = 0; } o.fear = 0; s.hidden = true; s.back = performance.now() + 240e3; return o; },
      away: o => { for (let k = 0; k < 14; k++) { const w = peds.on[floor(random() * peds.on.length)], s = random() * w.len, p = along(w, s); if (k < 13 && hypot(p.x - me.x, p.z - me.z) < 90) continue; Object.assign(o, { w, s, f: 1, a: null, x: null }); return; } }, move: (x, z) => tryMove(x, z), flee: (x, z) => flow.scare(x, z), scene, cam, me, avatar, cars, peds, walls, garage: () => garage, onRoad: (x, z) => !!nearestRoad(x, z), facade, groundY, solidAt: (x, z) => solidAt(x, z), wet: (x, z) => wet(x, z), clear: (a, b, c, d) => ray(a, b, c, d) === 1, floor: (x, z, y) => deckAt(x, z, y) ?? groundY(x, z) + (nearestRoad(x, z) ? .02 : PAVE), tip, jump, phone, sound: snd, look: (dx, dy) => { me.yaw -= dx * .0040 / zoom; me.pitch = clamp(me.pitch - dy * .0032 / zoom, -1.2, 1.35); }, online: () => window.city?.online }); cine = new Cine((x, y, z, a, b, c) => ray(x, z, a, c) > .985 && (!solidAt(x, z) || y > 60) || y > groundY(x, z) + 14 && !solidAt(x, z) && ray(x, z, a, c) > .8, groundY);
    beacon = new THREE.Group(); const pin = new Geo().add(new THREE.ConeGeometry(1.1, 2.6, 20).rotateX(PI).translate(0, -1.5, 0), col('#e8432e')).add(new THREE.SphereGeometry(1.45, 20, 14).translate(0, .5, 0), col('#e8432e')).add(new THREE.SphereGeometry(.62, 14, 10).translate(0, .5, 1.1), col('#fff')).add(new THREE.SphereGeometry(.62, 14, 10).translate(0, .5, -1.1), col('#fff')); beacon.add(new THREE.Mesh(pin.build(), lam())); beacon.visible = false; scene.add(beacon);
    await mark('voitures'); garage = makeCars(); helper = new Assist({ drive: () => drive, wayGrid, nodes, groundY, ahead: () => ahead(), onRoute: (x, z) => { const p = route.path; if (!p || route.roam) return false; for (let i = 1; i < p.length; i++) { if (p[i].s < route.at - 5) continue; if (p[i - 1].s > route.at + 260) break; if (project(x, z, [p[i - 1].x, p[i - 1].z, p[i].x, p[i].z]).d < 2.5) return true; } return false; } }); drive = new Drive({ walls, rails, solid: (x, z) => !!solidAt(x, z), ok: (x, z, y) => { const h = deckAt(x, z, y); if (h === null && !onMap(x, z)) return false; return !(h === null && (y - groundY(x, z) > 1.2 || wet(x, z))); }, alt: (x, z, y) => y - groundY(x, z), height: roadY, others: bumpOthers });
    for (const [k, s] of [['mx5', 11], ['gr', 24.2], ['moto', 7.4]]) { const c = garage[k], [x, z] = front.at(s, 11.55); c.position.set(x, .02, z); c.rotation.y = atan2(-.664, -.748); scene.add(c); homes[k] = { p: c.position.clone(), r: c.rotation.clone() }; }
    { const [x, z] = front.at(17.5, 14.6), [tx, tz] = front.at(7, 2); me.x = x; me.z = z; me.yaw = atan2(-(tx - x), -(tz - z)); } if (saved?.me) { Object.assign(me, saved.me); view.dist = saved.dist; if (saved.sky) setSky(true); } else { const p = here.last(); if (p && onMap(p[0], p[1]) && !solidAt(p[0], p[1]) && !wet(p[0], p[1])) { me.x = p[0]; me.z = p[1]; me.yaw = p[2]; me.y = groundY(me.x, me.z); } else if (begin && !solidAt(begin.x, begin.z)) { me.x = begin.x; me.z = begin.z; me.yaw = begin.yaw; me.y = groundY(me.x, me.z); } } if (above() < 0) me.y = groundY(me.x, me.z) + PAVE;
    { const big = []; scene.updateMatrixWorld(); scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.parent === scene && !Array.isArray(o.material) && o.material.type !== 'ShaderMaterial' && o.geometry.attributes.position?.count > 60000 && o.position.lengthSq() === 0 && !o.geometry.groups.length) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 700) big.push(o); } }); big.forEach(o => squares(o)); }
    { const alone = o => o === avatar || o === beacon || Object.values(garage).includes(o); details.take(scene, alone, touchable); slim(scene, alone, touchable); murs?.capture(scene, details); await keepAll(); }
    await breathe(); await mark('lumière'); bake(); for (const l of [sun, amb]) l.layers.enable(1); probe = new Probe(renderer, scene, small);
    if (set.heure) pass(0, Date.now()); else setLook(LOOK[saved?.look] ? saved.look : 'jour'); packing.on = false; await mark('portraits'); portraits(); garage.moto.rotation.z = garage.moto.S.stand; wire(); window.claude?.hot?.snapshot?.(() => ({ me: { x: me.x, y: me.y, z: me.z, yaw: me.yaw }, look, sky: view.sky, dist: view.dist }));
    tip(phone ? innerWidth < innerHeight ? 'Tourne ton téléphone, c’est plus confortable en paysage' : 'Pouce gauche pour marcher, pouce droit pour regarder' : 'ZQSD pour marcher, majuscule pour courir, E pour agir, P pour le téléphone. F1 : toutes les touches', 8000);
    window.city = { textures, sharp, walls, homes, portrait, setFast, look: () => look, rest: () => { release(scene, avatar); shadowAt.x = 1e9; }, shown: () => { shadowAt.x = 1e9; cut.t = 0; foot.d = 1; }, flow, tyres, peds, street, glare, set, helper, snd, rails, unstick, play, signs, drag, groundY, setCam, toggleAuto, wander, jump, cam, avatar, cine, studio, enterCar, leaveCar, nearCar, journal, drive, garage, pedal, keys, stick, front, cars, chase, me, view, route, places, ways, update, go, setSky, setLook, setAuto, tryMove, plan, solidAt: (x, z) => !!solidAt(x, z), wet: (x, z) => wet(x, z), render: paint, info: renderer.info, pass, sky: () => sky, ville, docks, tryPush: tryMove };
    { const town = startTown({ scene, small, D, me, view, snd, nearest, docks, sky: () => sky, look: () => look, wet: (x, z) => wet(x, z), solidAt: (x, z) => !!solidAt(x, z), afar: (o, x, z, d) => afar.push([o, x, z, d]) }); hooks.push(dt => { if (!window.city.room) town(dt, T); }); window.city.town = town; window.city.beach = beach; if (beach) hooks.push(startSwim(window.city, me)); } window.city.small = small;
    { const many = window.city.many = new Many(scene, sun, lands, details); many.grass = grass; for (const o of [...scene.children]) if (o.isInstancedMesh && (!o.frustumCulled || o.userData.many) && (o.userData.many || o.geometry.attributes.position.count / 3 * o.instanceMatrix.count > 6000)) many.add(o); }      // drawn where they can be seen, simpler from far away
    if (!/[?&]ombres=0/.test(location.search)) window.city.shadows = window.city.many.shadows = new Shadows(renderer, scene, sun);
    window.city.carres = squares_; squares_.start(details, window.city.many); window.city.begin = begin; window.city.many.squares = squares_;
    window.city.wharf = window.star_; delete window.star_;
    Object.assign(window.city, { finish, scene, renderer, tip, nearest, height: roadY, hooks, room: null });      // for online.js
    blackBox(window.city, canvas);
    if (window.__loin3d || /[?&]loin3d=1\b/.test(location.search)) await import('./petits.js').then(m => m.start(window.city)).catch(e => console.error('petits.js', e));      // trial: what is smaller than a pixel is not drawn
    // before anything else starts: what is copied from the street meanwhile would stay set aside with it
    $('msg').textContent = 'Premières images'; await mark('premières images'); if (!window.__still || window.__images) await firstPictures();
    window.city.search = t => found(t).map(({ p, d }) => ({ p, d, s: about(p) })); import('./raccourci.js').then(m => m.start(window.city)).catch(e => console.error('raccourci.js', e));      // vehicles and GPS, one touch away
    import('./ecran.js').then(m => m.start(window.city)).catch(e => console.error('ecran.js', e));      // full screen, or how to get there
    if (/[?&](test|points)=1/.test(location.search)) import('./compare.js').then(m => m.start(window.city)).catch(e => console.error('compare.js', e));      // one button: compares two versions on this device
    if (murs) import('./v3.js').then(m => m.start(window.city)).catch(e => console.error('v3.js', e));      // trial of the V3 (hidden things not drawn): two buttons, only with ?v3=1
    import('./ath.js').then(m => m.start(window.city)).catch(e => console.error('ath.js', e));      // what the screen shows, and when
    import('./garage.js').then(m => m.start(window.city)).then(() => startRue(window.city)).then(() => import('./nuit.js')).then(m => m.start(window.city)).catch(e => console.error('nuit.js', e)).then(() => import('./talal.js')).then(m => m.start(window.city)).then(() => { mark('police'); return import('./police.js'); }).then(m => m.start(window.city)).catch(e => console.error(e)).then(() => import('./money.js')).then(m => m.start(window.city)).catch(e => console.error(e)).then(() => { mark('monde partagé'); return import('./online.js'); }).then(m => m.start(window.city)).catch(e => { console.info('Monde partagé indisponible', e); window.city.ready(); }).then(() => { mark('effets'); window.city.warmed = warm(paint); mark('effets prêts'); });      // stays solo when there is no server
    import('./inside.js').then(m => m.start(window.city)).catch(e => console.error('inside.js', e));      // shops, casino and petrol: places you can walk into
    tel = window.city.tel = new Phone({ D, ways, me, view, garage, route, onPath, places, nearest, go, enterCar, leaveCar, setCam, play, snd, fleet: () => window.city.fleet, pilot: () => route.path && !route.auto && toggleAuto(), online: () => window.city.online, heading: () => drive.h, speed: () => abs(drive.v) }); play.w.phoneOut = () => tel.open && !me.car;
    if (!window.__still) requestAnimationFrame(frame); window.arrive?.(); $('msg').textContent = 'Retour en ville'; mark('en ville');
    // the film stays until one stands where one left (online.js calls ready), so that nobody appears in one place and is thrown to another. Never more than 20 seconds
    let shown = false, asked = 0; window.city.ready = () => { if (shown) return; const t = asked ||= performance.now(); if (STEPS && !window.__still && performance.now() - t < 8000 && squares_.missing(cam.position, perPixel(), 250)) return void setTimeout(window.city.ready, 100); shown = true; $('load')?.classList.add('off'); setTimeout(() => $('load')?.remove(), 700); }; setTimeout(window.city.ready, 20000); setInterval(here.note, 2000); addEventListener('pagehide', here.note);
  } catch (e) { console.error(e); window.arret?.(e); $('msg').textContent = "Le quartier n'a pas pu se charger"; window.again?.(); }
}
const hot = window.claude?.hot; hot?.ready ? hot.ready(main) : main(hot?.data ?? {});
