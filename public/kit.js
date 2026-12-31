// Shared helpers: geometry builder, spatial grid, lighting looks and the procedural materials.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, floor, round } = Math;
export const MAP = { x0: -1560, x1: 800, z0: -1560, z1: 1330 }, NORD = { x0: -60, x1: 660, z: -1030 }, AROUND = [MAP.x0 - 60, MAP.z0 - 60, MAP.x1 - MAP.x0 + 120, MAP.z1 - MAP.z0 + 120], onMap = (x, z, m = 20) => x > MAP.x0 + m && x < MAP.x1 - m && z > NORD.z + m && z < MAP.z1 - m || x > NORD.x0 + m && x < NORD.x1 - m && z > MAP.z0 + m && z < NORD.z + 90;      // the first map, and Fortitude Valley to its north
//      // the ground we have data for
export const V3 = THREE.Vector3, col = c => new THREE.Color(c), clamp = (v, a, b) => max(a, min(b, v));
export const PAVE = 0.15, WATER = -2.6, EYE = 1.65;
export const CAR = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street']);
export const NOWALK = new Set(['motorway', 'trunk']);
export const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };

/* ---------- the lie of the land: metres above Felix Street, on a 5 m grid ---------- */
let R = null;
export const setRelief = d => { R = d; };
let shape = null; export const setShape = f => { shape = f; };      // a finer relief of its own somewhere (streets.js)
export function groundY(x, z) {
  if (!R) return 0; if (shape) { const y = shape(x, z); if (y !== null) return y; } const n = R.dm.length / R.cols, u = clamp((x - R.x0) / R.step, 0, R.cols - 1.001), v = clamp((z - R.z0) / R.step, 0, n - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, k = j * R.cols + i, d = R.dm;
  return ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + R.cols] * (1 - a) + d[k + R.cols + 1] * a) * b) / 10;
}

/* ---------- geometry helpers ---------- */
export const packing = { on: true };      // while the city is built; main.js turns it off afterwards, what is made later is small
export class Geo {
  constructor(extra = {}) { this.p = []; this.n = []; this.c = []; this.x = {}; this.size = extra; this.small = packing.on; for (const k in extra) this.x[k] = []; }
  // What is already there moves to small numbers of 4 bytes, so that a big shape does not weigh three times its size while it is made: in Safari the lists of the
  // whole city took about 1 GB, and an iPhone closed the page. The lists then hold the latest points only, never none.
  // open: for a shape whose points are read or changed by index before build(), or laid on the ground (drape)
  compact() { this.small = true; return this; }
  open() { this.small = false; return this; }
  pack() {
    const f = a => new Float32Array(a), x = {};
    for (const k in this.x) { x[k] = f(this.x[k]); this.x[k] = []; }
    (this.done ??= []).push({ p: f(this.p), n: f(this.n), c: f(this.c), x });
    this.p = []; this.n = []; this.c = [];
  }
  // everything, in one piece
  whole(get, last) {
    if (!this.done) return last;
    let at = last.length; for (const d of this.done) at += get(d).length;
    const out = new Float32Array(at); at = 0;
    for (const d of this.done) { const a = get(d); out.set(a, at); at += a.length; get(d, 1); }      // given back as soon as copied
    out.set(last, at); return out;
  }
  v(p, n, c, x) { if (this.small && this.p.length > 24000) this.pack(); this.p.push(...p); this.n.push(...n); this.c.push(c.r, c.g, c.b); for (const k in this.x) this.x[k].push(...x[k]); }
  tri(a, b, c, n, col, xs = []) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const d = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2];
    const o = d < 0 ? [[a, xs[0]], [c, xs[2]], [b, xs[1]]] : [[a, xs[0]], [b, xs[1]], [c, xs[2]]];
    for (const [q, x] of o) this.v(q, n, col, x ?? this.fill);
  }
  quad(a, b, c, d, n, col, x) { this.tri(a, b, c, n, col, x && [x[0], x[1], x[2]]); this.tri(a, c, d, n, col, x && [x[0], x[2], x[3]]); }
  poly(ring, holes, y, col, x) {
    const C = pts(ring), H = (holes || []).map(pts), all = [C, ...H].flat();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(C, H)) this.tri(...[a, b, c].map(i => [all[i].x, y, all[i].y]), [0, 1, 0], col, x && [x, x, x]);
  }
  box(cx, cy, cz, sx, sy, sz, col, ang = 0) {
    const g = new THREE.BoxGeometry(sx, sy, sz); if (ang) g.rotateY(ang); g.translate(cx, cy, cz); return this.add(g, col);
  }
  add(g, col) {
    g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) this.v([p[i], p[i + 1], p[i + 2]], [n[i], n[i + 1], n[i + 2]], col, this.fill || (this.fill = Object.fromEntries(Object.keys(this.x).map(k => [k, Array(this.size[k]).fill(0)]))));
    return this;
  }
  // lay everything on the ground: triangles are halved until the land bends less than tol under every edge
  // into: a Map to fill square by square (S metres); a triangle goes with the piece it is cut from, so that two finenesses of one square cover the very same ground
  drape(tol = .05, fine = 5, most = 90, into = null, S = 260) {
    let out = new Geo(this.size).compact(); const keys = Object.keys(this.x), src = this.done ? { size: this.size, p: this.whole(d => d.p, this.p), n: this.whole(d => d.n, this.n), c: this.whole(d => d.c, this.c), x: Object.fromEntries(keys.map(k => [k, this.whole(d => d.x[k], this.x[k])])) } : this, cut = (a, i, n) => Array.from(a.slice(i * n, i * n + n)), at = i => ({ p: cut(src.p, i, 3), n: cut(src.n, i, 3), c: cut(src.c, i, 3), x: keys.map(k => cut(src.x[k], i, src.size[k])) });
    const mix = (a, b) => a.map((v, i) => (v + b[i]) / 2), mid = (a, b) => ({ p: mix(a.p, b.p), n: a.n, c: a.c, x: a.x.map((v, i) => mix(v, b.x[i])) });
    const len = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);
    const bend = (a, b) => { const l = Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]); if (l < fine) return 0; if (l > most) return l; const A = groundY(a.p[0], a.p[2]), B = groundY(b.p[0], b.p[2]); for (const t of l < 12 ? [.5] : [.2, .35, .5, .65, .8]) if (abs(groundY(a.p[0] + (b.p[0] - a.p[0]) * t, a.p[2] + (b.p[2] - a.p[2]) * t) - A - (B - A) * t) > tol) return l; return 0; };
    const put = q => { if (out.p.length > 24000) out.pack(); const y = groundY(q.p[0], q.p[2]); out.p.push(q.p[0], q.p[1] + y, q.p[2]); if (q.n[1] > .9) { const e = 2.5, u = groundY(q.p[0] - e, q.p[2]) - groundY(q.p[0] + e, q.p[2]), w = groundY(q.p[0], q.p[2] - e) - groundY(q.p[0], q.p[2] + e), l = Math.hypot(u, 2 * e, w); out.n.push(u / l, 2 * e / l, w / l); } else out.n.push(...q.n); out.c.push(...q.c); keys.forEach((k, i) => out.x[k].push(...q.x[i])); };
    for (let i = 0; i < src.p.length / 3; i += 3) { const st = [[at(i), at(i + 1), at(i + 2)]]; while (st.length) { const [a, b, c, home] = st.pop(), u = len(a, b), v = len(b, c), w = len(c, a), m = Math.max(u, v, w), sq = home ?? (into && m <= most ? Math.floor((a.p[0] + b.p[0] + c.p[0]) / 3 / S) + ',' + Math.floor((a.p[2] + b.p[2] + c.p[2]) / 3 / S) : undefined); if (sq) out = into.get(sq) || into.set(sq, new Geo(this.size).compact()).get(sq); if (m < fine || !(bend(a, b) || bend(b, c) || bend(c, a))) { put(a); put(b); put(c); continue; } if (m === u) { const q = mid(a, b); st.push([a, q, c, sq], [q, b, c, sq]); } else if (m === v) { const q = mid(b, c); st.push([a, b, q, sq], [a, q, c, sq]); } else { const q = mid(c, a); st.push([a, b, q, sq], [q, b, c, sq]); } } }
    return into ?? out;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s);
    g.setAttribute('position', f(this.whole((d, end) => end ? d.p = null : d.p, this.p), 3)); g.setAttribute('normal', f(this.whole((d, end) => end ? d.n = null : d.n, this.n), 3)); g.setAttribute('color', f(this.whole((d, end) => end ? d.c = null : d.c, this.c), 3));
    for (const k in this.x) g.setAttribute(k, f(this.whole((d, end) => end ? d.x[k] = null : d.x[k], this.x[k]), this.size[k]));
    this.done = null;
    this.p = []; this.n = []; this.c = []; for (const k in this.x) this.x[k] = [];     // built once: the lists are far heavier than the result
    return g;
  }
}
export const pts = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; };
export const area = r => { let a = 0; for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; a += r[i] * r[j + 1] - r[j] * r[i + 1]; } return a / 2; };
export const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
export const inPoly = (o, x, z) => inside(o.p, x, z) && !(o.h || []).some(h => inside(h, x, z));
export class Grid {                       // spatial hash of segments
  constructor(s = 12) { this.s = s; this.m = new Map(); }
  add(x0, z0, x1, z1, v, pad = 0) {
    const s = this.s;
    for (let i = floor((min(x0, x1) - pad) / s); i <= floor((max(x0, x1) + pad) / s); i++) for (let j = floor((min(z0, z1) - pad) / s); j <= floor((max(z0, z1) + pad) / s); j++) { const k = i * 4096 + j; this.m.has(k) ? this.m.get(k).push(v) : this.m.set(k, [v]); }
  }
  at(x, z, r = 0) {
    const s = this.s, out = new Set();
    for (let i = floor((x - r) / s); i <= floor((x + r) / s); i++) for (let j = floor((z - r) / s); j <= floor((z + r) / s); j++) for (const v of this.m.get(i * 4096 + j) || []) out.add(v);
    return out;
  }
}
export const project = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], l = dx * dx + dz * dz, t = l ? clamp(((x - s[0]) * dx + (z - s[1]) * dz) / l, 0, 1) : 0; const px = s[0] + dx * t, pz = s[1] + dz * t; return { t, x: px, z: pz, d: hypot(x - px, z - pz) }; };

