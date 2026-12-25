// A naked sports motorbike, modelled by hand. Same object as the cars in cars.js: S, body, wheels, paint, cockpit.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, Geo, lam, pbr, patch } from './kit.js';
const { PI, sin, cos } = Math, V3 = THREE.Vector3, FZ = .72, RZ = -.70, R = .305;
// r: half width for collisions, turn: tightest steering, seat: where the rider's feet-to-hips origin goes
const S = { moto: true, L: 2.06, hw: .36, r: .42, reach: .62, front: FZ, rear: RZ, R, turn: .5, eye: [0, 1.46, -.02], seat: [0, -.075, -.235], stand: -.17, acc: 10.5, vmax: 68, grip: 16, red: 11000 };
const paint = c => pbr({ color: c, vertexColors: true, roughness: .30, metalness: .35, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.1, side: THREE.DoubleSide });
const MAT = { dark: pbr({ roughness: .62, side: THREE.DoubleSide }), metal: pbr({ roughness: .34, metalness: .85, envMapIntensity: 1.1 }), glass: pbr({ roughness: .05, metalness: .2, envMapIntensity: 1.3 }), head: patch(lam(), { key: 'head', color: 'glow=diffuseColor.rgb*mix(.55,3.,uNight);' }), tail: patch(lam(), { key: 'tail', color: 'glow=diffuseColor.rgb*mix(.35,1.5,uNight);' }) };
const tube = (g, pts, r, c, n = 24, m = 9) => g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), false, 'centripetal'), n, r, m), col(c));
const rod = (g, a, b, r, c, r2 = r) => { const A = new V3(...a), B = new V3(...b), l = A.distanceTo(B); return g.add(new THREE.CylinderGeometry(r2, r, l, 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), col(c)); };
// a closed skin through cross sections along z: [z, centre height, half width, half height up, half height down]
function skin(g, rows, c, n = 20, box = .75) {
  const ring = ([z, y, w, up, dn]) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, s = sin(a), k = cos(a), q = v => Math.sign(v) * Math.abs(v) ** box; return [w * q(s), y + (k > 0 ? up : dn) * q(k), z]; }), P = rows.map(ring), I = [], pos = P.flat(2);
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
  for (const [j, f] of [[0, 1], [rows.length - 1, 0]]) { const o = pos.length / 3; pos.push(0, rows[j][1], rows[j][0]); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; f ? I.push(o, b, a) : I.push(o, a, b); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(I); q.computeVertexNormals(); return g.add(q, col(c));
}
const build = o => { const G = new THREE.Group(); for (const k in o) if (o[k].p.length) { const m = new THREE.Mesh(o[k].build(), o[k].mat || MAT[k]); m.castShadow = m.receiveShadow = true; G.add(m); } return G; };
function wheel(w, discs) {
  const d = new Geo(), m = new Geo(), rT = w * .5; d.add(new THREE.TorusGeometry(R - rT, rT, 14, 48).rotateY(PI / 2), col('#17181a')); d.add(new THREE.CylinderGeometry(R - rT * 1.35, R - rT * 1.35, w * .82, 40, 1, true).rotateZ(PI / 2), col('#1c1d1f'));
  for (const s of [-1, 1]) d.add(new THREE.TorusGeometry(R - rT * 1.55, .011, 8, 40).rotateY(PI / 2).translate(s * w * .38, 0, 0), col('#b5402b'));
  for (let i = 0; i < 5; i++) for (const e of [-.16, .16]) d.add(new THREE.BoxGeometry(.022, R - rT * 1.5, .024).translate(0, (R - rT * 1.5) / 2, 0).rotateX(i * 2 * PI / 5 + e), col('#26282b'));
  m.add(new THREE.CylinderGeometry(.038, .038, w + .05, 16).rotateZ(PI / 2), col('#8b9094')); for (const x of discs) { m.add(new THREE.RingGeometry(.085, .15, 36).rotateY(PI / 2).translate(x, 0, 0), col('#b9bec2')); m.add(new THREE.RingGeometry(.085, .15, 36).rotateY(-PI / 2).translate(x - .004, 0, 0), col('#b9bec2')); for (let i = 0; i < 6; i++) d.add(new THREE.BoxGeometry(.012, .07, .012).translate(0, .065, 0).rotateX(i * PI / 3).translate(x, 0, 0), col('#1c1d1f')); }
  return build({ dark: d, metal: m });
}
export function makeMoto(color = '#b3261e') {
  const root = new THREE.Group(), body = new THREE.Group(), P = paint(color), both = f => [-1, 1].forEach(f); root.S = S; root.add(body);
  const o = { paint: new Geo(), dark: new Geo(), metal: new Geo(), glass: new Geo(), tail: new Geo() }, { dark: d, metal: m } = o; o.paint.mat = P;
  // tank, tail, belly
  skin(o.paint, [[.47, .905, .055, .03, .06], [.43, .92, .105, .055, .10], [.33, .925, .145, .085, .13], [.18, .915, .155, .095, .13], [.04, .89, .125, .075, .10], [-.06, .855, .085, .035, .06], [-.10, .84, .05, .012, .03]], '#fff', 24, .8);
  skin(d, [[-.02, .845, .07, .02, .04], [-.12, .825, .12, .028, .05], [-.28, .825, .145, .03, .05], [-.42, .85, .13, .035, .05], [-.46, .87, .10, .04, .05]], '#151617', 20, .7); skin(d, [[-.44, .885, .10, .03, .04], [-.55, .915, .105, .035, .04], [-.68, .945, .07, .03, .03], [-.72, .95, .045, .015, .02]], '#1a1b1d', 18, .7);
  skin(o.paint, [[-.30, .80, .115, .025, .05], [-.45, .835, .125, .04, .055], [-.62, .89, .095, .035, .045], [-.78, .94, .045, .018, .02]], '#fff', 18, .65);
  skin(o.paint, [[.42, .36, .05, .05, .04], [.34, .33, .13, .10, .06], [.10, .29, .14, .08, .05], [-.12, .29, .10, .05, .03]], '#fff', 18, .6); 
  // engine: crankcase, two cylinder banks with fins, covers, radiator
  d.add(new THREE.BoxGeometry(.30, .24, .42, 2, 2, 2).translate(0, .43, .04), col('#2b2d30')); d.add(new THREE.CylinderGeometry(.15, .15, .30, 24).rotateZ(PI / 2).translate(0, .45, -.10), col('#26282b')); for (let i = 0; i < 6; i++) d.add(new THREE.BoxGeometry(.31 - i * .008, .012, .22).rotateX(.35).translate(0, .57 + i * .028, .12 + i * .010), col('#34373a')); d.add(new THREE.BoxGeometry(.28, .20, .19).rotateX(.35).translate(0, .64, .145), col('#212326'));
  both(s => { m.add(new THREE.CylinderGeometry(.105, .115, .03, 24).rotateZ(PI / 2).translate(s * .165, .45, -.08), col('#4d5155')); m.add(new THREE.CylinderGeometry(.075, .08, .025, 20).rotateZ(PI / 2).translate(s * .163, .43, .14), col('#6d7276')); for (let i = 0; i < 6; i++) m.add(new THREE.SphereGeometry(.007, 6, 5).translate(s * .182, .45 + .085 * sin(i * PI / 3), -.08 + .085 * cos(i * PI / 3)), col('#c8ccd0')); });
  d.add(new THREE.BoxGeometry(.32, .24, .035).rotateX(-.12).translate(0, .62, .40), col('#0f1011')); for (let i = 0; i < 9; i++) m.add(new THREE.BoxGeometry(.30, .004, .004).rotateX(-.12).translate(0, .53 + i * .023, .421 - i * .0028), col('#5b6064'));
  // frame: steel tubes from the head to the pivot, seat rails, swingarm
  const F = '#8f9498'; both(s => { rod(m, [s * .05, .90, .44], [s * .155, .62, -.16], .017, F); rod(m, [s * .05, .80, .47], [s * .155, .50, .10], .015, F); rod(m, [s * .13, .74, .14], [s * .13, .52, .16], .012, F); rod(m, [s * .11, .80, .24], [s * .15, .60, .02], .012, F); rod(m, [s * .155, .62, -.16], [s * .155, .36, -.20], .024, '#3a3d40'); rod(m, [s * .13, .70, -.10], [s * .08, .86, -.60], .013, F); rod(m, [s * .15, .48, -.20], [s * .09, .80, -.45], .011, F);
    d.add(new THREE.BoxGeometry(.032, .075, .50).rotateX(.10).translate(s * .125, .355, -.46), col('#2c2f32')); m.add(new THREE.CylinderGeometry(.022, .022, .05, 12).rotateZ(PI / 2).translate(s * .13, R, RZ), col('#b9bec2'));
    m.add(new THREE.CylinderGeometry(.012, .012, .09, 10).rotateZ(PI / 2).translate(s * .235, .335, -.13), col('#9a9fa3')); d.add(new THREE.CylinderGeometry(.017, .017, .075, 10).rotateZ(PI / 2).translate(s * .27, .335, -.13), col('#161718')); rod(m, [s * .16, .40, -.20], [s * .20, .335, -.13], .010, '#6d7276');
    rod(d, [s * .10, .90, -.62], [s * .17, .90, -.63], .008, '#222'); o.tail.add(new THREE.SphereGeometry(.018, 10, 8).scale(1.3, .8, 1).translate(s * .185, .90, -.63), col('#ff8a1f')); });
  rod(m, [0, .42, -.36], [0, .72, -.26], .022, '#c9a13b'); m.add(new THREE.TorusGeometry(.036, .007, 6, 16).rotateX(PI / 2).scale(1, 1, 1).translate(0, .52, -.325), col('#b3261e')); for (let i = 0; i < 6; i++) m.add(new THREE.TorusGeometry(.036, .007, 6, 16).rotateX(PI / 2 - .3).translate(0, .48 + i * .034, -.34 + i * .0115), col('#c0372c'));
  // chain, exhaust
  d.box(.105, .405, -.42, .012, .012, .54, col('#101112')); d.box(.105, .255, -.42, .012, .012, .54, col('#101112')); m.add(new THREE.RingGeometry(.055, .098, 28).rotateY(PI / 2).translate(.112, R, RZ), col('#8b9094')); m.add(new THREE.RingGeometry(.055, .098, 28).rotateY(-PI / 2).translate(.108, R, RZ), col('#8b9094'));
  for (const x of [-.10, -.035, .035, .10]) tube(m, [[x, .64, .24], [x, .60, .37], [x * .9, .44, .40], [x * .7 - .02, .27, .26], [-.06, .24, .02]], .019, '#a68c72'); tube(m, [[-.05, .24, .06], [-.09, .24, -.14], [-.17, .32, -.30], [-.20, .44, -.46]], .027, '#9a8874'); rod(d, [-.20, .43, -.43], [-.215, .60, -.80], .052, '#222426', .058); rod(m, [-.2148, .598, -.796], [-.216, .612, -.826], .048, '#b9bec2'); 
  // tail light, plate
  o.tail.add(new THREE.BoxGeometry(.11, .022, .02).translate(0, .925, -.785), col('#ff2412')); rod(d, [0, .88, -.70], [0, .66, -.90], .012, '#1a1b1d'); d.add(new THREE.BoxGeometry(.20, .15, .006).rotateX(.45).translate(0, .665, -.905), col('#e9e6dc')); d.add(new THREE.BoxGeometry(.14, .012, .30).rotateX(.55).translate(0, .73, -.83), col('#1a1b1d'));
  body.add(...build(o).children);
  // everything that turns with the bars hangs on the front wheel's group: its origin is the axle
  const fw = new THREE.Group(), fs = wheel(.12, [-.075, .075]), bars = { paint: new Geo(), dark: new Geo(), metal: new Geo(), glass: new Geo(), head: new Geo() }, B = bars.dark; bars.paint.mat = P; const Y = y => y - R, ZZ = z => z - FZ;
  both(s => { rod(bars.metal, [s * .10, 0, .0], [s * .10, Y(.62), ZZ(.61)], .027, '#33363a'); rod(bars.metal, [s * .10, Y(.58), ZZ(.625)], [s * .10, Y(.97), ZZ(.48)], .023, '#c9a13b'); B.add(new THREE.BoxGeometry(.03, .09, .05).translate(s * .10, .09, -.085), col('#202225'));
    tube(bars.metal, [[s * .02, Y(1.0), ZZ(.475)], [s * .13, Y(1.015), ZZ(.475)], [s * .22, Y(1.055), ZZ(.45)], [s * .30, Y(1.06), ZZ(.42)]], .0115, '#2b2d30', 14); rod(B, [s * .29, Y(1.06), ZZ(.425)], [s * .405, Y(1.055), ZZ(.375)], .0165, '#141516'); rod(bars.metal, [s * .27, Y(1.045), ZZ(.475)], [s * .40, Y(1.035), ZZ(.43)], .005, '#9a9fa3'); B.add(new THREE.BoxGeometry(.045, .035, .04).translate(s * .265, Y(1.06), ZZ(.44)), col('#1a1b1d'));
    rod(B, [s * .25, Y(1.065), ZZ(.45)], [s * .33, Y(1.21), ZZ(.47)], .006, '#1a1b1d'); B.add(new THREE.SphereGeometry(.055, 16, 10).scale(1.25, .72, .34).translate(s * .35, Y(1.235), ZZ(.47)), col('#17181a')); bars.metal.add(new THREE.CircleGeometry(.048, 20).scale(1.25, .72, 1).rotateY(PI).translate(s * .35, Y(1.235), ZZ(.450)), col('#cfd6da')); });
  for (const [y, z] of [[.80, .545], [.965, .48]]) B.add(new THREE.BoxGeometry(.25, .035, .075).rotateX(-.36).translate(0, Y(y), ZZ(z)), col('#26282b'));
  skin(bars.paint, [[-.20, .245, .055, .012, .03], [-.10, .305, .072, .014, .05], [.02, .325, .075, .014, .05], [.13, .29, .062, .012, .04], [.20, .235, .03, .008, .02]], '#fff', 14, .6);        // mudguard
  bars.head.add(new THREE.SphereGeometry(.082, 24, 14, 0, 2 * PI, 0, PI * .42).rotateX(PI / 2).scale(1, 1, .55).translate(0, Y(.86), ZZ(.665)), col('#f4f8ff')); B.add(new THREE.SphereGeometry(.105, 24, 16).scale(1, 1, .95).translate(0, Y(.86), ZZ(.60)), col('#17181a')); bars.metal.add(new THREE.TorusGeometry(.088, .010, 8, 30).translate(0, Y(.86), ZZ(.682)), col('#c8ccd0'));
  B.add(new THREE.BoxGeometry(.17, .085, .035).rotateX(-.75).translate(0, Y(1.045), ZZ(.535)), col('#101112')); bars.glass.add(new THREE.BoxGeometry(.145, .062, .004).rotateX(-.75).translate(0, Y(1.058), ZZ(.522)), col('#2b5a78'));
  skin(bars.paint, [[ZZ(.69), Y(.955), .04, .02, .02], [ZZ(.65), Y(.985), .095, .035, .04], [ZZ(.58), Y(1.01), .11, .05, .05]], '#fff', 14, .7);
  fw.add(fs, build(bars)); fw.spin = fs; fw.position.set(0, R, FZ);
  const rw = new THREE.Group(), rs = wheel(.165, [-.085]); rw.add(rs); rw.spin = rs; rw.position.set(0, R, RZ); const none = () => { const g = new THREE.Group(), c = new THREE.Group(); g.add(c); g.spin = c; return g; };
  root.wheels = [fw, none(), rw, none()]; root.add(...root.wheels); root.body = body; root.paint = P; root.cockpit = () => { }; return root;
}
// how far a bike lies over for a speed and a steering angle (used here and for the other players)
export const leanOf = (s, v, steer) => Math.max(-.78, Math.min(.78, Math.atan(v * Math.max(-s.grip / Math.max(2, v), Math.min(s.grip / Math.max(2, v), v * Math.tan(steer) / (s.front - s.rear))) / 9.81)));
