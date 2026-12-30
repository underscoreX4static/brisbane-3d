// Real blades of grass around the player: one patch that wraps around the camera and only grows where the map has lawn.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { U, AROUND, patch, lam, PAVE, hash, groundY } from './kit.js';
const [X0, Z0, W, H] = AROUND; U.uLawn ??= { value: null };
let rt = null;
// the lawns in squares of 4 m, read back from that map: 1 where there is, or may be, a blade of grass
const SQ = 4, NX = Math.ceil(W / SQ), NZ = Math.ceil(H / SQ); let grid = null;
// where the lawns are, seen from above
export function bakeLawn(r, lawns, small) {
  rt ??= new THREE.WebGLRenderTarget(small ? 1536 : 2048, Math.round((small ? 1536 : 2048) * H / W), { depthBuffer: false });
  const c = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 900), sc = new THREE.Scene(), m = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, toneMapped: false }); c.position.set(X0 + W / 2, 600, Z0 + H / 2); c.up.set(0, 0, -1); c.lookAt(c.position.x, 0, c.position.z); c.updateMatrixWorld();
  for (const o of lawns) for (const q of [o, ...o.children]) if (q.geometry.attributes.position) { const e = new THREE.Mesh(q.geometry, m); e.frustumCulled = false; sc.add(e); }
  const old = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), nu = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear(); r.render(sc, c); r.setRenderTarget(old); r.setClearColor(cc, ca); r.shadowMap.needsUpdate = nu; m.dispose(); U.uLawn.value = rt.texture;
  const w = rt.width, h = rt.height, S = 32, px = new Uint8Array(w * S * 4), G = new Uint8Array(NX * NZ); for (let y = 0; y < h; y += S) { const n = Math.min(S, h - y); r.readRenderTargetPixels(rt, 0, y, w, n, px); for (let j = 0; j < n; j++) { const q = Math.floor((h - .5 - y - j) / h * H / SQ) * NX; for (let i = 0, e = j * w * 4; i < w; i++, e += 4) if (px[e]) G[q + Math.floor((i + .5) / w * W / SQ)] = 1; } }
  grid = G;
}
const lawn = (x0, z0, x1, z1) => { const a = Math.max(0, Math.floor((x0 - X0) / SQ)), b = Math.min(NX - 1, Math.floor((x1 - X0) / SQ)), c = Math.max(0, Math.floor((z0 - Z0) / SQ)), d = Math.min(NZ - 1, Math.floor((z1 - Z0) / SQ)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (grid[j * NX + i]) return true; return false; };
export function makeGrass(scene, small) {
  const n = small ? 5200 : 12000, S = small ? 22 : 34, g = new THREE.InstancedBufferGeometry(), p = [], nn = [], c = [], o = new Float32Array(n * 4);
  for (let b = 0; b < 6; b++) { const a = b * 1.05 + hash(b), x = (hash(b + 3) - .5) * .20, z = (hash(b + 7) - .5) * .20, h = .6 + .5 * hash(b + 11), w = .010, l = .28 * hash(b + 17), ux = Math.cos(a) * w, uz = Math.sin(a) * w, lx = -Math.sin(a) * l, lz = Math.cos(a) * l, k = .85 + .3 * hash(b + 23); const P = [[x - ux, 0, z - uz], [x + ux, 0, z + uz], [x + lx * .3 + ux * .7, h * .55, z + lz * .3 + uz * .7], [x + lx * .3 - ux * .7, h * .55, z + lz * .3 - uz * .7], [x + lx, h, z + lz]]; for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4]) { p.push(...P[i]); nn.push(0, 1, 0); const t = .42 + .75 * P[i][1]; c.push(.115 * t * k, .185 * t * k, .040 * t); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); for (let i = 0; i < n * 4; i++) o[i] = Math.random(); // the tufts stand in tiles, one after the other: only the tiles in sight and on a lawn are drawn (look, below)
  const K = 10, side = S / K, tile = i => Math.min(K - 1, Math.floor(o[i * 4 + 1] * K)) * K + Math.min(K - 1, Math.floor(o[i * 4] * K)), put = Array.from({ length: K * K }, () => []); for (let i = 0; i < n; i++) put[tile(i)].push(o[i * 4], o[i * 4 + 1], o[i * 4 + 2], o[i * 4 + 3]); const tiles = put.map(a => new Float32Array(a)), iO = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); { let at = 0; for (const a of tiles) { iO.array.set(a, at); at += a.length; } } iO.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iO', iO); g.instanceCount = n;
  const m = patch(lam({ side: THREE.DoubleSide }), { key: 'grass', round: true, vs: `attribute vec4 iO;uniform sampler2D uLawn,uLit;uniform vec4 uLitB;uniform float uTime;varying float vT;\n`,
    pre: `vec2 gs=vec2(${S}.),gc=cameraPosition.xz+vec2(-viewMatrix[0][2],-viewMatrix[2][2])*${(S * .42).toFixed(1)},gp=mod(iO.xy*gs-gc,gs)-gs*.5+gc,gu=(gp-uLitB.xy)*uLitB.zw;float gd=distance(gp,cameraPosition.xz),gk=step(.96,texture2D(uLawn,vec2(gu.x,1.-gu.y)).r)*smoothstep(${(S * .92).toFixed(1)},${(S * .55).toFixed(1)},gd)*smoothstep(.96,1.,min(texture2D(uLawn,vec2(gu.x+uLitB.z*.8,1.-gu.y)).r,texture2D(uLawn,vec2(gu.x,1.-gu.y-uLitB.w*.8)).r));
      float ga=iO.z*6.283,gh=(.055+.075*iO.w)*gk;vT=transformed.y;vec3 gq=transformed;gq.xz=mat2(cos(ga),sin(ga),-sin(ga),cos(ga))*gq.xz*(1.3+gd*.05);gq.xz+=vec2(sin(uTime*1.7+gp.x*.6+gp.y*.3),cos(uTime*1.3+gp.y*.7))*.10*vT*vT;transformed=vec3(gp.x+gq.x*step(.01,gk),texture2D(uLit,gu).a+${(PAVE + .08).toFixed(2)}+gq.y*gh-.3*(1.-step(.01,gk)),gp.y+gq.z*step(.01,gk));\n`,
    fs: 'varying float vT;\n', color: 'diffuseColor.rgb*=mix(vec3(1.35,1.10,.8),vec3(1.),ns(vW.xz*.6))*(.75+.5*ns(vW.xz*.21+3.));glow=diffuseColor.rgb*uSunC*vT*pow(max(0.,dot(normalize(vW-cameraPosition),uSun)),2.)*1.2*(1.-uNight)*cityLight(vW,vec3(0.,1.,0.)).x;' });
  const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.receiveShadow = true; e.renderOrder = 1; e.isGrass = true; scene.add(e);
  // before each picture, for the camera about to look: the same sums as in the shader, tile by tile. Nothing that could be seen is left out. (The shader puts a tuft half a patch further than its number says, hence the S / 2.)
  const F = new THREE.Frustum(), V = new THREE.Matrix4(), B = new THREE.Box3(), was = new Uint8Array(K * K).fill(1), now = new Uint8Array(K * K), reach = S * .92, tall = new Map();      // tall: the ground of a tile, lowest and highest
  const ground = (x, z) => { const k = Math.round(x * 8) * 1e6 + Math.round(z * 8); let y = tall.get(k); if (!y) { const h = [0, .5, 1].flatMap(i => [0, .5, 1].map(j => groundY(x + i * side, z + j * side))); if (tall.size > 4000) tall.clear(); tall.set(k, y = [Math.min(...h) - 2, Math.max(...h) + 3]); } return y; };
  e.look = cam => {
    if (!grid) return; const M = cam.matrixWorld.elements, cx = M[12], cz = M[14], gx = cx - M[8] * S * .42, gz = cz - M[10] * S * .42; F.setFromProjectionMatrix(V.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let same = true;
    for (let j = 0, q = 0; j < K; j++) for (let i = 0; i < K; i++, q++) {
      let on = 0; for (let b = Math.ceil((gz - S - (j + 1) * side) / S); !on && b * S + j * side <= gz; b++) for (let a = Math.ceil((gx - S - (i + 1) * side) / S); !on && a * S + i * side <= gx; a++) {
        const x0 = a * S + S / 2 + i * side - 1, z0 = b * S + S / 2 + j * side - 1, x1 = x0 + side + 2, z1 = z0 + side + 2; if (Math.hypot(Math.max(x0 - cx, 0, cx - x1), Math.max(z0 - cz, 0, cz - z1)) > reach || !lawn(x0 - 1, z0 - 1, x1 + 1, z1 + 1)) continue; const [lo, hi] = ground(x0 + 1, z0 + 1); B.min.set(x0, lo, z0); B.max.set(x1, hi, z1); if (F.intersectsBox(B)) on = 1;
      }
      now[q] = on; if (on !== was[q]) same = false;
    }
    if (same) return; was.set(now); let at = 0; for (let q = 0; q < K * K; q++) if (now[q]) { iO.array.set(tiles[q], at); at += tiles[q].length; } g.instanceCount = at / 4; e.visible = at > 0; iO.clearUpdateRanges(); iO.addUpdateRange(0, at); if (at) iO.needsUpdate = true;
  };
  // every tile, as before (for tools/pre-unity/allege.cjs)
  e.all = () => { was.fill(1); let at = 0; for (const a of tiles) { iO.array.set(a, at); at += a.length; } g.instanceCount = n; e.visible = true; iO.clearUpdateRanges(); iO.needsUpdate = true; };
  return e;
}
