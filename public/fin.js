// Finer materials for Felix Street, drawn on the graphics card at the start like those of surface.js: nothing to download.
// Each one is drawn twice: first tone and height in full precision, then what the game reads: rg = slope of the relief, b = tone around mid grey, a = how raised the point is.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { U } from './kit.js';
import { TILE, VS, pass } from './surface.js';
const NOISE = TILE.slice(0, TILE.indexOf('void main'));
const DRAW = NOISE + `
void main(){vec2 u=vUv;float g=.5,h=.5;      // h in millimetres / the depth given below
 if(uK<.5){            // asphalt, 2.4 m: big stones, small stones between them, dark binder in the hollows
  vec3 a=vo(u*190.,190.),b=vo(u*330.+.0,330.);float big=step(.38,a.z),s1=big*smoothstep(.62,.30,a.x),s2=smoothstep(.60,.25,b.x);
  float d1=s1*(.62+.38*h1(vec2(a.z*91.,2.))),d2=s2*(.30+.30*b.z);h=max(d1,d2);float top=step(d2,d1),id=mix(b.z,fract(a.z*7.3),top);
  float t=.33+.30*id*id+.13*step(.92,id);g=mix(.21,t,smoothstep(.10,.45,h));g*=.86+.28*fb(u,5.);h=h*.9+.1*vn(u*600.,600.);
 }else if(uK<1.5){     // granite pavers 600x300, 3.6 m: flamed face, chipped edges, sand in the joints
  vec2 n=vec2(6.,12.);vec4 t=bond(u*n,n,.0,.5);float ch=(vn(u*70.,70.)-.5)*.0045+(vn(u*210.,210.)-.5)*.0030,e=min(t.x*.6,t.y*.3)+ch,j=smoothstep(.0042,.0085,e),be=smoothstep(.006,.020,e);
  vec3 s=vo(u*420.,420.),q=vo(u*760.,760.);float gr=.50+.30*(s.z-.5)*smoothstep(.75,.2,s.x)-.20*step(.80,q.z)*smoothstep(.6,.2,q.x)+.16*step(.88,s.z);
  gr*=.90+.20*fb(u+.2,7.);vec3 gum=vo(u*11.,11.);float gu=smoothstep(.060,.045,gum.x+.012*vn(u*90.,90.))*step(.62,gum.z);gr=mix(gr,.27+.1*gum.z,gu*.8);gr*=mix(.80,1.,be);
  g=mix(.09+.07*vn(u*500.,500.),gr,j);h=.0+.62*j+.22*be+.10*vn(u*430.,430.)*j+.06*s.z*j;h=mix(h,.86,gu*.5);
 }else if(uK<2.5){     // render and concrete, 2 m: float marks, pits, fine sand
  float a=fb(u,4.),b=fb(u+.37,18.),s=vn(u*420.,420.),s2=vn(u*230.,230.);vec3 p=vo(u*34.,34.);float pit=smoothstep(.15,.04,p.x)*step(.70,p.z);
  vec3 k=vo((u+.03*vec2(fb(u+.3,9.),fb(u+.7,9.)))*3.,3.);float cr=smoothstep(.010,.0,k.y-k.x)*smoothstep(.52,.62,fb(u+.5,3.));
  g=.5+.16*(a-.5)+.14*(b-.5)+.12*(s-.5);g*=1.-.36*pit;g*=1.-.40*cr;h=.55+.55*(b-.5)+.16*(s-.5)+.12*(s2-.5)-.5*pit-.4*cr;
 }else if(uK<3.5){     // sandstone, blocks 900x450, 3.6 m: bedding, tooling, worn edges
  vec2 n=vec2(4.,8.);vec4 t=bond(u*n,n,.0,.5);float ch=(vn(u*60.,60.)-.5)*.007+(vn(u*180.,180.)-.5)*.004,e=min(t.x*.9,t.y*.45)+ch,j=smoothstep(.0035,.0085,e),be=smoothstep(.004,.026,e),id=h1(t.zw+4.);
  float bed=fb(vec2(u.x,u.y*1.)+vec2(id,id*.7),6.),ln=vn(vec2(u.x*24.+0.,u.y*200.),200.),s=vn(u*460.,460.);vec3 p=vo(u*70.,70.);float pit=smoothstep(.20,.05,p.x)*step(.74,p.z);
  g=.5+.24*(bed-.5)+.10*(ln-.5)+.14*(s-.5);g*=1.-.30*pit;g*=mix(.86,1.,be);g=mix(.26,g,j);h=.50*j+.26*be+.40*(bed-.5)*j+.10*(ln-.5)*j+.09*(s-.5)-.22*pit*j;
 }else{                // brick 240x86, 1.92 x 1.72 m: rough faces, mortar set back
  vec2 n=vec2(8.,20.);vec4 t=bond(u*n,n,.0,.5);float ch=(vn(u*50.,50.)-.5)*.004+(vn(u*160.,160.)-.5)*.0025,e=min(t.x*.24,t.y*.086)+ch,j=smoothstep(.0032,.0065,e),be=smoothstep(.003,.012,e),id=h1(t.zw+1.),s=vn(u*330.,330.),f=fb(u+id,9.);vec3 p=vo(u*60.,60.);float pit=smoothstep(.22,.06,p.x)*step(.76,p.z);
  g=.50+.16*(f-.5)+.16*(s-.5);g*=1.-.42*pit;g*=mix(.82,1.,be);g=mix(.60+.14*(vn(u*280.,280.)-.5),g,j);h=.20+.45*j+.20*be+.22*(f-.5)*j+.12*(s-.5)-.25*pit*j;
 }
 gl_FragColor=vec4(clamp(g,0.,1.),h,0.,1.);}`;
