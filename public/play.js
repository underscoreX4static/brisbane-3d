// Things to do on foot: a football you can dribble, kick and keep up with two mates, and a small pistol.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, clamp, Geo, project, pbr } from './kit.js';
import { makeHero } from './hero.js';
import { Impacts, facadeAt, matKind } from './impacts.js';
const { sin, cos, max, min, abs, PI, hypot, exp, sqrt, floor, random, atan2 } = Math, V3 = THREE.Vector3, $ = id => document.getElementById(id);
const KINDS = new Set(['metal', 'glass', 'brick', 'stone', 'tar', 'open']), BR = .125, G = 9.8, MAG = 12;

function ballMesh() {                                                        // white leather, dark pentagons, drawn on the sphere itself
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), im = x.createImageData(512, 256), t = (1 + sqrt(5)) / 2, P = [];
  for (const a of [-1, 1]) for (const b of [-t, t]) P.push(new V3(0, a, b).normalize(), new V3(a, b, 0).normalize(), new V3(b, 0, a).normalize());
  for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const u = i / 512 * 2 * PI, v = j / 256 * PI, d = new V3(-cos(u) * sin(v), cos(v), sin(u) * sin(v)), s = P.map(p => p.dot(d)).sort((a, b) => b - a), k = (j * 512 + i) * 4, dark = s[0] > .935, seam = !dark && (s[0] - s[1] < .018); im.data.set(dark ? [28, 30, 34, 255] : seam ? [150, 150, 146, 255] : [240, 239, 233, 255], k); }
  x.putImageData(im, 0, 0); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.SphereGeometry(BR, 24, 18), pbr({ map: m, vertexColors: false, roughness: .45 })); o.castShadow = true; o.visible = false; return o;
}
function pistol() {                                                          // barrel along +z, grip down
  const g = new Geo(), d = col('#1c1e21'), k = col('#2b2e33'); g.box(0, .028, .055, .026, .034, .185, d); g.box(0, .004, .045, .022, .02, .15, k); g.add(new THREE.BoxGeometry(.024, .10, .042).rotateX(.22).translate(0, -.045, -.018), k); g.box(0, .05, -.03, .006, .01, .008, d); g.box(0, .05, .14, .005, .01, .006, d); g.add(new THREE.TorusGeometry(.017, .003, 6, 12).rotateY(PI / 2).translate(0, -.012, .03), d);
  const o = new THREE.Mesh(g.build(), pbr({ roughness: .38, metalness: .6 })); o.castShadow = true; return o;
}
export class Play {
  constructor(w) {                                                           // w: the world, as main.js sees it
    this.w = w; this.mode = null; this.t = 0; this.ammo = MAG; this.b = { p: new V3(), v: new V3(), on: false, spin: new V3() }; this.best = 0; try { this.best = +localStorage.getItem('jonglage') || 0; } catch { }
    this.ball = ballMesh(); this.gun = pistol(); w.scene.add(this.ball); this.act = { kick: 0, leg: -1, recoil: 0 }; this.fx = new Impacts(w.scene); this.rc = new THREE.Raycaster();
    this.flash = new THREE.Mesh(new THREE.ConeGeometry(.05, .22, 8, 1, true).rotateX(PI / 2).translate(0, .028, .26), new THREE.MeshBasicMaterial({ color: '#ffd68a', transparent: true, opacity: .9, side: THREE.DoubleSide })); this.flash.visible = false; this.gun.add(this.flash);
    this.trace = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(), new V3()]), new THREE.LineBasicMaterial({ color: '#ffe9b8', transparent: true, opacity: .8 })); this.trace.visible = false; this.trace.frustumCulled = false; w.scene.add(this.trace); this.wire();
  }
  get net() { return this.w.online?.(); }
  wire() {
    const shut = () => { document.body.classList.remove('wheel'); $('arme').setAttribute('aria-expanded', false); }; $('arme').onclick = () => $('arme').setAttribute('aria-expanded', document.body.classList.toggle('wheel')); $('tools').addEventListener('click', shut); $('fists').onclick = () => this.set(null); $('jump').onpointerdown = e => { e.preventDefault(); this.w.jump(); };
    $('ball').onclick = () => this.set(this.mode === 'ball' ? null : 'ball'); $('gun').onclick = () => this.set(this.mode === 'gun' ? null : 'gun'); $('round').onclick = () => this.ring ? this.endRing() : this.startRing();
    const b = $('hit'); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.last = [e.clientX, e.clientY]; this.down(); }; b.onpointermove = e => { if (!b.last || this.mode !== 'gun') return; this.w.look((e.clientX - b.last[0]) * .8, (e.clientY - b.last[1]) * .8); b.last = [e.clientX, e.clientY]; }; b.onpointerup = b.onpointercancel = () => { b.last = null; this.up(); };
  }
  set(m) {
    if (this.ring) this.endRing(true); this.mode = m; this.hold = false; const c = document.body.classList; c.toggle('gun', m === 'gun'); c.toggle('ball', m === 'ball'); $('ball').setAttribute('aria-pressed', m === 'ball'); $('gun').setAttribute('aria-pressed', m === 'gun'); $('fists').setAttribute('aria-pressed', !m); $('hit').setAttribute('aria-label', m === 'ball' ? 'Tirer dans le ballon' : m === 'gun' ? 'Tirer' : 'Frapper');
    const { me, avatar } = this.w; if (m === 'gun') { avatar.J[-1].el.add(this.gun); this.gun.position.set(0, -.30, .03); this.gun.rotation.set(PI / 2, 0, 0); this.hud(); } else this.gun.removeFromParent();
    if (m === 'ball') { const f = me.yaw + PI; this.drop(me.x + sin(f) * .8, me.z + cos(f) * .8); this.w.tip(this.w.phone ? 'Cours dans le ballon pour dribbler. Reste appuyé sur le bouton du ballon pour tirer plus fort.' : 'Cours dans le ballon pour dribbler. R pour frapper, garde appuyé pour tirer plus fort.', 4500); } else $('score').textContent = m === 'gun' ? `${this.ammo} / ${MAG}` : '';
  }
  down() { if (this.w.me.car) return; if (!this.mode) return this.punch(); this.hold = this.t; if (this.mode === 'gun') this.shoot(); else if (this.ring) this.tap(); }
  up() { if (this.mode === 'ball' && this.hold !== false && !this.ring) this.kick(clamp((this.t - this.hold) / .7, 0, 1)); this.hold = false; }

  /* ---------- football ---------- */
  floor(x, z, y) { return this.w.floor(x, z, y); }
  drop(x, z) { const b = this.b, me = this.w.me; if (this.w.solidAt(x, z)) { x = me.x; z = me.z; } b.on = this.ball.visible = true; b.p.set(x, this.floor(x, z, me.y) + BR + .25, z); b.v.set(0, 0, 0); b.mine = true; }
  kick(power) {
    const { me } = this.w, b = this.b, d = hypot(b.p.x - me.x, b.p.z - me.z); this.act.kick = 1; if (d > 60) { this.drop(me.x - sin(me.yaw) * .8, me.z - cos(me.yaw) * .8); return; } if (d > 1.7 || b.p.y > me.y + 1.5) return;
    const v = 7 + 17 * power, up = 1.5 + 5.5 * power + max(0, me.pitch) * 9; b.v.set(-sin(me.yaw) * v, up, -cos(me.yaw) * v); b.mine = true; me.face = me.yaw; this.sound('kick', .25 + .5 * power); this.send();
  }
  send() { const b = this.b, r = v => +v.toFixed(2); this.net?.send('ball', { p: b.p.toArray().map(r), v: b.v.toArray().map(r) }); this.sent = this.t; }
  listen() { const n = this.net; if (!n || this.hears) return; this.hears = true; n.on('ball', d => { if (this.ring) return; const b = this.b; b.mine = false; b.on = this.ball.visible = true; b.p.fromArray(d.p); b.v.fromArray(d.v); }); n.on('hit', (d, p) => { if (d?.to !== n.id || this.w.me.car) return; const { me } = this.w; this.act.recoil = 1; if (p?.x !== undefined) { const l = hypot(me.x - p.x, me.z - p.z) || 1; me.vx += (me.x - p.x) / l * 3; me.vz += (me.z - p.z) / l * 3; } this.sound('kick', .6); this.w.tip(`${p?.name ?? 'Un pote'} t’a touché`, 1500); }); n.on('shot', d => { const A = new V3(...d.a), B = new V3(...d.b); this.tracer(A, B); if (KINDS.has(d.m) && d.n) this.land({ p: B, n: new V3(...d.n).normalize(), m: d.m, away: !!d.h }, B.clone().sub(A).normalize()); this.sound('shot', .25 * exp(-hypot(d.a[0] - this.w.me.x, d.a[2] - this.w.me.z) / 60)); }); }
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
    this.turnBall(dt); const near = r.state === 'air' && r.to === 0 ? clamp(1 - r.u, 0, 1) : 1; $('hit').style.setProperty('--ring', (1 + near * .9).toFixed(3)); $('hit').style.setProperty('--on', r.state === 'air' && r.to === 0 ? 1 : 0);
  }
  endRing(quiet) { this.ring = null; this.mates.forEach(m => m.removeFromParent()); $('round').textContent = 'Brésilienne'; $('score').textContent = ''; document.body.classList.remove('ring'); $('hit').style.setProperty('--on', 0); if (!quiet) this.w.tip(`Record : ${this.best} touches`, 2000); }

  /* ---------- fists: left, right, then a kick; three hits put somebody on the ground, who gets up again and runs ---------- */
  punch() {
    if (this.t - (this.hitAt ?? -9) < .30 || this.w.view?.sky) return; const { me } = this.w; this.combo = this.t - (this.hitAt ?? -9) < 1.1 ? (this.combo + 1) % 3 : 0; this.hitAt = this.t; this.due = this.t + .11; const f = me.sp > 1 ? me.face ?? me.yaw : me.yaw; let best = null, m = 2.3;
    for (const o of this.folk()) { const dx = o.x - me.x, dz = o.z - me.z, d = hypot(dx, dz); if (d < m && (dx * -sin(f) + dz * -cos(f)) / (d || 1) > .25) { m = d; best = o; } } this.foe = best; me.face = best ? atan2(me.x - best.x, me.z - best.z) : f; if (best && m > .8) { me.vx -= sin(me.face) * 2.4; me.vz -= cos(me.face) * 2.4; }
    if (this.combo === 2) this.act.kick = 1; else { this.act.punch = 1; this.act.side = this.combo ? -1 : 1; }
  }
  *folk() { for (const o of this.w.peds.a) if (o.x != null && !(o.down > 0)) yield o; for (const o of this.w.peds.still) if (!o.sit && !(o.down > 0)) yield o; const P = this.net?.players; if (P instanceof Map) for (const [id, p] of P) if (p.x !== undefined && p.body?.visible && !p.car) yield { x: p.x, z: p.z, id, mate: 1 }; }
  strike() {
    const o = this.foe, { me } = this.w; this.foe = null; if (!o || hypot(o.x - me.x, o.z - me.z) > 1.75) return; this.sound('kick', .55); if (o.mate) return this.net.send('hit', { to: o.id });
    const walker = !!o.w, a = atan2(me.z - o.z, me.x - o.x); if (walker) o.a = a; else o.a = PI / 2 - a; o.hp = (o.hp ?? 3) - (this.combo === 2 ? 2 : 1); o.jolt = 1; o.stun = .7; if (o.hp <= 0) { o.down = 5; o.stun = 5.6; } (this.hurt ??= new Set()).add(o); this.panic(o.hp <= 0 ? 24 : 12, o);
  }
  panic(r, but) { const { me, peds } = this.w; for (const o of peds.a) if (o !== but && o.x != null && !(o.down > 0) && hypot(o.x - me.x, o.z - me.z) < r) this.run(o); }
  run(o) { const { me } = this.w; if (!(o.fear > 0)) o.calm = o.v; o.v = 3.6 + random(); o.fear = 7; if (cos(o.a) * (o.x - me.x) + sin(o.a) * (o.z - me.z) < 0) { o.f = -o.f; o.s = o.w.len - o.s; } }
  brawl(dt) {
    if (this.due && this.t > this.due) { this.due = 0; this.strike(); } const k = min(1, dt * 7);
    for (const o of this.hurt ?? []) { o.jolt = max(0, (o.jolt || 0) - dt * 3.2); const was = o.down; if (o.down > 0) o.down -= dt; const want = o.down > .5 ? 1.5 : .32 * sin((o.jolt || 0) * PI); o.tilt = (o.tilt || 0) + (want - (o.tilt || 0)) * (o.down > .5 ? k : min(1, dt * 5)); if (was > 0 && o.down <= 0 || !o.down && !o.jolt && o.tilt < .02) { if (o.w) this.run(o); if (!(o.down > 0)) { if (was > 0) o.hp = 3; o.down = 0; } } if (!o.down && !o.jolt && o.tilt < .01) { o.tilt = 0; this.hurt.delete(o); } }
  }

  /* ---------- pistol ---------- */
  hud() { $('score').textContent = this.reload ? '…' : `${this.ammo} / ${MAG}`; }
  shoot() {
    if (this.reload || this.t - (this.shot || -1) < .17) return; this.shot = this.t; if (!this.ammo) return this.refill(); this.ammo--; this.hud(); const w = this.w, c = w.cam, d = new V3(0, 0, -1).applyQuaternion(c.quaternion), o = c.position.clone().addScaledVector(d, hypot(c.position.x - w.me.x, c.position.z - w.me.z) + .3), h = this.cast(o, d); this.act.recoil = 1; w.look(0, -5);
    this.gun.updateWorldMatrix(true, false); const a = this.gun.localToWorld(new V3(0, .03, .16)); this.tracer(a, h.p); this.flash.visible = true; this.flash.rotation.z = random() * 6; this.sound('shot', .5); this.land(h, d);
    if (h.o) h.o.stun = 2.5; if (h.k === 'ball') { this.b.v.addScaledVector(d, 13).y += 3; this.b.mine = true; } this.scare(); this.net?.send('shot', { a: a.toArray().map(v => +v.toFixed(1)), b: h.p.toArray().map(v => +v.toFixed(2)), m: h.m, n: h.n.toArray().map(v => +v.toFixed(2)), h: h.host ? 1 : 0 }); if (h.k === 'player') this.net?.send('hit', { to: h.id }); if (!this.ammo) this.refill();
  }
  refill() { this.reload = this.t; this.hud(); this.sound('click', .3); }
  cast(o, d) {
    let best = { t: 140, k: 'none', n: new V3(0, 1, 0) }; const w = this.w, seen = new Set(), L = hypot(d.x, d.z), try_ = (t, k, n, x) => { if (t > .05 && t < best.t) best = { t, k, n, ...x }; };
    for (let s = 0; s < best.t; s += 5) for (const g of w.walls.at(o.x + d.x * s, o.z + d.z * s, 4)) { if (seen.has(g)) continue; seen.add(g); const [ax, az, bx, bz] = g.s, sx = bx - ax, sz = bz - az, q = d.x * sz - d.z * sx; if (abs(q) < 1e-6) continue; const t = ((ax - o.x) * sz - (az - o.z) * sx) / q, u = ((ax - o.x) * d.z - (az - o.z) * d.x) / q; if (t > 0 && u >= 0 && u <= 1 && o.y + d.y * t < g.y) { const l = hypot(sx, sz), f = Math.sign(q); try_(t, 'wall', new V3(-sz / l * f, 0, sx / l * f), { g, m: g.f ? facadeAt(g.f, g.f.u + u * l, o.y + d.y * t - g.f.y) : 'stone' }); } }
    for (let s = 1; s < best.t; s += s < 20 ? .5 : 1.5) if (o.y + d.y * s < this.floor(o.x + d.x * s, o.z + d.z * s, o.y + d.y * s)) { let a = s - (s < 20 ? .5 : 1.5), b = s; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; o.y + d.y * m < this.floor(o.x + d.x * m, o.z + d.z * m, o.y + d.y * m) ? b = m : a = m; } const x = o.x + d.x * a, z = o.z + d.z * a; if (!w.wet(x, z)) try_(a, 'ground', new V3(0, 1, 0), { m: w.onRoad(x, z) ? 'tar' : 'stone' }); break; }
    const ball = (x, y, z, r, k, e) => { const px = x - o.x, py = y - o.y, pz = z - o.z, t = px * d.x + py * d.y + pz * d.z, m = px * px + py * py + pz * pz - t * t; if (t > 0 && m < r * r) try_(t - sqrt(r * r - m), k, d.clone().negate(), e); };
    const rc = this.rc, near = (x, y, z, r) => { const px = x - o.x, py = y - o.y, pz = z - o.z, t = px * d.x + py * d.y + pz * d.z; return t > -r && t - r < best.t && px * px + py * py + pz * pz - t * t < r * r; }, turn = (h, m) => { const n = h.face.normal.clone().transformDirection(m); return n.dot(d) > 0 ? n.negate() : n; }; rc.set(o, d);
    { const P = this.probe ??= new THREE.Mesh(w.cars.m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); for (const c of w.cars.a) { const m = c.m, i = c.i; if (c.x == null || !near(c.x, c.y + c.T.hi, c.z, c.T.L + .6)) continue; P.geometry = m.geometry; m.getMatrixAt(i, P.matrixWorld); rc.far = best.t; const h = rc.intersectObject(P, false)[0]; if (h) try_(h.distance, 'car', turn(h, P.matrixWorld), { o: c, host: { m, i }, m: (m.geometry.userData.part?.find(q => h.faceIndex < q[1])?.[0] ?? 'dark') === 'glass' ? 'glass' : 'metal' }); } }
    const cars = Object.values(w.garage?.() || {}), PL = this.net?.players; if (PL instanceof Map) for (const p of PL.values()) cars.push(...Object.values(p.cars || {}));
    for (const c of cars) { if (!c?.visible || !near(c.position.x, c.position.y + .7, c.position.z, 2.6)) continue; c.updateMatrixWorld(true); rc.far = best.t; const h = rc.intersectObject(c, true).find(h => h.face && h.object.visible); if (h) try_(h.distance, 'parked', turn(h, h.object.matrixWorld), { host: { o: c }, m: matKind(h.object.material) === 'glass' ? 'glass' : 'metal' }); }
    if (hypot(o.x, o.z) < 170) {                                              // Felix Street is modelled by hand: ask the real shapes
      const A = this.hand ??= w.scene.children.filter(m => m.isMesh && !m.isInstancedMesh && m.material !== w.facade && m.geometry.attributes.position?.count < 240000 && m.geometry.boundingSphere?.radius !== 0 && !m.material.isShaderMaterial && (m.geometry.computeBoundingSphere(), hypot(m.geometry.boundingSphere.center.x + m.position.x, m.geometry.boundingSphere.center.z + m.position.z) < 150 && m.geometry.boundingSphere.radius < 150)); rc.far = best.t + (best.g && !best.g.f ? 3 : 0);
      const h = rc.intersectObjects(A, false).find(h => h.face && h.object.visible && h.distance > .05); if (h) { const k = best.g && !best.g.f && h.distance > best.t; if (k) best.t = h.distance + .01; try_(h.distance, 'wall', turn(h, h.object.matrixWorld), { m: abs(h.face.normal.y) > .9 && best.m === 'tar' ? 'tar' : matKind(h.object.material) }); }
    }
    if (this.b.on) ball(this.b.p.x, this.b.p.y, this.b.p.z, BR * 1.8, 'ball'); const P = this.net?.players; if (P) for (const [id, p] of P instanceof Map ? P : Object.entries(P)) if (p.x !== undefined) ball(p.x, p.y + 1, p.z, .5, 'player', { id }); best.p = o.clone().addScaledVector(d, best.t); return best;
  }
  scare() { const { me, peds } = this.w; this.w.flee?.(me.x, me.z); for (const o of peds.a) if (o.x != null && hypot(o.x - me.x, o.z - me.z) < 45) { if (!o.calm) o.calm = o.v; o.v = 3.6 + random(); o.fear = 7; if (cos(o.a) * (o.x - me.x) + sin(o.a) * (o.z - me.z) < 0) { o.f = -o.f; o.s = o.w.len - o.s; } } }
  tracer(a, b) { this.trace.geometry.setFromPoints([a, b]); this.trace.visible = true; this.trace.t = .05; }
  land(h, d) { if (!h.m) return; this.fx.burst(h.m === 'open' ? 'stone' : h.m, h.p, h.n, d); if (h.m !== 'open' && !h.away) this.fx.hole(h.m, h.p, h.n, h.host); const l = h.p.distanceTo(this.w.cam.position); this.sound(h.m === 'metal' || h.m === 'glass' ? h.m : 'chip', .5 / (1 + l / 9)); }
  sound(k, v) { this.w.sound.play(k, v); }

  update(dt) {
    this.t += dt; const { me, avatar, peds } = this.w, a = this.act; this.listen(); if (me.car && this.mode) { this.set(null); }
    if (this.b.on) { if (this.ring) this.keepUp(dt); else this.roll(dt); }
    this.brawl(dt); a.kick = max(0, a.kick - dt * 3.2); a.punch = max(0, (a.punch || 0) - dt * 4.2); a.recoil = max(0, a.recoil - dt * 8); if (a.recoil < .6) this.flash.visible = false; if (this.trace.visible && (this.trace.t -= dt) < 0) this.trace.visible = false;
    if (this.reload && this.t - this.reload > 1.1) { this.reload = 0; this.ammo = MAG; if (this.mode === 'gun') this.hud(); this.sound('click', .3); } if (this.mode === 'gun' && this.hold !== false && this.t - this.shot > .2) this.shoot();
    for (const o of peds.a) if (o.fear > 0 && (o.fear -= dt) <= 0) o.v = o.calm;
    const J = avatar.J, swing = (j, k) => { if (k > 0) { const u = sin((1 - k) * PI); j.hp.rotation.x = -.95 * u + .35 * (k > .75 ? (k - .75) * 4 : 0); j.kn.rotation.x = .55 * u; j.an.rotation.x = .25; } };
    if (!me.car) { swing(J[-1], a.kick); { const g = !this.mode && !this.ring && this.t - (this.hitAt ?? -9) < 2.2 ? 1 : 0; a.guard = (a.guard || 0) + (g - (a.guard || 0)) * min(1, dt * 12); if (a.guard > .02) for (const s of [-1, 1]) { const u = a.side === s && a.punch > 0 ? sin(min(1, (1 - a.punch) * 1.5) * PI) : 0, G = a.guard, sh = J[s].sh.rotation, el = J[s].el.rotation, to = (r, x, y, z) => r.set(r.x + (x - r.x) * G, r.y + (y - r.y) * G, r.z + (z - r.z) * G); to(sh, -.62 - .98 * u, -s * (.12 + .22 * u), s * (.20 - .14 * u)); to(el, -1.95 + 1.85 * u, 0, -s * .28 * (1 - u)); } } if (this.mode === 'gun') { const p = clamp(me.pitch, -1, .7); J[-1].sh.rotation.set(-PI / 2 - p - .05 - a.recoil * .16, .10, 0); J[-1].el.rotation.set(-.04 - a.recoil * .1, 0, 0); J[1].sh.rotation.set(-1.32 - p, -.62, 0); J[1].el.rotation.set(-.42, 0, 0); if (this.reload) { J[-1].el.rotation.x = -.7; J[1].el.rotation.x = -1.1; } } }
    if (this.w.phoneOut?.()) { J[1].sh.rotation.set(-.72, -.28, 0); J[1].el.rotation.set(-1.55, 0, 0); if (!this.cell) { this.cell = new THREE.Mesh(new THREE.BoxGeometry(.075, .15, .01), pbr({ vertexColors: false, color: '#0d0f12', roughness: .2, emissive: '#7fb7ff', emissiveIntensity: .25 })); J[1].el.add(this.cell); this.cell.position.set(0, -.30, .03); this.cell.rotation.x = 1.1; } this.cell.visible = true; } else if (this.cell) this.cell.visible = false;
    if (this.ring) this.mates.forEach((m, i) => { m.k = max(0, m.k - dt * 3.2); m.pose(dt, 0, 0, 0, this.t + i * 2); swing(m.J[i ? 1 : -1], m.k); });
    this.fx.update(dt);
  }
}
