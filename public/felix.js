// Felix Street, modelled by hand on top of the real footprints.
// To adjust it: SHOPS (order, widths and signs along no. 26), the colours in C, and one function per building.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, PAVE, hash, Geo, inPoly, U, lam, patch, pbr, STONE, FIN } from './kit.js';
const { hypot, sin, cos, atan2, min, max, PI, floor, round } = Math;

export const HAND = { riparian: [25, -253, 188], tower: [-25, 0, 133], podium: [-33, -22, 15], ten: [10, 40, 45], naldham: [0, -48, 15], canopy: [6, -20, 4.5], mobo: [-910, 1247, 41.9] };
const C = {
  white: '#dcdad4', pale: '#c9c6be', slab: '#e6e4de', grey: '#8e9092', dark: '#24282b', black: '#141617', bronze: '#4a3326', precast: '#bdb09c', precast2: '#a99c89',
  heritage: '#ece6d8', heritage2: '#dcd4c3', steel: '#9ba3a8', timber: '#8d6748', tile: '#cfcac0', floor: '#77736c',
};
// metres from the Mary Street corner of no. 26, walking south
export const SHOPS = [
  { a: .5, b: 10, k: 'mart', n: 'EzyMart', bg: '#121314', fg: '#f58a2c' },          // the corner shop
  { a: 11.2, b: 20, k: 'bws', n: 'BWS', bg: '#f3632a', fg: '#ffffff' },
  { a: 20.6, b: 26.6, k: 'sushi', n: 'LR SUSHI', bg: '#1b1d1f', fg: '#f4efe4' },
  { a: 27.2, b: 32.2, k: 'barber', n: 'BOGARTS ON FELIX', bg: '#15181b', fg: '#d8b46a' },
  { a: 32.8, b: 41.2, k: 'lobby', n: '', bg: '#2a2b2c', fg: '#ffffff' },
  { a: 41.8, b: 47.2, k: 'store', n: 'CONVENIENCE', bg: '#1f5a3c', fg: '#ffffff' },
  { a: 47.8, b: 56.6, k: 'park', n: 'CAR PARK', bg: '#26292c', fg: '#f3cf3a' },
];

/* ---------- canvas textures ---------- */
export const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const pickc = (a, i) => a[floor(hash(i) * a.length)];
const FOOD = ['#d8372c', '#f0b42a', '#2f7fbd', '#3c9a56', '#e9e4d8', '#7c3f98', '#e8702a', '#1f3f73', '#c9c3b4'], WINE = ['#2b3a22', '#1f2a1c', '#5a1f28', '#3a1a20', '#7a6a2c', '#203528'];
function shelves(kind, seed) {
  return tex(768, 384, (x, W, H) => {
    x.fillStyle = kind === 'wine' ? '#6d4c33' : '#e9e7e1'; x.fillRect(0, 0, W, H); const rows = 5, rh = H / rows;
    for (let r = 0; r < rows; r++) {
      x.fillStyle = kind === 'wine' ? '#3b281b' : '#a9a69e'; x.fillRect(0, r * rh, W, rh - 9); let i = 0;
      for (let p = 5; p < W - 12; i++) {
        const s = seed + r * 97 + floor(i / 3) * 5, w = kind === 'wine' ? 13 : 13 + 15 * hash(s), h = (rh - 16) * (kind === 'wine' ? .92 : .6 + .38 * hash(s + 1)), y = (r + 1) * rh - 9 - h;
        if (kind === 'wine') { x.fillStyle = pickc(WINE, s); x.beginPath(); x.roundRect(p, y + h * .34, w - 2, h * .66, 3); x.fill(); x.fillRect(p + w * .3, y, w * .3, h * .4); x.fillStyle = pickc(['#efe8d6', '#d9c48f', '#c8422f', '#eee'], s + 2); x.fillRect(p + 1, y + h * .55, w - 4, h * .25); }
        else { x.fillStyle = pickc(FOOD, s + 2); x.beginPath(); x.roundRect(p, y, w - 2, h, 3); x.fill(); x.fillStyle = '#fffc'; x.fillRect(p + 2, y + h * .3, w - 6, h * .16); x.fillStyle = pickc(FOOD, s + 7); x.fillRect(p + 2, y + h * .55, w - 6, h * .2); }
        p += w;
      }
      x.fillStyle = kind === 'wine' ? '#8a6242' : '#fbfaf6'; x.fillRect(0, (r + 1) * rh - 9, W, 9); if (kind !== 'wine') for (let p = 8; p < W; p += 44) { x.fillStyle = '#f5d742'; x.fillRect(p, (r + 1) * rh - 8, 20, 7); }
    }
  });
}
const fridge = seed => tex(512, 384, (x, W, H) => {
  x.fillStyle = '#e8f3f7'; x.fillRect(0, 0, W, H); const rows = 6, rh = H / rows;
  for (let r = 0; r < rows; r++) for (let p = 4, i = 0; p < W; p += 15, i++) { const s = seed + r * 31 + floor(i / 4); x.fillStyle = pickc(['#c8202a', '#1f5fa8', '#2f8f4b', '#f0a21e', '#e9e9e9', '#3a2418', '#7fc3d8'], s); x.beginPath(); x.roundRect(p, r * rh + 12, 11, rh - 18, 3); x.fill(); x.fillStyle = '#fff9'; x.fillRect(p + 2, r * rh + 26, 7, 8); }
  for (let r = 1; r <= rows; r++) { x.fillStyle = '#b8c6cc'; x.fillRect(0, r * rh - 6, W, 4); } for (let p = 0; p <= W; p += W / 4) { x.fillStyle = '#2b3034'; x.fillRect(p - 5, 0, 10, H); } x.fillStyle = '#2b3034'; x.fillRect(0, 0, W, 8);
});
function signTex(s, w, h) {
  return tex(round(w * 110), round(h * 110), (x, W, H) => {
    x.fillStyle = s.bg; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; x.textAlign = 'center';
    if (s.k === 'bws') { const r = H * .43, cx = W / 2; for (const [q, c] of [[r * 1.13, '#fff'], [r, '#111']]) for (let i = -1; i < 2; i++) { x.fillStyle = c; x.beginPath(); x.arc(cx + i * r * 1.72, H / 2, q, 0, 7); x.fill(); } x.fillStyle = '#fff'; x.font = `800 ${r * 1.25}px Figtree,Arial,sans-serif`; 'BWS'.split('').forEach((c, i) => x.fillText(c, cx + (i - 1) * r * 1.72, H / 2 + r * .06)); return; }
    if (s.k === 'mart') {
      const e = W * .27, or = '#ee6a26', ye = '#f3c52e'; for (const [y, h, c] of [[.08, .2, or], [.28, .14, ye], [.60, .14, ye], [.74, .2, or]]) { x.fillStyle = c; x.fillRect(W * .02, H * y, e, H * h); x.fillRect(W * .98 - e, H * y, e, H * h); }
      x.fillStyle = s.bg; x.beginPath(); x.ellipse(W / 2, H / 2, W * .30, H * .62, 0, 0, 7); x.fill(); const q = H * .27, bx = W / 2 - H * 1.55, by = H / 2; x.fillStyle = ye; x.beginPath(); x.arc(bx, by, q, 0, 7); x.fill(); x.fillStyle = s.bg; x.beginPath(); x.arc(bx + q * .15, by + q * .42, q * .86, 0, 7); x.fill(); x.fillStyle = or; x.beginPath(); x.arc(bx + q * .15, by + q * .36, q * .68, 0, 7); x.fill();
      x.font = `italic 800 ${H * .52}px Figtree,Arial,sans-serif`; x.textAlign = 'left'; let p = bx + q * 1.35; for (const [t, c] of [['Ezy', ye], ['Mart', or]]) { x.fillStyle = c; x.fillText(t, p, H * .53); p += x.measureText(t).width; } return;
    }
    let f = H * .62; x.font = `700 ${f}px Figtree,Arial,sans-serif`; const m = x.measureText(s.n).width; if (m > W * .9) f *= W * .9 / m; x.font = x.font.replace(/[\d.]+px/, f + 'px');
    x.fillStyle = s.fg; x.fillText(s.n, W / 2, H * .53);
  });
}

