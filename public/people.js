// The passers-by: light comic-book bodies (bd.js), drawn all at once on the joints of hero.js.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, hash, patch } from './kit.js';
import { OPT, SKINS, walker, toon, inked } from './bd.js';
import { grain } from './maille.js';
export { OPT };
const { sin, cos, floor } = Math;
// joints, in the order used by the skin
export const BONES = ['hips', 'spine', 'chest', 'head', 'sh-1', 'el-1', 'hp-1', 'kn-1', 'an-1', 'sh1', 'el1', 'hp1', 'kn1', 'an1'];

export const HAIRS = ['#1b1512', '#2a1f18', '#3d2a1d', '#5a3d26', '#8d6a43', '#b99763', '#6a6560', '#141210', '#4a2417'];

/* ---------- passers-by: every pose of the walk is stored in a small picture, each person reads their own line of it ---------- */
const F = { walk: 48, run: 32, idle: 48, sit: 1, phone: 24, talk: 48, coffee: 48, wait: 24, lie: 12, slump: 24, slumpstand: 24, stagger: 48, beg: 24, rage: 32, d0: 96, d1: 96, d2: 96, d3: 96, d4: 96, d5: 96, d6: 96 }, AT = {}; let ROWS = 0; for (const k in F) { AT[k] = ROWS; ROWS += F[k]; }
export function bakeWalk(rig) {        // rig(kind, 0..1) poses the skeleton and gives back its 14 matrices relative to the rest pose
  const d = new Float32Array(BONES.length * 3 * ROWS * 4); let r = 0;
  for (const [k, n] of Object.entries(F)) for (let i = 0; i < n; i++, r++) rig(k, i / n).forEach((m, b) => { const e = m.elements; for (let q = 0; q < 3; q++) d.set([e[q], e[q + 4], e[q + 8], e[q + 12]], (r * BONES.length * 3 + b * 3 + q) * 4); });
  const t = new THREE.DataTexture(d, BONES.length * 3, ROWS, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}
const PV = `attribute vec4 aB;attribute float aO;attribute vec4 iA;attribute vec3 iTop,iBot,iSkin,iHair;uniform sampler2D tPose;varying vec3 vP,vSk;varying float vEd,vHv;
mat4 bone(float b){int r=int(iA.x),x=int(b)*3;vec4 a=texelFetch(tPose,ivec2(x,r),0),c=texelFetch(tPose,ivec2(x+1,r),0),d=texelFetch(tPose,ivec2(x+2,r),0);return transpose(mat4(a,c,d,vec4(0.,0.,0.,1.)));}
bool worn(){int o=int(aO);return o==0||(o&int(iA.z))!=0;}
`, PM = 'mat4 bn=bone(aB.x)*(1.-aB.z)+bone(aB.y)*aB.z;';
export class Crowd {
  constructor(scene, tex, n) {
    // each body twice (near, far), then the lighter triangles of the near one when there are some (maille.js)
    const all = [0, 1, 2, 3].map(q => walker(q & 1, q > 1)), far = all[0].g.userData.far ?? [], list = [...[0, 1, 2, 3].map(q => [q, 0]), ...far.slice(1).flatMap((f, i) => [[0, i + 1], [1, i + 1]])];
    this.n = n; this.far = far.map(f => f[0]); this.sets = list.map(([q, level]) => {
      const { g: base, aB, aO } = all[q], g = new THREE.InstancedBufferGeometry(), range = base.userData.far?.[level], dark = base.userData.far?.[Math.max(level, 2)]; if (range) g.setDrawRange(range[1], range[2]);
      for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index); g.setAttribute('aB', new THREE.BufferAttribute(aB, 4)); g.setAttribute('aO', new THREE.BufferAttribute(aO, 1));
      const I = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, at = { iA: I('iA', 4), iTop: I('iTop', 3), iBot: I('iBot', 3), iSkin: I('iSkin', 3), iHair: I('iHair', 3) };
      const mat = patch(toon(), { key: 'crowd', vs: PV, nb: PM + 'objectNormal=mat3(bn)*objectNormal;\n', emit: 'totalEmissiveRadiance+=diffuseColor.rgb*(uHor*.30*(1.-.80*uNight)+uNight*vec3(.055,.055,.070));\n', pre: `{float by=exp(-pow((position.y-1.04)*7.5,2.))*iA.y*step(abs(position.x),.19);transformed.x*=1.+.22*by;transformed.z=transformed.z*(1.+.30*by)+.035*by;}transformed=worn()?(bn*vec4(transformed,1.)).xyz:vec3(0.,-9.,0.);vP=position;
 {int m=int(aB.w),f=int(iA.z);vEd=m==0?9.:m==6&&(f&8)!=0?1.215:m==7&&(f&4)!=0?9.:m==7&&(f&16)!=0?.52:0.;vSk=color*iSkin;vHv=(f&32)!=0&&m==2?1.:0.;vec3 k=m==0?iSkin:m==1?iHair:m==2||m==6?iTop:m==3||m==7?iBot:m==4?mix(vec3(.62,.60,.56),vec3(.05,.045,.04),step(.5,fract(iA.w*7.3))):vec3(1.);vColor.rgb=color*k;}\n`, fs: 'varying vec3 vP,vSk;varying float vEd,vHv;\n', color: 'if(vHv>.5){float rb=step(abs(vP.y-1.03),.026)+step(abs(vP.y-1.21),.026)+step(abs(abs(vP.x)-.085),.022)*step(1.21,vP.y);if(rb>.5){diffuseColor.rgb=vec3(.62,.64,.64);glow+=vec3(.20)*uNight;}else if(vP.y<.99)diffuseColor.rgb=vec3(.02,.03,.07);}if(vP.y<vEd)diffuseColor.rgb=vSk*(1.-.35*smoothstep(.03,.0,vEd-vP.y));' });
      inked(mat); const pb = mat.onBeforeCompile; mat.onBeforeCompile = s => { pb(s); s.uniforms.tPose = { value: tex }; };
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { s.uniforms.tPose = { value: tex }; s.vertexShader = PV + s.vertexShader.replace('#include <project_vertex>', PM + 'transformed=worn()?(bn*vec4(transformed,1.)).xyz:vec3(0.,-9.,0.);\n#include <project_vertex>'); };
      const m = new THREE.InstancedMesh(g, mat, n); m.customDepthMaterial = dm; if (dark) { m.onBeforeShadow = () => g.setDrawRange(dark[1], dark[2]); m.onAfterShadow = () => g.setDrawRange(range[1], range[2]); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return { m, at };
    });
  }
  // the look of person number i, always the same
  static look(i) {
    const h = k => hash(i * 7.13 + k * 3.7), pick = (a, k) => a[floor(h(k) * a.length)], fem = h(1) < .5 ? 1 : 0, work = h(2) < .38, sk = pick(SKINS, 3);
    const top = work ? pick(['#e8e8e6', '#cfd9e4', '#23262c', '#2b3650', '#e3dfd6', '#4b4f57'], 4) : pick(['#7d8a92', '#a8473c', '#2f4a63', '#d9d4c8', '#54633f', '#1f2023', '#c9a54e', '#7a5a6e', '#e9e7e1', '#3e6b74', '#b9b3a6'], 4), bot = work ? pick(['#1f232b', '#2c2f36', '#3b3a38', '#8c8169'], 5) : pick(['#3a4a63', '#2a3448', '#5d7391', '#1c1d20', '#8a7c62', '#4b4a45'], 5);
    const skirt = fem && h(6) < .28, f = (fem && h(7) < .72 ? OPT.long : 0) | (h(8) < .30 ? OPT.bag : 0) | (skirt ? OPT.skirt : 0) | (h(9) < (work ? .15 : .72) ? OPT.short : 0) | (!skirt && !work && h(10) < .42 ? 16 : 0);
    const hs = h(30), extra = fem ? (hs < .22 ? OPT.bun : hs < .36 ? OPT.curls : 0) : (hs < .16 ? OPT.curls : 0) | (h(31) < .30 ? OPT.beard : 0);
    if (h(20) < .11) return { fem, f: OPT.short | (h(21) < .7 ? 16 : 0) | 32 | (h(22) < .4 ? OPT.hat : 0), size: (fem ? .915 : .985) + (h(11) - .5) * .11, wide: 1 + .16 * h(12), seed: .1, top: col(h(23) < .6 ? '#d9e021' : '#f07a1c'), bot: col('#1b2436'), skin: col(sk), hair: col(pick(HAIRS, 14)) };      // off to or from a building site
    if (!work && h(24) < .16) return { fem, f: f & ~OPT.long | OPT.hat, size: (fem ? .915 : .985) + (h(11) - .5) * .11, wide: .94 + .16 * h(12), seed: h(13), top: col(top), bot: col(bot), skin: col(sk), hair: col(pick(HAIRS, 14)) };
    return { fem, f: extra & OPT.curls ? f & ~OPT.long | extra : f | extra, size: (fem ? .915 : .985) + (h(11) - .5) * .11, wide: .94 + .16 * h(12), seed: h(13), top: col(top), bot: col(bot), skin: (c => c.lerp(new THREE.Color().setScalar(c.r * .3 + c.g * .6 + c.b * .1), .14))(col(sk)), hair: col(pick(HAIRS, 14)) };
  }
  // cam and h, the height of the picture: with them, those far away get fewer triangles, as long as nothing moves by more than a pixel
  begin(cam, h) { for (const s of this.sets) s.m.count = 0; this.px = cam && this.far.length ? grain(cam, h) : 0; if (cam) this.eye = cam.position; }
  // kind: walk, run, idle, sit; t: 0..1 through the movement
  put(L, x, y, z, a, kind, t, far = false) {
    let k = 0; if (this.px) { const e = this.eye, d = (Math.hypot(x - e.x, y + 1 - e.y, z - e.z) - 1) * this.px; for (let j = 1; j < this.far.length; j++) if (this.far[j] <= d) k = j; }
    const s = this.sets[L.fem + (k > 1 || k && !far ? 2 + k * 2 : far ? 2 : 0)], i = s.m.count; if (i >= this.n) return; s.m.count++;
    const row = AT[kind] + floor(t * F[kind]) % F[kind], c = cos(a) * L.size, q = sin(a) * L.size, w = L.wide, e = s.m.instanceMatrix.array; e.set([c * w, 0, -q * w, 0, 0, L.size, 0, 0, q * w, 0, c * w, 0, x, y, z, 1], i * 16);
    s.at.iA.array.set([row, L.fat ?? (hash(L.seed * 91) < .3 ? .35 + .65 * hash(L.seed * 37) : 0), L.f, L.seed], i * 4); L.top.toArray(s.at.iTop.array, i * 3); L.bot.toArray(s.at.iBot.array, i * 3); L.skin.toArray(s.at.iSkin.array, i * 3); L.hair.toArray(s.at.iHair.array, i * 3);
  }
  end() { for (const s of this.sets) { if (!(s.m.visible = s.m.count > 0)) continue; s.m.instanceMatrix.needsUpdate = true; for (const k in s.at) s.at[k].needsUpdate = true; } }
}
