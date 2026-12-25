// The character: a jointed body moved by code (idle, walk, jog, sprint, jump, sit), and the film cameras.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { clamp, pbr } from './kit.js';
import { flesh, BONES } from './corps.js';
const { sin, cos, max, min, abs, PI, hypot, exp } = Math;

const cloth = pbr({ roughness: .88 }), skin = pbr({ roughness: .52 });
const joint = (parent, x, y, z) => { const o = new THREE.Bone(); o.position.set(x, y, z); parent.add(o); return o; };

// look: see look.js; detail: 1 for the player, less for people seen from further away
export function makeHero(look = {}, detail = 1) {
  const F = flesh(look, detail), root = new THREE.Group(), rig = new THREE.Group(), hips = joint(rig, 0, .93, 0), spine = joint(hips, 0, .06, 0), chest = joint(spine, 0, .22, 0), head = joint(chest, 0, .335, .005), J = {}; root.add(rig);
  for (const s of [-1, 1]) { const sh = joint(chest, s * .195, .195, 0), el = joint(sh, 0, -.28, 0), hp = joint(hips, s * .088, -.03, 0), kn = joint(hp, 0, -.42, 0), an = joint(kn, 0, -.40, 0); J[s] = { sh, el, hp, kn, an }; }
  const by = { hips, spine, chest, head, shL: J[1].sh, elL: J[1].el, shR: J[-1].sh, elR: J[-1].el, hpL: J[1].hp, knL: J[1].kn, anL: J[1].an, hpR: J[-1].hp, knR: J[-1].kn, anR: J[-1].an };
  rig.updateMatrixWorld(true); const sk = new THREE.Skeleton(BONES.map(k => by[k]));
  for (const [f, m] of [[F.cloth, cloth], [F.skin, skin]]) { const o = new THREE.SkinnedMesh(f.build(), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; rig.add(o); o.bind(sk, new THREE.Matrix4()); }
  rig.scale.setScalar(.94 + F.L.taille * .12); root.head = head; root.free = () => rig.traverse(o => o.geometry?.dispose());
  let ph = 0, run = 0, mv = 0, air = 0, lean = 0;
  root.pose = (dt, speed, up, turn = 0, T = 0) => {                 // up: height above the ground, or null when sitting
    if (up === null) { hips.position.set(0, .93, 0); hips.rotation.set(-.30, 0, 0); spine.rotation.set(.04, 0, 0); chest.rotation.set(.02, 0, 0); head.rotation.set(.22, clamp(turn, -.5, .5), 0); for (const s of [-1, 1]) { const j = J[s]; j.hp.rotation.set(-1.22, 0, s * .07); j.kn.rotation.x = .30; j.an.rotation.x = -.15; j.sh.rotation.set(-.98 - s * turn * .35, 0, s * .06); j.el.rotation.set(-.42, 0, -s * .22); } return; }
    const e = k => 1 - exp(-dt * k); mv += (clamp(speed / 1.6, 0, 1) - mv) * e(9); run += (clamp((speed - 2.2) / 3.2, 0, 1) - run) * e(6); air += ((up > .02 ? 1 : 0) - air) * e(14); lean += (clamp(turn, -1, 1) * run * .16 - lean) * e(6);
    ph += dt * speed / (1.45 + 1.7 * run) * 2 * PI; const c = cos(ph), sw = (.46 + .42 * run) * mv, still = 1 - mv, br = sin(T * 1.7);
    hips.position.y = .93 - .012 * still + (abs(sin(ph)) * .03 - .018) * mv + run * mv * (abs(sin(ph)) * .05 - .055) - .05 * air; hips.position.x = sin(ph) * .014 * mv + .012 * still * sin(T * .45); hips.rotation.set(.03 * mv + .16 * run, c * .10 * mv, sin(ph) * .035 * mv - lean);
    spine.rotation.set(.03 + .05 * run + .012 * br, -c * .09 * mv, -sin(ph) * .03 * mv); chest.rotation.set(.02 * br, -c * (.09 + .10 * run) * mv, 0); head.rotation.set(-.05 - .17 * run, c * .07 * mv + sin(T * .37) * .22 * still, lean * .6);
    for (const s of [-1, 1]) {
      const j = J[s], p = ph + (s > 0 ? 0 : PI), k = cos(p), fwd = sin(p);   // the leg swings forward while fwd < 0
      const lift = max(0, -fwd), hip = -k * sw - lift * (.10 + .45 * run) * mv, knee = .05 + lift * (.85 + .85 * run) * mv + .10 * mv + .18 * run * max(0, fwd);
      j.hp.rotation.set(hip * (1 - air) + air * (s > 0 ? -.95 : -.15) , 0, s * .025); j.kn.rotation.x = knee * (1 - air) + air * (s > 0 ? 1.25 : .75); j.an.rotation.x = (-hip - knee) * .45 * (1 - air) + (max(0, k) * -.22 + max(0, fwd) * max(0, -k) * .5) * mv + .35 * air;
      j.sh.rotation.set((k * (.42 + .5 * run)) * mv * (1 - air) - .1 * run - .5 * air + .02 * br, 0, s * (.085 + .06 * run + .5 * air)); j.el.rotation.set(-(.16 + (.22 + .1 * -k) * mv + 1.15 * run * mv + .35 * air), 0, 0);
    }
  };
  // riding: leaning on the tank, hands on the bars, knees against it; k: 0 rolling .. 1 stopped with a foot on the ground
  root.ride = (steer = 0, k = 0) => {
    hips.position.set(0, .93, 0); hips.rotation.set(.40, 0, 0); spine.rotation.set(.12, 0, 0); chest.rotation.set(.06, 0, 0); head.rotation.set(-.42, clamp(-steer, -.5, .5), 0);
    for (const s of [-1, 1]) { const j = J[s], d = s > 0 ? k : 0; j.hp.rotation.set(-1.55 + 1.02 * d, 0, s * (.30 + .06 * d)); j.kn.rotation.x = 1.72 - 1.55 * d; j.an.rotation.x = -.30 + .22 * d; j.sh.rotation.set(-1.42, 0, s * .30); j.el.rotation.set(-.30, 0, -s * .16); }
  };
  // on a chair, forearms on a table in front; lean: 0 upright .. 1 towards the table
  root.sit = (T = 0, lean = .4) => {
    hips.position.set(0, .50, 0); hips.rotation.set(.04 + .14 * lean, 0, 0); spine.rotation.set(.06 + .08 * lean + .010 * sin(T * 1.6), 0, 0); chest.rotation.set(.05, sin(T * .31) * .05, 0); head.rotation.set(.10 + .05 * sin(T * .23), sin(T * .41) * .32, 0);
    for (const s of [-1, 1]) { const j = J[s]; j.hp.rotation.set(-1.50, 0, s * .12); j.kn.rotation.x = 1.45; j.an.rotation.x = 0; j.sh.rotation.set(-.72 - .22 * lean, 0, s * .10); j.el.rotation.set(-.88, 0, -s * .28); }
  };
  // standing with a hand gesture, for a dealer or somebody at the bar; k: 0 at rest .. 1 dealing
  root.deal = (T = 0, k = 0) => { root.pose(.016, 0, 0, 0, T); const u = sin(T * 9) * .12 * k; J[-1].sh.rotation.set(-.62 - .35 * k, 0, -.10 - u); J[-1].el.rotation.set(-.95 + .30 * k, 0, .30); J[1].sh.rotation.set(-.62, 0, .10); J[1].el.rotation.set(-.98, 0, -.34); };
  root.userData.hero = true; root.J = J; root.pose(0, 0, 0); return root;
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