/* ---------- materials ---------- */
const K = { aC: 3 }, cut = { cut: 1 };
export const M = {
  stone: pbr({ roughness: .86, envMapIntensity: .35 }, { ...cut, key: 'st', color: STONE, emit: FIN }),
  brick: pbr({ roughness: .9, envMapIntensity: .25 }, { ...cut, key: 'br', head: 'uniform sampler2D tBrick;\n', color: `vec3 bn=normalize(cross(dFdx(vW),dFdy(vW))); if(abs(bn.y)<.6){vec2 bt=normalize(vec2(-bn.z,bn.x)+1e-5),bu=vec2(dot(vW.xz,bt),vW.y)/vec2(1.92,1.72); vec4 bx=texture2D(tBrick,bu); float bh=texture2D(tBrick,bu+vec2(.006,.010)).a; diffuseColor.rgb*=bx.rgb*2.*(1.+(bx.a-bh)*.9)*(.82+.24*ns(vec2((vW.x+vW.z)*1.3,vW.y*.12))+.10*ns(vW.xz*.5+vW.y*.4));}` }),
  metal: pbr({ roughness: .42, metalness: .55, envMapIntensity: .8 }, { ...cut, key: 'me' }),
  glass: pbr({ roughness: .05, metalness: .15, envMapIntensity: 1.15 }, { ...cut, key: 'gl', color: 'diffuseColor.rgb*=.75+.5*h1(floor(vec2((vW.x+vW.z)*.8,vW.y/3.05)));', emit: 'float lr=h1(floor(vec2((vW.x*.7-vW.z*.7)*.28,vW.y/3.05))+3.);totalEmissiveRadiance+=vec3(1.,.72,.42)*step(.58,lr)*uNight*.75*(.5+lr*.5);' }),
  clear: pbr({ roughness: .03, metalness: 0, transparent: true, opacity: .20, depthWrite: false, envMapIntensity: 1.5, side: THREE.DoubleSide, forceSinglePass: true }, { ...cut, key: 'cl' }),
  room: patch(lam(), { key: 'room', color: 'glow=diffuseColor.rgb*mix(.30,.62,uNight);' }),
  light: patch(lam(), { key: 'light', color: 'glow=diffuseColor.rgb*mix(.75,1.7,uNight);' }),
};
export const flat = map => patch(new THREE.MeshLambertMaterial({ map }), { key: 'flat', color: 'glow=diffuseColor.rgb*mix(.38,.80,uNight);' });
export const signMat = map => patch(new THREE.MeshLambertMaterial({ map }), { key: 'sign', color: 'glow=diffuseColor.rgb*mix(.18,.95,uNight);' });

