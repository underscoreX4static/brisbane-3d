// The player and the friends, seen up close: a sculpted body, real cloth with its folds, hair in strands. Shapes and pictures come from MakeHuman (CC0),
// fitted to the skeleton of hero.js by pipeline/corps/bake.py. The look of look.js still decides everything: face, body, hair, beard, clothes, colours.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, pbr, U } from './kit.js';
import { fullLook } from './look.js';
import { BONES } from './corps.js';
const { max, min, abs, atan2, hypot, PI, sin, cos } = Math, ss = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const PICS = ['tete', 'peau', 'yeux', 'cils', 'sourcils', 'sourcils2', 'coupe1', 'coupe2', 'coupe3', 'coupe4', 'coupe5', 'haut0', 'haut1', 'haut2', 'haut3', 'haut4', 'haut0n', 'haut1n', 'haut2n', 'haut3n', 'bas0', 'bas3', 'pieds0', 'pieds1', 'pieds2'];
export const store = { ok: false }; let P, morphs, buf; const tex = {};
// everything is read once before the city opens; if anything is missing the simpler bodies of corps.js take over
export async function loadBodies() {
  try {
    const pic = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = tex[n] = new THREE.Texture(i); if (!/n$/.test(n) || n === 'haut') t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; ok(); }; i.onerror = no; i.src = new URL(`corps-${n}.webp`, import.meta.url); });
    const bin = fetch(new URL('corps.bin', import.meta.url)).then(async r => { if (!r.ok) throw Error('corps.bin ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); });
    [buf] = await Promise.all([bin, ...PICS.map(pic)]); const n = new Uint32Array(buf, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); morphs = h.morphs; P = Object.fromEntries(h.pieces.map(p => [p.n, { ...p, at: 4 + n }])); store.ok = true;
  } catch (e) { console.info('Corps simples', e); }
}
// where a beard grows, in metres on the head at rest; the same rule is in the shader below
function beard(k, x, y, z) { const X = abs(x), lips = 1 - ss(1.12, .86, hypot(x / .0275, (y - 1.5195) / .0095)), top = 1.541 - .008 * ss(.02, .034, X) + .052 * ss(.046, .066, X); let a = ss(top + .004, top - .012, y) * (y > 1.55 ? ss(.054, .040, z) : 1) * ss(1.462, 1.476, y) * ss(.012, .026, z) * lips; if (k === 4) a *= ss(.036, .028, X); if (k === 5) a *= ss(1.524, 1.529, y) * ss(.036, .029, X); return k ? a : 0; }
const HEAD = `varying vec3 vO;uniform vec3 uHairC;uniform vec3 uFace;
float beardAt(vec3 p){float X=abs(p.x),k=uFace.x;if(k<.5)return 0.;float lips=1.-smoothstep(1.12,.86,length(vec2(p.x/.0275,(p.y-1.5195)/.0095))),top=1.541-.008*smoothstep(.02,.034,X)+.052*smoothstep(.046,.066,X);float a=smoothstep(top+.004,top-.012,p.y)*mix(1.,smoothstep(.054,.040,p.z),smoothstep(1.542,1.556,p.y))*smoothstep(1.462,1.476,p.y)*smoothstep(.012,.026,p.z)*lips;if(k>3.5&&k<4.5)a*=smoothstep(.036,.028,X);if(k>4.5)a*=smoothstep(1.524,1.529,p.y)*smoothstep(.036,.029,X);return a;}
float scalpAt(vec3 p){float az=atan(abs(p.x),p.z-.010),h=mix(1.662,1.652,smoothstep(.3,.8,az));h=mix(h,1.592,smoothstep(.85,1.25,az));h=mix(h,1.560,smoothstep(1.6,2.1,az));h=mix(h,1.520,smoothstep(2.1,2.9,az));return smoothstep(h-.006,h+.008,p.y);}
`;
const SKINC = `{ float sa=atan(vO.x,vO.z-.010)*.085,bw=max(fwidth(sa),fwidth(vO.y))*900.,bn=ns(vec2(sa*1500.+vO.y*260.,vO.y*560.))*.65+ns(vec2(sa*2100.-vO.y*300.,vO.y*900.))*.35,bm=ns(vec2(sa*420.,vO.y*260.));bn=mix(bn,.5,smoothstep(.6,2.2,bw));
 float b=beardAt(vO)*smoothstep(.05,.45,beardAt(vO)+(bm-.5)*.5),den=uFace.x<1.5?.50:uFace.x<2.5?.86:.97; float cover=uFace.x<1.5?b*den*(.55+.75*bn):b*mix(den,1.,smoothstep(.35,.6,bn));
 diffuseColor.rgb=mix(diffuseColor.rgb,uFace.x<1.5?uHairC*.8+diffuseColor.rgb*.18:uHairC*(.45+1.1*bn),clamp(cover,0.,1.)); float sc=scalpAt(vO)*uFace.y; diffuseColor.rgb=mix(diffuseColor.rgb,uHairC*(.6+.8*bn)+diffuseColor.rgb*.10,sc*(.72+.28*bn));
 diffuseColor.rgb*=1.+(ns(vO.xy*1300.+vO.z*900.)-.5)*.10*smoothstep(2.,.5,bw); }`;
const GLOW = `float sk=dot(normal,normalize((viewMatrix*vec4(uSun,0.)).xyz));totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.28,.14)*uSunC*.12*smoothstep(-.35,.1,sk)*smoothstep(.45,.05,sk)*(1.-uNight)*uLitOn*cityLight(vW,vec3(0.,1.,0.)).x;`;
const TINT = 'varying vec3 vO;uniform vec3 uTint;\n', CLOTHC = `{float tk=clamp(diffuseColor.a*2.-1.,0.,1.);diffuseColor.rgb*=mix(vec3(1.),uTint*1.75,tk);diffuseColor.a=1.;float wq=max(fwidth(vO.x)+fwidth(vO.z),fwidth(vO.y));diffuseColor.rgb*=1.+(ns(vec2(vO.x+vO.z+vO.y*.6,vO.y-vO.x*.5)*vec2(900.,620.))-.5)*.22*smoothstep(.0022,.0005,wq);}`, EYEC = '{float g=length(diffuseColor.rgb-vec3(.62,.60,.56));vec3 d=diffuseColor.rgb;float ir=smoothstep(.0,.03,d.g-d.r*.985)+smoothstep(.16,.08,d.r);diffuseColor.rgb=mix(d*1.12,uTint*(.25+d.g*3.2)*step(.045,d.g)+.004,clamp(ir,0.,1.));}';
const made = new Map(), withU = (m, u) => { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); for (const k in u) s.uniforms[k] = { value: u[k] }; }; return m; };
function material(k, p, L) {
  const key = [k, L.hair, L.peau, L.barbe, L.coupe, L.yeux, k === 'cloth' ? p + L.tint : p].join('|'); if (made.has(key)) return made.get(key); const hair = col(L.hair), o = { vertexColors: false }; let m;
  if (k === 'tete' || k === 'peau') { const c = col(L.peau), ref = col('#d8a98a'), t = new THREE.Color(min(1.5, c.r / ref.r), min(1.5, c.g / ref.g), min(1.5, c.b / ref.b)); { const g = t.r * .3 + t.g * .6 + t.b * .1; t.lerp(new THREE.Color(g, g, g), .22); } m = withU(pbr({ ...o, map: tex[k], color: t, roughness: .60, envMapIntensity: .55 }, { rest: 1, key: 'peau2', head: HEAD, color: SKINC, emit: GLOW }), { uHairC: hair, uFace: new THREE.Vector3(k === 'tete' ? L.barbe : 0, L.coupe === 6 ? 0 : 1, 0) }); }
  else if (k === 'yeux') m = withU(pbr({ ...o, map: tex.yeux, roughness: .09, envMapIntensity: .7 }, { rest: 1, key: 'oeil', head: TINT, color: EYEC }), { uTint: col(L.yeux) });
  else if (k === 'poil') { const f = p.startsWith('coupe') ? 1.9 : 1.2; m = pbr({ ...o, map: tex[p], color: p === 'cils' ? col('#fff') : hair.clone().multiplyScalar(f), ...(p.startsWith('coupe') ? { alphaTest: .34 } : { transparent: true, depthWrite: false, opacity: p === 'cils' ? .55 : .92, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), side: THREE.DoubleSide, roughness: .72, envMapIntensity: .28 }, { key: 'poil' }); m.alphaToCoverage = p.startsWith('coupe'); }
  else m = withU(pbr({ ...o, map: tex[p === 'bas2' ? 'bas0' : p], normalMap: tex[p + 'n'] ?? null, normalScale: new THREE.Vector2(1.5, 1.5), roughness: /pieds/.test(p) ? .55 : /haut4|bas3/.test(p) ? .74 : .9, envMapIntensity: .5 }, { rest: 1, key: 'tissu' + (tex[p + 'n'] ? 1 : 0), head: TINT, color: CLOTHC }), { uTint: col(L.tint) });
  made.set(key, m); return m;
}
// the pieces of one kind of surface, reshaped by the sliders and joined into one mesh
function shape(names, w, grow) {
  const L = names.map(n => P[n]), nv = L.reduce((a, p) => a + p.v, 0), ni = L.reduce((a, p) => a + p.i, 0), X = new Float32Array(nv * 3), N = new Int8Array(nv * 3), T = new Uint16Array(nv * 2), B = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let v = 0, q = 0;
  for (const p of L) {
    const a = p.at, x = new Int16Array(buf, a + p.p, p.v * 3), n = new Int8Array(buf, a + p.no, p.v * 3); for (let i = 0; i < x.length; i++) X[v * 3 + i] = x[i] / 15000; N.set(n, v * 3); T.set(new Uint16Array(buf, a + p.uv, p.v * 2), v * 2); B.set(new Uint8Array(buf, a + p.b, p.v * 4), v * 4); W.set(new Uint8Array(buf, a + p.w, p.v * 4), v * 4);
    p.m.forEach((m, k) => { if (!m || !w[k]) return; const d = new Int8Array(buf, a + m[0], p.v * 3), s = m[1] * w[k]; for (let i = 0; i < d.length; i++) X[v * 3 + i] += d[i] * s; });
    if (grow) for (let i = 0; i < p.v; i++) { const j = (v + i) * 3, g = grow(X[j], X[j + 1], X[j + 2]); if (g) for (let c = 0; c < 3; c++) X[j + c] += N[j + c] / 127 * g; }
    const ix = new Uint16Array(buf, a + p.ix, p.i); for (let i = 0; i < p.i; i++) I[q + i] = ix[i] + v; v += p.v; q += p.i;
  }
  const g = new THREE.BufferGeometry(), A = (k, d, s, nn) => g.setAttribute(k, new THREE.BufferAttribute(d, s, nn)); A('position', X, 3); A('normal', N, 3, true); A('uv', T, 2, true); A('skinIndex', B, 4); A('skinWeight', W, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
function extras(L) {                             // glasses and cap, carried by the head
  const G = [], c = col('#101113'), add = (g, m) => G.push([g, m]), dark = pbr({ vertexColors: false, color: c, roughness: .28 }), y = 1.586, z = .115, x = .0315;
  if (L.acc === 1 || L.acc === 2 || L.acc === 4) for (const s of [-1, 1]) { add(new THREE.TorusGeometry(.0225, .0018, 8, 32).scale(1.12, .86, 1).rotateY(s * .16).translate(s * x, y, z), dark); if (L.acc !== 1) add(new THREE.CircleGeometry(.0225, 28).scale(1.12, .86, 1).rotateY(s * .16).translate(s * x, y, z), pbr({ vertexColors: false, color: '#08090b', roughness: .05 })); add(new THREE.BoxGeometry(.0024, .004, .10).rotateY(s * -.10).translate(s * .0665, y + .006, z - .052), dark); if (s > 0) add(new THREE.BoxGeometry(.018, .0028, .003).translate(0, y + .005, z + .004), dark); }
  if (L.acc >= 3) { const k = pbr({ vertexColors: false, color: col(L.jacket).lerp(col('#1b1e22'), .55), roughness: .85, side: THREE.DoubleSide }); add(new THREE.SphereGeometry(1, 40, 14, 0, 2 * PI, 0, PI / 2).scale(.0790, .085, .106).rotateX(-.10).translate(0, 1.627, .008), k); const v = new THREE.CylinderGeometry(.083, .083, .003, 32, 1, false, -1.15, 2.3).scale(.93, 1, 1.1).rotateX(.16).translate(0, 1.627, .060); add(v, k); }
  return G;
}
// [[geometry, material]…] for a look; every geometry is bound to the bones of corps.js
export function person(look) {
  const L = { ...fullLook(look) }, w = morphs.map(k => k === 'poids' ? (L.poids - .35) * 1.25 : k === 'carrure' ? (L.carrure - .5) * 1.7 : k === 'visage' ? (L.visage - .5) * 1.8 : k === 'machoire' ? (L.machoire - .5) * 1.8 : k === 'nez' ? (L.nez - .5) * 1.8 : k === look.traits ? 1 : 0), out = [], put = (names, k, l = L, p = names[0], grow) => out.push([shape(names, w, grow), material(k, p, l)]);
  const thick = { 2: .0012, 3: .0075, 4: .003, 5: .003 }[L.barbe]; put(['tete'], 'tete', L, 'tete', thick && ((x, y, z) => thick * beard(L.barbe, x, y, z)));
  put(['cou', 'mains', ...(L.haut === 1 ? ['bras'] : []), ...(L.bas === 2 ? ['jambes'] : [])], 'peau'); put(['yeux'], 'yeux'); put(['cils'], 'poil'); put([L.sourcils > .45 ? 'sourcils2' : 'sourcils'], 'poil'); const cap = L.acc >= 3, h = L.coupe; if (h > 0 && h < 6 && (!cap || h === 5)) put(['coupe' + h], 'poil');
  put(['haut' + L.haut], 'cloth', { ...L, tint: L.jacket }); put(['bas' + [0, 3, 2, 3][L.bas]], 'cloth', { ...L, tint: L.jean }); put(['pieds' + L.pieds], 'cloth', { ...L, tint: L.shoe });
  for (const [g, m] of extras(L)) { const n = g.attributes.position.count, b = new Uint8Array(n * 4).fill(0), s = new Float32Array(n * 4); for (let i = 0; i < n; i++) { b[i * 4] = BONES.indexOf('head'); s[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(b, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(s, 4)); out.push([g, m]); }
  return { parts: out, L };
}
