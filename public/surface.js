// What makes the city look lit and built of something, all made on the graphics card at start-up (nothing to download):
// 1. tiling materials (asphalt, pavers, brick, stone, render, grass), 2. the sun shadow and sky light of the whole city, 3. a picture of the surroundings for glass and water to mirror.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { U, GLSL, AROUND } from './kit.js';
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), quadScene = new THREE.Scene(); quad.frustumCulled = false; quadScene.add(quad);
export const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function pass(r, rt, mat) { const old = r.getRenderTarget(), au = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate; r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; quad.material = mat; r.setRenderTarget(rt); r.render(quadScene, quadCam); r.setRenderTarget(old); r.shadowMap.autoUpdate = au; r.shadowMap.needsUpdate = nu; }

/* ---------- 1. materials. rgb = colour around mid grey (multiplied by the surface colour), a = height ---------- */
export const TILE = `varying vec2 vUv; uniform float uK;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 h2(vec2 p){return vec2(h1(p+3.1),h1(p+17.7));}
float vn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,n),b=mod(i+1.,n);return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}
float fb(vec2 u,float n){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(u*n+float(i)*0.,n);n*=2.;a*=.5;}return s/.97;}
vec3 vo(vec2 p,float n){vec2 i=floor(p),f=fract(p);float d=9.,e=9.;float id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,n),o=g+h2(c)-f;float q=dot(o,o);if(q<d){e=d;d=q;id=h1(c+5.);}else if(q<e)e=q;}return vec3(sqrt(d),sqrt(e),id);}
vec4 bond(vec2 p,vec2 n,float gap,float off){float r=floor(p.y);p.x+=off*mod(r,2.);vec2 c=vec2(mod(floor(p.x),n.x),mod(r,n.y)),f=fract(p);vec2 e=min(f,1.-f);return vec4(e,c);}
void main(){vec2 u=vUv;vec3 c=vec3(.5);float h=.5;
 if(uK<.5){            // asphalt, 4 m
  vec3 a=vo(u*230.,230.),b=vo(u*96.,96.);float st=smoothstep(.62,.12,a.x),g=.40+.24*(a.z-.5)*st+.05*st;g=mix(g,.52+.34*(b.z-.5),smoothstep(.36,.18,b.x)*step(.62,b.z));
  float w=fb(u,3.);g*=.80+.42*w;vec2 q=u+.035*vec2(fb(u+.3,8.),fb(u+.7,8.));vec3 k=vo(q*3.,3.);float cr=smoothstep(.011,.0,abs(k.y-k.x)*.5+.03*smoothstep(.40,.46,fb(u+.5,3.)));g*=1.-.30*cr;
  g*=1.+.16*(fb(u+.11,24.)-.5);c=vec3(g*1.01,g,g*.985);h=.45+.4*st*a.z-.25*cr;
 }else if(uK<1.5){     // granite pavers 600x300 in stretcher bond, 3.6 m
  vec2 n=vec2(6.,12.);vec4 t=bond(u*n,n,.0,.5);float e=min(t.x*.6,t.y*.3),j=smoothstep(.0025,.006,e),id=h1(t.zw+2.),i2=h1(t.zw+9.);
  float g=.50+.13*(id-.5);vec3 s=vo(u*300.,300.);float fl=(s.z-.5)*.17+(vn(u*150.,150.)-.5)*.10;g+=fl;float st=fb(u+.2,4.);g*=.86+.28*st;
  vec3 gum=vo(u*9.,9.);g*=1.-.22*smoothstep(.055,.04,gum.x)*step(.55,gum.z);g*=1.-.12*smoothstep(.022,.0,e);
  c=mix(vec3(g*1.03,g,g*.95),vec3(g*.97,g,g*1.02),i2);c=mix(vec3(.20,.19,.17),c,j);h=.2+.5*j+.08*(id-.5)+.08*fl;
 }else if(uK<2.5){     // brick 240x86, 1.92 x 1.72 m
  vec2 n=vec2(8.,20.),p=u*n;vec4 t=bond(p,n,.0,.5);float e=min(t.x*.24,t.y*.086),wob=.002*(vn(u*60.,60.)-.5),j=smoothstep(.0035,.0075,e+wob),id=h1(t.zw+1.),i2=h1(t.zw+7.);
  float g=.50+.24*(id-.5);g*=.9+.2*vn(u*vec2(90.,90.),90.);g*=.88+.24*fb(u,4.);c=vec3(g*(1.+.10*(i2-.5)),g*(1.-.08*(i2-.5)),g);c*=mix(1.,.62,step(.9,i2));
  c=mix(vec3(.56,.60,.64)*(.8+.3*vn(u*120.,120.)),c,j);h=.25+.45*j+.12*(vn(u*80.,80.)-.5);
 }else if(uK<3.5){     // sandstone blocks 900x450, 3.6 m
  vec2 n=vec2(4.,8.);vec4 t=bond(u*n,n,.0,.5);float e=min(t.x*.9,t.y*.45),j=smoothstep(.004,.012,e),id=h1(t.zw+4.),i2=h1(t.zw+8.);
  float bed=fb(vec2(u.x,u.y*1.)+vec2(0.,id),6.);float g=.5+.10*(id-.5)+.20*(bed-.5)+.12*(vn(u*180.,180.)-.5);c=vec3(g*(1.04+.05*(i2-.5)),g,g*(.95-.08*(i2-.5)));c*=.86+.26*fb(u+.4,3.);c=mix(c*.62,c,j);h=.2+.5*j+.25*(bed-.5)+.12*(vn(u*180.,180.)-.5);
 }else if(uK<4.5){     // rendered concrete, 4 m
  float a=fb(u,3.),b=fb(u+.37,14.),g=.5+.12*(a-.5)+.10*(b-.5)+.07*(vn(u*260.,260.)-.5);vec3 p=vo(u*46.,46.);float pit=smoothstep(.13,.05,p.x)*step(.72,p.z);g*=1.-.28*pit;g*=1.-.10*smoothstep(.55,.8,fb(vec2(u.x,u.y*1.)*1.,5.));c=vec3(g*1.01,g,g*.98);h=.5+.2*(b-.5)-.4*pit;
 }else{                // lawn, 3 m
  float g=0.,m=0.;for(int k=0;k<4;k++){float a=float(k)*.8+.3,n=70.+float(k)*0.;vec2 p=u*vec2(150.,34.);if(k==1)p=u.yx*vec2(130.,30.);if(k==2)p=vec2(u.x+u.y,u.y-u.x)*vec2(100.,28.);if(k==3)p=vec2(u.x-u.y,u.y+u.x)*vec2(120.,26.);vec2 N=k==0?vec2(150.,34.):k==1?vec2(130.,30.):k==2?vec2(100.,28.):vec2(120.,26.);vec2 i=floor(p),f=fract(p);float r=h1(mod(i,N)+float(k)*7.);float b=smoothstep(.5,.1,abs(f.x-.5))*smoothstep(0.,.3,f.y)*smoothstep(1.,.5,f.y)*step(.25,r);if(b*r>m){m=b*r;g=r;}}
  float t=fb(u,4.),d=fb(u+.6,9.);float l=.26+.42*m+.16*(t-.5);c=mix(vec3(l*.92,l*1.06,l*.62),vec3(l*1.30,l*1.12,l*.66),smoothstep(.52,.80,d)*.7);h=.2+.7*m;
 }
 gl_FragColor=vec4(clamp(c,0.,1.),clamp(h,0.,1.));}`;