// facade modelling helper: wall(a, b) gives a local frame (s along, y up, o outwards) to place boxes, panes and pictures
export function maker({ scene, mesh }) {
  let g; const layers = [], G = new Proxy({}, { get: (_, k) => g[k] }), begin = (cx, cz, r) => { g = Object.fromEntries(Object.keys(M).map(k => { const q = new Geo(K).compact(); q.fill = { aC: [cx, cz, r] }; return [k, q]; })); layers.push(g); };
  // a facade plane: s runs along the wall, y up, o outwards
  const wall = (ax, az, bx, bz, ox, oz) => {
    const L = hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let nx = dz, nz = -dx; if (nx * ((ax + bx) / 2 - ox) + nz * ((az + bz) / 2 - oz) < 0) { nx = -nx; nz = -nz; }
    const A = -atan2(dz, dx), at = (s, o) => [ax + dx * s + nx * o, az + dz * s + nz * o];
    const w = {
      L, n: [nx, nz], at,
      box(m, s0, s1, y0, y1, o0, o1, c) { const [x, z] = at((s0 + s1) / 2, (o0 + o1) / 2); g[m].box(x, (y0 + y1) / 2, z, s1 - s0, y1 - y0, Math.abs(o1 - o0), col(C[c] || c), A); },
      pane(m, s0, s1, y0, y1, o, c) { const [a, b] = at(s0, o), [d, e] = at(s1, o); g[m].quad([a, y0, b], [d, y0, e], [d, y1, e], [a, y1, b], [nx, 0, nz], col(C[c] || c)); },
      pic(mat, s, y, o, wd, h, turn = 0) { const q = new THREE.Mesh(new THREE.PlaneGeometry(wd, h), mat), [x, z] = at(s, o); q.position.set(x, y, z); q.rotation.y = atan2(nx, nz) + turn; scene.add(q); return q; },
      geo(m, geo, s, y, o, c) { const [x, z] = at(s, o); g[m].add(geo.rotateY(atan2(nx, nz)).translate(x, y, z), col(C[c] || c)); },
    }; return w;
  };
  const edges = (o, f) => { const p = o.p, n = p.length; let mx = 0, mz = 0; for (let i = 0; i < n; i += 2) { mx += p[i] * 2 / n; mz += p[i + 1] * 2 / n; } for (let i = 0; i < n; i += 2) f(wall(p[i], p[i + 1], p[(i + 2) % n], p[(i + 3) % n], mx, mz), i / 2); return [mx, mz]; };
  const cap = (o, y, c, m = 'stone') => g[m].poly(o.p, o.h, y, col(C[c] || c));
  const flush = () => { for (const q of layers) for (const k in q) if (q[k].p.length) { const m = mesh(q[k].build(), M[k], k !== 'clear' && k !== 'light', true); if (k === 'clear') m.renderOrder = 5; } layers.length = 0; };
  return { begin, wall, edges, cap, flush, g: G };
}
export function buildFelix({ scene, D, mesh, walls }) {
  const find = ([x, z, y]) => D.b.find(o => Math.abs(o.y - y) < 1 && inPoly(o, x, z)), H = Object.fromEntries(Object.entries(HAND).map(([k, v]) => [k, find(v)]));
  const { begin, wall, edges, cap, flush, g } = maker({ scene, mesh });
  const vert = s => new THREE.BoxGeometry(...s);

  /* ----- a shop you can look into ----- */
  function shop(w, S, top) {
    const { a, b } = S, W = b - a, m = (a + b) / 2, dp = 5.5, wineShop = S.k === 'bws', y1 = 3.15;
    const wallC = { mart: '#1c1d1f', bws: '#4b3a2d', sushi: '#3a3632', barber: '#2b2f33', lobby: '#b8ab98', store: '#efeee9' }[S.k] || '#ddd', floorC = { bws: '#7c6048', lobby: '#8a8278', barber: '#5b4a3c', sushi: '#6b6259' }[S.k] || '#d5d3cc';
    w.box('room', a, b, .02, PAVE + .03, -dp, 0, floorC); w.box('room', a, b, 3.35, 3.45, -dp, 0, S.k === 'mart' ? '#3a3b3c' : '#e9e8e4'); w.box('room', a, b, 0, 3.4, -dp - .1, -dp, wallC); w.box('room', a, a + .06, 0, 3.4, -dp, 0, wallC); w.box('room', b - .06, b, 0, 3.4, -dp, 0, wallC);
    for (let s = a + 1.2; s < b - .5; s += 2.2) for (const o of [-1.4, -3.6]) w.box('light', s - .6, s + .6, 3.30, 3.35, o - .12, o + .12, S.k === 'mart' || S.k === 'store' ? '#f4f8ff' : '#ffd9a0');
    // glazing, frame and a double door
    const door = S.k === 'mart' ? a + 1.6 : m, fr = (s, y0 = PAVE, y = y1, t = .035) => w.box('metal', s - t, s + t, y0, y, -.10, .02, 'dark');
    w.box('stone', a, door - .95, PAVE, .5, -.12, .02, S.k === 'store' ? '#c9c6be' : 'black'); w.box('stone', door + .95, b, PAVE, .5, -.12, .02, S.k === 'store' ? '#c9c6be' : 'black');
    w.pane('clear', a, b, .5, y1, -.04, '#cfe0e2'); w.box('metal', a, b, y1 - .04, y1 + .06, -.10, .02, 'dark'); w.box('metal', a, b, 2.42, 2.48, -.08, .01, 'dark');
    fr(a); fr(b); fr(door - .95); fr(door + .95); fr(door, PAVE, 2.45, .025); const n1 = max(1, round((door - .95 - a) / 1.9)), n2 = max(1, round((b - door - .95) / 1.9)); for (let i = 1; i < n1; i++) fr(a + (door - .95 - a) * i / n1, .5); for (let i = 1; i < n2; i++) fr(door + .95 + (b - door - .95) * i / n2, .5);
    for (const q of [-.12, .12]) w.box('metal', door + q - .02, door + q + .02, .9, 1.5, .02, .07, 'steel');
    // fascia sign
    w.box('stone', a - .15, b + .15, y1 + .06, top, -.2, .06, S.bg); w.pic(signMat(signTex(S, W, .82)), m, y1 + .52, .075, W, .82);
    if (S.k === 'mart' || S.k === 'store') {
      const t1 = flat(shelves('food', 3 + a)), t2 = flat(fridge(8 + a)); w.pic(t2, m, 1.5, -dp + .06, W - .3, 2.6);
      for (let s = a + 1.2; s < b - .8; s += 2.3) { if (Math.abs(s - door) < .9) continue; w.box('room', s - .32, s + .32, .15, 1.62, -4.2, -1.3, '#e6e4de'); for (const q of [-1, 1]) w.pic(t1, s + q * .335, .92, -2.75, 2.8, 1.4, q * -PI / 2 * 1); w.pic(t1, s, .92, -1.29, .62, 1.4); }
      w.box('room', b - 2.2, b - .4, .15, 1.15, -1.25, -.55, '#c63a30'); w.box('room', b - 1.5, b - 1.1, 1.15, 1.5, -1.0, -.8, 'dark');
      const pos = tex(256, 340, (x, W, H) => { x.fillStyle = '#f6c51f'; x.fillRect(0, 0, W, H); x.fillStyle = '#d2232a'; x.fillRect(0, 0, W, 92); x.fillStyle = '#fff'; x.font = '800 58px Figtree,Arial'; x.textAlign = 'center'; x.fillText('OPEN', W / 2, 66); x.fillStyle = '#16181a'; x.font = '700 38px Figtree,Arial'; x.fillText('Drinks', W / 2, 156); x.fillText('Snacks', W / 2, 212); x.fillText('Coffee', W / 2, 268); });
      if (S.k === 'store') w.pic(signMat(pos), a + .7, 1.6, -.02, .8, 1.06);
      if (S.k === 'mart') { for (const [y, c] of [[1.16, '#ee6a26'], [1.12, '#f3c52e'], [1.08, '#ee6a26']]) w.box('light', a + 2.6, b - .1, y, y + .03, -.03, -.02, c); w.pic(signMat(tex(400, 170, (x, W, H) => { x.fillStyle = '#101112'; x.fillRect(0, 0, W, H); x.shadowColor = '#ff2a1a'; x.shadowBlur = 22; x.strokeStyle = '#ff5a44'; x.lineWidth = 7; x.font = '700 110px Figtree,Arial'; x.textAlign = 'center'; x.strokeText('OPEN', W / 2, 122); })), b - 1.2, 2.2, -.12, 1.5, .64); for (let k = 0; k < 5; k++) w.box('metal', m - .3, m + .3, .5 + k * .3, .52 + k * .3, -1, -.6, 'steel'); w.box('metal', m - .02, m + .02, .15, 1.9, -.82, -.78, 'steel'); }
      const atm = tex(128, 256, (x, W, H) => { x.fillStyle = '#1d4e8f'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = '800 44px Arial'; x.textAlign = 'center'; x.fillText('ATM', 64, 50); x.fillStyle = '#9fd4e8'; x.fillRect(24, 74, 80, 52); x.fillStyle = '#c9ced2'; x.fillRect(24, 140, 80, 40); x.fillStyle = '#111'; x.fillRect(24, 200, 80, 8); }); w.pic(signMat(atm), b - .55, 1.15, -.02, .7, 1.6);
    } else if (wineShop) {
      const t1 = flat(shelves('wine', 11)), t2 = flat(fridge(77)); w.pic(t2, m, 1.55, -dp + .06, W - .3, 2.7); w.pic(t1, a + .08, 1.5, -2.8, 5, 2.6, PI / 2); w.pic(t1, b - .08, 1.5, -2.8, 5, 2.6, -PI / 2);
      for (const s of [a + 1.7, b - 1.8]) { for (let i = 0; i < 3; i++) w.box('room', s - .75 + i * .08, s + .75 - i * .08, .15 + i * .36, .49 + i * .36, -2.6 + i * .1, -1.2 - i * .1, i % 2 ? '#a9763f' : '#c08a4f'); for (let i = 0; i < 9; i++) w.geo('room', new THREE.CylinderGeometry(.045, .05, .3, 8), s - .5 + (i % 5) * .25, 1.38, -1.7 - floor(i / 5) * .3, pickc(WINE, i + s)); }
      w.box('room', m + 1.2, m + 3, .15, 1.15, -4.2, -3.5, '#f3632a');
    } else if (S.k === 'sushi') {
      w.box('room', a + .5, b - .5, .15, 1.15, -3.6, -2.9, '#b98a56'); w.box('clear', a + .7, b - .7, 1.15, 1.6, -3.5, -3.0, '#dfeef0'); for (let i = 0; i < 16; i++) w.box('room', a + .9 + i * .38, a + 1.15 + i * .38, 1.16, 1.26, -3.4, -3.1, pickc(['#e8653a', '#f4f1ea', '#2c3a2a', '#efb04a'], i));
      const menu = tex(512, 128, (x, W, H) => { x.fillStyle = '#121314'; x.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { x.fillStyle = pickc(['#e8653a', '#efb04a', '#7fae5a', '#e9e2d2'], i); x.fillRect(10 + i * 126, 12, 108, 60); x.fillStyle = '#ddd'; for (let j = 0; j < 3; j++) x.fillRect(10 + i * 126, 82 + j * 13, 90 - j * 18, 6); } }); w.pic(flat(menu), m, 2.6, -dp + .08, 5, 1.2);
      for (let i = 0; i < 4; i++) stool(w, a + 1.2 + i * 1.7, -.8);
    } else if (S.k === 'barber') {
      for (let i = 0; i < 2; i++) { const s = a + 1.3 + i * 2; w.box('room', s - .3, s + .3, .55, .7, -3.2, -2.6, '#7a1f1c'); w.box('room', s - .3, s + .3, .7, 1.4, -2.7, -2.58, '#7a1f1c'); w.geo('metal', new THREE.CylinderGeometry(.06, .22, .5, 12), s, .4, -2.9, 'steel'); w.pane('glass', s - .55, s + .55, 1.1, 2.4, -dp + .1, '#9fb0b6'); }
      const pole = tex(64, 256, (x, W, H) => { x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, W, H); for (let i = -2; i < 6; i++) { for (const [c, d] of [['#c62a2a', 0], ['#24539b', 32]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, i * 64 + d); x.lineTo(64, i * 64 + d - 40); x.lineTo(64, i * 64 + d - 24); x.lineTo(0, i * 64 + d + 16); x.fill(); } } }); const q = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .8, 16), signMat(pole)), [x, z] = w.at(a + .1, .22); q.position.set(x, 2.1, z); scene.add(q);
    } else if (S.k === 'lobby') {
      w.box('stone', m - 1.6, m + 1.6, .15, 1.2, -4.3, -3.6, '#4a4642'); w.box('stone', m - 1.7, m + 1.7, 1.2, 1.26, -4.35, -3.5, 'slab'); w.box('room', a + .4, a + 2, .15, .6, -2.4, -1.6, '#6e4b34'); w.box('room', a + .4, a + 2, .6, 1, -2.5, -2.38, '#6e4b34'); for (let i = 0; i < 6; i++) w.box('room', a + .8 + i * 1.3, a + 1.6 + i * 1.3, .2, 3.3, -dp + .02, -dp + .1, i % 2 ? '#8b6b4c' : '#a07d5a');
      for (const s of [door - 1.6, door + 1.6]) { w.geo('stone', new THREE.CylinderGeometry(.32, .24, .6, 14), s, .45, .7, '#55585a'); plant(w, s, .75, .7, .5); }
      const oaks = tex(220, 90, (x, W, H) => { x.fillStyle = '#2b2622'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = '600 50px Figtree,Arial'; x.textAlign = 'center'; x.fillText('OAKS', W / 2, 62); }); w.pic(signMat(oaks), b - .9, 1.9, .03, 1.2, .5);
    }
  }
  const stool = (w, s, o) => { w.geo('metal', new THREE.CylinderGeometry(.17, .17, .05, 14), s, .78, o, 'timber'); w.geo('metal', new THREE.CylinderGeometry(.03, .16, .62, 8), s, .46, o, 'dark'); };
  const plant = (w, s, y, o, r) => { for (let i = 0; i < 16; i++) { const a = i * 2.4, q = new THREE.ConeGeometry(.07, r * 1.7, 4).scale(1, 1, .25).translate(0, r * .85, 0).rotateX(.25 + .75 * hash(i + s)).rotateY(a); w.geo('stone', q, s, y, o, i % 2 ? '#4f7a38' : '#6a9548'); } };
  const table = (w, s, o, umb, ch = 'timber') => {
    w.geo('metal', new THREE.CylinderGeometry(.36, .36, .035, 20), s, .89, o, '#d8d3c8'); w.geo('metal', new THREE.CylinderGeometry(.03, .03, .72, 8), s, .52, o, 'dark'); w.geo('metal', new THREE.CylinderGeometry(.22, .24, .03, 16), s, .17, o, 'dark');
    for (const q of [-.72, .72]) { w.box('metal', s + q - .2, s + q + .2, .58, .62, o - .2, o + .2, ch); w.box('metal', s + q * 1.27 - .02, s + q * 1.27 + .02, .62, 1.02, o - .2, o + .2, ch); for (const [i, j] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) w.box('metal', s + q + i - .015, s + q + i + .015, .15, .6, o + j - .015, o + j + .015, 'dark'); }
    if (umb) { w.geo('metal', new THREE.CylinderGeometry(.025, .025, 2.3, 8), s, 1.3, o, 'steel'); w.geo('stone', new THREE.ConeGeometry(1.35, .5, 8, 1, true), s, 2.55, o, umb); w.geo('stone', new THREE.ConeGeometry(1.33, .48, 8, 1, true).scale(-1, 1, 1), s, 2.53, o, '#33302c'); }
  };

  /* ----- 26 Felix Street: podium with shops, curved tower above ----- */
  const P = H.podium, T = H.tower;
  if (P && T) {
    begin(-18, 0, 24); const f = wall(-32.9, -27.2, 5.4, 16, -30, 15);
    edges(P, w => {
      const street = Math.abs(w.L - f.L) < .5 && w.n[0] > 0, mary = w.n[1] < -.5 && w.L > 20, q = street ? f : w;
      const n = max(1, round(q.L / 4.8)), st = q.L / n;
      if (!street) { q.box('stone', 0, q.L, 0, 6.1, -.35, 0, mary ? 'black' : 'grey'); if (mary) for (let i = 0; i < n; i++) { const c = i === 0 || i === n - 1; q.pane('glass', i * st + .4, (i + 1) * st - .4, .4, 3.2, .02, '#2c3436'); q.box('metal', i * st + .3, (i + 1) * st - .3, 3.2, 3.3, -.02, .06, 'dark'); if (c && hypot(q.at((i + .5) * st, 0)[0] + 32.9, q.at((i + .5) * st, 0)[1] + 27.2) < 4) q.pic(signMat(signTex(SHOPS[0], 4, .62)), (i + .5) * st, 3.62, .05, 4, .62); } }
      else { SHOPS.filter(s => s.k !== 'park').forEach(s => shop(q, s, 4.1)); for (const s of [.25, ...SHOPS.slice(0, -1).map((s, i) => (s.b + SHOPS[i + 1].a) / 2), q.L - .4]) q.box('stone', s - .42, s + .42, 0, 4.2, -.6, .05, 'black'); q.box('stone', 0, q.L, 4.1, 6.1, -.6, .06, 'black'); for (let i = 1; i < q.L / 2.4; i++) q.box('metal', i * 2.4 - .01, i * 2.4 + .01, 4.3, 6.05, .05, .07, '#2c2f31'); }
      // above the awning: raw concrete panels and teal glass in a grey grid
      const lo = 6.5, hi = 15; q.box('stone', 0, q.L, 6.1, hi, -1.2, -.12, '#7b7c79');
      for (let i = 0; i < n; i++) {
        const a = i * st, b = a + st, glassy = (i % 5) !== 1 && (i % 5) !== 4;
        if (!glassy) { for (let l = 0; l < 3; l++) q.box('stone', a + .015, b - .015, lo + l * 2.85 + .015, lo + (l + 1) * 2.85 - .015, -.2, .1, l % 2 ? '#8b8c88' : '#828380'); continue; }
        q.pane('glass', a, b, lo - .3, hi, -.02, (street || mary) ? '#3f8f98' : '#53777b'); for (let l = 0; l <= 6; l++) q.box('metal', a, b, lo + l * 1.42 - .035, lo + l * 1.42 + .035, -.05, .07, '#8f9698'); for (let k = 0; k <= 3; k++) q.box('metal', a + k * st / 3 - .035, a + k * st / 3 + .035, lo - .3, hi, -.05, .07, '#8f9698');
      }
      if (street) for (const s of [11, 30]) q.box('metal', s, s + 5.5, 7.1, 7.32, .15, .4, '#b3261f');
    });
    // tall metal awning at the top of the ground floor, then a low lit soffit over the shopfronts
    const mw = wall(-32.9, -27.2, -53.6, -9, -30, 0);
    for (const [w, L] of [[f, 47.6], [mw, mw.L]]) { w.box('metal', -2.9, L, 5.98, 6.1, 0, 2.9, '#3b3e40'); w.box('metal', -3, L, 5.92, 6.42, 2.82, 3, '#c3c6c8'); for (let s = -1; s < L; s += 3.2) w.geo('light', new THREE.CylinderGeometry(.11, .11, .03, 14), s, 5.97, 1.5, '#ffe9c4'); for (let s = 0; s < L; s += 3.2) w.box('metal', s - .008, s + .008, 5.93, 6.41, 3, 3.004, '#7f8487'); }
    f.box('metal', 0, 47.4, 4.02, 4.14, 0, .95, '#d9d8d3'); for (let s = 1; s < 47; s += 1.7) f.geo('light', new THREE.CylinderGeometry(.06, .06, .02, 10), s, 4.01, .5, '#fff0cf');
    // car park mouth
    const cp = SHOPS.at(-1); f.box('room', cp.a, cp.b, 0, 4.1, -9, -8.9, '#1d1f20'); f.box('room', cp.a, cp.a + .1, 0, 4.1, -9, 0, '#55585a'); f.box('room', cp.b - .1, cp.b, 0, 4.1, -9, 0, '#55585a'); f.box('room', cp.a, cp.b, 3.4, 3.5, -9, -.2, '#6b6d6e'); f.box('stone', cp.a, cp.b, 3.4, 4.2, -.3, .06, 'dark'); f.pic(signMat(signTex(cp, 6, .8)), (cp.a + cp.b) / 2, 3.8, .08, 6, .75);
    for (let i = 0; i < 3; i++) f.box('light', cp.a + 1.5, cp.b - 1.5, 3.36, 3.4, -2 - i * 2.4, -1.85 - i * 2.4, '#f4f6ff'); f.box('metal', cp.a + .9, cp.a + 1.05, .15, 1.1, -.9, -.75, '#f0c430'); f.box('metal', cp.a + 1, cp.b - 1.2, 1.0, 1.08, -.86, -.8, '#e9e6de');
    const hr = tex(256, 64, (x, W, H) => { x.fillStyle = '#f3cf3a'; x.fillRect(0, 0, W, H); x.fillStyle = '#111'; x.font = '700 34px Arial'; x.textAlign = 'center'; x.fillText('MAX 2.1 m', W / 2, 44); }); f.pic(signMat(hr), (cp.a + cp.b) / 2, 3.1, .02, 2.4, .5);
    cap(P, 15.05, 'grey'); f.box('stone', 0, f.L, 15, 15.9, -.2, .28, 'slab');
    // the tower, storey by storey: white slabs, blade walls, deep balconies with glass rails
    begin(-26, 0, 17); const y0 = 15, fh = 3.05, N = 37;
    edges(T, (w, i) => {
      const n = max(1, round(w.L / 3.9)), st = w.L / n, back = i >= 10 || i === 0;
      w.box('stone', 0, w.L, y0, y0 + N * fh, -2.2, -1.75, back ? 'white' : '#6d7476'); if (back) w.box('stone', 0, w.L, y0, y0 + N * fh, -1.75, -.1, 'white');
      for (let b = 0; b < n; b++) { const a = b * st, solid = (b + i) % 4 === 1 && !back; if (back) { for (let l = 0; l < N; l++) w.pane('glass', a + st * .3, a + st * .7, y0 + l * fh + .9, y0 + l * fh + 2.5, -.08, '#33444a'); continue; } w.pane('glass', a, a + st, y0, y0 + N * fh, -1.7, '#4c6a6c'); w.box('stone', a - .13, a + .13, y0, y0 + N * fh, -1.75, b ? .25 : .1, 'white'); if (solid) { w.box('stone', a + st * .12, a + st * .56, y0, y0 + N * fh, -1.6, -.2, 'white'); } w.box('metal', a + st * .75 - .03, a + st * .75 + .03, y0, y0 + N * fh, -1.7, -1.64, 'dark'); }
      for (let l = 0; l <= N; l++) { const y = y0 + l * fh; w.box('stone', -.1, w.L + .1, y - .13, y + .13, -1.8, back ? .02 : .3, 'slab'); if (l < N && !back) { w.pane('clear', 0, w.L, y + .13, y + 1.12, .22, '#bfe0dc'); w.box('metal', 0, w.L, y + 1.12, y + 1.17, .19, .25, 'steel'); if (hash(l * 7 + i) < .3) { const s = w.L * hash(l + i * 3) * .8 + .3; w.box('stone', s, s + .5, y + .13, y + .75, -.9, -.4, hash(l) < .5 ? '#5f8a44' : '#7a5a40'); } } }
    });
    const top = y0 + N * fh; cap(T, top + .1, 'grey'); edges(T, w => w.box('stone', 0, w.L, top, top + 1.4, -.3, .3, 'slab')); g.stone.box(-26, top + 3, 1, 14, 6, 12, col(C.pale)); g.stone.box(-26, top + 6.4, 1, 16, .5, 14, col(C.slab));
    const nm = signMat(tex(512, 128, (x, W, H) => { x.fillStyle = '#6d6a64'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = '600 92px Figtree,Arial'; x.textAlign = 'center'; x.fillText('FELIX', W / 2, 96); })); f.pic(nm, 37, 5.1, .1, 2.6, .65);
  }

  /* ----- 10 Felix Street: precast frame, bronze window pairs, Boardroom Cafe at street level ----- */
  const Q = H.ten; if (Q) {
    begin(13, 36, 18); const f = wall(10.7, 19.5, 25.5, 36.3, 8, 36), fl = 4.05, y0 = 4.5, N = 10;
    edges(Q, w => {
      const n = max(1, round(w.L / 3.3)), st = w.L / n, s26 = Math.abs(w.L - f.L) < .3 && w.n[0] > 0; w.box('stone', 0, w.L, y0, 45, -.9, -.5, '#3c3a37'); w.pane('glass', 0, w.L, y0, 45, -.48, '#3a4448');
      for (let l = 0; l < N; l++) { const y = y0 + l * fl; w.box('stone', -.02, w.L + .02, y, y + 1.45, -.6, .1, 'precast'); w.box('stone', -.02, w.L + .02, y + 1.45, y + 1.53, -.5, .2, 'precast2'); if (w.L > 2.5) for (let i = 0; i < n; i++) { const a = i * st + .32, b = (i + 1) * st - .32, t = y + 1.53, u = y + 3.75; for (const [p, q, r, s] of [[a, b, t, t + .11], [a, b, u - .11, u], [a, a + .11, t, u], [b - .11, b, t, u], [(a + b) / 2 - .08, (a + b) / 2 + .08, t, u]]) w.box('metal', p, q, r, s, -.5, -.36, 'bronze'); } w.box('stone', 0, w.L, y + 3.75, y + fl, -.6, 0, 'precast'); }
      for (let i = 0; i <= n; i++) w.box('stone', max(-.02, i * st - .32), min(w.L + .02, i * st + .32), y0, 45, -.6, .24, 'precast2');
      w.box('stone', -.05, w.L + .05, 45, 46.2, -.5, .28, 'precast');
      if (!s26) { w.box('stone', 0, w.L, 0, y0, -.4, -.05, 'precast2'); if (w.L > 9) for (let i = 0; i < n; i++) { w.pane('glass', i * st + .4, (i + 1) * st - .4, .6, 3.3, .0, '#3a4448'); } }
    });
    cap(Q, 45.1, 'grey'); g.stone.box(8, 47.6, 38, 10, 4, 8, col(C.precast2));
    // cafe, lobby, restaurant
    const cafe = { a: .5, b: 10.2, n: 'BOARDROOM CAFE', bg: '#1d2023', fg: '#f3ede0' }, meh = { a: 16, b: f.L - .4, n: 'MEHEK', bg: '#5a1f22', fg: '#efc56a' };
    for (const [S, dp] of [[cafe, 6.5], [{ a: 10.8, b: 15.4 }, 7], [meh, 5]]) {
      f.box('room', S.a, S.b, .02, .18, -dp, 0, S.n ? '#8a7f70' : '#6f6b66'); f.box('room', S.a, S.b, 3.5, 3.6, -dp, 0, '#dcd9d2'); f.box('room', S.a, S.b, 0, 3.6, -dp - .1, -dp, S === cafe ? '#efeeea' : S.n ? '#6a2b26' : '#b3a794'); for (const [p, q] of [[S.a, S.a + .08], [S.b - .08, S.b]]) f.box('room', p, q, 0, 3.6, -dp, 0, S === cafe ? '#efeeea' : '#a89a86');
      f.pane('clear', S.a, S.b, .2, 3.25, -.05, '#cfe0e2'); f.box('metal', S.a, S.b, 3.2, 3.32, -.1, .03, 'bronze'); f.box('metal', S.a, S.b, .15, .28, -.1, .03, 'bronze'); const k = round((S.b - S.a) / 1.9); for (let i = 0; i <= k; i++) f.box('metal', S.a + (S.b - S.a) * i / k - .04, S.a + (S.b - S.a) * i / k + .04, .15, 3.3, -.1, .03, 'bronze');
      f.box('stone', S.a - .3, S.b + .3, 3.3, 4.5, -.3, .1, S.bg || 'precast'); if (S.n) f.pic(signMat(signTex(S, S.b - S.a, .75)), (S.a + S.b) / 2, 3.85, .12, S.b - S.a, .75);
      for (let s = S.a + 1; s < S.b; s += 1.7) f.geo('light', new THREE.SphereGeometry(.12, 12, 8), s, 2.75, -1.6, '#ffd59a'), f.box('room', s - .01, s + .01, 2.85, 3.5, -1.61, -1.59, 'dark');
    }
    for (const s of [.2, 10.5, 15.7, f.L - .15]) f.box('stone', s - .3, s + .3, 0, 4.5, -.6, .24, 'precast2');
    const dp = 6.5, oak = tex(512, 512, (x, W, H) => { for (let r = 0; r < 16; r++) for (let q = -1; q < 5; q++) { const i = r * 7 + q; x.fillStyle = `hsl(${32 + 5 * hash(i)} ${36 + 8 * hash(i + 5)}% ${50 + 14 * hash(i + 9)}%)`; x.fillRect(q * 128 + (r % 3) * 43, r * 32, 127, 31); x.strokeStyle = '#6b4a2618'; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(q * 128 + (r % 3) * 43, r * 32 + 5 + k * 7); x.lineTo(q * 128 + (r % 3) * 43 + 127, r * 32 + 7 + k * 7); x.stroke(); } } }); oak.wrapS = oak.wrapT = THREE.RepeatWrapping; oak.repeat.set(4, 3);
    const fl0 = f.pic(flat(oak), (cafe.a + cafe.b) / 2, .19, -dp / 2, cafe.b - cafe.a, dp); fl0.rotation.set(-PI / 2, 0, atan2(f.n[0], f.n[1])); 
    f.box('room', cafe.a, 5.6, .18, 3.5, -dp, -dp + .06, '#a3121c'); f.box('room', 5.6, cafe.b, 1.1, 3.5, -dp, -dp + .06, '#e8cc12'); f.box('room', 5.6, cafe.b, .18, 1.1, -dp, -dp + .06, '#efeeea');
    const fr = flat(fridge(41)); f.pic(fr, 1.75, 1.2, -dp + .5, 2.2, 1.95); f.box('room', .62, 2.9, .18, 2.7, -dp, -dp + .48, '#1b1c1e'); f.pic(signMat(tex(440, 90, (x, W, H) => { x.fillStyle = '#d8141f'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = '700 40px Figtree,Arial'; x.textAlign = 'center'; x.fillText('Cold drinks', W / 2, 58); })), 1.75, 2.42, -dp + .5, 2.2, .42);
    f.box('room', 5.4, 9.6, .18, 1.02, -4.1, -3.4, '#1d1816'); f.box('metal', 5.35, 9.65, 1.02, 1.06, -4.15, -3.36, 'steel'); f.box('clear', 5.5, 9.5, 1.06, 1.5, -4.05, -3.42, '#dfeef0'); f.box('metal', 5.5, 9.5, 1.5, 1.53, -4.05, -3.7, 'steel'); for (const s of [5.5, 7.5, 9.5]) f.box('metal', s - .02, s + .02, 1.06, 1.52, -4.05, -3.42, 'steel'); for (let i = 0; i < 18; i++) f.box('room', 5.7 + i * .21, 5.84 + i * .21, 1.08, 1.2, -3.95 + (i % 2) * .22, -3.8 + (i % 2) * .22, pickc(['#c98b4a', '#e2b777', '#7a4526', '#e9d9b8', '#b9502c'], i));
    f.box('metal', 8.4, 9.3, 1.06, 1.5, -5.4, -4.9, 'steel'); f.box('room', 7.8, 9.7, .18, 1.06, -5.6, -4.8, '#8f9498'); for (let i = 0; i < 5; i++) f.geo('room', new THREE.CylinderGeometry(.045, .035, .3 + .1 * (i % 2), 10), 7.95 + i * .11, 1.22, -5.2, i % 2 ? '#d86a5f' : '#efeae0');
    const coral = flat(tex(640, 128, (x, W, H) => { x.fillStyle = '#d3654f'; x.fillRect(0, 0, W, H); x.strokeStyle = '#efc7b4'; for (let i = 0; i < 46; i++) { const a = hash(i) * W, b = hash(i + 60) * H, r = 7 + 17 * hash(i + 90); x.lineWidth = 1.6; for (const k of [1, .72, .4]) { x.beginPath(); x.arc(a, b, r * k, 0, 7); x.stroke(); } x.setLineDash([2, 4]); x.beginPath(); x.arc(a, b, r * 1.18, 0, 7); x.stroke(); x.setLineDash([]); } })); f.box('room', 5.3, 9.7, 2.6, 3.5, -4.3, -3.62, '#d3654f'); f.pic(coral, 7.5, 3.05, -3.6, 4.4, .88);
    f.pic(flat(tex(300, 400, (x, W, H) => { x.fillStyle = '#1b1d1e'; x.fillRect(0, 0, W, H); x.strokeStyle = '#b9b4aa'; x.lineWidth = 10; x.strokeRect(5, 5, W - 10, H - 10); x.fillStyle = '#f0a04b'; x.font = 'italic 700 46px Figtree,Arial'; x.textAlign = 'center'; x.fillText('Catering', W / 2, 66); x.fillStyle = '#e8e4da'; x.font = 'italic 500 30px Figtree,Arial'; ['Sandwiches', 'Breads', 'Hot or cold', 'Cheese & fruit', 'Cakes'].forEach((t, i) => x.fillText(t, W / 2, 128 + i * 50)); })), 6.6, 1.95, -dp + .08, 1.1, 1.46);
    for (const [s, o] of [[2.2, -1.6], [4.4, -2.7], [7.4, -1.5], [3, -4]]) table(f, s, o, 0, '#e2761c');
    for (let i = 0; i < 4; i++) table(f, 1.5 + i * 2.6, 1.05, i % 2 ? 0 : '#2c3a3a', '#e2761c'); f.geo('stone', vert([1.5, .5, .4]), 11.6, .4, .5, '#3d4143'); plant(f, 11.3, .6, .5, .45); plant(f, 11.9, .6, .5, .5);
    // A-frame board and a small projecting sign
    const bo = signMat(tex(200, 300, (x, W, H) => { x.fillStyle = '#17191a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#a9763f'; x.lineWidth = 14; x.strokeRect(7, 7, W - 14, H - 14); x.fillStyle = '#f3ede0'; x.font = '700 40px Figtree,Arial'; x.textAlign = 'center'; x.fillText('Boardroom', 100, 90, 160); x.fillText('Cafe', 100, 138); x.font = '600 28px Figtree,Arial'; x.fillText('Coffee', 100, 200); x.fillText('Mon to Fri', 100, 238); })); const b1 = f.pic(bo, 10.6, .68, 1.5, .62, .95, PI / 2.4); b1.rotation.x = -.12; const b2 = f.pic(bo, 10.55, .68, 1.42, .62, .95, PI / 2.4 + PI); b2.rotation.x = -.12;
    // 10 on the lobby
    f.pic(signMat(tex(300, 110, (x, W, H) => { x.fillStyle = C.precast; x.fillRect(0, 0, W, H); x.fillStyle = '#2b2622'; x.font = '700 58px Figtree,Arial'; x.textAlign = 'center'; x.fillText('10 FELIX', W / 2, 76); })), 13.1, 3.9, .12, 2.6, .85); f.box('stone', 11.4, 14.8, .15, 1.2, -5.6, -5, '#3a3835');
  }

  /* ----- Naldham House: three rendered storeys, arches, balustrade, octagonal tower with cupola ----- */
  const R = H.naldham; if (R) {
    begin(0, -48, 17); const h1 = 5.2, h2 = 9.8, h3 = 13.6, cr = 'heritage', cr2 = 'heritage2';
    const arch = (w, s, y0, wd, ht, o) => { const r = wd / 2; w.pane('glass', s - r, s + r, y0, y0 + ht - r, o, '#33393a'); const sh = new THREE.CircleGeometry(r, 16, 0, PI); w.geo('glass', sh, s, y0 + ht - r, o, '#33393a'); w.geo('stone', new THREE.TorusGeometry(r + .06, .1, 6, 18, PI), s, y0 + ht - r, o + .06, cr); w.geo('stone', vert([.26, .42, .2]), s, y0 + ht + .1, o + .12, cr); w.box('metal', s - .03, s + .03, y0, y0 + ht - .05, o, o + .05, '#efe9dc'); w.box('metal', s - r, s + r, y0 + ht - r - .04, y0 + ht - r + .02, o, o + .05, '#efe9dc'); };
    const column = (w, s, y0, h, o, r) => { w.geo('stone', new THREE.CylinderGeometry(r * .84, r, h - .5, 14), s, y0 + h / 2 - .05, o, cr); w.box('stone', s - r * 1.4, s + r * 1.4, y0, y0 + .22, o - r * 1.4, o + r * 1.4, cr); w.box('stone', s - r * 1.5, s + r * 1.5, y0 + h - .26, y0 + h, o - r * 1.5, o + r * 1.5, cr); for (const q of [-1, 1]) w.geo('stone', new THREE.CylinderGeometry(.1, .1, r * 2.4, 10).rotateX(PI / 2), s + q * r * 1.15, y0 + h - .32, o, cr); };
    edges(R, w => {
      if (w.L < 5) { w.box('stone', 0, w.L, 0, 14.6, -.4, 0, cr); if (w.L > 1.8) for (const y of [.9, 5.9, 10.4]) arch(w, w.L / 2, y, min(1.1, w.L * .45), 2.6, .03); } else {
        const n = max(2, round(w.L / 3.15)), st = w.L / n, deep = w.L > 12; w.box('stone', 0, w.L, 0, 14, deep ? -1.9 : -.5, deep ? -1.6 : -.08, cr2);
        for (let i = 0; i < n; i++) { const s = (i + .5) * st, o = deep ? -1.57 : -.05; arch(w, s, .3, 1.55, 3.7, o); w.pane('glass', s - .7, s + .7, h1 + .45, h1 + 3.4, o, '#33393a'); w.box('metal', s - .03, s + .03, h1 + .45, h1 + 3.4, o, o + .05, '#efe9dc'); w.box('metal', s - .7, s + .7, h1 + 2.4, h1 + 2.46, o, o + .05, '#efe9dc'); arch(w, s, h2 + .6, 1.35, 2.75, -.02); if (deep) { w.box('stone', s - st / 2 + .2, s + st / 2 - .2, h1 + 1.05, h1 + 1.18, -.3, .05, cr); for (let k = 0; k < 9; k++) w.geo('stone', new THREE.CylinderGeometry(.05, .085, .8, 7), s - st / 2 + .45 + k * (st - .9) / 8, h1 + .65, -.12, cr); } }
        w.box('stone', 0, w.L, h2 + .3, h3, -1.9, -.06, cr2); if (deep) { w.box('stone', 0, w.L, h1 - .35, h1 + .25, -1.9, .1, cr); w.box('stone', 0, w.L, 0, .32, -1.9, .1, '#8f887b'); for (let i = 0; i <= n; i++) { const s = min(w.L - .3, max(.3, i * st)); column(w, s, .32, h1 - .65, -.15, .27); for (const q of i && i < n ? [-.24, .24] : [0]) column(w, s + q, h1 + .25, h2 - h1 - .3, -.15, .17); } } else for (let i = 0; i <= n; i++) w.box('stone', max(0, i * st - .22), min(w.L, i * st + .22), 0, h3, -.1, .12, cr);
        for (let i = 0; i <= n; i++) for (const q of [-.3, .3]) w.box('stone', max(0, i * st + q - .12), min(w.L, i * st + q + .12), h2 + .3, h3 - .3, -.06, .12, cr);
        w.box('stone', -.15, w.L + .15, h2 - .15, h2 + .3, -1.9, .22, cr); w.box('stone', -.15, w.L + .15, h3 - .1, h3 + .35, -.4, .3, cr); w.box('stone', -.25, w.L + .25, h3 + .35, h3 + .6, -.4, .55, cr); for (let s = .3; s < w.L; s += .55) w.box('stone', s - .09, s + .09, h3 + .12, h3 + .35, .3, .5, cr);
        w.box('stone', 0, w.L, h3 + .6, h3 + .8, -.2, .15, cr); w.box('stone', 0, w.L, h3 + 1.55, h3 + 1.72, -.2, .15, cr); for (let s = .25; s < w.L; s += .33) w.geo('stone', new THREE.CylinderGeometry(.055, .09, .76, 7), s, h3 + 1.17, -.02, cr); for (let i = 0; i <= n; i++) w.box('stone', max(0, i * st - .25), min(w.L, i * st + .25), h3 + .6, h3 + 1.85, -.25, .2, cr);
        if (deep && w.n[1] < 0) { const t = tex(420, 70, (x, W, H) => { x.fillStyle = C.heritage; x.fillRect(0, 0, W, H); x.fillStyle = '#6b6253'; x.font = '600 46px Georgia,serif'; x.textAlign = 'center'; x.fillText('NALDHAM HOUSE', W / 2, 50); }); w.pic(signMat(t), w.L / 2, h2 + .1, .24, 4.2, .42); }
      }
    });
    cap(R, 14.2, '#6d6a66'); const tx = 13.6, tz = -57.4, oct = (r, y0, y1, c, r2 = r) => g.stone.add(new THREE.CylinderGeometry(r2, r, y1 - y0, 8).toNonIndexed().rotateY(PI / 8).translate(tx, (y0 + y1) / 2, tz), col(C[c] || c));
    oct(3.5, 0, 17.6, cr); oct(3.9, 17.6, 18, cr); oct(3.3, 18, 21, cr); oct(3.8, 21, 21.4, cr); for (let i = 0; i < 8; i++) { const a = i * PI / 4, w = wall(tx + cos(a) * 3.08 - sin(a) * .75, tz + sin(a) * 3.08 + cos(a) * .75, tx + cos(a) * 3.08 + sin(a) * .75, tz + sin(a) * 3.08 - cos(a) * .75, tx, tz); arch(w, .75, 18.4, .95, 2.2, .02); const v = wall(tx + cos(a) * 3.26 - sin(a) * .8, tz + sin(a) * 3.26 + cos(a) * .8, tx + cos(a) * 3.26 + sin(a) * .8, tz + sin(a) * 3.26 - cos(a) * .8, tx, tz); for (const y of [.8, 5.9, 10.4, 14.3]) arch(v, .8, y, 1.05, 2.7, .02); }
    g.metal.add(new THREE.LatheGeometry([[3.3, 0], [3.25, .5], [2.95, 1.4], [2.3, 2.4], [1.4, 3.1], [.7, 3.45], [.55, 3.6], [.55, 4.4], [.75, 4.5], [.3, 5], [.06, 5.3], [.05, 6.8], [0, 6.85]].map(p => new THREE.Vector2(...p)), 24).translate(tx, 21.4, tz), col('#7d8c88'));
  }

  /* ----- taxi rank: white tensile canopies on grey masts, yellow bay marks ----- */
  const V = H.canopy; if (V) {
    begin(12, -8, 26); const sheet = pbr({ roughness: .8, side: THREE.DoubleSide, envMapIntensity: .4 }, { cut: 1, key: 'sheet', color: STONE, emit: 'totalEmissiveRadiance+=vec3(1.,.86,.66)*uNight*.16;' }), q = new Geo(K); q.fill = { aC: [12, -8, 26] };
    const w = wall(1.6, -17, 29.4, 14.2, 40, -20), n = 5, st = w.L / n;                // street edge of the mapped canopy
    for (let i = 0; i < n; i++) { const N = 10, P = (u, v) => { const [x, z] = w.at((i + u) * st, .9 - v * 7.4), e = sin(u * PI); return [x, 5.2 + 1.5 * (v - .15) ** 2 + .9 * (1 - e) * (1 - v * .4) - .5 * sin(v * PI) * e, z]; };
      const at = (a, b) => P(a / N, b / N); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const c = [at(a, b), at(a + 1, b), at(a + 1, b + 1), at(a, b + 1)]; q.quad(...c, [0, 1, 0], col('#efede6')); } }
    for (let i = 0; i <= n; i++) { const s = i * st; for (const o of [-1.1, -1.5]) { w.box('metal', s - .05, s + .05, 0, 6.1, o - .05, o + .05, '#8d9499'); } for (let y = .7; y < 5.8; y += .55) w.box('metal', s - .03, s + .03, y, y + .05, -1.5, -1.1, '#8d9499'); w.box('metal', s - .06, s + .06, 6.0, 6.14, -6.4, .85, '#8d9499'); w.box('light', s - .12, s + .12, 5.35, 5.45, -.95, -.75, '#fff3d6'); w.box('stone', s - .35, s + .35, 0, .3, -1.7, -.9, '#6a6c6d'); }
    const g0 = q.build(); g0.computeVertexNormals(); mesh(g0, sheet);
    for (let s = 1; s < w.L; s += 5.6) { w.box('light', s, s + .1, .012, .02, 5.2, 6.0, '#d79a1a'); w.box('light', s - .35, s + .35, .012, .02, 5.2, 5.3, '#d79a1a'); }
  }
  flush();
  return { front: wall(-32.9, -27.2, 5.4, 16, -30, 15) };
}
