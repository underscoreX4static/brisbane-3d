// How a prepared car looks and drives: its colour, its finish, the glow under it, its figures. The rules are in tuning.js.
// Every copy of a car has a paint of its own, so that my colour never shows on somebody else's.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { NEONS, tuned } from './tuning.js';
const LOOK = { brillant: null, metal: [.24, .85, 1, .03], mat: [.62, .25, .02, .6], chrome: [.05, 1, 1, .02] };
let halo; const glow = () => halo ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#8a8a8a'); g.addColorStop(1, '#000000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const stock = c => c.stock ??= { S: c.S, c: c.paint.color.clone(), r: c.paint.roughness, m: c.paint.metalness, k: c.paint.clearcoat, q: c.paint.clearcoatRoughness };
// t: what the garage did to it, or nothing
export function dress(c, t) {
  if (!c?.paint?.color || !c.S) return; const key = JSON.stringify(t ?? 0); if (c.dressed === key || c.dressed === undefined && !t) return; c.dressed = key; const B = stock(c), P = c.paint, L = LOOK[t?.f] ?? [B.r, B.m, B.k, B.q];
  if (t?.c) P.color.set(t.c); else P.color.copy(B.c); [P.roughness, P.metalness, P.clearcoat, P.clearcoatRoughness] = L; c.S = tuned(B.S, t);
  let n = c.children.find(o => o.userData.neon); if (!t?.neon || !Object.hasOwn(NEONS, t.neon)) return void n?.removeFromParent();
  if (!n) { n = new THREE.Mesh(new THREE.PlaneGeometry((B.S.hw ?? .5) * 3.6, (B.S.L ?? 2.2) * 1.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); n.userData.neon = 1; n.position.y = .05; n.renderOrder = 2; c.add(n); } n.material.color.set(t.neon);
}
export function dressing(fleet) {
  const plain = fleet.copy; fleet.copy = src => { const B = src.paint?.color ? stock(src) : null, c = plain(src); if (!B) return c; c.children.find(o => o.userData.neon)?.removeFromParent();
    const m = src.paint.clone(); m.onBeforeCompile = src.paint.onBeforeCompile; m.customProgramCacheKey = src.paint.customProgramCacheKey; m.color.copy(B.c); [m.roughness, m.metalness, m.clearcoat, m.clearcoatRoughness] = [B.r, B.m, B.k, B.q]; c.traverse(o => { if (o.material === src.paint) o.material = m; }); c.paint = m; c.S = B.S; return c; };
}
// mine, the one a friend lent me, and those of the others
export function wardrobe(city, online) {
  const { garage } = city, tune = (o, k) => o && Object.hasOwn(o, k) ? o[k] : null; let n = 0;
  function all() {
    const M = online.me; if (!M) return; const T = M.inv?.tune, L = M.loan, of = L && online.players.get(L.of);
    if (!online.draft) for (const k in garage) dress(garage[k], online.own(k) ? tune(T, k) : L?.car === k ? tune(of?.tune, k) : null);
    for (const p of online.players.values()) for (const k in p.cars) dress(p.cars[k], tune(p.tune, k) ?? (M.lent?.[k]?.id === p.id ? tune(T, k) : null));
  }
  city.hooks.push(() => { if (n++ % 15 === 0) all(); }); return all;
}