/* ---------- light, sky and shared shader code ---------- */
export const U = { uTime: { value: 0 }, uNight: { value: 0 }, uSun: { value: new V3(0, 1, 0) }, uSunC: { value: col('#fff') }, uTop: { value: col('#3b78b5') }, uHor: { value: col('#cfe2ea') }, uWalk: { value: 0 }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uBase: { value: 0 }, uSight: { value: new THREE.Vector4() }, uSightY: { value: new V3() },
  uLit: { value: null }, uLitB: { value: new THREE.Vector4(0, 0, 1, 1) }, uLitOn: { value: 0 }, uNear: { value: new V3(0, 0, 0) }, uEnv: { value: null }, uEnvOn: { value: 0 }, uFog: { value: .00085 }, uCloud: { value: col('#fff') },
  uWet: { value: 0 }, uRain: { value: 0 }, uPool: { value: null }, uTall: { value: null }, uScr: { value: null }, uScrOn: { value: 0 }, uVP: { value: new THREE.Matrix4() }, uExp: { value: 1 }, uVol: { value: 0 },
  tAsph: { value: null }, tPave: { value: null }, tBrick: { value: null }, tStone: { value: null }, tConc: { value: null }, tGrass: { value: null },
  // finer materials with real relief (public/fin.js): x, z = middle of the zone, z = its radius, w = on
  uFin: { value: new THREE.Vector4(6, 0, 150, 0) }, fAsph: { value: null }, fPave: { value: null }, fMur: { value: null }, fGres: { value: null }, fBrik: { value: null } };
export const LOOK = {
  jour: { top: '#2f69b0', hor: '#b4cee6', sun: '#ffe9c4', si: 7.4, amb: 3.3, ac: '#c6d5ea', ground: '#a8957c', cloud: '#ffffff', dir: [-.52, .74, -.46], night: 0, exp: .80, fog: .00046, vol: .0042 },
  // the sun goes down at the end of Mary Street, a shower has just passed
  soir: { top: '#41588f', hor: '#f4a968', sun: '#ff9e55', si: 6.2, amb: 2.2, ac: '#b3a9cc', ground: '#8a6650', cloud: '#ffb184', dir: [-.775, .27, .60], night: .35, exp: .92, fog: .0011, wet: .55, vol: .016 },
  nuit: { top: '#070d20', hor: '#2c3352', sun: '#8fa6df', si: .7, amb: .62, ac: '#6b7cb4', ground: '#4d4650', cloud: '#2a2f45', dir: [.4, .7, -.5], night: 1, exp: 1.15, fog: .0008, wet: .35, vol: .042 },
  pluie: { top: '#0a101f', hor: '#363a50', sun: '#8fa6df', si: .25, amb: .62, ac: '#7385b0', ground: '#4d4650', cloud: '#30344a', dir: [.4, .7, -.5], night: 1, exp: 1.2, fog: .0021, wet: 1, rain: 1, vol: .036 },
};
export const GLSL = `
uniform float uTime,uNight,uLitOn,uEnvOn,uFog; uniform vec3 uSun,uSunC,uTop,uHor,uCloud; uniform vec4 uCut,uLitB; uniform vec3 uNear;uniform float uBase; uniform sampler2D uLit,uPool,uTall,uScr; uniform samplerCube uEnv; uniform float uWet,uRain,uScrOn,uExp; uniform mat4 uVP; varying vec3 vW;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 skyC(vec3 d){float y=clamp(d.y,0.,1.),m=max(dot(d,uSun),0.);vec3 c=mix(uHor,uTop,1.-pow(1.-y,3.2));c=mix(c,uHor*1.12,pow(1.-y,9.)*.55);c+=uSunC*(pow(m,6.)*.10+pow(m,48.)*.30)*(1.-.7*uNight);return c;}
// what a shiny surface sees: the real surroundings once they are photographed, a plain sky before that
vec3 mirror(vec3 d,float lod){return uEnvOn>.5?textureLod(uEnv,vec3(-d.x,d.y,d.z),lod).rgb:skyC(vec3(d.x,abs(d.y),d.z));}
// city light map: x = in the sun (1) or in the shadow of a building (0), y = share of open sky, z = height above the street
vec3 cityLight(vec3 p,vec3 n){if(uLitOn<.5)return vec3(1.,1.,40.);vec2 u=(p.xz+n.xz*2.2-uLitB.xy)*uLitB.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(1.,1.,40.);vec4 t=texture2D(uLit,u);float h=max(0.,p.y-t.a),un=smoothstep(3.,6.,t.a-p.y)*step(.0,n.y+.5);      // un: under a bridge
 vec2 o=vec2(.9,.35)*uLitB.zw*1.3,o2=vec2(-o.y,o.x); vec4 e=vec4(texture2D(uLit,u+o).r,texture2D(uLit,u-o).r,texture2D(uLit,u+o2).r,texture2D(uLit,u-o2).r)-p.y; float sh=dot(smoothstep(vec4(-.8),vec4(2.4),e),vec4(.25));      // four taps round off the steps of the map
 return vec3((1.-sh)*(1.-un),(1.-.55*un)*mix(t.g,1.,smoothstep(0.,max(8.,t.b*1.05),h))*mix(.80,1.,smoothstep(0.,2.2,h+3.*step(.5,n.y))),h);}
// light of street lamps and shop fronts around p
vec3 pool(vec3 p,float h){return uLitOn<.5||uNight<.05?vec3(0.):texture2D(uPool,(p.xz-uLitB.xy)*uLitB.zw).rgb*exp(-h*.10)*uNight;}
// what the frame before showed at a point of the city; w = 0 when it was off the picture
vec4 seenAt(vec3 q,float lod,float st){vec4 c=uVP*vec4(q,1.);if(c.w<=0.)return vec4(0.);vec2 u=c.xy/c.w*.5+.5,m=smoothstep(vec2(0.),vec2(.10),u)*smoothstep(vec2(1.),vec2(.92),u);float w=m.x*smoothstep(1.,.94,u.y)*smoothstep(0.,.05,u.y);if(w<=0.)return vec4(0.);
 lod=max(0.,lod-1.); vec3 y=(textureLod(uScr,u,lod).rgb*2.+textureLod(uScr,u+vec2(0.,st),lod).rgb+textureLod(uScr,u-vec2(0.,st),lod).rgb)*.25; return vec4(y,w);}
// a mirrored ray walks over the height map of the city until it meets a building, then looks it up in the last frame
vec3 cityMirror(vec3 p,vec3 R,float lod,float st){vec3 e=mirror(R,lod+.6);if(uScrOn<.5||uLitOn<.5)return e;float t=1.6,a=0.,hit=0.;for(int i=0;i<13;i++){vec3 q=p+R*t;vec2 u=(q.xz-uLitB.xy)*uLitB.zw;if(texture2D(uTall,vec2(u.x,1.-u.y)).r>q.y){hit=1.;break;}a=t;t*=1.48;}
 if(hit>.5)for(int i=0;i<4;i++){float m=(a+t)*.5;vec3 q=p+R*m;vec2 u=(q.xz-uLitB.xy)*uLitB.zw;if(texture2D(uTall,vec2(u.x,1.-u.y)).r>q.y)t=m;else a=m;}else t=900.;
 vec4 s=seenAt(p+R*t,lod,st);return mix(e,s.rgb,s.w);}
// 1 inside [a,b] of the unit cell x, softened by the pixel size
uniform vec4 uFin; uniform sampler2D fAsph,fPave,fMur,fGres,fBrik; vec3 finN=vec3(0.);      // finN: how far the relief turns the surface, in the world
float finW(){return uFin.w<.5?0.:1.-smoothstep(uFin.z*.75,uFin.z,distance(vW.xz,uFin.xy));}
float band(float x,float a,float b){float f=fwidth(x)*.75+1e-4;x=fract(x);return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x));}
`;
// every city material takes its sun and sky from the light map, on top of the sharp shadows near the player, and fades into the sky it stands against
const LIT = THREE.ShaderChunk.lights_fragment_begin
  .replace('vec3 geometryPosition = - vViewPosition;', 'vec3 geometryPosition = - vViewPosition; vec3 cityL=cityLight(vW,inverseTransformDirection(normal,viewMatrix));')
  .replace('getDirectionalLightInfo( directionalLight, directLight );', '$& directLight.color*=mix(1.,cityL.x,smoothstep(uNear.z*.72,uNear.z*.86,distance(vW.xz,uNear.xy)));') + '\n#if defined( RE_IndirectDiffuse )\n irradiance*=mix(.42,1.,cityL.y)*mix(vec3(1.10,1.,.88),vec3(1.),cityL.y); irradiance+=pool(vW,cityL.z)+uNight*uNight*uLitOn*vec3(1.,.80,.62)*.10*exp(-cityL.z*.10);      // by night, street lamps and shop fronts\n\n#endif\n';
