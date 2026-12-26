// The finished picture. The city is drawn in real light values (HDR) with its depth, then developed like a photograph:
// contact shadows and light bouncing between near surfaces, sunbeams and lamp halos in the air, bloom, eye adaptation, motion blur, film response.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { U } from './kit.js';
const VS = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = `uniform sampler2D tD;uniform vec2 uNF,uT;
float zed(vec2 u){return uNF.x*uNF.y/(uNF.y-textureLod(tD,u,0.).r*(uNF.y-uNF.x));}
vec3 eye(vec2 u){float z=zed(u);return vec3((u*2.-1.)*uT*z,-z);}
float bayer(vec2 p){ivec2 q=ivec2(p)&3;int x=q.x^q.y;return float(((x&1)<<3)|((q.y&1)<<2)|((x&2))|((q.y&2)>>1))/16.;}
`;
// 1. near light, half size: a = how open the corner is, rgb = light received from what stands close by
const NEAR = `varying vec2 v;uniform sampler2D tC;uniform float uR,uAsp;${DEPTH}
void main(){vec3 P=eye(v);float z=-P.z;if(z>140.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 vec2 px=1./vec2(textureSize(tD,0));vec3 a=eye(v+vec2(px.x,0.))-P,b=P-eye(v-vec2(px.x,0.)),c=eye(v+vec2(0.,px.y))-P,d=P-eye(v-vec2(0.,px.y));
 vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float R=uR*(1.+z*.012),s=min(.24,R/(uT.y*2.*z)),r0=bayer(gl_FragCoord.xy),an=r0*6.2832,j=fract(r0*7.+.37),o=0.;vec3 g=vec3(0.);
 for(int i=0;i<TAPS;i++){float k=(float(i)+j)/float(TAPS),q=an+float(i)*2.4;vec2 w=v+vec2(cos(q)/uAsp,sin(q))*s*(k*k*.96+.012);if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)continue;
  vec3 D=eye(w)-P;float l=dot(D,D),n=dot(D,N)-.012*z*.12-.004,f=max(0.,1.-l/(R*R)),e=max(0.,n)/(l+.02)*sqrt(l+1e-4)*f;o+=e;
  #ifdef BOUNCE
  g+=min(textureLod(tC,w,2.).rgb,vec3(3.))*e;
  #endif
 }
 float fade=smoothstep(140.,70.,z);o*=2.3/float(TAPS);g*=1.5/float(TAPS);gl_FragColor=vec4(g*fade,mix(1.,max(0.,1.-o),fade));}`;
// 4 x 4 average that keeps to one surface: it undoes the 4 x 4 pattern of the samples exactly
const SOFT = `varying vec2 v;uniform sampler2D tA;uniform float uKeep;${DEPTH}
void main(){vec2 px=1./vec2(textureSize(tA,0));float z=zed(v),W=0.;vec4 s=vec4(0.);for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 u=v+(vec2(x,y)+.5)*px;float w=1./(1.+uKeep*abs(zed(u)-z)/(.02*z+.03))+1e-3;s+=texture2D(tA,u)*w;W+=w;}gl_FragColor=s/W;}`;
// 2. the air, quarter size: a ray walks through the shadow map of the city; sunlit air glows, so do the cones under the lamps
const AIR = `varying vec2 v;uniform sampler2D uLit,uPool;uniform vec4 uLitB;uniform vec3 uSun,uSunC,uCam,uHor;uniform float uNight,uVol,uRain;uniform mat4 uIV;${DEPTH}
void main(){vec3 E=eye(v);float far=min(length(E),190.);vec3 d=normalize((uIV*vec4(E,0.)).xyz);float m=dot(d,uSun),g=.72,ph=.05+.13*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5),j=bayer(gl_FragCoord.xy);vec3 s=vec3(0.);float a=0.;
 for(int i=0;i<16;i++){float k=(float(i)+j)/16.,t=far*k*k,dt=far*2.*k/16.;vec3 p=uCam+d*t;vec2 u=(p.xz-uLitB.xy)*uLitB.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;vec4 L=texture2D(uLit,u);float h=max(0.,p.y-L.a),q=exp(-h*.022)*dt*exp(-t*.006);
  s+=uSunC*smoothstep(-1.,2.,p.y-L.r)*ph*q*(1.-.9*uNight)+uHor*.012*q*(1.-uNight);
  if(uNight>.05)s+=texture2D(uPool,u).rgb*exp(-pow(max(0.,h-1.)*.13,2.))*q*uNight*(.010+.016*uRain);}
 gl_FragColor=vec4(s*uVol,1.);}`;