// slope from the height of the neighbours; uS = depth of the relief over the size of one point
const SLOPE = `varying vec2 vUv;uniform sampler2D tH;uniform vec2 uS;void main(){vec2 e=1./vec2(textureSize(tH,0));vec2 c=texture2D(tH,vUv).rg;
 vec2 d=vec2(texture2D(tH,vUv-vec2(e.x,0.)).g-texture2D(tH,vUv+vec2(e.x,0.)).g,texture2D(tH,vUv-vec2(0.,e.y)).g-texture2D(tH,vUv+vec2(0.,e.y)).g)*.5*uS;d/=sqrt(1.+dot(d,d));gl_FragColor=vec4(d*.5+.5,c.r,clamp(c.g,0.,1.));}`;
// name, size of the tile in metres, depth of the relief in metres
export const FINE = [['fAsph', 2.4, 2.4, .0055], ['fPave', 3.6, 3.6, .0050], ['fMur', 2, 2, .0050], ['fGres', 3.6, 3.6, .0110], ['fBrik', 1.92, 1.72, .0075]];
export function bakeFine(r, small) {
  const o = { depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: VS }, a = new THREE.ShaderMaterial({ ...o, fragmentShader: DRAW, uniforms: { uK: { value: 0 } } }), b = new THREE.ShaderMaterial({ ...o, fragmentShader: SLOPE, uniforms: { tH: { value: null }, uS: { value: new THREE.Vector2() } } });
  FINE.forEach(([k, w, h, deep], i) => {
    const s = small && i > 1 ? 512 : 1024, wrap = { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }, raw = new THREE.WebGLRenderTarget(s, s, { ...wrap, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), t = new THREE.WebGLRenderTarget(s, s, { ...wrap, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: small ? 4 : 8 });
    a.uniforms.uK.value = i; pass(r, raw, a); b.uniforms.tH.value = raw.texture; b.uniforms.uS.value.set(deep * s / w, deep * s / h); pass(r, t, b); U[k].value = t.texture; raw.dispose();
  });
  a.dispose(); b.dispose();
}
// where they show: around the player wherever he goes, 150 m, or 60 on a phone or a tablet away from Felix Street. all = false: Felix Street only, 150 m around it.
// A device that has already given up sharpness goes without (zone, called for each picture by main.js)
let shown = false, all = true; export const textures = (on, everywhere = true) => { shown = !!on; all = !!everywhere; U.uFin.value.set(6, 0, 150, +on); };
export const zone = (x, z, small, tired) => { const F = U.uFin.value; F.w = shown && !tired ? 1 : 0; if (all) { F.x = x; F.y = z; F.z = small ? 60 + 90 * Math.min(1, Math.max(0, 2 - Math.hypot(x - 6, z) / 75)) : 150; } };
