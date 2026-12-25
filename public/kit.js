// Shared helpers: geometry builder, spatial grid, lighting looks and the procedural materials.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, floor, round } = Math;
export const V3 = THREE.Vector3, col = c => new THREE.Color(c), clamp = (v, a, b) => max(a, min(b, v));
export const PAVE = 0.15, WATER = -2.6, EYE = 1.65;
export const CAR = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street']);
export const NOWALK = new Set(['motorway', 'trunk']);
export const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };

/* ---------- the lie of the land: metres above Felix Street, on a 5 m grid ---------- */
let R = null;
export const setRelief = d => { R = d; };
export function groundY(x, z) {
  if (!R) return 0; const n = R.dm.length / R.cols, u = clamp((x - R.x0) / R.step, 0, R.cols - 1.001), v = clamp((z - R.z0) / R.step, 0, n - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, k = j * R.cols + i, d = R.dm;
  return ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + R.cols] * (1 - a) + d[k + R.cols + 1] * a) * b) / 10;
}

/* ---------- geometry helpers ---------- */
export class Geo {
  constructor(extra = {}) { this.p = []; this.n = []; this.c = []; this.x = {}; this.size = extra; for (const k in extra) this.x[k] = []; }
  v(p, n, c, x) { this.p.push(...p); this.n.push(...n); this.c.push(c.r, c.g, c.b); for (const k in this.x) this.x[k].push(...x[k]); }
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
  drape(tol = .05, fine = 5, most = 90) {
    const src = this, out = new Geo(this.size), keys = Object.keys(this.x), at = i => ({ p: src.p.slice(i * 3, i * 3 + 3), n: src.n.slice(i * 3, i * 3 + 3), c: src.c.slice(i * 3, i * 3 + 3), x: keys.map(k => src.x[k].slice(i * src.size[k], (i + 1) * src.size[k])) });
    const mix = (a, b) => a.map((v, i) => (v + b[i]) / 2), mid = (a, b) => ({ p: mix(a.p, b.p), n: a.n, c: a.c, x: a.x.map((v, i) => mix(v, b.x[i])) });
    const len = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);
    const bend = (a, b) => { const l = Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]); if (l < fine) return 0; if (l > most) return l; const A = groundY(a.p[0], a.p[2]), B = groundY(b.p[0], b.p[2]); for (const t of l < 12 ? [.5] : [.2, .35, .5, .65, .8]) if (abs(groundY(a.p[0] + (b.p[0] - a.p[0]) * t, a.p[2] + (b.p[2] - a.p[2]) * t) - A - (B - A) * t) > tol) return l; return 0; };
    const put = q => { const y = groundY(q.p[0], q.p[2]); out.p.push(q.p[0], q.p[1] + y, q.p[2]); if (q.n[1] > .9) { const e = 2.5, u = groundY(q.p[0] - e, q.p[2]) - groundY(q.p[0] + e, q.p[2]), w = groundY(q.p[0], q.p[2] - e) - groundY(q.p[0], q.p[2] + e), l = Math.hypot(u, 2 * e, w); out.n.push(u / l, 2 * e / l, w / l); } else out.n.push(...q.n); out.c.push(...q.c); keys.forEach((k, i) => out.x[k].push(...q.x[i])); };
    for (let i = 0; i < src.p.length / 3; i += 3) { const st = [[at(i), at(i + 1), at(i + 2)]]; while (st.length) { const [a, b, c] = st.pop(), u = len(a, b), v = len(b, c), w = len(c, a), m = Math.max(u, v, w); if (m < fine || !(bend(a, b) || bend(b, c) || bend(c, a))) { put(a); put(b); put(c); continue; } if (m === u) { const q = mid(a, b); st.push([a, q, c], [q, b, c]); } else if (m === v) { const q = mid(b, c); st.push([a, b, q], [a, q, c]); } else { const q = mid(c, a); st.push([a, b, q], [q, b, c]); } } }
    return out;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3));
    for (const k in this.x) g.setAttribute(k, f(this.x[k], this.size[k]));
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
export const U = { uTime: { value: 0 }, uNight: { value: 0 }, uSun: { value: new V3(0, 1, 0) }, uSunC: { value: col('#fff') }, uTop: { value: col('#3b78b5') }, uHor: { value: col('#cfe2ea') }, uWalk: { value: 0 }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uBase: { value: 0 } };
export const LOOK = {
  jour: { top: '#4a8ac6', hor: '#d3e4ea', sun: '#fff1da', si: 3.0, amb: 2.7, ground: '#a59a88', dir: [-.5, .74, -.46], night: 0, exp: 1.06 },
  soir: { top: '#4a5f9c', hor: '#f5b98f', sun: '#ffb068', si: 3.2, amb: 2.3, ac: '#e6c6c0', ground: '#9a7768', dir: [-.82, .33, .3], night: .35, exp: .95 },
  nuit: { top: '#0b1430', hor: '#34406b', sun: '#9db4ee', si: .9, amb: 2.6, ac: '#7f8fc4', ground: '#5a4a48', dir: [.4, .7, -.5], night: 1, exp: 1.1 },
};
export const GLSL = `
uniform float uTime,uNight; uniform vec3 uSun,uSunC,uTop,uHor; uniform vec4 uCut;uniform float uBase; varying vec3 vW;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 skyC(vec3 d){float y=clamp(d.y,0.,1.);vec3 c=mix(uHor,uTop,pow(y,.55));c+=uSunC*pow(max(dot(d,uSun),0.),24.)*.22;return c;}
// 1 inside [a,b] of the unit cell x, softened by the pixel size
float band(float x,float a,float b){float f=fwidth(x)*.75+1e-4;x=fract(x);return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x));}
`;
const LOW = `
 float lim=mix(900.,uBase+8.+max(0.,distance(aC.xy,uCut.xy)-aC.z)*uCut.z,uCut.w),hi=transformed.y; transformed.y=min(hi,lim+hi*.002);
`;
export function patch(mat, { vs = '', vb = '', pre = '', round = false, fs = '', color = '', emit = '', key }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vW;\n' + vs + s.vertexShader.replace('#include <project_vertex>', pre + '#include <project_vertex>\n vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vW=(modelMatrix*wq).xyz;\n' + vb);
    s.fragmentShader = GLSL + fs + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n vec3 glow=vec3(0.);\n' + color).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=glow;\n' + emit);
  };
  if (round) { const f = mat.onBeforeCompile; mat.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; }
  mat.customProgramCacheKey = () => key; return mat;
}
export const lam = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
export const facade = patch(lam(), {
  key: 'facade', vs: 'attribute vec2 aU;attribute vec4 aS;attribute vec3 aC;uniform vec4 uCut;uniform float uBase;varying vec2 vU;varying vec4 vS;varying vec3 vN;\n', pre: LOW, vb: 'vU=vec2(aU.x,aU.y-(hi-transformed.y));vS=aS;vN=normal;\n',
  fs: 'varying vec2 vU;varying vec4 vS;varying vec3 vN;\n',
  color: `
  float st=vS.x,sd=vS.y,H=vS.z,gr=vS.w; vec2 u=vU; vec3 wall=diffuseColor.rgb;
  if(st<0.){ wall*=.80+.28*ns(vW.xz*.6)*(.7+.6*ns(vW.xz*3.1)); diffuseColor.rgb=wall; }
  else{
    vec3 N=normalize(vN),V=normalize(vW-cameraPosition),T0=normalize(cross(vec3(0.,1.,0.),N));
    float sT=sign(dot(dFdx(vW),T0)*dFdx(u.x)+dot(dFdy(vW),T0)*dFdy(u.x)+1e-9);
    vec3 dl=vec3(dot(V,T0)*sT,V.y,max(.04,-dot(V,N)));                      // view ray in facade space, z goes inside
    float fl=st<.5?3.8:st<1.5?3.7:st<2.5?3.1:3.7, bw=st<.5?1.5:st<1.5?3.2:st<2.5?4.2:2.5; bw*=.88+.3*fract(sd*7.31);
    float shop=gr*step(u.y,4.4),y0=4.4*gr; if(shop>.5){fl=4.4;y0=0.;bw=3.6+fract(sd*3.7)*1.6;}
    vec2 g=vec2(u.x/bw,(u.y-y0)/fl),cell=floor(g)+sd*17.; float px=max(fwidth(g.x),fwidth(g.y)),far=smoothstep(.22,.7,px),fine=smoothstep(.10,.02,max(fwidth(u.x),fwidth(u.y)));
    vec4 op=shop>.5?vec4(.04,.96,.07,.68):st<.5?vec4(.035,.965,.03,.97):st<1.5?vec4(.02,.98,.30,.86):st<2.5?vec4(.07,.80,.03,.88):vec4(.27,.73,.20,.78);
    float dep=shop>.5?.30:st<.5?.05:st<1.5?.18:st<2.5?1.35:.26; vec2 sh=dl.xy/dl.z*dep/vec2(bw,fl);
    vec2 f=fract(g),q=f+sh*(1.-far);
    float w=band(g.x,op.x,op.y)*band(g.y,op.z,op.w), e=px*.75+1e-4;
    float in2=smoothstep(op.x-e,op.x+e,q.x)*(1.-smoothstep(op.y-e,op.y+e,q.x))*smoothstep(op.z-e,op.z+e,q.y)*(1.-smoothstep(op.w-e,op.w+e,q.y));
    float avg=(op.y-op.x)*(op.w-op.z); if(H-u.y<1.1&&st>.5){w=0.;avg=0.;in2=0.;wall*=1.05;}
    // walls: panel joints, brick, dirt running down
    float dirt=ns(vec2(u.x*1.7+sd*40.,u.y*.11))*.6+ns(vec2(u.x*.33,u.y*.33)+sd*9.)*.4; wall*=.86+.24*dirt;
    if(st>2.5&&shop<.5){ vec2 b=vec2(u.x/.24+.5*mod(floor(u.y/.085),2.),u.y/.085); float br=smoothstep(.45,.75,wall.r-wall.b+.32); wall*=mix(1.,.78+.22*band(b.x,.05,.97)*band(b.y,.1,.95)+.12*(h1(floor(b))-.5),fine*br); wall*=1.-.16*band(g.y,.93,1.)+.10*band(g.y,.0,.05); }
    else wall*=1.-.22*fine*(1.-band(u.x/bw*.5,.006,.994)*band(g.y,.008,.992));
    if(st<.5) wall=mix(wall*.42,vec3(.30,.32,.33),.35);
    // the room behind the glass
    vec2 rs=vec2(bw*(bw<2.?2.:1.),fl); vec3 p=vec3(mod(u.x,rs.x),fract(g.y)*fl,0.),dm=vec3(dl.x>0.?rs.x:0.,dl.y>0.?fl:0.,shop>.5?7.:5.);
    vec3 tt=(dm-p)/(dl+vec3(1e-4)*sign(dl+1e-6)); float t=min(tt.x,min(tt.y,tt.z)); vec3 hp=p+dl*t; vec2 rc=vec2(floor(u.x/rs.x),floor(g.y))+sd*31.; float r=h1(rc),r2=h1(rc+4.7);
    vec3 room=mix(vec3(.62,.58,.52),vec3(.50,.55,.60),r2); float dz=hp.z/dm.z;
    if(t==tt.y) room=dl.y>0.?vec3(.78)+1.3*band(hp.x/rs.x*2.,.3,.7)*band(hp.z/2.2,.25,.6):vec3(.27,.23,.20);
    else if(t==tt.z) room*=.75+.35*step(.5,h1(floor(hp.xy*vec2(1.4,1.1))+rc)); 
    if(shop>.5&&t!=tt.y){ float q=t==tt.z?hp.x:hp.z,sh=floor(hp.y/.46); vec2 it=vec2(q/(.16+.14*h1(vec2(sh,r2))),hp.y/.46); float h=h1(floor(it)+rc); vec3 pc=mix(vec3(.62,.50,.38),.5+.5*cos(6.283*(h+vec3(0.,.33,.67))),.22)*(.45+.6*h);
      float shelf=step(.45,r)*step(hp.y,2.2)*step(.4,hp.y)*fine; room=mix(room,vec3(.30,.24,.19),shelf); room=mix(room,pc,shelf*band(it.x,.08,.92)*band(it.y,.10,.35+.5*h)); if(shelf<.5&&t==tt.z) room=mix(room,vec3(.36,.25,.17),step(hp.y,1.15)*fine); }
    float lit=step(1.-(.12+.42*uNight),r)*step(.01,uNight+.2); if(shop>.5)lit=.55+.45*uNight*r2; vec3 warm=mix(vec3(1.,.70,.40),vec3(.85,.93,1.),step(.55,r2));
    vec3 inn=room*(mix(.16,.05,uNight)*(1.-.75*dz)+lit*warm*mix(shop>.5?.30:.16,.95,uNight)*(1.-.35*dz));
    float blind=step(.62,h1(cell+3.1))*step(1.-.75*h1(cell+8.),q.y/op.w)*(1.-shop); inn=mix(inn,vec3(.50,.48,.44)*(.30+.55*lit*uNight),blind);
    vec3 avgIn=vec3(.06,.07,.08)+lit*warm*uNight*.42; inn=mix(inn,avgIn,far);
    // reflections
    vec3 R=reflect(V,N); R.xz+=(h1(cell+2.)-.5)*.035; float mir=step(1.3,st)*step(st,1.45),fr=(st<.5?.30:.10+.38*mir)+(st<.5?.70:.90-.38*mir)*pow(1.-max(0.,-dot(V,N)),4.);
    vec3 rf=skyC(vec3(R.x,abs(R.y)+.03,R.z)); float ang=atan(R.x,R.z)*7.; float sky=smoothstep(-.03,.03,R.y-.10-.34*h1(vec2(floor(ang),sd))); vec3 cty=mix(vec3(.30,.29,.28),vec3(.16,.19,.22),h1(vec2(floor(ang),4.)))*(1.-uNight*.85)*(.75+.35*step(.4,fract(R.y*26.))); rf=mix(cty,rf,sky); if(R.y<0.)rf=mix(cty*.8,rf,.25);
    vec3 tint=st<.5?mix(vec3(1.),diffuseColor.rgb*2.1,.75):mix(vec3(.93,1.,1.),vec3(.55,.92,1.0),mir); vec3 gl=inn*(1.-fr)*(st<.5?.55:.9);
    // frames, balcony rails, doors
    float fm=max(1.-band(g.x*(st<1.5&&st>.5?2.:st>2.5?2.35:1.),.02,.98),0.)*fine*step(.5,st);
    vec3 refl=rf*fr*tint; vec3 surf=wall; float k=in2;
    if(st>1.5&&st<2.5&&shop<.5){ float rail=band(g.y,.03,.36)*w; float slab=band(g.y,.90,1.)+band(g.y,0.,.03); wall*=1.+.10*slab; surf=wall*mix(.55,.42,uNight); k=in2; float bar=.5+.5*step(.12,fract(u.x*7.)); if(h1(vec2(sd,3.))<.55){ gl=mix(gl,gl*.5+vec3(.10,.13,.13),rail); refl=mix(refl,rf*(.16+fr),rail);} else {gl=mix(gl,vec3(.20),rail*(1.-bar)*fine+rail*.35*(1.-fine)); } }
    if(shop>.5){ float dr=step(.42,h1(cell+6.)); float d1=band(g.x,.40,.62)*step(u.y,2.55); fm=max(fm,dr*fine*(band(g.x,.395,.41)+band(g.x,.505,.515)+band(g.x,.61,.625))*step(u.y,2.6)); fm=max(fm,band(u.y,2.5,2.62)*fine); float hc=h1(cell+21.);
      vec3 sg=hc<.2?vec3(.04,.09,.08):hc<.4?vec3(.05,.07,.12):hc<.5?vec3(.24,.05,.04):hc<.7?vec3(.05):hc<.85?vec3(.55,.52,.46):vec3(.13); float fas=band(g.y,.74,.92)*band(g.x,.02,.98); wall=mix(wall*.72,sg,fas); }
    gl=mix(gl,vec3(.045),fm); refl*=1.-fm;
    vec3 rev=wall*(sh.y<0.?.42:.62); vec3 inside=mix(rev,vec3(0.),k); float ww=mix(w,avg,far);
    float sha=1.-.45*smoothstep(op.w-.02,op.w-.02-.35/fl,q.y)*0.-.40*smoothstep(op.w-.42/fl*step(.5,st),op.w,q.y)*step(.5,st);
    diffuseColor.rgb=mix(wall,mix(inside,vec3(.02),far),ww);
    diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,2.4,u.y*gr+(1.-gr)*3.));
    glow+=ww*mix(k,1.,far)*(gl+refl)*sha;
  }`,
});
export const facadeShadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
facadeShadow.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec3 aC;uniform vec4 uCut;uniform float uBase;\n' + s.vertexShader.replace('#include <project_vertex>', LOW + '#include <project_vertex>'); };
export const ground = patch(lam(), {
  key: 'ground', vs: 'attribute float aK;varying float vK;\n', vb: 'vK=aK;\n', fs: 'varying float vK;\n',
  color: `
  vec2 q=vW.xz; float px=max(fwidth(q.x),fwidth(q.y)),near=smoothstep(.35,.06,px); vec3 g=diffuseColor.rgb;
  g*=.90+.2*ns(q*.07)*(.6+.4*ns(q*.9));
  if(vK<.5){ g*=1.+near*.30*(ns(q*26.)*.6+ns(q*61.)*.4-.5); g*=1.-.10*smoothstep(.55,.8,ns(q*.23+7.)); }
  else if(vK<1.5){ vec2 r=mat2(.777,.629,-.629,.777)*q; float j=band(r.x/.9,.015,.985)*band(r.y/.9+.5*floor(r.x/.9),.015,.985); g*=mix(1.,(.80+.2*j)*(.95+.1*h1(floor(r/.9))),near); }
  else if(vK<2.5){ g*=.82+.30*ns(q*2.1)*mix(1.,.6+.8*h1(floor(q*22.)),near); }
  else if(vK<3.5){ g*=mix(1.,.82+.18*band(q.x/.16,.06,.94),near); }
  diffuseColor.rgb=g;`,
});
export const river = patch(lam({ vertexColors: false, color: '#39584f' }), {
  key: 'river', color: `
  vec2 q=vW.xz; float d=length(vW-cameraPosition),k=1./(1.+d*.012);
  vec2 e=vec2(ns(q*.35+uTime*vec2(.35,.2))+.6*ns(q*1.1-uTime*vec2(.4,.5)),ns(q.yx*.35+uTime*vec2(-.2,.33))+.6*ns(q.yx*1.1+uTime*.45))-.8;
  vec3 n=normalize(vec3(e.x*.32*k,1.,e.y*.32*k)),V=normalize(vW-cameraPosition),R=reflect(V,n); R.y=abs(R.y);
  float fr=.06+.94*pow(1.-max(dot(-V,n),0.),4.); diffuseColor.rgb*=.85+.2*ns(q*.02);
  glow=skyC(R)*fr*.8+uSunC*pow(max(dot(R,uSun),0.),220.)*1.6; diffuseColor.rgb*=1.-fr*.7;`,
});
export const plain = patch(lam(), { key: 'plain', color: '' });
export const lamps = patch(lam(), { key: 'lamps', color: 'if(diffuseColor.r>.98&&diffuseColor.b<.75)glow=vec3(1.,.72,.38)*uNight*1.6;' });
function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 230; i++) { const a = hash(i) * 6.28, r = 104 * Math.sqrt(hash(i + 300)), l = 34 + 34 * hash(i + 600); x.save(); x.translate(128 + cos(a) * r, 128 + sin(a) * r); x.rotate(hash(i + 900) * 6.28); x.fillStyle = `hsl(${60 + 22 * hash(i + 50)} 8% ${l + 22}%)`; x.beginPath(); x.ellipse(0, 0, 15, 5.5, 0, 0, 7); x.fill(); x.strokeStyle = '#0003'; x.beginPath(); x.moveTo(-14, 0); x.lineTo(14, 0); x.stroke(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const leaves = patch(lam({ map: leafTexture(), alphaTest: .38, side: THREE.DoubleSide }), { key: 'leaves', pre: 'float wv=sin(uTime*1.3+instanceMatrix[3].x+transformed.y*5.)*.006;transformed.x+=wv*transformed.y;\n', vs: 'uniform float uTime;\n', color: 'diffuseColor.rgb*=.72+.5*ns(vW.xz*.9+vW.y*.8);', round: true });


/* physically based materials for the hand-made street and the cars */
export const LOWV = 'attribute vec3 aC;uniform vec4 uCut;uniform float uBase;\n';
export const reflective = [];
export function pbr(o, k = {}) {
  const m = new (o.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, ...o }); reflective.push(m);
  return patch(m, { key: 'pbr' + (k.key || ''), ...(k.cut ? { pre: LOW, vs: LOWV } : {}), color: k.color || '', emit: k.emit || '' });
}
// streaks, stains and fine grain, for anything mineral
export const STONE = `float gq=max(fwidth(vW.y),fwidth(vW.x)+fwidth(vW.z)); diffuseColor.rgb*=.84+.16*ns(vec2((vW.x+vW.z)*1.9,vW.y*.13))+.10*ns(vW.xz*.7+vW.y*.5); diffuseColor.rgb*=1.+(ns(vec2(vW.x+vW.z*1.3,vW.y)*38.)-.5)*.13*smoothstep(.05,.008,gq);`;