const HAZE = '#ifdef USE_FOG\n vec3 fv=vW-cameraPosition;float fd=length(fv),fk=1.-exp(-pow(fd*uFog,1.35));fv/=fd;gl_FragColor.rgb=mix(gl_FragColor.rgb,skyC(vec3(fv.x,max(fv.y,.0)*.6+.02,fv.z)),fk);\n#endif\n if(!(dot(gl_FragColor.rgb,vec3(1.))>=0.&&dot(gl_FragColor.rgb,vec3(1.))<400.))gl_FragColor.rgb=vec3(0.);      // one broken value would spread through every blur\n';
// film-like response: soft highlights, deep but open shadows, a little richer colour (used through CustomToneMapping)
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color*=toneMappingExposure; float l=dot(color,vec3(.2126,.7152,.0722)); color=max(vec3(0.),mix(vec3(l),color,1.10));
  vec3 x=color*.92; x=(x*(2.51*x+.085))/(x*(2.43*x+.62)+.14); float m=dot(x,vec3(.2126,.7152,.0722)); x=mix(vec3(m),x,1.03); return clamp(x+vec3(-.001,.0,.002)*(1.-m),0.,1.); }`);
// glossy things mirror the pictures taken around the player rather than a painted ring of towers
const LIVE = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', 'if(uLitOn>.5&&uEnvOn>.5)return textureLod(uEnv,vec3(-reflectVec.x,reflectVec.y,reflectVec.z),sqrt(roughness)*5.2).rgb*envMapIntensity;\n$&');
const LOW = `
 float lim=mix(900.,uBase+8.+max(0.,distance(aC.xy,uCut.xy)-aC.z)*uCut.z,uCut.w),hi=transformed.y; if(uSightY.z>0.){vec2 sd=uSight.zw-uSight.xy,sp=aC.xy-uSight.xy;float sl=length(sd),st=(dot(sp,sd)/sl+aC.z)/sl;if(st>.05&&st<1.05&&abs(sp.x*sd.y-sp.y*sd.x)/sl<uSightY.z*st+aC.z*.8)lim=min(lim,mix(uSightY.x,uSightY.y,st)-1.);} transformed.y=min(hi,lim+hi*.002);
