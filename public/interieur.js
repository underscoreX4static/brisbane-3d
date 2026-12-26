// Indoors: a room you walk in, with the same thumbs and the same body as outside. Used by the clubs, the hideouts and the car park.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, clamp, Geo, pbr, U } from './kit.js';
import { release } from './leger.js';
const { sin, cos, PI, min, max, abs, hypot, exp, atan2 } = Math, $ = id => document.getElementById(id);
export const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
export const board = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let blob; const soft = () => blob ??= board(128, 128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
export const shade = (w, l, a = .55) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: soft(), color: '#000', transparent: true, opacity: a, depthWrite: false })); m.position.y = .012; m.renderOrder = 1; return m; };

// walks the player's body around box [x0, z0, x1, z1]; solids: [x0, z0, x1, z1, height]; moving: () => more of them
export class Walker {
  constructor(city, scene, cam, { box, tall = 3, solids = [], moving = () => [] }) { Object.assign(this, { city, scene, cam, box, tall, solids, moving }); this.x = this.z = this.sp = this.vx = this.vz = 0; this.d = 2.6; this.t = 0; this.shade = shade(.95, .95, .6); this.eye = new THREE.Vector3(); }
  start(x, z, h) { const { me } = this.city; this.kept = { yaw: me.yaw, pitch: me.pitch, face: me.face }; Object.assign(this, { x, z, face: h, sp: 0, vx: 0, vz: 0, on: true, first: true }); me.yaw = h + PI; me.pitch = -.10; this.scene.add(this.shade); this.city.leaveSeat?.(); this.body(); document.body.classList.add('inwalk'); }
  stop() { if (!this.on) return; this.on = false; Object.assign(this.city.me, this.kept); this.shade.removeFromParent(); this.city.scene.add(this.city.avatar); document.body.classList.remove('inwalk'); }
  body() { const a = this.city.avatar; if (a.parent !== this.scene) this.scene.add(a); a.visible = true; a.scale.setScalar(1); a.position.set(this.x, 0, this.z); a.rotation.set(0, this.face, 0); }
  blocked(x, z, r, h = 0) { const b = this.box; if (x < b[0] + r || x > b[2] - r || z < b[1] + r || z > b[3] - r) return true; for (const s of [...this.solids, ...this.moving()]) if ((s[4] ?? 1) > h && x > s[0] - r && x < s[2] + r && z > s[1] - r && z < s[3] + r) return true; return false; }
  update(dt) {
    const { me, keys: K, stick, avatar, snd } = this.city, f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - stick.y, s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + stick.x, l = hypot(f, s); me.yaw -= ((K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0)) * dt * 1.9; this.t += dt;
    const v = l > .08 ? (K.ShiftLeft || l > .95 ? 2.9 : .7 + 1.7 * l) : 0, y = me.yaw, ux = v ? (-sin(y) * f + cos(y) * s) / l * v : 0, uz = v ? (-cos(y) * f - sin(y) * s) / l * v : 0, e = min(1, dt * 9); this.vx += (ux - this.vx) * e; this.vz += (uz - this.vz) * e;
    const ox = this.x, oz = this.z, R = .28; if (!this.blocked(this.x + this.vx * dt, this.z, R)) this.x += this.vx * dt; if (!this.blocked(this.x, this.z + this.vz * dt, R)) this.z += this.vz * dt; const w = hypot(this.x - ox, this.z - oz) / (dt || 1); this.sp += (w - this.sp) * min(1, dt * 12);
    let bend = 0; if (v) { bend = atan2(sin(atan2(ux, uz) - this.face), cos(atan2(ux, uz) - this.face)); this.face += bend * min(1, dt * 9); if (this.sp > .5) { this.st = (this.st || 0) + this.sp * dt / .74; if (this.st > 1) { this.st--; snd.play('step', .35); } } }
    this.body(); avatar.pose(dt, this.sp, 0, bend, this.t); this.shade.position.set(this.x, .012, this.z);
    // the camera stays inside the walls, over the shoulder
    const p = clamp(me.pitch, -.75, .5), wide = innerWidth > innerHeight, sx = this.x + cos(y) * .30, sz = this.z - sin(y) * .30; let D = wide ? 2.5 : 2.9; const step = .1; let d = 0; for (; d < D; d += step) if (this.blocked(sx + sin(y) * cos(p) * d, sz + cos(y) * cos(p) * d, .14, 1.35)) break; d = max(.35, d - step); this.d = this.first ? d : this.d + (d - this.d) * min(1, dt * (d < this.d ? 24 : 4));
    const near = this.blocked(sx, sz, .14, 1.35), cx = near ? this.x : sx, cz = near ? this.z : sz; this.eye.set(cx + sin(y) * cos(p) * this.d, clamp(1.50 - sin(p) * this.d, .25, this.tall - .15), cz + cos(y) * cos(p) * this.d); this.cam.position.copy(this.eye); this.cam.rotation.set(p, y, 0, 'YXZ'); this.cam.fov = wide ? 58 : 70; avatar.visible = this.d > .6; this.first = false;
  }
}