// 3. how bright the eye finds the scene: one pixel, moving slowly towards the average
const EYE = `uniform sampler2D tC,tOld;uniform float uK,uNight;void main(){float s=0.,w=0.;for(int y=0;y<6;y++)for(int x=0;x<8;x++){vec2 u=(vec2(x,y)+.5)/vec2(8.,6.);float l=dot(textureLod(tC,u,5.).rgb,vec3(.2126,.7152,.0722)),q=1.-.7*length(u-.5);s+=log(l+.004)*q;w+=q;}float a=exp(s/w),e=clamp(pow(mix(.30,.085,uNight)/a,.42),.72,1.42);gl_FragColor=vec4(mix(texture2D(tOld,vec2(.5)).r,e,uK));}`;
const LAST = `varying vec2 v;uniform sampler2D tS,tC,tA,tV,tE;uniform float uX,uAO,uAir,uBloom,uNight,uTime,uMB,uRoom;uniform mat4 uBack;uniform vec3 uCam;uniform mat4 uIV;${DEPTH}
vec3 S(float l){vec2 o=.75*exp2(l)/vec2(textureSize(tC,0));return (textureLod(tC,v+o,l).rgb+textureLod(tC,v-o,l).rgb+textureLod(tC,v+vec2(o.x,-o.y),l).rgb+textureLod(tC,v+vec2(-o.x,o.y),l).rgb)*.25;}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec3 film(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),mix(vec3(l),c,1.12));vec3 x=c*.92;x=(x*(2.51*x+.06))/(x*(2.43*x+.60)+.145);float m=dot(x,vec3(.2126,.7152,.0722));return clamp(mix(vec3(m),x,1.06),0.,1.);}
void main(){vec3 c=texture2D(tS,v).rgb;
 if(uMB>.01){vec3 E=eye(v);float z=-E.z;if(z>7.){vec4 q=uBack*vec4((uIV*vec4(E,1.)).xyz,1.);vec2 u=(v-(q.xy/q.w*.5+.5))*uMB;float L=length(u);u*=min(1.,.045/max(L,1e-5))*smoothstep(7.,14.,z);if(L>.0012){float W=1.,j=h(gl_FragCoord.xy)-.5;for(int i=0;i<7;i++){vec2 w=v+u*((float(i)+.5+j)/7.-.5);float k=step(6.5,zed(w));c+=texture2D(tS,w).rgb*k;W+=k;}c/=W;}}}
 if(uAO>.5){vec4 a=texture2D(tA,v);float l=dot(c,vec3(.2126,.7152,.0722)),keep=smoothstep(.9,2.2,l),o=mix(a.a,1.,keep);vec3 t=c/max(l,.02);c=c*mix(vec3(o),vec3(1.)-(1.-o)*(1.-.32*clamp(t*.5,0.,1.)),.8)+a.rgb*clamp(t,0.,1.6)*.30*min(1.,l*3.+.12);}
 if(uAir>.5)c+=texture2D(tV,v).rgb;
 if(uBloom>.01){vec3 b=S(1.)*.30+S(2.)*.26+S(3.)*.20+S(4.5)*.14+S(6.)*.10;c=mix(c,b,mix(.045,.085,uNight)*uBloom)+max(b-mix(1.1,.55,uNight),0.)*.35*uBloom;}
 c*=uX*texture2D(tE,vec2(.5)).r;vec2 q=(v-.5)*vec2(1.05,.92);c*=1.-.42*smoothstep(.16,.78,dot(q,q)*1.6);c=film(c);
 // developed: cool open shadows, warm lights, a trace of grain that also hides banding in the sky
 float m=dot(c,vec3(.2126,.7152,.0722));c+=(vec3(-.004,.000,.009)*(1.-m)*(1.-m)+vec3(.010,.003,-.010)*m*m)*(1.-uRoom);c=mix(c,c*c*(3.-2.*c),.16);
 c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41667))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+fract(uTime)*91.)-.5)*mix(.012,.022,uNight);gl_FragColor=vec4(c,1.);}`;

