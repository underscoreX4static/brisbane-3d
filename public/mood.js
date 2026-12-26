// Mood: pools of light from street lamps and shop signs, glare around lamps and car lights, wet streets, rain.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { AROUND, U, GLSL, col, groundY } from './kit.js';
const { sin, cos, hypot, min, max } = Math;
const [X0, Z0, W, H] = AROUND;                           // same map of the city as surface.js

/* ---------- light on the ground, drawn once as soft discs seen from above: [x, z, radius, r, g, b] ---------- */
let pools = null;
export function bakePools(r, list) {
  const n = list.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n); list.forEach((l, i) => { p.set([l[0], 0, l[1]], i * 3); c.set(l.slice(3, 6), i * 3); s[i] = l[2]; });
  pools ??= new THREE.WebGLRenderTarget(1024, Math.round(1024 * H / W), { type: THREE.HalfFloatType, depthBuffer: false });
  const g = new THREE.BufferGeometry(), a = (d, k) => new THREE.BufferAttribute(d, k); g.setAttribute('position', a(p, 3)); g.setAttribute('aC', a(c, 3)); g.setAttribute('aS', a(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true, vertexShader: `attribute vec3 aC;attribute float aS;varying vec3 vC;void main(){vC=aC;vec2 u=(position.xz-vec2(${X0}.,${Z0}.))/vec2(${W}.,${H}.);gl_Position=vec4(u*2.-1.,0.,1.);gl_PointSize=max(2.,aS*2.*1024./${W}.);}`, fragmentShader: 'varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(vC*pow(1.-d,2.2),1.);}' });
  const o = new THREE.Points(g, m), sc = new THREE.Scene(); o.frustumCulled = false; sc.add(o); const old = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), nu = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.setRenderTarget(pools); r.setClearColor(0, 1); r.clear(); r.render(sc, new THREE.Camera()); r.setRenderTarget(old); r.setClearColor(cc, ca); r.shadowMap.needsUpdate = nu; g.dispose(); m.dispose(); U.uPool.value = pools.texture;
}

/* ---------- glare: a soft halo at each light, and its long reflection on a wet road ---------- */
export class Glare {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.fixed = []; this.near = []; this.P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    const make = (seg, vs, fs) => { const q = new THREE.PlaneGeometry(2, 2, 1, seg), g = this[seg] = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('iP', this.P); g.setAttribute('iC', this.C); g.instanceCount = 0; const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 iP,iC;varying vec2 q;varying vec3 c;uniform float uNight,uWet,uLitOn;uniform sampler2D uLit;uniform vec4 uLitB;\n' + vs, fragmentShader: 'varying vec2 q;varying vec3 c;uniform float uTime;\n' + fs }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); return o; };
    // halo: pulled a little towards the eye so the lamp itself does not cut it
    make(1, 'void main(){q=position.xy;vec4 v=viewMatrix*vec4(iP.xyz,1.);float d=-v.z;v.xyz*=1.-min(.5/max(d,1.),.3);v.xy+=q*(iP.w+d*.006);c=iC.rgb*iC.a*smoothstep(260.,120.,d);gl_Position=projectionMatrix*v;}', 'void main(){float r=length(q),a=max(0.,1.-r);gl_FragColor=vec4(c*(pow(a,4.)*.55+pow(a,18.)*1.6+.10*pow(a,2.)),1.);}');
    // streak: laid on the ground where the eye would see the light mirrored
    make(8, `void main(){q=position.xy;vec2 to=iP.xz-cameraPosition.xz;float D=length(to);vec2 f=to/max(D,.1);vec2 lu=(iP.xz-uLitB.xy)*uLitB.zw;float g0=texture2D(uLit,lu).a,h=max(.2,iP.y-g0),e=max(.4,cameraPosition.y-g0),m=D*e/(e+h),L=min(m*.5,2.+D*.20),w=.16+iP.w*.16+D*.007;vec2 p=cameraPosition.xz+f*(m+q.y*L)+vec2(-f.y,f.x)*q.x*w;float y=texture2D(uLit,(p-uLitB.xy)*uLitB.zw).a;
      c=iC.rgb*iC.a*uWet*smoothstep(200.,70.,D)*smoothstep(1.,5.,D);gl_Position=projectionMatrix*viewMatrix*vec4(p.x,(abs(y-g0)>4.?g0:y)+.10,p.y,1.);}`, 'void main(){float a=exp(-q.x*q.x*5.)*(1.-abs(q.x)),b=pow(max(0.,1.-abs(q.y)),1.6);gl_FragColor=vec4(c*a*b*(.8+.2*sin(q.y*31.+uTime))*.42,1.);}');
  }
  // lights that never move: [x, y, z, size, r, g, b, power]
  choose(c, D = 230) { this.near = this.fixed.filter(l => (l[0] - c.x) ** 2 + (l[2] - c.z) ** 2 < D * D); if (this.near.length > this.n - 120) { for (const l of this.near) l.d = (l[0] - c.x) ** 2 + (l[2] - c.z) ** 2; this.near.sort((a, b) => a.d - b.d).length = this.n - 120; } }
  begin() { this.i = 0; const k = this.on = min(1, max(0, (U.uNight.value - .2) / .5)); if (k) for (const l of this.near) this.put(...l); }
  put(x, y, z, s, r, g, b, p) { const i = this.i; if (i >= this.n || !this.on) return; this.P.setXYZW(i, x, y, z, s); this.C.setXYZW(i, r, g, b, p * (.45 + .55 * this.on)); this.i++; }
  // the four lamps of a car, each only seen from its own side
  car(x, y, z, h, c, brake = false, L = 2.05, hw = .68) { if (!this.on) return; const ux = sin(h), uz = cos(h), dx = c.x - x, dz = c.z - z, d = hypot(dx, dz) || 1; if (d > 210) return; const f = (dx * ux + dz * uz) / d; for (const e of [-hw, hw]) if (f > .05) this.put(x + ux * L + uz * e, y + .66, z + uz * L - ux * e, .55 + f * .5, 1, .93, .78, .25 + 1.1 * f * f); else if (f < -.05) this.put(x - ux * L + uz * e, y + .78, z - uz * L - ux * e, brake ? .6 : .42, 1, .07, .03, brake ? 1.3 : .75); }
  end() { this[1].instanceCount = this.i; this[8].instanceCount = U.uWet.value > .05 ? this.i : 0; this.P.needsUpdate = this.C.needsUpdate = true; }
}

/* ---------- rain: fine strokes in a box that follows the eye ---------- */
export function makeRain(scene, n) {
  const p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; p.set(a, i * 6); p.set(a, i * 6 + 3); e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 1));
  const o = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aE;uniform float uTime;varying float a;varying vec3 w;void main(){vec3 S=vec3(26.,14.,26.),b=position*S;b.y-=uTime*(8.+3.*position.x);b.x+=uTime*1.1;vec3 p=mod(b-cameraPosition,S)-S*.5+cameraPosition;p.y+=aE*.42;p.x-=aE*.055;w=p;float d=length(p-cameraPosition);a=(.30*aE+.04)*smoothstep(.6,2.5,d)*smoothstep(13.,6.,d);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform sampler2D uPool;uniform vec4 uLitB;varying float a;varying vec3 w;void main(){gl_FragColor=vec4((vec3(.30,.34,.42)+texture2D(uPool,(w.xz-uLitB.xy)*uLitB.zw).rgb*.16)*a,1.);}' }));
  o.frustumCulled = false; o.renderOrder = 6; o.visible = false; scene.add(o); return o;
}