/* A room: its scene, what can be done in it, and the way out. spots: [{ x, z, r, say, go }]; the nearest one becomes the button. */
export class Room {
  constructor(city, name, opt) {
    this.city = city; this.name = name; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, .05, 60); this.spots = []; this.ticks = []; this.solids = []; this.view = null; this.scene.background = col(opt.back || '#0c0d0f');
    this.walker = new Walker(city, this.scene, this.cam, { ...opt, solids: this.solids, moving: () => [] }); this.opt = opt; this.aim = new THREE.Vector3(); this.at = new THREE.Vector3();
    this.ui = el('div', { id: 'roomui' }); this.title = el('p', {}, name); this.out = el('button', { className: 'out' }, 'Sortir'); this.out.onclick = () => this.leave(); this.act = el('button', { className: 'act', hidden: true }); this.act.onclick = () => this.now?.go(); this.panel = el('div', { className: 'panel', hidden: true }); this.ui.append(this.title, this.out, this.act, this.panel);
    this.keys = e => { if (e.code === 'Escape') { e.stopPropagation(); this.view ? this.back?.() : this.leave(); } else if (/^(KeyE|Enter)$/.test(e.code) && !this.view && this.now) { e.stopPropagation(); e.preventDefault(); this.now.go(); } else if (/^Key[CFGRBVP]$/.test(e.code)) e.stopPropagation(); };
  }
  // small helpers to furnish it
  mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g.build ? g.build() : g, m); o.position.set(x, y, z); this.scene.add(o); return o; }
  block(x, z, w, d, h = 1) { this.solids.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, h]); }
  // the light of the room itself, seen in everything that shines
  mirror() { const pm = new THREE.PMREMGenerator(this.city.renderer), lit = U.uLitOn.value; U.uLitOn.value = 0; this.env?.dispose(); this.env = pm.fromScene(this.scene, .03, .1, 40); U.uLitOn.value = lit; this.scene.environment = this.env.texture; this.scene.environmentIntensity = this.opt.env ?? .7; pm.dispose(); }
  enter() {
    const c = this.city; if (c.me.car) c.leaveCar(true); c.fleet?.ride(false); if (c.play.mode) c.play.set(null); c.room = this; document.body.append(this.ui); document.body.classList.add('inroom'); $('ctx') && ($('ctx').hidden = true); this.view = null; this.panel.hidden = true; addEventListener('keydown', this.keys, true); const [x, z, h] = this.opt.start; this.walker.start(x, z, h); this.onEnter?.(); c.rest?.(); if (this.dim) { this.dim = false; if (!this.env) this.mirror(); } this.fade(); return this;
  }
  fade() { const f = el('div', { id: 'fade' }); document.body.append(f); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('off'))); setTimeout(() => f.remove(), 700); }
  leave() { this.onLeave?.(); this.walker.stop(); this.ui.remove(); document.body.classList.remove('inroom', 'atable'); removeEventListener('keydown', this.keys, true); this.city.room = null; release(this.scene, this.city.avatar); this.loose?.(); if (this.env) { this.env.dispose(); this.env = null; this.scene.environment = null; this.dim = true; } this.city.shown?.(); this.fade(); }      // sent again if one comes back
  // a fixed view instead of the walk: from, to and field of view; call with null to walk again
  look(v) { this.view = v; document.body.classList.toggle('atable', !!v); document.body.classList.toggle('inwalk', !v); if (v) { this.from = this.cam.position.clone(); this.to = this.from.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion)); this.fov = this.cam.fov; this.k = 0; } else this.panel.hidden = true; }
  update(dt) {
    this.t = (this.t || 0) + dt; for (const f of this.ticks) f(dt, this.t);
    if (this.view) { if (!this.self) this.city.avatar.visible = false; this.k = min(1, this.k + dt * 1.6); const e = this.k * this.k * (3 - 2 * this.k), v = this.view; this.at.lerpVectors(this.from, v.from, e); this.aim.lerpVectors(this.to, v.to, e); this.cam.position.copy(this.at); this.cam.lookAt(this.aim); this.cam.fov = this.fov + (v.fov - this.fov) * e; this.act.hidden = true; }
    else { this.walker.update(dt); let b = null, m = 1e9; for (const s of this.spots) { if (s.when && !s.when()) continue; const d = hypot(s.x - this.walker.x, s.z - this.walker.z); if (d < s.r && d < m) { m = d; b = s; } } this.now = b; this.act.hidden = !b; if (b) { const t = typeof b.say === 'function' ? b.say() : b.say; if (this.act.textContent !== t) this.act.textContent = t; } }
    this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); this.city.snd.frame(dt, { rpm: 900, red: 7000, gas: 0, on: false, v: 0, skid: 0, city: .08, near: 0, pan: 0, water: 0, night: false, green: 0, cross: 0 });
  }
}
export const wood = (base, dark, w = 512, h = 512, n = 5) => { const t = board(w, h, x => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let k = 0; k < n; k++) { const x0 = k * w / n; x.fillStyle = `rgba(${k % 2 ? '255,230,190' : '0,0,0'},${.03 + .05 * ((k * 7) % 3) / 2})`; x.fillRect(x0, 0, w / n, h); for (let i = 0; i < 34; i++) { const a = x0 + (i * 37 % 100) / 100 * w / n; x.strokeStyle = dark; x.globalAlpha = .05 + (i * 13 % 10) / 90; x.lineWidth = .6 + i % 3 * .7; x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + 7 * Math.sin(i), h * .3, a - 7 * Math.cos(i * 2), h * .7, a + 4 * Math.sin(i * 3), h); x.stroke(); } x.globalAlpha = .5; x.fillStyle = dark; x.fillRect(x0, 0, 1.6, h); x.globalAlpha = 1; } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const mat = (c, r = .8, m = 0, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x }), tinted = (r = .8, m = 0) => new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: r, metalness: m, side: THREE.DoubleSide }), glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
export const lamp = (scene, c, power, x, y, z, reach = 7) => { const l = new THREE.PointLight(c, power, reach, 1.7); l.position.set(x, y, z); scene.add(l); return l; };
export { Geo, col, pbr };