export class Finish {
  constructor(r, small, careful = 0) {
    this.r = r; this.small = small; this.careful = careful; this.level = 2; this.size = new THREE.Vector2(); this.cam = new THREE.Camera(); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q); this.fast = 0; this.back = new THREE.Matrix4(); this.last = null; this.k = 1;
    const u = this.u = { ...U, tS: { value: null }, tC: { value: null }, tD: { value: null }, tA: { value: null }, tV: { value: null }, tE: { value: null }, tOld: { value: null }, uNF: { value: new THREE.Vector2() }, uT: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uR: { value: 1.9 }, uKeep: { value: 1 }, uIV: { value: new THREE.Matrix4() }, uBack: { value: this.back }, uCam: { value: new THREE.Vector3() }, uX: { value: 1 }, uK: { value: 1 }, uAO: { value: 0 }, uAir: { value: 0 }, uBloom: { value: 1 }, uMB: { value: 0 }, uRoom: { value: 0 } };
    const M = (f, d = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, defines: d, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
    this.m = { near: M(NEAR, { TAPS: small ? 10 : 16, BOUNCE: 1 }), soft: M(SOFT), air: M(AIR), eye: M(EYE), last: M(LAST), copy: M('varying vec2 v;uniform sampler2D tS;void main(){gl_FragColor=vec4(min(texture2D(tS,v).rgb,vec3(24.)),1.);}') }; this.reset();
  }
  // the graphics card was changed or taken away: everything is made again
  reset() { for (const k in this.t) this.t[k].dispose(); this.t = null; this.k = 1; U.uScrOn.value = 0; this.last = null; }
  make(w, h) {
    this.reset(); const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, T = (d, x = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.ceil(w / d)), Math.max(1, Math.ceil(h / d)), { ...o, ...x }), full = T(1, { depthBuffer: true, samples: this.careful > 1 ? 0 : this.small || this.careful ? 2 : 4 }); full.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.t = { full, half: T(2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), a: T(2), a2: T(2), v: T(4), v2: T(4), e: new THREE.WebGLRenderTarget(1, 1, o), e2: new THREE.WebGLRenderTarget(1, 1, o) }; this.w = w; this.h = h;
  }
  pass(mat, to) { this.q.material = mat; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  // level: 2 everything, 1 without the light in the air and the bounce, 0 plain
  draw(scene, cam, plain = false, room = false) {
    const r = this.r, s = r.getDrawingBufferSize(this.size), u = this.u; if (!this.t || this.w !== s.x || this.h !== s.y) this.make(s.x, s.y); const t = this.t, lv = plain ? 0 : this.level, m = this.m;
    const old = r.getRenderTarget(); r.setRenderTarget(t.full); r.render(scene, cam);
    const nu = r.shadowMap.needsUpdate, au = r.info.autoReset; r.shadowMap.needsUpdate = false; r.info.autoReset = false;
    u.tS.value = t.full.texture; u.tD.value = t.full.depthTexture; u.uNF.value.set(cam.near, cam.far); const p = cam.projectionMatrix.elements; u.uT.value.set(1 / p[0], 1 / p[5]); u.uAsp.value = s.x / s.y; u.uIV.value.copy(cam.matrixWorld); u.uCam.value.setFromMatrixPosition(cam.matrixWorld); u.uX.value = r.toneMappingExposure; u.uRoom.value = room ? 1 : 0; u.uR.value = room ? .9 : 1.9;
    this.pass(m.copy, t.half); u.tC.value = t.half.texture;
    u.uAO.value = lv ? 1 : 0; if (lv) { this.pass(m.near, t.a); u.tA.value = t.a.texture; u.uKeep.value = 1; this.pass(m.soft, t.a2); u.tA.value = t.a2.texture; }
    const air = lv > 1 && !room && U.uVol.value > .001 && U.uLitOn.value > .5; u.uAir.value = air ? 1 : 0; if (air) { const A = u.tA.value; this.pass(m.air, t.v); u.tA.value = t.v.texture; u.uKeep.value = .15; this.pass(m.soft, t.v2); u.tV.value = t.v2.texture; u.tA.value = A; }
    u.tOld.value = t.e.texture; u.uK.value = room ? 1 : this.k; this.pass(m.eye, t.e2); [t.e, t.e2] = [t.e2, t.e]; u.tE.value = t.e.texture; this.k = room ? 1 : .035;
    if (room) { u.tE.value = this.one ??= (() => { const q = new THREE.DataTexture(new Float32Array([1, 1, 1, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); q.needsUpdate = true; return q; })(); }
    const vp = this.vp ??= new THREE.Matrix4(); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (this.last) this.back.copy(this.last); u.uMB.value = lv > 1 && this.last && !room ? this.fast : 0; (this.last ??= new THREE.Matrix4()).copy(vp); if (room) this.last = null;
    this.pass(m.last, old); r.shadowMap.needsUpdate = nu; r.info.autoReset = au;
    U.uScr.value = t.half.texture; U.uVP.value.copy(vp); U.uScrOn.value = lv && !room ? 1 : 0;
  }
}
