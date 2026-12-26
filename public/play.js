// Things to do on foot: a football you can dribble, kick and keep up with two mates, and a small pistol.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, clamp, Geo, project, pbr } from './kit.js';
import { makeHero } from './hero.js';
import { Fight, WOUND } from './fight.js';
import { armed, rounds } from './trade.js';
import { ARMS, arm, menu } from './arms.js';
import { Impacts, facadeAt, matKind } from './impacts.js';
const { sin, cos, max, min, abs, PI, hypot, exp, sqrt, floor, random, atan2 } = Math, V3 = THREE.Vector3, $ = id => document.getElementById(id);
const KINDS = new Set(['metal', 'glass', 'brick', 'stone', 'tar', 'open', 'flesh']), BR = .125, G = 9.8, BODY = [[1.63, .135, 'head'], [1.34, .21, 'body'], [1.05, .20, 'body'], [.80, .18, 'leg'], [.55, .15, 'leg'], [.30, .13, 'leg'], [.10, .12, 'leg']];

function ballMesh() {                                                        // white leather, dark pentagons, drawn on the sphere itself
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), im = x.createImageData(512, 256), t = (1 + sqrt(5)) / 2, P = [];
  for (const a of [-1, 1]) for (const b of [-t, t]) P.push(new V3(0, a, b).normalize(), new V3(a, b, 0).normalize(), new V3(b, 0, a).normalize());
  for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const u = i / 512 * 2 * PI, v = j / 256 * PI, d = new V3(-cos(u) * sin(v), cos(v), sin(u) * sin(v)), s = P.map(p => p.dot(d)).sort((a, b) => b - a), k = (j * 512 + i) * 4, dark = s[0] > .935, seam = !dark && (s[0] - s[1] < .018); im.data.set(dark ? [28, 30, 34, 255] : seam ? [150, 150, 146, 255] : [240, 239, 233, 255], k); }
  x.putImageData(im, 0, 0); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.SphereGeometry(BR, 24, 18), pbr({ map: m, vertexColors: false, roughness: .45 })); o.castShadow = true; o.visible = false; return o;
}
export class Play {
  constructor(w) {                                                           // w: the world, as main.js sees it
    this.w = w; this.mode = null; this.t = 0; this.mags = Object.fromEntries(Object.entries(ARMS).map(([k, a]) => [k, a.mag])); this.kind = 'pistolet'; try { const k = localStorage.getItem('arme'); if (ARMS[k]) this.kind = k; } catch { } this.ammo = this.mags[this.kind]; this.b = { p: new V3(), v: new V3(), on: false, spin: new V3() }; this.best = 0; try { this.best = +localStorage.getItem('jonglage') || 0; } catch { }
    this.ball = ballMesh(); w.scene.add(this.ball); this.act = { kick: 0, leg: -1, recoil: 0 }; this.fx = new Impacts(w.scene); this.rc = new THREE.Raycaster();
    this.flash = new THREE.Mesh(new THREE.ConeGeometry(.05, .22, 8, 1, true).rotateX(PI / 2).translate(0, .028, .26), new THREE.MeshBasicMaterial({ color: '#ffd68a', transparent: true, opacity: .9, side: THREE.DoubleSide })); this.flash.visible = false; this.menu = menu(this);
    this.trace = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(), new V3()]), new THREE.LineBasicMaterial({ color: '#ffe9b8', transparent: true, opacity: .8 })); this.trace.visible = false; this.trace.frustumCulled = false; w.scene.add(this.trace); this.wire(); this.fight = new Fight(this);
  }
  get net() { return this.w.online?.(); }
  wire() {
    $('ball').onclick = () => this.set(this.mode === 'ball' ? null : 'ball'); $('gun').onclick = () => this.set(this.mode === 'gun' ? null : 'gun'); $('round').onclick = () => this.ring ? this.endRing() : this.startRing();
    const b = $('jump'); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.last = [e.clientX, e.clientY]; this.down(); }; b.onpointermove = e => { if (!b.last || this.mode !== 'gun') return; this.w.look((e.clientX - b.last[0]) * .8, (e.clientY - b.last[1]) * .8); b.last = [e.clientX, e.clientY]; }; b.onpointerup = b.onpointercancel = () => { b.last = null; this.up(); };
  }
  set(m) {
    if (this.ring) this.endRing(true); this.mode = m; this.hold = false; const c = document.body.classList; c.toggle('gun', m === 'gun'); c.toggle('ball', m === 'ball'); c.toggle('fist', m === 'fist'); $('fist')?.setAttribute('aria-pressed', m === 'fist'); if (m !== 'fist' && this.fight) this.fight.up = false; $('ball').setAttribute('aria-pressed', m === 'ball'); $('gun').setAttribute('aria-pressed', m === 'gun'); $('jump').textContent = m === 'ball' ? 'Frapper' : m === 'gun' ? 'Tirer' : m === 'fist' ? 'Frapper' : 'Sauter';
    const { me, avatar } = this.w; if (m === 'gun') { this.carry(); this.hud(); } else { this.gun?.removeFromParent(); this.menu.close(); } this.sight(false); $('gun').textContent = m === 'gun' ? 'Ranger' : 'Armes';
    if (m === 'ball') { const f = me.yaw + PI; this.drop(me.x + sin(f) * .8, me.z + cos(f) * .8); this.w.tip(this.w.phone ? 'Cours dans le ballon pour dribbler. Reste appuyé sur « Frapper » pour tirer plus fort.' : 'Cours dans le ballon pour dribbler. R pour frapper, garde appuyé pour tirer plus fort.', 4500); } else if (m === 'gun') this.hud(); else $('score').textContent = '';
  }
  down() { if (this.w.me.car || this.fight.ko) return; if (!this.mode) return this.w.jump(); if (this.mode === 'fist') return this.fight.hit(); this.hold = this.t; if (this.mode === 'gun') this.shoot(); else if (this.ring) this.tap(); }
  up() { if (this.mode === 'ball' && this.hold !== false && !this.ring) this.kick(clamp((this.t - this.hold) / .7, 0, 1)); this.hold = false; }

  /* ---------- football ---------- */
  floor(x, z, y) { return this.w.floor(x, z, y); }
  drop(x, z) { const b = this.b, me = this.w.me; if (this.w.solidAt(x, z)) { x = me.x; z = me.z; } b.on = this.ball.visible = true; b.p.set(x, this.floor(x, z, me.y) + BR + .25, z); b.v.set(0, 0, 0); b.mine = true; }
  kick(power) {
    const { me } = this.w, b = this.b, d = hypot(b.p.x - me.x, b.p.z - me.z); this.act.kick = 1; if (d > 60) { this.drop(me.x - sin(me.yaw) * .8, me.z - cos(me.yaw) * .8); return; } if (d > 1.7 || b.p.y > me.y + 1.5) return;
    const v = 7 + 17 * power, up = 1.5 + 5.5 * power + max(0, me.pitch) * 9; b.v.set(-sin(me.yaw) * v, up, -cos(me.yaw) * v); b.mine = true; me.face = me.yaw; this.sound('kick', .25 + .5 * power); this.send();
  }
  send() { const b = this.b, r = v => +v.toFixed(2); this.net?.send('ball', { p: b.p.toArray().map(r), v: b.v.toArray().map(r) }); this.sent = this.t; }
  listen() { const n = this.net; if (!n || this.hears) return; this.hears = true; n.on('ball', d => { if (this.ring) return; const b = this.b; b.mine = false; b.on = this.ball.visible = true; b.p.fromArray(d.p); b.v.fromArray(d.v); }); n.on('shot', d => { const A = new V3(...d.a), B = new V3(...d.b); this.tracer(A, B); if (d.w === 'roquette') this.blast(B, 7, null, true); if (KINDS.has(d.m) && d.n) this.land({ p: B, n: new V3(...d.n).normalize(), m: d.m, away: !!d.h }, B.clone().sub(A).normalize()); if (d.w !== '') this.sound(ARMS[d.w]?.loud ?? 'shot', .25 * exp(-hypot(d.a[0] - this.w.me.x, d.a[2] - this.w.me.z) / 60)); }); }
  roll(dt) {
    const b = this.b, w = this.w, me = w.me, n = max(1, Math.ceil(b.v.length() * dt / .1)), h = dt / n; let f = this.floor(b.p.x, b.p.z, b.p.y);
    for (let k = 0; k < n; k++) {
      b.v.y -= G * h; b.v.multiplyScalar(1 - .10 * h); b.p.addScaledVector(b.v, h); f = this.floor(b.p.x, b.p.z, b.p.y);
      if (b.p.y < f + BR) { b.p.y = f + BR; if (b.v.y < -1.2) { if (b.v.y < -2) this.sound('kick', min(.25, -b.v.y * .03)); b.v.y *= -.62; } else { b.v.y = 0; const e = .5, sx = this.floor(b.p.x + e, b.p.z, b.p.y) - this.floor(b.p.x - e, b.p.z, b.p.y), sz = this.floor(b.p.x, b.p.z + e, b.p.y) - this.floor(b.p.x, b.p.z - e, b.p.y), s = hypot(b.v.x, b.v.z), q = max(0, 1 - (1.1 + .12 * s) * h / max(.05, s) * (s > .05 ? 1 : 0)); if (abs(sx) < .12 && abs(sz) < .12) { b.v.x -= sx * G * .7 * h; b.v.z -= sz * G * .7 * h; } b.v.x *= q; b.v.z *= q; if (s < .08) b.v.x = b.v.z = 0; } }
      for (const s of w.walls.at(b.p.x, b.p.z, .4)) { if (s.y < b.p.y) continue; const q = project(b.p.x, b.p.z, s.s); if (q.d >= BR || q.d < 1e-4) continue; const nx = (b.p.x - q.x) / q.d, nz = (b.p.z - q.z) / q.d, v = b.v.x * nx + b.v.z * nz; b.p.x = q.x + nx * BR; b.p.z = q.z + nz * BR; if (v < 0) { b.v.x -= 1.65 * v * nx; b.v.z -= 1.65 * v * nz; if (v < -2) this.sound('kick', min(.3, -v * .02)); } }
    }
    for (const o of w.cars.a) { if (o.x == null) continue; const dx = b.p.x - o.x, dz = b.p.z - o.z, d = hypot(dx, dz); if (d < 1.5 && b.p.y < f + 1.5) { b.v.set(dx / d * 6, 2.5, dz / d * 6); b.p.x = o.x + dx / d * 1.5; b.p.z = o.z + dz / d * 1.5; b.mine = true; } }
    if (w.wet(b.p.x, b.p.z) && b.p.y < -1.5) { this.drop(me.x, me.z); w.tip('Ballon à l’eau ! Je t’en rends un.', 2500); }
    const dx = b.p.x - me.x, dz = b.p.z - me.z, d = hypot(dx, dz) || .01, sp = hypot(me.vx, me.vz);      // dribbling: every stride nudges it ahead
    if (!me.car && d < .62 && b.p.y - me.y < .7 && me.jy < .4 && sp > .4 && this.t - (this.touch || 0) > .12) { const along = (b.v.x * me.vx + b.v.z * me.vz) / sp; if (along < sp * 1.15) { b.v.x = me.vx * 1.35 + dx / d * .25; b.v.z = me.vz * 1.35 + dz / d * .25; b.v.y = max(b.v.y, .5); b.mine = true; this.touch = this.t; this.act.leg *= -1; if (sp > 2) this.sound('kick', .07); } }
    if (b.mine && b.v.lengthSq() > .05 && this.t - (this.sent || 0) > .12) this.send(); this.turnBall(dt);
  }
  turnBall(dt) { const b = this.b, s = b.v.length(); if (s > .05) { const a = new V3(b.v.z, 0, -b.v.x); if (a.lengthSq() > 1e-4) this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(a.normalize(), min(.6, s * dt / BR * .6))); } this.ball.position.copy(b.p); }

  /* ---------- brésilienne: keep it up with two mates ---------- */
  startRing() {
    const w = this.w, me = w.me; if (me.car) return; if (this.mode !== 'ball') this.set('ball'); if (!this.mates) this.mates = [makeHero({ jacket: '#b8432f', jean: '#23272e', hair: '#17120e' }), makeHero({ jacket: '#e0ddd3', jean: '#5b6470', hair: '#6b4a2c' })];
    let spot = null; for (let k = 0; k < 12 && !spot; k++) { const a = me.yaw + PI + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * .52, c = [me.x + sin(a) * 1.35, me.z + cos(a) * 1.35], s = [2.094, -2.094].map(o => [c[0] + sin(a + PI + o) * 1.5, c[1] + cos(a + PI + o) * 1.5]); if (s.every(([x, z]) => !w.solidAt(x, z) && !w.wet(x, z) && w.clear(me.x, me.z, x, z))) spot = { c, s, a }; }
    if (!spot) { w.tip('Pas assez de place ici, va dans un endroit plus dégagé', 2500); return; }
    this.mates.forEach((m, i) => { const [x, z] = spot.s[i]; m.position.set(x, this.floor(x, z, me.y), z); m.rotation.y = atan2(spot.c[0] - x, spot.c[1] - z); m.k = 0; w.scene.add(m); }); me.face = spot.a + PI; me.yaw = me.face + .8; me.pitch = -.22; this.b.on = this.ball.visible = true;
    this.ring = { ...spot, x: me.x, z: me.z, n: 0, from: 1, to: 0, u: 0, T: 2.2, state: 'air', own: 0, hit: false }; $('score').textContent = '0'; $('round').textContent = 'Arrêter'; document.body.classList.add('ring'); w.tip('Appuie sur « Frapper » quand le cercle se referme sur le bouton', 4000);
  }
  foot(i) { const m = i ? this.mates[i - 1] : { position: { x: this.ring.x, y: this.w.me.y, z: this.ring.z } }, c = this.ring.c, dx = c[0] - m.position.x, dz = c[1] - m.position.z, l = hypot(dx, dz); return new V3(m.position.x + dx / l * .42, m.position.y + .52, m.position.z + dz / l * .42); }
  tap() { const r = this.ring; this.act.kick = 1; if (r.state !== 'air' || r.to !== 0) return; const late = (r.u - 1) * r.T; if (late > -.26) { r.hit = true; r.good = abs(late) < .09; } else r.early = true; }
  pass(from) { const r = this.ring; r.n++; r.from = from; r.own = from && random() < .3 && !r.own ? 1 : 0; r.to = r.own ? from : from === 0 ? (random() < .5 ? 1 : 2) : (random() < .55 ? 0 : 3 - from); r.u = 0; r.T = max(.78, 1.25 - r.n * .009); r.hit = r.early = false; $('score').textContent = r.n; if (from) this.mates[from - 1].k = 1; this.sound('kick', .16); if (r.n > this.best) { this.best = r.n; try { localStorage.setItem('jonglage', r.n); } catch { } r.record = true; } }
  keepUp(dt) {
    const r = this.ring, me = this.w.me, b = this.b; if (hypot(me.x - r.x, me.z - r.z) > .9 || me.car) return this.endRing(); r.u += dt / r.T;
    if (r.state === 'air') { const A = this.foot(r.from), B = this.foot(r.to), u = r.u, H = r.own ? .9 : 1.35, o = b.p.clone(); b.p.lerpVectors(A, B, min(1.25, u)); b.p.y += 4 * H * u * (1 - u); b.v.copy(b.p).sub(o).divideScalar(dt || 1); if (r.to !== 0 && u >= 1) this.pass(r.to); else if (r.to === 0) { if (r.hit && u >= .97) { if (r.good) { this.w.tip('Parfait !', 500); this.sound('good', 1); } this.pass(0); } else if (u > 1 + .20 / r.T) { r.state = 'lost'; r.over = this.t; this.w.tip(r.record && r.n > 3 ? `Raté ! ${r.n} touches, ton record` : `Raté ! ${r.n} touches. Record : ${this.best}`, 2600); } } }
    else { this.roll(dt); if (this.t - r.over > 2.4) { r.state = 'air'; r.n = 0; r.record = false; r.from = 1; r.to = 0; r.u = 0; r.T = 1.6; r.hit = false; $('score').textContent = '0'; } }
    this.turnBall(dt); const near = r.state === 'air' && r.to === 0 ? clamp(1 - r.u, 0, 1) : 1; $('jump').style.setProperty('--ring', (1 + near * .9).toFixed(3)); $('jump').style.setProperty('--on', r.state === 'air' && r.to === 0 ? 1 : 0);
  }
  endRing(quiet) { this.ring = null; this.mates.forEach(m => m.removeFromParent()); $('round').textContent = 'Brésilienne'; $('score').textContent = ''; document.body.classList.remove('ring'); $('jump').style.setProperty('--on', 0); if (!quiet) this.w.tip(`Record : ${this.best} touches`, 2000); }

  /* ---------- pistol ---------- */
  hud() { if (this.mode === 'gun') $('score').textContent = `${this.reload ? '…' : this.ammo}${this.arm.free ? '' : ` / ${this.rest}`}`; }
  get inv() { return this.net?.me?.inv ?? {}; }
  get rest() { return this.arm.free ? Infinity : rounds(this.inv, this.arm.c); }
  get arm() { return ARMS[this.kind]; }
  // another gun in the hand; each keeps its own magazine
  warm() { this.fx.ready(); return [...new Set([this.kind, 'pistolet'])].map(k => arm(k)).concat(this.flash); }
  take(k) { if (!ARMS[k] || !armed(this.inv).includes(k)) return; this.kind = k; try { localStorage.setItem('arme', k); } catch { /* private browsing */ } this.reload = 0; this.ammo = this.mags[k]; this.sight(false); if (this.mode === 'gun') { this.carry(); this.hud(); this.sound('click', .3); } this.menu.show(); }
  carry() { if (!armed(this.inv).includes(this.kind)) { this.kind = 'pistolet'; this.ammo = this.mags.pistolet; } const { avatar } = this.w, g = arm(this.kind); if (this.gun !== g) this.gun?.removeFromParent(); this.gun = g; avatar.J[-1].el.add(g); g.position.set(0, -.30, .03); g.rotation.set(PI / 2, 0, 0); g.add(this.flash); this.flash.position.z = this.arm.tip - .16; this.flash.scale.setScalar(this.arm.long ? 1.5 : 1); }
  sight(on) { on &&= this.mode === 'gun'; this.aiming = on; document.body.classList.toggle('aiming', !!on); $('scope').hidden = !(on && this.arm.scope); this.menu.show(); }
  shoot() {
    const A = this.arm; if (this.reload || this.t - (this.shot ?? -9) < A.gap * .9) return; this.shot = this.t; if (!this.ammo) return this.refill(); this.ammo--; this.mags[this.kind] = this.ammo; this.hud(); const w = this.w, c = w.cam, dir = new V3(0, 0, -1).applyQuaternion(c.quaternion), r = v => +v.toFixed(2);
    this.act.recoil = 1; this.gun.updateWorldMatrix(true, false); const a = this.gun.localToWorld(new V3(0, .03, A.tip)), wide = A.wide * (this.aiming ? (A.scope ? 0 : .3) : 1) * (1 + min(1, w.me.sp / 4)), hits = new Map(); this.flash.visible = true; this.flash.rotation.z = random() * 6; this.sound(A.loud, .5);
    for (let i = 0; i < (A.pellets ?? 1); i++) {
      const q = random() * 6.283, s = wide * sqrt(random()), d = dir.clone().add(new V3(cos(q) * s, sin(q) * s, 0).applyQuaternion(c.quaternion)).normalize(), o = c.position.clone().addScaledVector(d, hypot(c.position.x - w.me.x, c.position.z - w.me.z) + .3), h = this.cast(o, d), hurt = A.hurt * (h.t > A.near ? max(.25, A.near / h.t) : 1);
      if (i === 0) this.tracer(a, h.p); this.land(h, d, i); if (A.boom && h.k !== 'none') this.blast(h.p, A.boom, hits); if (h.o) h.o.stun = 2.5; if (h.k === 'person') this.fight.shot(h.still ? this.fight.stand(h.who) : h.who, h.zone, d, h.p, hurt); if (h.k === 'ball') { this.b.v.addScaledVector(d, 13 / (A.pellets ?? 1) + (A.pellets ? 2 : 0)).y += A.pellets ? .8 : 3; this.b.mine = true; }
      if (i < 3) this.net?.send('shot', { a: a.toArray().map(r), b: h.p.toArray().map(r), m: h.m, n: h.n.toArray().map(r), h: h.host ? 1 : 0, w: i ? '' : this.kind }); if (h.k === 'cop') window.city.police.wound(h, h.zone, d, hurt); if (h.rider) { const q = h.rider, e = hits.get(q.id) ?? { d: 0, v: d }; e.d += (q.zone === 'head' && !A.pellets ? 1 : WOUND[q.zone] * hurt) * 100 * q.k; hits.set(q.id, e); } if (h.k === 'player') { const e = hits.get(h.id) ?? { d: 0, v: d }; e.d += (h.zone === 'head' && !A.pellets ? 1 : WOUND[h.zone] * hurt * (h.zone === 'head' ? .8 : 1)) * 100; hits.set(h.id, e); }
    }
    for (const [to, e] of hits) { this.net?.send('hit', { to, d: r(min(100, e.d)), x: r(e.v.x), z: r(e.v.z), g: 1 }); const q = this.net?.players?.get?.(to); if (q?.gang && q.gang.id === this.net?.me?.gang?.id) this.w.tip(`${q.name} est de ton gang : tes balles ne lui font rien`, 2500); else if (q?.st?.busy) this.w.tip(`${q.name} est en mode « Occupé » : il ne risque rien`, 2500); else this.mark(e.d >= 100); }
    const calm = this.aiming ? .55 / (A.scope ? 3 : 1) : 1; w.look((random() - .5) * A.kick * .5 * calm, -A.kick * calm); if (!A.quiet || hits.size) this.scare(); if (!A.quiet || A.boom) window.city?.police?.crime(A.boom ? 'boom' : 'shot'); if (A.gap > .5 && this.ammo) this.rack = this.t + .32; if (!this.ammo) this.refill();
  }
  // a rocket: everybody and everything around it
  blast(p, R, hits, away) {
    this.fx.blast(p); this.sound('boom', 1 / (1 + p.distanceTo(this.w.cam.position) / 40)); if (away) return; for (const n of [...this.fight.L]) if (!n.dead) hit.call(this, n, n.x, n.z); for (const o of this.w.peds.a) if (!o.busy && o.x != null) hit.call(this, o, o.x, o.z); for (const s of this.w.peds.still) if (s.x != null && !s.hidden && !s.rue && hypot(s.x - p.x, s.z - p.z) < R) { const q = this.fight.stand(s); if (q) hit.call(this, q, q.x, q.z); } for (const c of this.w.cars.a) if (c.x != null && hypot(c.x - p.x, c.z - p.z) < R) c.stun = 9;
    function hit(q, x, z) { const d = hypot(x - p.x, z - p.z); if (d < R) this.fight.shot(q, 'body', { x: x - p.x || .01, y: 0, z: z - p.z }, p, d < R * .6 ? 4 : 1.6); } const P = this.net?.players; if (P instanceof Map) for (const [id, q] of P) if (q.x !== undefined && !q.r && !q.down) { const d = hypot(q.x - p.x, q.z - p.z); if (d < R) hits.set(id, { d: d < R * .6 ? 100 : 55, v: { x: (q.x - p.x) / (d || 1), z: (q.z - p.z) / (d || 1) } }); }
    const me = this.w.me, d = hypot(me.x - p.x, me.z - p.z); if (d < R * .8) this.fight.take(d < R * .4 ? 100 : 50, [(me.x - p.x) / (d || 1), (me.z - p.z) / (d || 1)], true);
  }
  // the dot in the middle tells you that you hit somebody
  mark(kill) { const a = $('aim'); a.className = 'onfoot'; void a.offsetWidth; a.classList.add(kill ? 'kill' : 'touch'); }
  refill() { if (this.reload || this.ammo === this.arm.mag) return; if (!this.rest) { this.shot = this.t; this.sound('click', .5); return this.w.tip('Plus de munitions. Il y en a à l’armurerie, ton téléphone t’y emmène.', 3500); } this.reload = this.t; this.hud(); this.sound('click', .3); }
  cast(o, d) {
    let best = { t: this.arm.scope ? 320 : 140, k: 'none', n: new V3(0, 1, 0) }; const w = this.w, seen = new Set(), L = hypot(d.x, d.z), try_ = (t, k, n, x) => { if (t > .05 && t < best.t) best = { t, k, n, ...x }; };
    for (let s = 0; s < best.t; s += 5) for (const g of w.walls.at(o.x + d.x * s, o.z + d.z * s, 4)) { if (seen.has(g)) continue; seen.add(g); const [ax, az, bx, bz] = g.s, sx = bx - ax, sz = bz - az, q = d.x * sz - d.z * sx; if (abs(q) < 1e-6) continue; const t = ((ax - o.x) * sz - (az - o.z) * sx) / q, u = ((ax - o.x) * d.z - (az - o.z) * d.x) / q; if (t > 0 && u >= 0 && u <= 1 && o.y + d.y * t < g.y) { const l = hypot(sx, sz), f = Math.sign(q); try_(t, 'wall', new V3(-sz / l * f, 0, sx / l * f), { g, m: g.f ? facadeAt(g.f, g.f.u + u * l, o.y + d.y * t - g.f.y) : 'stone' }); } }
    for (let s = 1; s < best.t; s += s < 20 ? .5 : 1.5) if (o.y + d.y * s < this.floor(o.x + d.x * s, o.z + d.z * s, o.y + d.y * s)) { let a = s - (s < 20 ? .5 : 1.5), b = s; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; o.y + d.y * m < this.floor(o.x + d.x * m, o.z + d.z * m, o.y + d.y * m) ? b = m : a = m; } const x = o.x + d.x * a, z = o.z + d.z * a; if (!w.wet(x, z)) try_(a, 'ground', new V3(0, 1, 0), { m: w.onRoad(x, z) ? 'tar' : 'stone' }); break; }
    const ball = (x, y, z, r, k, e) => { const px = x - o.x, py = y - o.y, pz = z - o.z, t = px * d.x + py * d.y + pz * d.z, m = px * px + py * py + pz * pz - t * t; if (t > 0 && m < r * r) try_(t - sqrt(r * r - m), k, d.clone().negate(), e); };
    const rc = this.rc, near = (x, y, z, r) => { const px = x - o.x, py = y - o.y, pz = z - o.z, t = px * d.x + py * d.y + pz * d.z; return t > -r && t - r < best.t && px * px + py * py + pz * pz - t * t < r * r; }, turn = (h, m) => { const n = h.face.normal.clone().transformDirection(m); return n.dot(d) > 0 ? n.negate() : n; }; rc.set(o, d);
    { const P = this.probe ??= new THREE.Mesh(w.cars.m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); for (const c of w.cars.a) { const m = c.m, i = c.i; if (c.x == null || !near(c.x, c.y + c.T.hi, c.z, c.T.L + .6)) continue; P.geometry = m.geometry; m.getMatrixAt(i, P.matrixWorld); rc.far = best.t; const h = rc.intersectObject(P, false)[0]; if (h) try_(h.distance, 'car', turn(h, P.matrixWorld), { o: c, host: { m, i }, m: (m.geometry.userData.part?.find(q => h.faceIndex < q[1])?.[0] ?? 'dark') === 'glass' ? 'glass' : 'metal' }); } }
    const cars = Object.values(w.garage?.() || {}), PL = this.net?.players; if (PL instanceof Map) for (const p of PL.values()) cars.push(...Object.values(p.cars || {}));
    for (const c of cars) { if (!c?.visible || !near(c.position.x, c.position.y + .7, c.position.z, 2.6)) continue; c.updateMatrixWorld(true); rc.far = best.t; const h = rc.intersectObject(c, true).find(h => h.face && h.object.visible); if (h) try_(h.distance, 'parked', turn(h, h.object.matrixWorld), { host: { o: c }, m: matKind(h.object.material) === 'glass' ? 'glass' : 'metal' }); }
    if (hypot(o.x, o.z) < 170) {                                              // Felix Street is modelled by hand: ask the real shapes
      const A = this.hand ??= w.scene.children.filter(m => m.isMesh && !m.isInstancedMesh && m.material !== w.facade && m.geometry.attributes.position?.count < 240000 && m.geometry.boundingSphere?.radius !== 0 && !m.material.isShaderMaterial && (m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere(), hypot(m.geometry.boundingSphere.center.x + m.position.x, m.geometry.boundingSphere.center.z + m.position.z) < 150 && m.geometry.boundingSphere.radius < 150)); rc.far = best.t + (best.g && !best.g.f ? 3 : 0);
      const h = rc.intersectObjects(A, false).find(h => h.face && h.object.visible && h.distance > .05); if (h) { const k = best.g && !best.g.f && h.distance > best.t; if (k) best.t = h.distance + .01; try_(h.distance, 'wall', turn(h, h.object.matrixWorld), { m: abs(h.face.normal.y) > .9 && best.m === 'tar' ? 'tar' : matKind(h.object.material) }); }
    }
    // somebody standing (or lying, head towards lx, lz): head, chest, belly, legs; a little wider far away, thumbs are not a mouse
    const body = (x, y, z, k, lx, lz, kind, e, low) => { const far = hypot(x - o.x, z - o.z) * .0025; if ((x - o.x) * d.x + (z - o.z) * d.z < -2) return; for (const [h, r, zone] of BODY) ball(x + lx * h * k, low ? y + .16 : y + h * k, z + lz * h * k, r * k + far, kind, { ...e, zone, m: 'flesh' }); };
    if (this.b.on) ball(this.b.p.x, this.b.p.y, this.b.p.z, BR * 1.8, 'ball'); const P = this.net?.players; if (P) for (const [id, p] of P instanceof Map ? P : Object.entries(P)) if (p.x !== undefined && (!p.car || p.car === 'lime') && !p.r && !p.down) body(p.x, p.y, p.z, 1, 0, 0, 'player', { id }); window.city?.police?.targets?.((n, e) => body(n.x, n.y, n.z, 1, 0, 0, 'cop', e));
    for (const n of this.fight.L) { const low = n.st === 'down'; if (!n.dead) body(n.x, n.y, n.z, n.o.look.size, low ? -sin(n.h) : 0, low ? -cos(n.h) : 0, 'person', { who: n }, low); }
    // those who stand, sit or lie are people too; w: how high they are
    for (const q of w.peds.still) if (q.x != null && !q.hidden && hypot(q.x - o.x, q.z - o.z) < 140) { const low = q.kind === 'lie' || q.kind === 'slump'; body(q.x, q.y, q.z, q.look.size * (q.sit ? .76 : 1), low ? -sin(q.a) : 0, low ? -cos(q.a) : 0, 'person', { who: q, still: 1 }, low); }
    for (const q of w.peds.a) if (!q.busy && q.x != null && hypot(q.x - o.x, q.z - o.z) < (this.aiming && this.arm.zoom > 1.9 ? 230 : 140)) body(q.x, this.floor(q.x, q.z, w.me.y), q.z, q.look.size, 0, 0, 'person', { who: q });
    // whoever is at the wheel: the window lets everything through, the bodywork stops half of it
    if (PL instanceof Map) for (const [id, p] of PL) { const c = p.car && p.car !== 'lime' && p.car !== 'uber' && !p.r && !p.down && p.cars?.[p.car]; if (!c?.visible || !near(c.position.x, c.position.y + .9, c.position.z, 2.4)) continue; const moto = !!c.S?.moto, h = c.rotation.y, seat = moto ? [0, 0, -.15] : c.S?.seat ?? [-.36, -.45, -.52], X = seat[0], Z = seat[2], sx = c.position.x + cos(h) * X + sin(h) * Z, sz = c.position.z - sin(h) * X + cos(h) * Z, mine = best.host?.o === c; for (const [y, r, zone] of moto ? [[1.42, .17, 'head'], [1.10, .25, 'body'], [.80, .24, 'leg']] : [[1.50 + seat[1], .19, 'head'], [1.14 + seat[1], .30, 'body']]) { const px = sx - o.x, py = c.position.y + y - o.y, pz = sz - o.z, t = px * d.x + py * d.y + pz * d.z; if (t > 0 && px * px + py * py + pz * pz - t * t < r * r && (t - r < best.t || mine)) { best.rider = { id, zone, k: moto || mine && best.m === 'glass' || !mine ? 1 : .5 }; break; } } }
    best.p = o.clone().addScaledVector(d, best.t); return best;
  }
  scare() { const { me, peds } = this.w; this.w.flee?.(me.x, me.z); { let n = 0; const now = performance.now(); for (const s of peds.still) { if (s.x == null) continue; const d = hypot(s.x - me.x, s.z - me.z); if (s.hidden && s.back && s.back < now && d > 80) { s.hidden = false; s.back = 0; } else if (!s.hidden && !s.rue && d < 32 && n < 7 && this.w.rouse(s)) n++; } window.city?.rue?.panic?.(); } for (const o of peds.a) if (o.x != null && hypot(o.x - me.x, o.z - me.z) < 45) { if (!o.calm) o.calm = o.v; o.v = 3.6 + random(); o.fear = 7; if (cos(o.a) * (o.x - me.x) + sin(o.a) * (o.z - me.z) < 0) { o.f = -o.f; o.s = o.w.len - o.s; } } }
  tracer(a, b) { this.trace.geometry.setFromPoints([a, b]); this.trace.visible = true; this.trace.t = .05; }
  land(h, d, quiet) { if (!h.m) return; this.fx.burst(h.m === 'open' ? 'stone' : h.m, h.p, h.n, d); if (h.m !== 'open' && h.m !== 'flesh' && !h.away) this.fx.hole(h.m, h.p, h.n, h.host); if (quiet) return; const l = h.p.distanceTo(this.w.cam.position); this.sound(h.m === 'metal' || h.m === 'glass' ? h.m : 'chip', .5 / (1 + l / 9)); }
  sound(k, v) { this.w.sound.play(k, v); }

  update(dt) {
    this.t += dt; const { me, avatar, peds } = this.w, a = this.act; this.listen(); if (me.car && this.mode) { this.set(null); }
    if (this.b.on) { if (this.ring) this.keepUp(dt); else this.roll(dt); }
    a.kick = max(0, a.kick - dt * 3.2); a.recoil = max(0, a.recoil - dt * 8); if (a.recoil < .6) this.flash.visible = false; if (this.trace.visible && (this.trace.t -= dt) < 0) this.trace.visible = false;
    if (this.reload && this.t - this.reload > this.arm.load) { this.reload = 0; const n = min(this.arm.mag - this.ammo, this.rest), v = this.inv; this.ammo = this.mags[this.kind] = this.ammo + n; if (!this.arm.free && n) { (v.balles ??= {})[this.arm.c] = this.rest - n; this.net?.call?.({ t: 'deal', do: 'load', g: this.arm.c, n }); } if (this.mode === 'gun') this.hud(); this.sound('click', .3); } if (this.mode === 'gun' && this.hold !== false && this.t - this.shot > this.arm.gap) this.shoot(); if (this.rack && this.t > this.rack) { this.rack = 0; this.sound('rack', .4); } if (this.aiming && (this.reload || me.sp > 4.5)) this.sight(false);
    for (const o of peds.a) if (o.fear > 0 && (o.fear -= dt) <= 0) o.v = o.calm;
    const J = avatar.J, swing = (j, k) => { if (k > 0) { const u = sin((1 - k) * PI); j.hp.rotation.x = -.95 * u + .35 * (k > .75 ? (k - .75) * 4 : 0); j.kn.rotation.x = .55 * u; j.an.rotation.x = .25; } };
    if (!me.car) { swing(J[-1], a.kick); if (this.mode === 'gun' && this.arm.long) { const p = clamp(me.pitch, -1, .7), k = a.recoil * .10, u = this.rack ? sin(clamp(1 - (this.rack - this.t) / .32, 0, 1) * PI) : 0; J[-1].sh.rotation.set(-.92 - p + k, .08, -.20); J[-1].el.rotation.set(-PI / 2 + .84 - k * 1.6, 0, .20); J[1].sh.rotation.set(-1.22 - p + .22 * u, -.52, 0); J[1].el.rotation.set(-.30 - .4 * u, 0, 0); if (this.reload) { J[1].sh.rotation.set(-.55, -.45, 0); J[1].el.rotation.set(-1.25 + .3 * sin(this.t * 7), 0, 0); } }
      else if (this.mode === 'gun') { const p = clamp(me.pitch, -1, .7); J[-1].sh.rotation.set(-PI / 2 - p - .05 - a.recoil * .16, .10, 0); J[-1].el.rotation.set(-.04 - a.recoil * .1, 0, 0); J[1].sh.rotation.set(-1.32 - p, -.62, 0); J[1].el.rotation.set(-.42, 0, 0); if (this.reload) { J[-1].el.rotation.x = -.7; J[1].el.rotation.x = -1.1; } } }
    if (this.w.phoneOut?.()) { J[1].sh.rotation.set(-.72, -.28, 0); J[1].el.rotation.set(-1.55, 0, 0); if (!this.cell) { this.cell = new THREE.Mesh(new THREE.BoxGeometry(.075, .15, .01), pbr({ vertexColors: false, color: '#0d0f12', roughness: .2, emissive: '#7fb7ff', emissiveIntensity: .25 })); J[1].el.add(this.cell); this.cell.position.set(0, -.30, .03); this.cell.rotation.x = 1.1; } this.cell.visible = true; } else if (this.cell) this.cell.visible = false;
    if (this.ring) this.mates.forEach((m, i) => { m.k = max(0, m.k - dt * 3.2); m.pose(dt, 0, 0, 0, this.t + i * 2); swing(m.J[i ? 1 : -1], m.k); });
    this.fight.update(dt); this.fx.update(dt);
  }
}
