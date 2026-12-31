// Models packed by tools/pre-unity/meshopt.mjs (maille-*.bin): lighter to fetch, and with fewer triangles for when they are far away.
// If anything goes wrong the file it was made from is read instead. ?maille=0 in the address, or window.__maille = false: always the first file.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { MeshoptDecoder as D } from './meshopt.js';
const { tan, max, PI } = Math, on = () => globalThis.__maille ?? new URLSearchParams(globalThis.location?.search).get('maille') !== '0';
export const packed = { read: 0, lost: 0 };      // for the tests

export async function unpack(name) {
  if (!on() || !D.supported) return null;
  try {
    const [r] = await Promise.all([fetch(new URL(`maille-${name}.bin`, import.meta.url)), D.ready]); if (!r.ok) throw Error(`maille-${name} ${r.status}`);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); if (head.v !== 1) throw Error(`maille-${name}: version ${head.v}`);
    const points = ([at, l, n_, step]) => { const o = new Uint8Array(n_ * step); D.decodeVertexBuffer(o, n_, step, new Uint8Array(b, 4 + n + at, l)); return o; }, faces = ([at, l, n_]) => { const o = new Uint32Array(n_); D.decodeIndexBuffer(new Uint8Array(o.buffer), n_, 4, new Uint8Array(b, 4 + n + at, l)); return o; };
    const got = name === 'persos' ? people(head, points, faces) : car(head, points, faces); packed.read++; return got;
  } catch (e) { packed.lost++; console.warn('maille.js: first file instead', e); return null; }
}
function car(head, points, faces) {
  const geo = {}, t = new THREE.Color();
  for (const p of head.parts) {
    const n = p.p[2], q = new Uint16Array(points(p.p).buffer), m = new Int8Array(points(p.n).buffer), c8 = points(p.c), P = new Float32Array(n * 3), N = new Int8Array(n * 3), C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = p.min[k] + q[i * 4 + k] / 65535 * p.size[k]; N[i * 3 + k] = m[i * 4 + k]; } t.setRGB(c8[i * 4] / 255, c8[i * 4 + 1] / 255, c8[i * 4 + 2] / 255, THREE.SRGBColorSpace); C[i * 3] = t.r; C[i * 3 + 1] = t.g; C[i * 3 + 2] = t.b; }
    // the far triangles stand behind the full ones in one list, over the same points
    const full = faces(p.i), sets = [full, ...p.far.map(f => faces(f[1]))], all = new (n > 65535 ? Uint32Array : Uint16Array)(sets.reduce((s, a) => s + a.length, 0)), far = []; let at = 0; sets.forEach((a, i) => { all.set(a, at); far.push([i ? p.far[i - 1][0] : 0, at, a.length]); at += a.length; });
    const g = geo[p.k] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, full.length); if (far.length > 1) g.userData.far = far;
  }
  return { head, geo };
}
// what bd.js keeps of persos-bd.bin
function people({ n, p, a, r, f, far = [], ff }, points, faces) {
  const A = points(a), Q = new Int16Array(A.buffer), [nn, bb, cc, ww] = r.map(points), I8 = new Int8Array(nn.buffer), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), K = new Uint8Array(n), B = new Uint8Array(n * 3), W = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = Q[i * 4 + k] / 32767 * 2; N[i * 3 + k] = I8[i * 4 + k] / 127; B[i * 3 + k] = bb[i * 4 + k]; C[i * 3 + k] = cc[i * 4 + k] / 170; } K[i] = A[i * 8 + 6]; const u = ww[i * 4] / 255, v = ww[i * 4 + 1] / 255; W[i * 3] = u; W[i * 3 + 1] = v; W[i * 3 + 2] = max(0, 1 - u - v); }
  return { p, P, N, C, K, B, W, I: Uint16Array.from(faces(f)), far, F: ff ? Uint16Array.from(faces(ff)) : null };
}

// A mesh that draws fewer triangles when nobody can tell: only once the points that moved did so by less than a pixel.
// The choice is made for each picture and each copy, and nothing else of the car changes (collisions, seats and wheels never look at triangles)
const FINE = 1, EASE = .85, V = new THREE.Vector3(), E = new THREE.Vector3();
// how many metres one pixel covers, one metre away
export const grain = (cam, h) => cam.isPerspectiveCamera ? 2 * tan(cam.fov * PI / 360) / cam.zoom / h * FINE : 0;
function pick(o, cam, h, least = 0) {
  const g = o.geometry, L = g.userData.far; if (!L) return; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere;
  const px = max(0, V.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(E.setFromMatrixPosition(cam.matrixWorld)) - s.radius) * grain(cam, h);
  let k = 0; for (let i = 1; i < L.length; i++) if (L[i][0] <= px * (i > (o.lod ?? 0) ? EASE : 1)) k = i; o.lod = k; for (let i = k + 1; i < L.length; i++) if (L[i][0] <= least) k = i; g.setDrawRange(L[k][1], L[k][2]);
}
// a shadow is drawn on a grid: what moves by less than half a square of it cannot be told apart either
const seenBy = function (r, s, cam) { pick(this, cam, r.getRenderTarget()?.height ?? r.domElement.height); }, shaded = function (r, o, cam, sun) { pick(this, cam, r.domElement.height, sun.isOrthographicCamera ? (sun.right - sun.left) / sun.zoom / (r.getRenderTarget()?.width ?? 1e9) * .4 : 0); };
export const lighter = o => { if (o.geometry.userData.far) { o.onBeforeRender = seenBy; o.onBeforeShadow = shaded; } return o; };
export class FarMesh extends THREE.Mesh { }
FarMesh.prototype.onBeforeRender = seenBy; FarMesh.prototype.onBeforeShadow = shaded;