`;
export function patch(mat, { vs = '', vb = '', pre = '', nb = '', round = false, fs = '', color = '', emit = '', key }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vW;\n' + vs + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + nb).replace('#include <project_vertex>', pre + '#include <project_vertex>\n vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vW=(modelMatrix*wq).xyz;\n' + vb);
    s.fragmentShader = GLSL + fs + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n vec3 glow=vec3(0.);\n' + color).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=glow;\n' + emit).replace('#include <lights_fragment_begin>', LIT).replace('#include <fog_fragment>', HAZE);
  };
  if (mat.isMeshStandardMaterial) { const f = mat.onBeforeCompile; mat.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', LIVE); }; }
  if (round) { const f = mat.onBeforeCompile; mat.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; }
  mat.customProgramCacheKey = () => key; return mat;
}
export const FIN = 'if(uFin.w>.5)normal=normalize(normal+(viewMatrix*vec4(finN,0.)).xyz);';
export const lam = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
export const facade = patch(lam(), {
  key: 'facade', vs: 'attribute vec2 aU;attribute vec4 aS;attribute vec3 aC;uniform vec4 uCut,uSight;uniform vec3 uSightY;uniform float uBase;varying vec2 vU;varying vec4 vS;varying vec3 vN;\n', pre: LOW, vb: 'vU=vec2(aU.x,aU.y-(hi-transformed.y));vS=aS;vN=normal;\n',
  fs: 'varying vec2 vU;varying vec4 vS;varying vec3 vN;uniform sampler2D tBrick,tStone,tConc;\n',
  color: `
  float st=vS.x,sd=vS.y,H=vS.z,gr=vS.w; vec2 u=vU; vec3 wall=diffuseColor.rgb;
  if(st<0.){ vec4 c=texture2D(tConc,vW.xz*.25+vW.y*.1); diffuseColor.rgb=wall*c.rgb*2.*(.66+.42*ns(vW.xz*.22)); }
  else{
    vec3 N=normalize(vN),V=normalize(vW-cameraPosition),T0=normalize(cross(vec3(0.,1.,0.),N));
    float sT=sign(dot(dFdx(vW),T0)*dFdx(u.x)+dot(dFdy(vW),T0)*dFdy(u.x)+1e-9);
    vec3 dl=vec3(dot(V,T0)*sT,V.y,max(.04,-dot(V,N))), sl=vec3(dot(uSun,T0)*sT,uSun.y,dot(uSun,N));      // view ray and sun in facade space (x along, y up, z: in for the view, out for the sun)
    vec3 cl=cityLight(vW,N); vec3 su=uSunC*1.6*cl.x*(1.-.93*uNight), am=mix(uHor,uTop,.2)*(.42+.58*cl.y)+uNight*uNight*vec3(.07,.05,.035)*exp(-cl.z*.13)+pool(vW+N*2.,cl.z)*.20;
    float r1=fract(sd*7.31),r2=fract(sd*13.7),r3=fract(sd*29.3),shop=gr*step(u.y,4.4);
    float fl=st<.5?3.8:st<1.5?3.7:st<2.5?3.1:3.5, bw=st<.5?1.35+.5*r2:st<1.5?3.+1.6*r2:st<2.5?3.6+1.4*r2:2.1+1.3*r2, y0=4.4*gr; if(shop>.5){fl=4.4;y0=0.;bw=3.6+r2*1.6;}
    vec2 g=vec2(u.x/bw,(u.y-y0)/fl),cell=floor(g)+sd*17.,f=fract(g); float px=max(fwidth(u.x/bw),fwidth(u.y/fl)),far=smoothstep(.22,.7,px),fine=smoothstep(.10,.02,max(fwidth(u.x),fwidth(vU.y)));
    // the opening in the cell, how deep the glass sits
    vec4 op=shop>.5?vec4(.04,.96,.07,.68):st<.5?vec4(.0,1.,.0,1.):st<1.5?vec4(r1<.45?.0:.05,r1<.45?1.:.95,.28,.84):st<2.5?vec4(.06,.94,.02,.90):vec4(.5-.17-.08*r1,.5+.17+.08*r1,.22,.76+.06*r3);
    float dep=shop>.5?.35:st<.5?.0:st<1.5?.10+.35*r3:st<2.5?1.35:.20+.14*r3, e=px*.75+1e-4; vec2 sz=vec2(bw,fl),sh=dl.xy/dl.z*dep/sz,q=f+sh*(1.-far);
    float w=st<.5&&shop<.5?1.:band(g.x,op.x,op.y+(op.y>.999?1.:0.))*band(g.y,op.z,op.w),avg=(op.y-op.x)*(op.w-op.z);
    if(op.y>.999)w=band(g.y,op.z,op.w); if(st<.5&&shop<.5)w=1.;
    #define BOX(p) (smoothstep(op.x-e,op.x+e,p.x+(op.x<.001?1.:0.))*(1.-smoothstep(op.y-e,op.y+e,p.x-(op.y>.999?1.:0.)))*smoothstep(op.z-e,op.z+e,p.y+(op.z<.001?1.:0.))*(1.-smoothstep(op.w-e,op.w+e,p.y-(op.w>.999?1.:0.))))
    float k=BOX(q),top=H-u.y; if(top<(st<.5?.5:1.2)){w=0.;avg=0.;k=0.;}
    vec2 sp=q+sl.xy/max(sl.z,.06)*dep/sz; float ins=sl.z>0.?mix(BOX(sp),avg,far):0.;                      // is the back of the opening in the sun
    // what the wall is made of
    float brick=st>2.5?step(wall.g,wall.r*.62):0.,stone=st>2.5&&brick<.5&&r3<.62?1.:0.; vec2 tu=brick>.5?u/vec2(1.92,1.72):stone>.5?u/3.6:u/4.; vec2 so=vec2(sl.x,sl.y)*.012;
    vec4 tx=brick>.5?texture2D(tBrick,tu):stone>.5?texture2D(tStone,tu):texture2D(tConc,tu); float t2=brick>.5?texture2D(tBrick,tu+so).a:stone>.5?texture2D(tStone,tu+so).a:tx.a;
    float dirt=ns(vec2(u.x*1.3+sd*40.,u.y*.09)),big=ns(vec2(u.x*.21,u.y*.21)+sd*9.);
    wall*=tx.rgb*2.*(1.+(tx.a-t2)*1.1*fine*cl.x)*(.80+.18*dirt+.16*big)*(1.-.28*smoothstep(3.5,.3,top)*dirt);
    float fw=finW(); if(fw>0.){ // the same wall seen close: relief that catches the sun, grain, rain marks under what sticks out
      vec4 a=brick>.5?texture2D(fBrik,u/vec2(1.92,1.72)):stone>.5?texture2D(fGres,u/3.6):texture2D(fMur,u/2.); vec2 n=(a.rg*2.-1.)*fw*smoothstep(.14,.03,max(fwidth(u.x),fwidth(vU.y))); finN=(T0*sT*n.x+vec3(0.,n.y,0.))*(1.-(shop>.5?1.:w));
      float bid=h1(floor(vec2(u.x/(brick>.5?.24:.9)+.5*mod(floor(u.y/(brick>.5?.086:.45)),2.),u.y/(brick>.5?.086:.45)))+sd*50.),run=ns(vec2(u.x*5.+sd*90.,u.y*.22))*ns(vec2(u.x*17.,u.y*.5)+sd*20.);
      vec3 w1=diffuseColor.rgb*a.b*2.*(stone+brick>.5?.84+.32*bid:1.)*(.82+.16*dirt+.16*big)*(1.-.38*run*smoothstep(.25,.7,dirt))*(1.-.28*smoothstep(3.5,.3,top)*dirt); wall=mix(wall,w1,fw); }
    if(brick<.5&&stone<.5&&shop<.5) wall*=1.-.30*fine*(1.-band(u.x/bw,.005,.995)*band(g.y,.006,.994));
    float ci=smoothstep(.0,.06,top-.42),cs=ci*smoothstep(.42+.9*clamp(sl.y/max(sl.z,.3),0.,2.)*.5,.42,top); if(st>.5)wall*=mix(1.10,1.,ci)*(1.-.45*cs*step(0.,sl.z));              // parapet capping and its shadow
    if(st>2.5&&shop<.5){ float hd=band(g.x,op.x-.05,op.y+.05),sill=hd*band(g.y,op.z-.045,op.z),lin=band(g.x,op.x-.03,op.y+.03)*band(g.y,op.w,op.w+.06); wall=mix(wall,mix(vec3(.52,.49,.43),wall*1.25,.4)*(.8+.4*tx.g),max(sill,lin*step(.35,r1))*fine);
      wall*=1.-.38*hd*smoothstep(op.z-.14,op.z-.05,f.y)*step(f.y,op.z-.045)*step(0.,sl.z)-.22*dirt*hd*smoothstep(.0,op.z,f.y)*step(f.y,op.z-.045);
      if(r1>.55){float pil=1.-band(g.x*.5,.06,.94);wall*=1.+.13*pil-.30*fine*band(g.x*.5,.06,.075)*step(0.,-sl.x);} wall*=1.+.10*band(g.y,.0,.05)-.18*band(g.y,.95,1.); }
    if(gr>.5&&shop<.5) wall*=1.-.35*smoothstep(.5,0.,u.y-4.4)+.0;
    // the room behind the glass: by day mostly dark, with lights on here and there
    vec2 rs=vec2(bw*(bw<2.?2.:1.),fl); vec3 p=vec3(mod(u.x,rs.x),f.y*fl,0.),dm=vec3(dl.x>0.?rs.x:0.,dl.y>0.?fl:0.,shop>.5?7.:5.);
    vec3 tt=(dm-p)/(dl+vec3(1e-4)*sign(dl+1e-6)); float t=min(tt.x,min(tt.y,tt.z)); vec3 hp=p+dl*t; vec2 rc=vec2(floor(u.x/rs.x),floor(g.y))+sd*31.; float r=h1(rc),rr=h1(rc+4.7);
    vec3 room=mix(vec3(.58,.54,.48),vec3(.48,.52,.56),rr); float dz=hp.z/dm.z,lamp=0.;
    if(t==tt.y&&shop>.5&&dl.y>0.){ vec2 sp3=fract(vec2(hp.x/1.2,hp.z/1.4))-.5; lamp=smoothstep(.10,.06,length(sp3))*2.2; room=vec3(.24); }
    else if(t==tt.y){ lamp=dl.y>0.?band(hp.x/rs.x*2.,.36,.64)*band(hp.z/2.2,.25,.6):0.; room=dl.y>0.?vec3(.62):vec3(.20,.17,.15); }
    else if(t==tt.z) room*=.65+.4*step(.5,h1(floor(hp.xy*vec2(1.4,1.1))+rc));
    if(shop>.5&&t!=tt.y){ float qq=t==tt.z?hp.x:hp.z,sf=floor(hp.y/.46); vec2 it=vec2(qq/(.16+.14*h1(vec2(sf,rr))),hp.y/.46); float h=h1(floor(it)+rc); vec3 pc=mix(vec3(.62,.50,.38),.5+.5*cos(6.283*(h+vec3(0.,.33,.67))),.22)*(.45+.6*h);
      float shelf=step(.45,r)*step(hp.y,2.2)*step(.4,hp.y)*fine; room=mix(room,vec3(.30,.24,.19),shelf); room=mix(room,pc,shelf*band(it.x,.08,.92)*band(it.y,.10,.35+.5*h)); if(shelf<.5){ float tn=h1(rc+2.3); vec3 wc=tn<.3?vec3(.20,.24,.23):tn<.55?vec3(.46,.40,.32):tn<.8?vec3(.34,.20,.14):vec3(.16,.17,.20); room=wc*(.8+.3*ns(vec2(qq*1.5,hp.y*2.)));
        if(t==tt.z){ vec2 fq=vec2(qq/1.25+rr*3.,(hp.y-1.45)/.85); float fh=h1(vec2(floor(fq.x),rr)); vec3 art=.25+.5*fract(vec3(fh*3.1,fh*7.7,fh*5.3)); art*=.6+.7*ns(fq*vec2(5.,4.)+fh*9.); float fr1=band(fq.x,.12,.88)*step(0.,fq.y)*step(fq.y,1.),fr2=band(fq.x,.16,.84)*step(.05,fq.y)*step(fq.y,.95); room=mix(room,mix(vec3(.05),art,fr2),fr1*step(.35,fh)*fine);
          float cn=step(hp.y,1.08); room=mix(room,vec3(.30,.19,.11)*(.7+.5*ns(vec2(qq*14.,hp.y*1.5))),cn*fine); room=mix(room,vec3(.75,.72,.66),step(1.04,hp.y)*step(hp.y,1.10)*fine); }
        float px2=abs(fract(qq/.95+rr)-.5)*.95,pl=length(vec2(px2,(hp.y-2.62)*1.2)),ph2=smoothstep(.085,.06,pl)*fine*step(.4,tn); lamp=max(lamp,ph2*mix(.7,1.5,uNight)); room=mix(room,vec3(1.,.80,.50),ph2)+vec3(.20,.13,.06)*exp(-pl*2.6)*step(.4,tn); } }
    float lit=mix(step(1.-(.10+.40*uNight),r),.10+.40*uNight,smoothstep(.35,.9,px)); if(shop>.5)lit=.6+.4*rr; vec3 warm=mix(vec3(1.,.70,.40),vec3(.85,.93,1.),step(.55,rr));
    vec3 inn=room*(am*.22*(1.-.8*dz)+lit*warm*mix(shop>.5?.55:.10,shop>.5?1.35:.25+.5*h1(rc+1.3),uNight)*(1.-.35*dz))+lamp*lit*warm*mix(.45,1.3,uNight);
    // blinds and curtains, lit by the sun that reaches them
    float hb=h1(cell+3.1),bl=step(shop>.5?2.:.52,hb)*step(1.-.8*h1(cell+8.),(q.y-op.z)/(op.w-op.z)); if(st>1.5&&st<2.5)bl=step(.35,hb)*step(.5-.34*h1(cell+8.),abs(fract(q.x)-.5))*(1.-shop);
    float slat=st<1.5?.86+.14*band(u.y/.09,.15,.9)*fine:.80+.20*sin(u.x*38.)*fine; inn=mix(inn,mix(vec3(.62,.59,.53),vec3(.50,.50,.50),r2)*slat*(am*.42+su*max(sl.z,0.)*ins*.42+lit*warm*uNight*.30),bl);
    inn=mix(inn,am*.09+lit*warm*uNight*.42+(am*.3+su*max(sl.z,0.)*.25)*.5*.25,far);
    // glass: mirrors the real surroundings, each pane a little out of true
    vec3 R=reflect(V,N); vec2 wb=(vec2(h1(cell+2.),h1(cell+12.))-.5)*.030+(f-.5)*vec2(.016,.012); R+=T0*wb.x*(1.-far); R.y+=wb.y*(1.-far)+clamp((vW.y-cameraPosition.y)/260.,-.1,.5)*(1.-abs(R.y));
    float mir=step(1.3,st)*step(st,1.45),f0=shop>.5?.07:st<.5?.24+.16*r3:mir>.5?.42:.11,fr=f0+(1.-f0)*pow(1.-max(0.,-dot(V,N)),5.); vec3 rf=mirror(normalize(R),.6+2.*far);
    vec3 tint=st<.5?mix(vec3(1.),diffuseColor.rgb/max(.02,dot(diffuseColor.rgb,vec3(.333))),.32):mix(vec3(.96,1.,1.),vec3(.66,.90,1.0),mir); vec3 gl=inn*(1.-fr)*mix(vec3(1.),tint,.8)*(st<.5?.6:.85),refl=rf*fr*tint*(1.-.45*uNight*uNight);
    vec3 fc=(r2<.4?vec3(.05,.052,.055):r2<.7?vec3(.50,.50,.48):vec3(.20,.17,.15)),fL=am+su*max(sl.z,0.); float fm=0.;
    if(shop<.5){
      if(st<.5){ // curtain wall: opaque strip at each floor, mullions, and on some towers fins that catch the light
        float sp1=band(g.y,.0,.20+.10*r1); vec3 sc=tint*mix(.05,.16,r3); gl=mix(gl,sc*fL*.6,sp1); refl*=1.-.35*sp1;
        float wd=.030/bw,mv=1.-band(g.x,wd,1.-wd),mh=1.-band(g.y,.008,.992)+band(g.y,.20+.10*r1,.208+.10*r1); fm=max(mv,mh); fc=r1<.5?vec3(.30,.31,.32):vec3(.09,.095,.10);
        if(r1<.36){ float dx=dl.x/dl.z*.25/bw,fx=f.x+(dl.x>0.?0.:0.),fin=smoothstep(abs(dx)+wd*2.+e,abs(dx)+wd*2.,dx>0.?1.-fx:fx)*(1.-far); float ss=sl.z>0.?smoothstep(abs(sl.x/sl.z*.25/bw)+e,abs(sl.x/sl.z*.25/bw),sl.x>0.?1.-fx:fx):0.; gl*=1.-.35*ss*cl.x; fm=max(fm,fin); fc=vec3(.55,.55,.53)*mix(1.,max(.25,abs(sl.x)),fin); }
        fm=mix(fm,.10,far); }
      else if(st<1.5) fm=max(1.-band(g.x*2.,.025,.975),1.-band((q.y-op.z)/(op.w-op.z),.03,.97));
      else if(st>2.5){ vec2 a=(q-op.xz)/(op.yw-op.xz); fm=max(1.-band(a.x*(r1<.5?1.:2.),.045,.955),1.-band(a.y*(r3<.6?2.:1.),.03,.97)); }
      if(st>.5)fm*=fine; }
    if(st>1.5&&st<2.5&&shop<.5){ // balconies: a wall with sliding doors at the back, a slab and a railing in front
      float dr=band(q.x*.999,.14+.2*step(.5,r1),.86); vec3 bk=mix(diffuseColor.rgb,vec3(.55,.53,.49),.5)*(am*.62+su*max(sl.z,0.)*ins); fm=max(1.-band((q.x-.14)/.72*2.,.03,.97),band(q.y,.80,.83))*dr*fine; float dd=dr*step(q.y,.83); gl=mix(bk,gl,dd); refl*=dd; fc=vec3(.12); }
    vec3 bkc=mix(gl+refl,fc*fL*(st>1.5?mix(.5,1.,ins):1.),fm);
    // sides of the opening, each lit by where it faces
    vec2 a=vec2(q.x<op.x?1.:q.x>op.y?-1.:0.,0.); float face=q.y<op.z?max(0.,sl.y):q.y>op.w?0.:max(0.,a.x*sl.x); vec3 rev=wall*(am*(q.y>op.w?.38:.62)+su*face*step(0.,sl.z)*.8),win=mix(rev,bkc,mix(k,1.,far));
    if(st>1.5&&st<2.5&&shop<.5){ float rail=band(g.y,.02,.35),bar=1.-band(u.x*8.,.0,.80),cap=band(g.y,.33,.35); wall*=1.+.14*(band(g.y,.90,1.)+band(g.y,0.,.02));
      if(r3<.6) win=mix(win,win*.45+rf*(.10+fr)+vec3(.02,.028,.026)*fL,rail*.9); else win=mix(win,vec3(.10)*fL,rail*mix(.35,bar,fine)); win=mix(win,vec3(.42)*fL,cap*fine); }
    if(shop>.5){ float d0=step(.42,h1(cell+6.)); fm=max(1.-band(g.x,.055,.945),d0*(band(g.x,.395,.41)+band(g.x,.505,.515)+band(g.x,.61,.625))*step(u.y,2.6)); fm=min(1.,max(fm,band(u.y,2.5,2.62))+band(u.y,.30,.36))*fine*k; win=mix(win,vec3(.045)*fL,fm); float hc=h1(cell+21.);
      vec3 sg=hc<.2?vec3(.04,.09,.08):hc<.4?vec3(.05,.07,.12):hc<.5?vec3(.24,.05,.04):hc<.7?vec3(.05):hc<.85?vec3(.55,.52,.46):vec3(.13); wall=mix(wall*.85,sg*(.85+.3*big),band(g.y,.74,.92)*band(g.x,.02,.98)); }
    float ww=mix(w,avg,far); diffuseColor.rgb=wall*(1.-ww)*mix(.80,1.,smoothstep(0.,.9,u.y*gr+(1.-gr)*3.)); glow+=ww*win;
  }
  `, emit: FIN,
});
export const facadeShadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
facadeShadow.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec3 aC;uniform vec4 uCut,uSight;uniform vec3 uSightY;uniform float uBase;\n' + s.vertexShader.replace('#include <project_vertex>', LOW + '#include <project_vertex>'); };
export const ground = patch(lam(), {
  key: 'ground', vs: 'attribute float aK;varying float vK;\n', vb: 'vK=aK;\n', fs: 'varying float vK;uniform sampler2D tAsph,tPave,tGrass,tConc;\n',
  color: `
  vec2 q=vW.xz; float px=max(fwidth(q.x),fwidth(q.y)),near=smoothstep(.30,.03,px); vec3 g=diffuseColor.rgb,V=normalize(vW-cameraPosition); vec2 so=normalize(uSun.xz)*.010; float shine=0.,fw=finW(); vec3 g0=g; vec2 fn=vec2(0.);
  if(fw>0.&&vK<1.5){
    if(vK<.5){      // asphalt: stones of 6 to 14 mm in their binder, two layings of the tile so that it never repeats, sealed cracks, wheel polish
      vec4 a=texture2D(fAsph,q/2.4),b=texture2D(fAsph,vec2(-q.y,q.x)/2.4+.37); float k=smoothstep(.42,.58,ns(q*.55+3.)); fn=mix(a.rg*2.-1.,vec2(b.g*2.-1.,1.-b.r*2.),k); float l=mix(a.b,b.b,k),cv=mix(a.a,b.a,k);
      vec2 w=q+vec2(ns(q*2.3),ns(q*2.3+7.))*.55+vec2(ns(q*11.),ns(q*11.+3.))*.05; float c1=abs(ns(w*.21+11.)-.5),cw=max(fwidth(c1),.0011),crk=(1.-smoothstep(cw,cw*2.2,c1))*smoothstep(.50,.62,ns(q*.10+5.))*smoothstep(.25,.05,px);
      vec2 c=floor(q/11.),o=q-(c+.2+.6*vec2(h1(c),h1(c+3.)))*11.,s=vec2(.6+2.4*h1(c+5.),.5+1.6*h1(c+7.)),d=abs(mat2(.777,.629,-.629,.777)*o)-s; float e=max(d.x,d.y),on=step(.55,h1(c+9.)),pt=on*smoothstep(.02,-.02,e),rim=on*smoothstep(.05,.02,abs(e))*smoothstep(.2,.04,px);
      g*=l*2.05*(.72+.40*ns(q*.06)+.18*ns(q*.5)+.10*ns(q*3.1))*(1.-.34*pt); g=mix(g,vec3(.020,.020,.022),max(crk*.85,rim*.7)); fn*=(1.-.8*max(crk,rim))*.95; shine=.20+.10*pt+.25*crk; }
    else{           // granite pavers: each one its own tone and a hair out of level, open joints, chewing gum, water stains
      mat2 M=mat2(.777,.629,-.629,.777); vec2 r=M*q/3.6,t=r*vec2(6.,12.); t.x+=.5*mod(floor(t.y),2.); vec2 c=floor(t); float id=h1(c+31.),i2=h1(c+77.),far=smoothstep(.03,.16,px); vec4 a=texture2D(fPave,r); vec2 n=a.rg*2.-1.; n+=(vec2(id,i2)-.5)*.055*(1.-far); fn=n*M;
      vec3 tone=mix(vec3(1.05,1.,.93),vec3(.95,1.,1.04),i2)*(.84+.27*id-.12*step(.92,i2)); float st=ns(q*.37)*.55+ns(q*1.7+4.)*.3+ns(q*6.)*.15;
      g*=a.b*2.*mix(tone,vec3(.96),far)*mix(.80,1.,smoothstep(.22,.62,st)); g*=vec3(.84,.82,.80); shine=.14+.10*a.a; }
    fn*=fw*smoothstep(.10,.02,px); finN=vec3(fn.x,0.,fn.y); if(fw<1.)g=mix(g0*.92,g,fw); }
  else if(vK<.5){ vec4 a=texture2D(tAsph,q*.25); a.rgb=mix(a.rgb,vec3(.44),.38+.62*smoothstep(.02,.16,px)); float h2=texture2D(tAsph,q*.25+so*.6).a; vec2 c=floor(q/11.),o=q-(c+.2+.6*vec2(h1(c),h1(c+3.)))*11.,s=vec2(.6+2.4*h1(c+5.),.5+1.6*h1(c+7.)); vec2 d=abs(mat2(.777,.629,-.629,.777)*o)-s; float pt=step(.55,h1(c+9.))*smoothstep(.04,-.04,max(d.x,d.y));
    g*=a.rgb*2.*(.70+.42*ns(q*.06)+.20*ns(q*.5))*(1.+(a.a-h2)*.75*near)*(1.-.30*pt); g*=1.-.10*smoothstep(.62,.8,ns(q*.31+7.)); shine=.20+.10*pt; }
  else if(vK<1.5){ vec2 r=mat2(.777,.629,-.629,.777)*q/3.6; vec4 a=texture2D(tPave,r); a.rgb=mix(a.rgb,vec3(.46),smoothstep(.03,.18,px)); float h2=texture2D(tPave,r+mat2(.777,.629,-.629,.777)*so*.35).a; g*=a.rgb*2.*(.74+.24*ns(q*.09)+.16*ns(q*.7))*(1.+(a.a-h2)*1.3*near); shine=.16+.10*a.a; }
  else if(vK<2.5){ vec4 a=texture2D(tGrass,q/3.),b=texture2D(tGrass,q.yx/7.3); float l=dot(g,vec3(.3,.6,.1)); g=mix(vec3(l),g,.55)*vec3(.62,.55,.56)*a.rgb*2.0*(.6+.8*b.g)*(.70+.5*ns(q*.13)); g=mix(g,g*vec3(1.5,1.22,.95),smoothstep(.55,.85,ns(q*.21+4.))*.6); }
  else if(vK<3.5){ g*=(.72+.4*h1(vec2(floor(q.x/.16),3.)))*mix(1.,.55+.45*band(q.x/.16,.06,.94),near)*(.8+.35*ns(q*vec2(9.,1.1))); shine=.12; }
  else g*=texture2D(tConc,vec2(q.x+q.y,vW.y)*.25).rgb*2.*(.8+.3*ns(q*.4));
  if(uWet>.02&&(shine>0.||vK>=1.5&&vK<2.5)){ float grass=step(1.5,vK)*step(vK,2.5),low=ns(q*.33+2.)*.6+ns(q*.09)*.5,pud=smoothstep(.70-.16*uWet,.80-.12*uWet,low)*(1.-grass)*smoothstep(.15,.5,uWet+.1),damp=uWet*(1.-grass); g*=mix(1.,.50,damp*(.75+.25*pud));
    if(damp>0.){ vec2 rp=vec2(0.); if(uRain>.5&&px<.05){ vec2 rq=q*2.6,rc=floor(rq),ro=fract(rq)-.5; float rh=h1(rc),rt=fract(uTime*1.3+rh),rd=length(ro+(vec2(rh,h1(rc+7.))-.5)*.5); rp=ro/max(rd,.02)*sin((rd-rt*.42)*60.)*smoothstep(.09,.0,abs(rd-rt*.42))*(1.-rt)*.10*smoothstep(.05,.02,px); }
      vec2 gn=(vec2(ns(q*3.1),ns(q*3.1+9.))-.5)*.05+(vec2(h1(floor(q*28.)),h1(floor(q*28.)+5.))-.5)*.05*near; vec3 n=normalize(vec3(gn*(1.-pud)+rp+fn*.30*(1.-pud),1.).xzy),R=reflect(V,n); R.y=abs(R.y)+.012; float c=1.-max(0.,-dot(V,n)),fr=mix((.025+.50*pow(c,4.))*damp,.03+.97*pow(c,5.),pud);
      glow+=cityMirror(vW,normalize(R),mix(3.6,.8,pud),mix(.05,.004,pud))*fr; g*=1.-fr; shine*=1.-uWet; } }
  diffuseColor.rgb=g; if(shine>0.){ float c=1.-max(0.,-V.y); glow+=mirror(normalize(vec3(V.x,abs(V.y)+.05,V.z)),4.5)*pow(c,6.)*shine*cityLight(vW,vec3(0.,1.,0.)).y; }
  if(vK<1.5&&uNight<.9){ vec3 hn=normalize(vec3((ns(q*9.)-.5)*.10+fn.x*.6,1.,(ns(q*9.+5.)-.5)*.10+fn.y*.6)),hv=normalize(uSun-V); float hs=max(0.,dot(hn,hv)); glow+=uSunC*(pow(hs,26.)*.5+pow(hs,140.)*2.2)*(.05+.95*pow(1.-max(0.,dot(-V,hv)),4.))*cityLight(vW,vec3(0.,1.,0.)).x*(1.-uNight)*(1.+2.5*uWet); }      // the sun low on the street
  `, emit: FIN,
});
// worn into the carriageway: wheel tracks, oil down the middle of a lane, the concrete gutter. aT = across the strip (-1 to 1), what it is
export const wear = patch(lam({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), { key: 'wear', vs: 'attribute vec2 aT;varying vec2 vT;\n', vb: 'vT=aT;\n', fs: 'varying vec2 vT;uniform sampler2D tConc;\n', color: `
  float e=min(1.,abs(vT.x)),n=ns(vW.xz*.35)*.7+ns(vW.xz*2.1)*.45; if(vT.y<.5)diffuseColor.a=pow(1.-e*e,1.5)*(.05+.20*n); else if(vT.y<1.5)diffuseColor.a=pow(1.-e*e,2.)*smoothstep(.35,1.,n)*.26; else{ vec4 b=texture2D(tConc,vW.xz*.25); diffuseColor.rgb*=b.rgb*2.*(.62+.5*n); diffuseColor.a=(1.-smoothstep(.86,1.,e))*.9; } diffuseColor.rgb*=1.-.45*uWet;` });
export const river = patch(lam({ vertexColors: false, color: '#4d4a35' }), {
  key: 'river', color: `
  vec2 q=vW.xz; float d=length(vW-cameraPosition),k=1./(1.+d*.007);          // the Brisbane River: silty brown-green, short wind ripples
  vec2 e=vec2(ns(q*.22+uTime*vec2(.25,.15))+.6*ns(q*.9-uTime*vec2(.4,.5))+.35*ns(q*2.7+uTime*vec2(.7,-.5)),ns(q.yx*.22+uTime*vec2(-.15,.24))+.6*ns(q.yx*.9+uTime*.45)+.35*ns(q.yx*2.7-uTime*.6))-.97;
  vec3 n=normalize(vec3(e.x*.11*k,1.,e.y*.11*k)),V=normalize(vW-cameraPosition),R=reflect(V,n); R.y=abs(R.y)+.01;
  float fr=.03+.97*pow(1.-clamp(dot(-V,n),0.,1.),5.); diffuseColor.rgb*=.75+.4*ns(q*vec2(.012,.03))+.12*(e.x+e.y);
  glow=cityMirror(vW,normalize(R),1.2+(1.-k)*1.5,.012)*fr*.92+uSunC*pow(clamp(dot(normalize(R),uSun),0.,1.),40.+220.*k)*2.6*k*k*(1.-uNight); diffuseColor.rgb*=1.-fr;`,
});
// concrete, painted steel, and the asphalt of the motorway decks (told apart by its colour)
export const plain = patch(lam(), { key: 'plain', vs: 'varying float vUp;\n', vb: 'vUp=normal.y;\n', fs: 'varying float vUp;uniform sampler2D tAsph,tConc;\n', color: `
  if(uLitOn>.5){ vec2 q=vW.xz; float up=smoothstep(.8,.95,abs(vUp)); vec3 c=diffuseColor.rgb; float tar=up*(1.-smoothstep(.02,.05,distance(c,vec3(.147,.153,.162))));
    vec4 a=texture2D(tAsph,q*.25),b=texture2D(tConc,mix(vec2(q.x+q.y,vW.y),q,up)*.25); float px=max(fwidth(q.x),fwidth(q.y)),h2=texture2D(tAsph,q*.25+normalize(uSun.xz)*.006).a;
    diffuseColor.rgb=mix(c*mix(vec3(1.),b.rgb*2.*(.78+.4*ns(vec2((q.x+q.y)*.8,vW.y*.12))),.75),c*.85*a.rgb*2.*(.74+.36*ns(q*.06)+.2*ns(q*.5))*(1.+(a.a-h2)*1.6*.5*smoothstep(.3,.03,px)),tar);
    if(tar>.5){vec3 V=normalize(vW-cameraPosition);glow+=mirror(normalize(vec3(V.x,abs(V.y)+.05,V.z)),4.5)*pow(1.-max(0.,-V.y),6.)*.2;} }` });
export const lamps = patch(lam(), { key: 'lamps', color: 'if(diffuseColor.r>.98&&diffuseColor.b<.75)glow=vec3(1.,.72,.38)*uNight*1.6;' });
function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.lineCap = 'round'; const leaf = (px, pz, a, k) => { x.save(); x.translate(px, pz); x.rotate(a); x.fillStyle = `hsl(${58 + 26 * hash(k + 50)} ${7 + 6 * hash(k + 5)}% ${50 + 36 * hash(k + 600)}%)`; x.beginPath(); x.ellipse(9, 0, 10.5, 3.7, 0, 0, 7); x.fill(); x.restore(); };
  for (let t = 0; t < 15; t++) {                 // twigs leaving the middle, leaves in pairs along them
    const a = t / 15 * 6.283 + hash(t) * .5, L = 70 + 48 * hash(t + 30), b = (hash(t + 60) - .5) * 1.1; let px = 128, pz = 128, h = a; x.strokeStyle = '#6b6350'; x.lineWidth = 1.6;
    for (let n = 0, m = Math.floor(L / 8); n < m; n++) { const qx = px + cos(h) * 8, qz = pz + sin(h) * 8; x.beginPath(); x.moveTo(px, pz); x.lineTo(qx, qz); x.stroke(); px = qx; pz = qz; h += b / m; for (const e of [-1, 1]) leaf(px, pz, h + e * (.75 + .3 * hash(t * 40 + n)), t * 40 + n * 2 + e); } leaf(px, pz, h, t * 91);
  }
  const d = document.createElement('canvas'); d.width = d.height = 512; const y = d.getContext('2d');      // several small sprays per card, so leaves keep a believable size
  for (let k = 0; k < 7; k++) { const a = k * 2.4, q = k ? 118 : 0; y.save(); y.translate(256 + cos(a) * q, 256 + sin(a) * q); y.rotate(k * 1.7); y.drawImage(c, -125, -125, 250, 250); y.restore(); }
  const t = new THREE.CanvasTexture(d); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const leaves = patch(lam({ map: leafTexture(), alphaTest: .38, side: THREE.DoubleSide }), { key: 'leaves', pre: 'float wv=sin(uTime*1.3+instanceMatrix[3].x+transformed.y*5.)*.006;transformed.x+=wv*transformed.y;\n', vs: 'uniform float uTime;\n', color: 'float ll=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(ll),diffuseColor.rgb,.66)*vec3(1.,.90,.70)*(.80+.55*ns(vW.xz*.9+vW.y*.8));glow=diffuseColor.rgb*uSunC*vec3(1.1,1.2,.35)*pow(max(0.,dot(normalize(vW-cameraPosition),uSun)),3.)*.9*(1.-uNight);', round: true });


/* physically based materials for the hand-made street and the cars */
export const LOWV = 'attribute vec3 aC;uniform vec4 uCut,uSight;uniform vec3 uSightY;uniform float uBase;\n';
export const reflective = [];
export function pbr(o, k = {}) {
  const m = new (o.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, ...o }); reflective.push(m);
  return patch(m, { key: 'pbr' + (k.key || ''), ...(k.rest ? { vs: 'varying vec3 vO;\n', vb: 'vO=position;\n' } : {}), ...(k.vb ? { vs: k.vs, vb: k.vb } : {}), ...(k.cut ? { pre: LOW, vs: LOWV } : {}), color: k.color || '', emit: k.emit || '', fs: k.head || '' });
}
// streaks, stains and fine grain, for anything mineral
export const STONE = `float gq=max(fwidth(vW.y),fwidth(vW.x)+fwidth(vW.z)); diffuseColor.rgb*=.84+.16*ns(vec2((vW.x+vW.z)*1.9,vW.y*.13))+.10*ns(vW.xz*.7+vW.y*.5); diffuseColor.rgb*=1.+(ns(vec2(vW.x+vW.z*1.3,vW.y)*38.)-.5)*.13*smoothstep(.05,.008,gq);
 { float fw=finW(); if(fw>0.){ // the hand-made fronts: render or stone with its relief, blocks on the pale ones, marks left by the rain; dark cladding only gets a fine grain
  vec3 bn=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(bn,cameraPosition-vW)<0.)bn=-bn; float fl=step(.7,abs(bn.y)),lum=dot(vColor.rgb,vec3(.3,.6,.1)),pale=smoothstep(.16,.34,lum); vec3 tg=fl>.5?vec3(1.,0.,0.):normalize(vec3(-bn.z,0.,bn.x)+1e-5),up=fl>.5?vec3(0.,0.,1.):vec3(0.,1.,0.); vec2 u=vec2(dot(vW,tg),dot(vW,up));
  float fx=max(fwidth(u.x),fwidth(u.y)),nr=smoothstep(.12,.025,fx)*fw,cl=smoothstep(.16,.03,fx); vec4 a=texture2D(fMur,u/2.),b=texture2D(fGres,u/3.6); float bl=pale*(1.-fl); vec2 n=mix(a.rg,b.rg,bl)*2.-1.; finN=(tg*n.x+up*n.y)*nr*mix(.35,.8,pale);
  float run=ns(vec2(u.x*5.,u.y*.22))*ns(vec2(u.x*17.+3.,u.y*.5)),bid=h1(floor(vec2(u.x/.9+.5*mod(floor(u.y/.45),2.),u.y/.45))+9.); diffuseColor.rgb*=mix(1.,mix(a.b*2.,mix(1.,b.b*2.,.40+.25*cl)*(.95+.10*bid),bl)*(1.-mix(.45,.20,pale)*run*(1.-fl)),fw*mix(.45,1.,pale)*mix(1.,.30,smoothstep(.25,.6,abs(bn.y))))*(1.+.07*bl*fw); } }`;

// woven cloth: a thread, creases at the knees, the waist and the elbows, a soft light on the edges; skin lets a little red light through
export const CLOTHES = { rest: 1, key: 'habit', head: 'varying vec3 vO;\n', color: `float wq=max(fwidth(vO.x)+fwidth(vO.z),fwidth(vO.y)); diffuseColor.rgb*=1.+(ns(vec2(vO.x+vO.z+vO.y*.6,vO.y-vO.x*.5)*vec2(900.,620.))-.5)*.34*smoothstep(.0022,.0005,wq)+(ns(vec2(vO.x+vO.z,vO.y)*34.)-.5)*.14;`, emit: `vec2 cq=vec2(atan(vO.x-sign(vO.x)*(vO.y<.95?.088:abs(vO.x)>.17?.2:0.),vO.z)*.1,vO.y);float cw=.35+1.3*exp(-pow((vO.y-.47)*13.,2.))+1.5*exp(-pow((vO.y-.12)*16.,2.))+1.1*exp(-pow((vO.y-1.00)*9.,2.))+1.*exp(-pow((vO.y-1.12)*10.,2.))*step(.16,abs(vO.x));
 float ch=(ns(vec2(cq.x*26.+vO.y*9.,vO.y*24.-cq.x*20.))*.6+ns(vec2(cq.x*60.-vO.y*14.,vO.y*46.+cq.x*38.))*.3)*.0125*cw; vec3 cs=dFdx(-vViewPosition),ct=dFdy(-vViewPosition); vec3 r1=cross(ct,normal),r2=cross(normal,cs); float cd=dot(cs,r1); vec3 cg=sign(cd)*(dFdx(ch)*r1+dFdy(ch)*r2); float cm=abs(cd)*.75,ck=length(cg); if(ck>cm)cg*=cm/max(ck,1e-12); if(abs(cd)>1e-11&&vO.y<1.47&&vO.y>.05)normal=normalize(abs(cd)*normal-cg);
 if(vO.y>1.555){ float ha=atan(vO.x,vO.z),hs=ns(vec2(ha*70.+vO.y*30.,vO.y*22.))*.6+ns(vec2(ha*170.-vO.y*60.,vO.y*40.))*.4; diffuseColor.rgb*=.55+.85*hs; roughnessFactor=.46; vec3 hv=normalize(vViewPosition),hl=normalize((viewMatrix*vec4(uSun,0.)).xyz),ht=normalize((viewMatrix*vec4(0.,1.,.25*sin(ha*9.),0.)).xyz); float hd=dot(ht,normalize(hv+hl))+(hs-.5)*.35; totalEmissiveRadiance+=(diffuseColor.rgb*2.+.02)*uSunC*pow(max(0.,1.-hd*hd),24.)*.35*max(0.,dot(normal,hl)+.2)*(1.-uNight)*cityLight(vW,vec3(0.,1.,0.)).x; }      // hair: strands and the ring of light across them

 float cf=vO.y>1.555?0.:pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*(uHor*.55*(1.-.75*uNight)+pool(vW,1.)*.12)*cf*cityLight(vW,vec3(0.,1.,0.)).y;` }, SKIN = { rest: 1, key: 'peau', head: 'varying vec3 vO;\n', color: `float sq=max(fwidth(vO.x)+fwidth(vO.z),fwidth(vO.y)); diffuseColor.rgb*=1.+(ns(vec2(vO.x+vO.z*.7,vO.y)*900.)-.5)*.16*smoothstep(.0016,.0003,sq)+(ns(vec2(vO.x+vO.z,vO.y)*120.)-.5)*.10*vec3(.7,1.2,1.1);`, emit: `{ vec2 ey=vec2((abs(vO.x)-.0312)/.0108,(vO.y-1.6370)/.0060); if(dot(ey,ey)<1.&&vO.z>.07)roughnessFactor=.06; } float sk=dot(normal,normalize((viewMatrix*vec4(uSun,0.)).xyz));totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.28,.14)*uSunC*.35*smoothstep(-.35,.1,sk)*smoothstep(.45,.05,sk)*(1.-uNight)*cityLight(vW,vec3(0.,1.,0.)).x;` };

// a mesh that spans the whole city becomes one piece per square, so only the squares in view are drawn
export function squares(o, S = 520) {
  const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3, P = g.attributes.position.array, ix = g.index?.array, cells = new Map(), v = (t, k) => ix ? ix[t * 3 + k] : t * 3 + k;
  for (let t = 0; t < n; t++) { const a = v(t, 0) * 3, b = v(t, 1) * 3, c = v(t, 2) * 3, k = Math.floor((P[a] + P[b] + P[c]) / 3 / S) * 1000 + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / S); (cells.get(k) || cells.set(k, []).get(k)).push(t); }
  for (const T of cells.values()) {
    const q = new THREE.BufferGeometry(); for (const name in g.attributes) { const A = g.attributes[name], N = A.itemSize, src = A.array, dst = new src.constructor(T.length * 3 * N); let i = 0; for (const t of T) for (let k = 0; k < 3; k++) { const e = v(t, k) * N; for (let j = 0; j < N; j++) dst[i++] = src[e + j]; } q.setAttribute(name, new THREE.BufferAttribute(dst, N, A.normalized)); }
    const m = new THREE.Mesh(q, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.layers.mask = o.layers.mask; m.customDepthMaterial = o.customDepthMaterial; m.matrixAutoUpdate = false; o.add(m);
  }
  g.dispose(); o.geometry = new THREE.BufferGeometry(); o.castShadow = false; o.layers.disableAll();
}

// the other cars: only the bodywork takes the colour of each car; glass is glass, tyres stay matt
export const TRAFFIC = { key: 'trafic', vs: 'attribute vec3 aD;varying float vGl;varying vec3 vO,vCam,vDr;\n', vb: `if(min(color.r,min(color.g,color.b))<.93)vColor.rgb=color.rgb;vGl=color.b>color.r*1.33&&color.r<.03?1.:max(color.r,color.b)<.012?2.:0.;vO=position;vDr=vec3(-aD.x,aD.yz);
#ifdef USE_INSTANCING
 vCam=(inverse(instanceMatrix)*vec4(cameraPosition,1.)).xyz;
