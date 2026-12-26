// Real blades of grass around the player: one patch that wraps around the camera and only grows where the map has lawn.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { U, AROUND, patch, lam, PAVE, hash } from './kit.js';
const [X0, Z0, W, H] = AROUND; U.uLawn ??= { value: null };
let rt = null;
// where the lawns are, seen from above
export function bakeLawn(r, lawns, small) {
  rt ??= new THREE.WebGLRenderTarget(small ? 1536 : 2048, Math.round((small ? 1536 : 2048) * H / W), { depthBuffer: false });
  const c = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 900), sc = new THREE.Scene(), m = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, toneMapped: false }); c.position.set(X0 + W / 2, 600, Z0 + H / 2); c.up.set(0, 0, -1); c.lookAt(c.position.x, 0, c.position.z); c.updateMatrixWorld();
  for (const o of lawns) for (const q of [o, ...o.children]) if (q.geometry.attributes.position) { const e = new THREE.Mesh(q.geometry, m); e.frustumCulled = false; sc.add(e); }
  const old = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), nu = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear(); r.render(sc, c); r.setRenderTarget(old); r.setClearColor(cc, ca); r.shadowMap.needsUpdate = nu; m.dispose(); U.uLawn.value = rt.texture;
}
export function makeGrass(scene, small) {
  const n = small ? 5200 : 12000, S = small ? 22 : 34, g = new THREE.InstancedBufferGeometry(), p = [], nn = [], c = [], o = new Float32Array(n * 4);
  for (let b = 0; b < 6; b++) { const a = b * 1.05 + hash(b), x = (hash(b + 3) - .5) * .20, z = (hash(b + 7) - .5) * .20, h = .6 + .5 * hash(b + 11), w = .010, l = .28 * hash(b + 17), ux = Math.cos(a) * w, uz = Math.sin(a) * w, lx = -Math.sin(a) * l, lz = Math.cos(a) * l, k = .85 + .3 * hash(b + 23); const P = [[x - ux, 0, z - uz], [x + ux, 0, z + uz], [x + lx * .3 + ux * .7, h * .55, z + lz * .3 + uz * .7], [x + lx * .3 - ux * .7, h * .55, z + lz * .3 - uz * .7], [x + lx, h, z + lz]]; for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4]) { p.push(...P[i]); nn.push(0, 1, 0); const t = .42 + .75 * P[i][1]; c.push(.115 * t * k, .185 * t * k, .040 * t); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); for (let i = 0; i < n * 4; i++) o[i] = Math.random(); g.setAttribute('iO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  const m = patch(lam({ side: THREE.DoubleSide }), { key: 'grass', round: true, vs: `attribute vec4 iO;uniform sampler2D uLawn,uLit;uniform vec4 uLitB;uniform float uTime;varying float vT;\n`,
    pre: `vec2 gs=vec2(${S}.),gc=cameraPosition.xz+vec2(-viewMatrix[0][2],-viewMatrix[2][2])*${(S * .42).toFixed(1)},gp=mod(iO.xy*gs-gc,gs)-gs*.5+gc,gu=(gp-uLitB.xy)*uLitB.zw;float gd=distance(gp,cameraPosition.xz),gk=step(.96,texture2D(uLawn,vec2(gu.x,1.-gu.y)).r)*smoothstep(${(S * .92).toFixed(1)},${(S * .55).toFixed(1)},gd)*smoothstep(.96,1.,min(texture2D(uLawn,vec2(gu.x+uLitB.z*.8,1.-gu.y)).r,texture2D(uLawn,vec2(gu.x,1.-gu.y-uLitB.w*.8)).r));
      float ga=iO.z*6.283,gh=(.055+.075*iO.w)*gk;vT=transformed.y;vec3 gq=transformed;gq.xz=mat2(cos(ga),sin(ga),-sin(ga),cos(ga))*gq.xz*(1.3+gd*.05);gq.xz+=vec2(sin(uTime*1.7+gp.x*.6+gp.y*.3),cos(uTime*1.3+gp.y*.7))*.10*vT*vT;transformed=vec3(gp.x+gq.x*step(.01,gk),texture2D(uLit,gu).a+${(PAVE + .08).toFixed(2)}+gq.y*gh-.3*(1.-step(.01,gk)),gp.y+gq.z*step(.01,gk));\n`,
    fs: 'varying float vT;\n', color: 'diffuseColor.rgb*=mix(vec3(1.35,1.10,.8),vec3(1.),ns(vW.xz*.6))*(.75+.5*ns(vW.xz*.21+3.));glow=diffuseColor.rgb*uSunC*vT*pow(max(0.,dot(normalize(vW-cameraPosition),uSun)),2.)*1.2*(1.-uNight)*cityLight(vW,vec3(0.,1.,0.)).x;' });
  const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.receiveShadow = true; e.renderOrder = 1; e.isGrass = true; scene.add(e); return e;
}
