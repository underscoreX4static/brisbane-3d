// The character: a jointed body moved by code (idle, walk, jog, sprint, jump, sit), and the film cameras.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { clamp, pbr, CLOTHES, SKIN } from './kit.js';
import { BONES, dressed, bakeWalk } from './people.js';
import { BONES as FLESH, flesh } from './corps.js';
const { sin, cos, max, min, abs, PI, hypot, exp } = Math;

const joint = (parent, x, y, z) => { const o = new THREE.Bone(); o.position.set(x, y, z); parent.add(o); return o; };
function skeleton(root) {
  const hips = joint(root, 0, .93, 0), spine = joint(hips, 0, .06, 0), chest = joint(spine, 0, .22, 0), head = joint(chest, 0, .335, .005), J = {};
  for (const s of [-1, 1]) { const sh = joint(chest, s * .195, .195, 0), el = joint(sh, 0, -.28, 0), hp = joint(hips, s * .088, -.03, 0), kn = joint(hp, 0, -.42, 0), an = joint(kn, 0, -.40, 0); J[s] = { sh, el, hp, kn, an }; }
  const S = { hips, spine, chest, head, J }; S.list = BONES.map(n => S[n] ?? J[n.endsWith('-1') ? -1 : 1][n.slice(0, 2)]); return S;
}
// a bump around phase c, k = how short it is
const bump = (p, c, k) => exp(k * (cos(p - c) - 1)), mixv = (a, b, t) => a + (b - a) * t;
// one instant of a movement. ph: phase, 0 when the left heel lands; mv: 0 standing to 1 walking; run: 0 walk to 1 sprint; air: 0 to 1 in a jump
function stance(S, { ph, mv, run, air = 0, lean = 0, T = 0 }) {
  const { hips, spine, chest, head, J } = S, c = cos(ph), still = 1 - mv, br = sin(T * 1.7), sway = sin(T * .45) * still; let reach = 0;
  for (const s of [-1, 1]) {
    const j = J[s], p = ph + (s > 0 ? 0 : PI), k = cos(p);
    // hip, knee and foot follow the curves measured on people walking: heel first, a soft knee, the push from the toes, then the leg folds and swings through
    const hip = -(mixv(.07 + .37 * k, .30 + .74 * k, run)) * mv - still * .015 + .10 * run * mv, knee = .05 + mv * mixv(.15 * bump(p, .75, 5) + 1.02 * bump(p, 4.62, 3.1), .42 * bump(p, .8, 3) + 1.85 * bump(p, 4.75, 2.0) + .12, run) + max(0, s * sway) * .12;
    const foot = mv * mixv(-.30 * bump(p, 6.1, 9) + .98 * bump(p, 3.98, 4.2), -.05 * bump(p, 6.1, 9) + 1.15 * bump(p, 3.7, 2.6), run);      // pitch of the shoe against the ground
    const H = hip * (1 - air) + air * (s > 0 ? -.95 : -.15), K = knee * (1 - air) + air * (s > 0 ? 1.25 : .75), tilt = (.02 * mv + .20 * run) , A = clamp(foot - H - K - tilt, -.55, .75) * (1 - air) + .4 * air, Fp = H + K + A + tilt;
    j.hp.rotation.set(H, s * .06, s * (.012 + .018 * still) - s * .03 * mv); j.kn.rotation.x = K; j.an.rotation.set(A, s * .10 * still, 0);
    reach = max(reach, .42 * cos(H + tilt) + .40 * cos(H + K + tilt) + max(.08 * cos(Fp) + .135 * sin(Fp), .08 * cos(Fp) - .06 * sin(Fp)));
    const a = -k * mv * (1 - air);      // each arm goes with the other leg
    j.sh.rotation.set((-a * mixv(.40, .85, run)) - .06 * mv + .10 * run - .45 * air + .015 * br, -s * .10, s * (.075 + .05 * run + .5 * air) - s * .02 * mv); j.el.rotation.set(-(.20 + .10 * still + (.18 + .20 * max(0, a)) * mv + (1.12 + .25 * a) * run * mv + .35 * air), 0, -s * (.10 * run));
  }
  hips.position.set(sin(ph) * .018 * mv * (1 - run * .5) + .022 * sway, .03 + reach + run * mv * (.015 + .075 * abs(sin(ph + .5)) ** 1.5) - .05 * air, 0);
  hips.rotation.set(.02 * mv + .20 * run, c * mixv(.09, .16, run) * mv, sin(ph) * .045 * mv * (1 - run * .5) - lean + .035 * sway);
  spine.rotation.set(.02 - .02 * run + .012 * br, -c * .09 * mv, -sin(ph) * .03 * mv - .03 * sway); chest.rotation.set(.015 * br - .05 * run, -c * mixv(.10, .22, run) * mv, -.02 * sway);
  head.rotation.set(-.03 - .13 * run + .02 * sin(2 * ph) * mv, c * .08 * mv + sin(T * .37) * .28 * still + .05 * sin(T * .9) * still, lean * .6 + .03 * sway);
}
function seated(S, wheel, turn) {
  const { hips, spine, chest, head, J } = S; hips.position.set(0, .93, 0); hips.rotation.set(-.30, 0, 0); spine.rotation.set(.04, 0, 0); chest.rotation.set(.02, 0, 0); head.rotation.set(.22, clamp(turn, -.5, .5), 0);
  for (const s of [-1, 1]) { const j = J[s]; j.hp.rotation.set(-1.22, 0, s * .07); j.kn.rotation.x = wheel ? .30 : 1.45; j.an.rotation.set(wheel ? -.15 : .05, 0, 0); j.sh.rotation.set(wheel ? -.98 - s * turn * .35 : -.52, 0, s * .06); j.el.rotation.set(wheel ? -.42 : -.85, 0, wheel ? -s * .22 : -s * .35); }
}
// two kinds of bodies on the same skeleton: the full one of corps.js, whose face and clothes can be changed (look.peau), and the light one of people.js for those who fill a room
const cloth = pbr({ roughness: .88, envMapIntensity: .45 }, CLOTHES), flesh_ = pbr({ roughness: .48, envMapIntensity: .55 }, SKIN);
export function makeHero(look = {}, detail = 1) {
  const root = new THREE.Group(), full = !!look.peau, rig = full ? new THREE.Group() : root; if (full) root.add(rig); const S = skeleton(rig); root.updateMatrixWorld(true);
  if (full) { const F = flesh(look, detail), sk = new THREE.Skeleton(FLESH.map(n => S[n] ?? S.J[n.endsWith('R') ? -1 : 1][n.slice(0, 2)])); for (const [f, m] of [[F.cloth, cloth], [F.skin, flesh_]]) { const o = new THREE.SkinnedMesh(f.build(), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; rig.add(o); o.bind(sk, new THREE.Matrix4()); } rig.scale.setScalar(.94 + F.L.taille * .12); }
  else { const body = dressed(S.list, look); root.add(body); root.updateMatrixWorld(true); body.bind(new THREE.Skeleton(S.list)); }
  root.hips = S.hips; root.free = () => { if (full) rig.traverse(o => o.geometry?.dispose()); };
  let ph = 0, run = 0, mv = 0, air = 0, lean = 0;
  root.pose = (dt, speed, up, turn = 0, T = 0) => {                 // up: height above the ground, or null when sitting
    if (up === null) return seated(S, true, turn);
    const e = k => 1 - exp(-dt * k); mv += (clamp(speed / 1.3, 0, 1) - mv) * e(9); run += (clamp((speed - 2.2) / 3.2, 0, 1) - run) * e(6); air += ((up > .02 ? 1 : 0) - air) * e(14); lean += (clamp(turn, -1, 1) * run * .16 - lean) * e(6);
    ph += dt * speed / mixv(1.05 + .28 * min(1.6, speed), 3.0, run) * 2 * PI; stance(S, { ph, mv, run, air, lean, T });
  };
  // riding: leaning on the tank, hands on the bars, knees against it; k: 0 rolling .. 1 stopped with a foot on the ground
  root.ride = (steer = 0, k = 0) => {
    const { hips, spine, chest, head, J } = S; hips.position.set(0, .93, 0); hips.rotation.set(.40, 0, 0); spine.rotation.set(.12, 0, 0); chest.rotation.set(.06, 0, 0); head.rotation.set(-.42, clamp(-steer, -.5, .5), 0);
    for (const s of [-1, 1]) { const j = J[s], d = s > 0 ? k : 0; j.hp.rotation.set(-1.55 + 1.02 * d, 0, s * (.30 + .06 * d)); j.kn.rotation.x = 1.72 - 1.55 * d; j.an.rotation.set(-.30 + .22 * d, 0, 0); j.sh.rotation.set(-1.42, 0, s * .30); j.el.rotation.set(-.30, 0, -s * .16); }
  };
  // on a chair, forearms on a table in front; lean: 0 upright .. 1 towards the table
  root.sit = (T = 0, lean = .4) => {
    const { hips, spine, chest, head, J } = S; hips.position.set(0, .50, 0); hips.rotation.set(.04 + .14 * lean, 0, 0); spine.rotation.set(.06 + .08 * lean + .010 * sin(T * 1.6), 0, 0); chest.rotation.set(.05, sin(T * .31) * .05, 0); head.rotation.set(.10 + .05 * sin(T * .23), sin(T * .41) * .32, 0);
    for (const s of [-1, 1]) { const j = J[s]; j.hp.rotation.set(-1.50, 0, s * .12); j.kn.rotation.x = 1.45; j.an.rotation.set(0, 0, 0); j.sh.rotation.set(-.72 - .22 * lean, 0, s * .10); j.el.rotation.set(-.88, 0, -s * .28); }
  };
  // behind a table or a bar, hands in front
  root.deal = (T = 0) => { root.pose(.016, 0, 0, 0, T); for (const s of [-1, 1]) { S.J[s].sh.rotation.set(-.62, 0, s * .10); S.J[s].el.rotation.set(-.97, 0, -s * .32); } };
  root.userData.hero = true; root.J = S.J; root.pose(0, 0, 0); return root;
}
// the same movements, stored for the crowd
// what people do when they stand about, and how those who live outside lie, sit and walk
function gesture(S, kind, t) {
  const p = t * 2 * PI, { hips, spine, chest, head, J } = S, R = J[-1], L = J[1], still = () => stance(S, { ph: 0, mv: 0, run: 0, T: p / .45 });
  if (kind === 'phone') { still(); R.sh.rotation.set(-.62, .12, .10); R.el.rotation.set(-1.62 + .03 * sin(p * 3), 0, .35); L.sh.rotation.set(-.50, -.10, -.06); L.el.rotation.set(-1.45, 0, -.55); head.rotation.set(.46 + .03 * sin(p), .06, 0); chest.rotation.x += .08; return true; }
  if (kind === 'talk') { still(); R.sh.rotation.set(-.35 - .28 * sin(p), .1, -.10 - .10 * sin(p * 2)); R.el.rotation.set(-1.15 + .40 * sin(p * 2 + 1), 0, .25); L.sh.rotation.set(-.12 - .22 * max(0, sin(p + 2)), 0, .10); L.el.rotation.set(-.45 - .55 * max(0, sin(p + 2)), 0, -.2); head.rotation.set(.04 + .07 * sin(p * 2), .22 * sin(p), .05 * sin(p)); chest.rotation.y = .08 * sin(p); return true; }
  if (kind === 'coffee') { still(); const k = max(0, sin(p)) ** 3; R.sh.rotation.set(-.42 - .45 * k, .15, .08); R.el.rotation.set(-1.35 - .72 * k, 0, .30 * (1 - k)); head.rotation.set(-.12 * k + .05, .12 * sin(p + 2) * (1 - k), 0); L.sh.rotation.set(.05, 0, .16); L.el.rotation.set(-.62, 0, -.5); return true; }
  if (kind === 'wait') { still(); for (const [j, s] of [[R, -1], [L, 1]]) { j.sh.rotation.set(-.55, 0, s * .05); j.el.rotation.set(-1.42, 0, -s * 1.12); } head.rotation.set(.02, .5 * sin(p), 0); hips.position.x += .02 * sin(p); return true; }
  if (kind === 'slumpstand') { still(); spine.rotation.x = .30 + .05 * sin(p); chest.rotation.x = .28; head.rotation.set(.42 + .06 * sin(p), .1, 0); for (const j of [R, L]) { j.sh.rotation.x = -.50; j.el.rotation.x = -.22 + .05 * sin(p); } return true; }
  if (kind === 'stagger') { stance(S, { ph: p, mv: .8, run: 0 }); hips.rotation.z += .10 * sin(p * .999 + 1); spine.rotation.x = .20; chest.rotation.set(.12, .10 * sin(p), -.12 * sin(p)); head.rotation.set(.22, .25 * sin(p + 1), .12 * sin(p)); return true; }
  if (kind === 'beg') { still(); R.sh.rotation.set(-.88 + .04 * sin(p), 0, .05); R.el.rotation.set(-.62, 0, .1); L.sh.rotation.set(-.2, 0, .05); L.el.rotation.set(-1.0, 0, -.7); spine.rotation.x = .14; head.rotation.set(-.02, .08 * sin(p), .14); return true; }
  if (kind === 'rage') { still(); const k = sin(p * 2); R.sh.rotation.set(-1.15 - .30 * k, 0, -.18); R.el.rotation.set(-.55 + .35 * k, 0, 0); L.sh.rotation.set(-.55 + .35 * k, 0, .45); L.el.rotation.set(-.75, 0, 0); spine.rotation.x = .16 + .06 * k; head.rotation.set(-.08, .10 * sin(p), .06 * k); return true; }
  if (kind === 'lie') { still(); hips.position.set(0, .15, .05); hips.rotation.set(-1.50, 0, 0); spine.rotation.set(.05 + .02 * sin(p), 0, 0); chest.rotation.set(.04 + .02 * sin(p), 0, 0); head.rotation.set(.12, .55, 0); L.hp.rotation.set(-.62, .1, .12); L.kn.rotation.x = 1.15; R.hp.rotation.set(-.06, 0, -.08); R.kn.rotation.x = .10; for (const j of [L, R]) j.an.rotation.set(.45, 0, 0); R.sh.rotation.set(-.10, 0, -.30); R.el.rotation.set(-.35, 0, .2); L.sh.rotation.set(-.35, 0, .10); L.el.rotation.set(-1.35, 0, -.95); return true; }
  if (kind === 'slump') { still(); hips.position.set(0, .15, -.22); hips.rotation.set(-.16, 0, 0); spine.rotation.set(.22 + .02 * sin(p), 0, .04); chest.rotation.set(.18, 0, 0); head.rotation.set(.48 + .05 * sin(p), .15, .10); R.hp.rotation.set(-1.42, 0, -.12); R.kn.rotation.x = .10; L.hp.rotation.set(-2.05, 0, .10); L.kn.rotation.x = 1.75; for (const j of [L, R]) j.an.rotation.set(.1, 0, 0); R.sh.rotation.set(-.35, 0, -.12); R.el.rotation.set(-.55, 0, .4); L.sh.rotation.set(-.95, 0, .10); L.el.rotation.set(-.70, 0, -.4); return true; }
  return false;
}
export function crowdPoses() {
  const root = new THREE.Group(), S = skeleton(root); root.updateMatrixWorld(true); const rest = S.list.map(b => b.matrixWorld.clone().invert());
  return bakeWalk((kind, t) => { if (kind === 'sit') { seated(S, false, 0); S.hips.position.y = .56; S.hips.rotation.x = -.12; } else if (!gesture(S, kind, t)) stance(S, kind === 'idle' ? { ph: 0, mv: 0, run: 0, T: t * 2 * PI / .45 } : { ph: t * 2 * PI, mv: 1, run: kind === 'run' ? .75 : 0 }); root.updateMatrixWorld(true); return S.list.map((b, i) => b.matrixWorld.clone().multiply(rest[i])); });
}

/* ---------- film cameras: each shot sees the subject, or it is not used ---------- */
export class Cine {
  constructor(clear, floor) { this.clear = clear; this.floor = floor; this.s = null; this.last = -1; this.bad = 0; }      // clear(x,y,z, sx,sy,sz): nothing solid in between
  reset() { this.s = null; }
  at(k, S, t) { const q = this.shot(k, S, t); q[0][1] = max(q[0][1], this.floor(q[0][0], q[0][2]) + .5); return q; }
  shot(k, S, t) {
    const f = [sin(S.h), cos(S.h)], r = [-f[1], f[0]], P = (a, b, y) => [S.x + f[0] * a + r[0] * b, S.y + y, S.z + f[1] * a + r[1] * b], m = this.side, L = S.car ? 1 : .74, u = S.car ? 0 : .3;
    if (k === 0) return [P(-4.6 * L - 1.2, m * 1.5 * L, S.car ? .75 : 1.0), .95 + u * .3, 42];                     // low, from behind
    if (k === 1) return [P(6.8 * L, m * 2.1 * L, S.car ? .7 : 1.25), .8 + u, 34];                             // leading the subject
    if (k === 2) return [P(.6 + sin(t * .5) * .8, m * 5.0 * L, S.car ? .8 : 1.15), .7 + u, 40];               // alongside
    if (k === 3) { const a = this.a + t * .16, d = S.car ? 15 : 9; return [[S.x + sin(a) * d, S.y + (S.car ? 8 : 5) + t * .7, S.z + cos(a) * d], .6, 38]; }   // crane
    if (k === 4) { const d = S.car ? 30 : 17; return [P(-d, 0, (S.car ? 17 : 10) + t * .3), 2, 40]; }      // helicopter
    return [this.fix, .8, 0];                                                                             // on a tripod, the subject goes past
  }
  pick(S) {
    for (let n = 0; n < 24; n++) {
      const k = n < 20 ? Math.floor(Math.random() * 6) : 4; if (k === this.last || (k === 5 && S.v < 1)) continue; this.side = Math.random() < .5 ? 1 : -1; this.a = Math.random() * 6.28;
      if (k === 5) { const d = max(5, S.v * 2.4), w = this.side * (S.car ? 4.6 : 2.6), f = [sin(S.h), cos(S.h)]; this.fix = [S.x + f[0] * d - f[1] * w, S.y + (S.car ? .55 : 1.1), S.z + f[1] * d + f[0] * w]; }
      const [c] = this.at(k, S, 0), [c2] = this.at(k, S, 2); if (!this.clear(...c, S.x, S.y + 1, S.z) || !this.clear(...c2, S.x, S.y + 1, S.z)) continue; this.s = k; break;
    }
    if (this.s === null) { this.s = 4; } this.last = this.s; this.t = 0; this.len = 5 + Math.random() * 3; this.bad = 0; this.cut = true;
  }
  update(cam, S, dt) {
    if (this.s === null) this.pick(S); this.t += dt; let [c, up, fov] = this.at(this.s, S, this.t); this.bad = this.clear(...c, S.x, S.y + 1, S.z) ? 0 : this.bad + dt;
    if (this.t > this.len || this.bad > .2 || (this.s === 5 && hypot(c[0] - S.x, c[2] - S.z) > 34)) { this.s = null; this.pick(S); [c, up, fov] = this.at(this.s, S, 0); }
    const k = this.cut || this.s === 5 ? 1 : min(1, dt * 7), j = .012 + min(.02, S.v * .0012), T = this.t; if (this.cut) cam.position.set(...c); else cam.position.lerp(new THREE.Vector3(...c), k); this.look ??= new THREE.Vector3(); const l = new THREE.Vector3(S.x, S.y + up, S.z); if (this.cut) this.look.copy(l); else this.look.lerp(l, min(1, dt * 11)); this.cut = false;
    cam.lookAt(this.look.x + sin(T * 1.9) * j, this.look.y + sin(T * 2.7) * j, this.look.z + cos(T * 1.6) * j); cam.fov = fov || clamp(900 / max(8, hypot(c[0] - S.x, c[2] - S.z) * 2.2), 24, 58);
  }
}