export function bakeMaterials(r, small) {
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: TILE, uniforms: { uK: { value: 0 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  ['tAsph', 'tPave', 'tBrick', 'tStone', 'tConc', 'tGrass'].forEach((k, i) => { const s = small && i > 1 ? 512 : 1024, t = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: small ? 4 : 8 }); m.uniforms.uK.value = i; pass(r, t, m); U[k].value = t.texture; });
  m.dispose();
}

/* ---------- 2. light. One map of the city from above: r = height the shadow reaches, g = share of sky seen from the ground, b = height of what stands around, a = height of the ground or roof ---------- */
const [X0, Z0, W, H] = AROUND; let heights, lit, march;
export function bakeHeights(r, scene, skip, small) {
  const w = small ? 1408 : 2048, h = Math.round(w * H / W), o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  // drawn with a depth buffer that is given back at once, and kept as one number per point: only the height is ever read. 29 MB on a phone, now 5
  const ink = new THREE.WebGLRenderTarget(w, h, { ...o, format: THREE.RedFormat }); heights ??= new THREE.WebGLRenderTarget(w, h, { ...o, format: THREE.RedFormat, depthBuffer: false }); lit ??= new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const c = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 700); c.position.set(X0 + W / 2, 500, Z0 + H / 2); c.up.set(0, 0, -1); c.lookAt(c.position.x, 0, c.position.z); c.updateMatrixWorld();
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y;void main(){vec4 p=modelMatrix*vec4(position,1.);y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(y,0.,0.,1.);}' });
  const hid = []; scene.traverse(q => { if (q !== scene && q.visible && (q.isInstancedMesh || q.isPoints || q.isSprite || q.isLine || skip(q))) { hid.push(q); q.visible = false; } });
  const fog = scene.fog, old = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), sh = r.shadowMap.enabled; scene.fog = null; scene.overrideMaterial = mat; r.shadowMap.enabled = false; r.setClearColor(0, 1); r.setRenderTarget(ink); r.render(scene, c); r.setRenderTarget(old); r.setClearColor(cc, ca); scene.overrideMaterial = null; scene.fog = fog; r.shadowMap.enabled = sh; for (const q of hid) q.visible = true; mat.dispose();
  const copy = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { tH: { value: ink.texture } }, fragmentShader: 'varying vec2 vUv;uniform sampler2D tH;void main(){gl_FragColor=vec4(texelFetch(tH,ivec2(gl_FragCoord.xy),0).r,0.,0.,1.);}' }); pass(r, heights, copy); copy.dispose(); ink.dispose();
  U.uLitB.value.set(X0, Z0, 1 / W, 1 / H);
}
export function bakeLight(r) {
  if (!heights) return;
  march ??= new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { tH: { value: null }, uSun: U.uSun }, fragmentShader: `varying vec2 vUv;uniform sampler2D tH;uniform vec3 uSun;const vec2 S=vec2(${W}.,${H}.);
float hy(vec2 p){vec2 u=p/S;return any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))?-5.:texture2D(tH,vec2(u.x,1.-u.y)).r;}
void main(){vec2 px=S/vec2(textureSize(tH,0)),p=vUv*S;float h0=hy(p),lo=h0;vec2 b=p;       // next to a wall, take the light at its foot: the edge of a roof must not bleed onto the street
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=p+vec2(x,y)*px;float h=hy(q);if(h<lo-2.5){lo=h;b=q;}}
 vec2 s=normalize(uSun.xz);float ta=uSun.y/length(uSun.xz),t=px.x*1.2,sh=-20.;for(int i=0;i<110;i++){float h=hy(b+s*t);sh=max(sh,h-t*ta);t+=max(px.x*.9,t*.028);if(t*ta>290.)break;}
 float v=0.,tall=0.;for(int k=0;k<16;k++){float a=(float(k)+.5)*.3927;vec2 d=vec2(cos(a),sin(a));float m=0.,e=px.x*1.1;for(int i=0;i<11;i++){float h=hy(b+d*e)-lo;m=max(m,h/e);if(e<30.)tall=max(tall,h*(1.-e/45.));e*=1.48;}v+=1./(1.+m*m);}
 gl_FragColor=vec4(sh,v/16.,tall,lo);}` });
  march.uniforms.tH.value = heights.texture; pass(r, lit, march); U.uLit.value = lit.texture; U.uTall.value = heights.texture; U.uLitOn.value = 1;
}