#else
 vCam=vec3(0.,50.,0.);vDr.y=-9.;
#endif
`, head: `varying float vGl;varying vec3 vO,vCam,vDr;
float ball(vec3 o,vec3 d,vec3 c,vec3 r){vec3 p=(o-c)/r,q=d/r;float a=dot(q,q),b=dot(p,q),e=b*b-a*(dot(p,p)-1.);return e<0.?0.:clamp(e/(a*.35),0.,1.);}
`, emit: `if(vGl>.5&&vGl<1.5){roughnessFactor=.05;metalnessFactor=.25;
  // through the glass: two seats, and whoever drives, on the right as they do here
  vec3 rd=normalize(vO-vCam),inn=vec3(.012,.014,.016);inn=mix(inn,vec3(.035,.034,.034),max(ball(vO,rd,vec3(vDr.x,vDr.y-.28,vDr.z-.26),vec3(.25,.40,.10)),ball(vO,rd,vec3(-vDr.x,vDr.y-.28,vDr.z-.26),vec3(.25,.40,.10))));
  if(vDr.y>0.){float id=h1(vec2(vDr.y*40.,floor(vCam.y*.0)+3.));vec3 sh=id<.3?vec3(.45,.46,.47):id<.55?vec3(.06,.12,.24):id<.8?vec3(.38,.10,.08):vec3(.55,.60,.08),sk=mix(vec3(.50,.30,.20),vec3(.16,.08,.05),fract(id*7.));inn=mix(inn,sh*.55,max(ball(vO,rd,vDr-vec3(0.,.33,.04),vec3(.21,.25,.13)),ball(vO,rd,vDr+vec3(.17,-.30,.20),vec3(.05,.05,.22))));inn=mix(inn,vec3(.03,.02,.015),ball(vO,rd,vDr+vec3(0.,.035,-.018),vec3(.088,.10,.098)));inn=mix(inn,sk,ball(vO,rd,vDr+vec3(0.,-.03,.03),vec3(.076,.095,.09)));}
  vec3 il=uHor*.75+uSunC*.10;totalEmissiveRadiance+=inn*mix(vec3(dot(il,vec3(.3,.55,.15))),il,.35)*mix(.55,.05,uNight);diffuseColor.rgb*=.35;}
 else if(vGl>1.5){roughnessFactor=.8;metalnessFactor=0.;}else diffuseColor.rgb*=.93+.10*ns(vW.xz*3.+vW.y*4.);` };