/* ---------- 3. what glass, water and wet ground mirror: six small pictures around the player, one per call, swapped in when all are done ---------- */
export class Probe {
  constructor(r, scene, small) {
    this.r = r; this.scene = scene; const o = { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }; this.rt = [0, 1].map(() => new THREE.WebGLCubeRenderTarget(small ? 128 : 256, o));
    this.cam = new THREE.CubeCamera(1, 2700, this.rt[0]); this.cam.children.forEach(c => c.layers.set(1)); this.k = 0; this.face = -1; this.at = new THREE.Vector3(1e9, 0, 0); this.cam.coordinateSystem = r.coordinateSystem; this.cam.updateCoordinateSystem();
  }
  start(x, y, z) { this.at.set(x, y, z); this.cam.position.set(x, y, z); this.cam.updateMatrixWorld(true); this.face = 0; }
  step() {
    if (this.face < 0) return; const r = this.r, t = this.rt[this.k], old = r.getRenderTarget(), nu = r.shadowMap.needsUpdate, fog = this.scene.fog, so = U.uScrOn.value; U.uScrOn.value = 0; r.shadowMap.needsUpdate = false; t.texture.generateMipmaps = this.face === 5; r.setRenderTarget(t, this.face); r.render(this.scene, this.cam.children[this.face]); r.setRenderTarget(old); r.shadowMap.needsUpdate = nu; U.uScrOn.value = so; void fog;
    if (++this.face === 6) { this.face = -1; U.uEnv.value = t.texture; U.uEnvOn.value = 1; this.k ^= 1; this.done?.(t.texture); }
  }
  all(x, y, z) { this.start(x, y, z); while (this.face >= 0) this.step(); }
}

/* ---------- the sky: heaped clouds lit from the sun's side, thin high veil, stars ---------- */
export const skyMaterial = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: GLSL.replace('varying vec3 vW;', 'varying vec3 vP;\n#define vW vP\n') + `
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
  void main(){vec3 d=normalize(vP),c=skyC(d);
  if(d.y>.0){vec2 q=d.xz/(d.y+.16)*1.25+uTime*vec2(.0025,.0012)+4.;float w=fbm(q*.55+9.),n=fbm(q+w*.5),m=smoothstep(.47,.66,n*.72+w*.36)*smoothstep(.015,.13,d.y),n2=fbm(q+w*.5+uSun.xz*.10),
   l=clamp(.62+(n-n2)*4.2,0.,1.)*(1.-.45*smoothstep(.52,.80,n)),v=max(dot(d,uSun),0.);
   vec3 k=mix(mix(uTop,uHor,.72)*.86,uCloud*mix(1.35,.22,uNight),l)+uSunC*pow(v,9.)*.35*(1.-m)*(1.-.8*uNight);c=mix(c,k,m*.94);
   float ci=smoothstep(.50,.85,fbm(vec2(q.x*.35+q.y*.2,q.y*1.5)+20.))*smoothstep(.10,.5,d.y);c=mix(c,uCloud*mix(.95,.1,uNight),ci*.22*(1.-m));
   c+=uSunC*smoothstep(.99955,.99985,dot(d,uSun))*(14.-12.*uNight)*(1.-m*.9);c+=step(.9988,h1(floor(d.xz/(d.y+.2)*420.)))*smoothstep(.7,1.,uNight)*(1.-m)*.7*smoothstep(.05,.3,d.y);}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`,
});
