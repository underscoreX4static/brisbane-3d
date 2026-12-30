// Places you can walk into. A room is a scene of its own, shown instead of the street (city.room):
// this file holds the walking, the camera, the action button, the shop panel, the bag, and the doors in the street.
// The rooms themselves are in ezymart.js and star.js, petrol in fuel.js.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { release, SMALL } from './leger.js';
import { toon, inked } from './bd.js';
import { grain } from './maille.js';
import { col, clamp, project, U } from './kit.js';
const { sin, cos, atan2, hypot, min, max, abs, PI, exp, random, ceil } = Math, V3 = THREE.Vector3;
export const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };

/* ---------- pictures: labels, screens and signs share one texture ---------- */
export const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export class Atlas {
  constructor(size = 2048) { this.s = size; this.c = document.createElement('canvas'); this.c.width = this.c.height = size; this.g = this.c.getContext('2d'); this.g.fillStyle = '#fff'; this.g.fillRect(0, size - 8, 8, 8); this.x = 0; this.y = 0; this.row = 0; }
  cell(w, h, draw) {
    if (this.x + w > this.s) { this.x = 0; this.y += this.row + 2; this.row = 0; } if (this.y + h > this.s - 10) throw Error('atlas plein'); const g = this.g, x = this.x, y = this.y;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore(); this.x += w + 2; this.row = max(this.row, h); return [(x + .5) / this.s, 1 - (y + h - .5) / this.s, (x + w - .5) / this.s, 1 - (y + .5) / this.s];
  }
  flat(c) { return (this.flats ??= {})[c] ??= this.cell(6, 6, g => { g.fillStyle = c; g.fillRect(0, 0, 6, 6); }); }
  text(s, bg, fg, w = 256, h = 64, font = '800 {}px Figtree,"Avenir Next",sans-serif') { return this.cell(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); write(g, s, w / 2, h / 2, w * .9, h * .62, fg, font); }); }
  texture() { const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
}
// text squeezed to fit a width
export function write(g, s, x, y, w, size, fill, font = '800 {}px Figtree,"Avenir Next",sans-serif') { g.save(); g.font = font.replace('{}', size); const m = g.measureText(s).width; g.translate(x, y); g.scale(min(1, w / m), 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(s, 0, size * .06); g.restore(); }

/* ---------- furniture is merged into one mesh per material ---------- */
const M4 = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = new V3(1, 1, 1), P = new V3(), BLANK = [.001, .001, .001, .001];
export class Build {
  constructor() { this.l = {}; }
  // rect: the piece of the atlas to show; face 'front' keeps it on the two z faces of a box
  add(layer, g, c = '#fff', { at, rot = 0, tilt = 0, rect, face } = {}) {
    const L = this.l[layer] ??= { p: [], n: [], c: [], u: [] }; if (g.index) g = g.toNonIndexed(); if (at) { g = g.clone(); g.applyMatrix4(M4.compose(P.set(...at), Q.setFromEuler(E.set(tilt, rot, 0, 'YXZ')), ONE)); }
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv?.array, k = c.isColor ? c : col(c), v = p.length / 3;
    for (let i = 0; i < v; i++) { L.p.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); L.n.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); L.c.push(k.r, k.g, k.b); const on = rect && (!face || i >= 24), r = on ? rect : face && face !== 'front' ? face : BLANK; L.u.push(r[0] + (r[2] - r[0]) * (on ? u[i * 2] : .5), r[1] + (r[3] - r[1]) * (on ? u[i * 2 + 1] : .5)); }
    return this;
  }
  box(layer, x, y, z, w, h, d, c, o = {}) { return this.add(layer, new THREE.BoxGeometry(w, h, d), c, { ...o, at: [x, y, z], ...(o.rect && !o.face ? { face: 'front' } : {}) }); }
  sheet(layer, x, y, z, w, h, c, o = {}) { return this.add(layer, new THREE.PlaneGeometry(w, h), c, { ...o, at: [x, y, z] }); }
  cyl(layer, x, y, z, r0, r1, h, c, n = 16, o = {}) { return this.add(layer, new THREE.CylinderGeometry(r1, r0, h, n), c, { ...o, at: [x, y, z] }); }
  into(scene, mats) { const out = {}; for (const k in this.l) { const L = this.l[k], g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', L.p, 3], ['normal', L.n, 3], ['color', L.c, 3], ['uv', L.u, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); const m = out[k] = new THREE.Mesh(g, mats[k]); m.castShadow = !/glow|glass/.test(k); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); } this.l = {}; return out; }
}
export function materials(atlas) {
  const map = atlas.texture(), S = o => new THREE.MeshStandardMaterial({ map, vertexColors: true, ...o });
  return { matte: S({ roughness: .88 }), satin: S({ roughness: .42 }), gloss: S({ roughness: .14 }), metal: S({ roughness: .3, metalness: .85 }), cool: S({ roughness: .3, emissive: '#fff', emissiveMap: map, emissiveIntensity: .32 }), glow: new THREE.MeshBasicMaterial({ map, vertexColors: true }), glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .04, metalness: 0, transparent: true, opacity: .13, depthWrite: false }) };
}

// soft dark edges where furniture and walls meet the floor: one see-through picture for the whole room
export function contact(r, { y = .006, dark = .5, spread = .35, skip = [] } = {}) {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, k = min(1024 / max(w, d), 90), t = picture(Math.round(w * k), Math.round(d * k), (g, W, H) => { g.shadowColor = `rgba(0,0,0,${dark})`; g.shadowBlur = spread * k * 2; g.shadowOffsetX = 9999; g.fillStyle = '#000'; for (const q of r.solids) if (!skip.includes(q)) g.fillRect((q[0] - r.x0) * k - 9999, (q[1] - r.z0) * k, (q[2] - q[0]) * k, (q[3] - q[1]) * k); for (const [x, z, a, b] of [[-9, 0, 9, H], [W, 0, 9, H], [0, -9, W, 9], [0, H, W, 9]]) g.fillRect(x - 9999, z, a, b); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2); m.renderOrder = 1; r.scene.add(m); return m;
}

/* ---------- a room ---------- */
const EYES = 1.62, BODY = .24;
export class Room {
  /* x0..x1, z0..z1: inside of the walls, h: ceiling; the street is on the +z side.
     solids: [x0, z0, x1, z1, height]; spots: { x, z, r, label, act }, label may be a function that returns null */
  constructor(city, o) { this.city = city; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .08, 120); this.solids = []; this.spots = []; this.people = []; this.exposure = 1; this.reach = 2.5; Object.assign(this, o); this.p = { x: 0, z: 0, vx: 0, vz: 0, sp: 0, face: 0, stride: 0 }; this.d = 2; this.t = 0; }
  solid(x0, z0, x1, z1, h = 1) { const s = [min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1), h]; this.solids.push(s); return s; }
  hits(x, z, r) { return x < this.x0 + r || x > this.x1 - r || z < this.z0 + r || z > this.z1 - r || this.solids.some(s => { const dx = x - clamp(x, s[0], s[2]), dz = z - clamp(z, s[1], s[3]); return dx * dx + dz * dz < r * r; }); }
  // rooms on several levels give floor(x, z), one height for each point, or null where one cannot stand
  steps(x, z) { if (!this.floor) return true; const a = this.floor(x, z), b = this.floor(this.p.x, this.p.z); return a !== null && abs(a - (b ?? a)) < .32; }
  hides(x, y, z) { return this.floor && y < (this.floor(x, z) ?? -9) + .15 || x < this.x0 + .14 || x > this.x1 - .14 || z < this.z0 + .14 || z > this.z1 - .14 || y > this.h - .1 || this.solids.some(s => y < s[4] + .1 && x > s[0] - .12 && x < s[2] + .12 && z > s[1] - .12 && z < s[3] + .12); }
  // what glossy things mirror is the room itself, taken once from its middle
  mirror(at = [0, 1.7, 0], k = .55) { const pm = new THREE.PMREMGenerator(this.city.renderer), sh = this.city.renderer.shadowMap.enabled, g = this.scene.position, lit = U.uLitOn.value; U.uLitOn.value = 0; this.city.renderer.shadowMap.enabled = false; this.scene.environment = null; g.set(-at[0], -at[1], -at[2]); this.scene.updateMatrixWorld(true); const rt = pm.fromScene(this.scene, .02, .1, 60); g.set(0, 0, 0); this.scene.updateMatrixWorld(true); this.env?.dispose(); this.env = rt; this.scene.environment = rt.texture; this.scene.environmentIntensity = k; this.city.renderer.shadowMap.enabled = sh; U.uLitOn.value = lit; pm.dispose(); }

  open(door) {
    const { city, p } = this, { me, avatar, renderer } = city; if (city.room) return; this.door = door; if (city.route.auto) city.setAuto(false); city.play.set(null); city.tel?.open && city.tel.close?.();
    this.was = { yaw: me.yaw, exposure: renderer.toneMappingExposure }; this.dress?.(door); city.rest?.(); if (!this.env) this.mirror(this.heart, this.shine);
    this.scene.add(avatar); avatar.scale.setScalar(1); avatar.visible = true; Object.assign(p, { x: this.enter[0], z: this.enter[1], vx: 0, vz: 0, sp: 0, face: 0 }); me.yaw = 0; me.pitch = -.06; me.vx = me.vz = me.sp = me.jy = me.vy = 0; this.seat = null; this.d = this.reach; this.dark = null;
    renderer.toneMappingExposure = this.exposure; renderer.shadowMap.needsUpdate = true; document.body.classList.add('inroom', 'walkin', 'shop'); ui.out.hidden = false; ui.act.hidden = true; now = this; city.room = this; this.update(0); this.opened?.();
  }
  close() {
    const { city, was, door } = this, { me, avatar, scene, renderer } = city; ui.panel.close(); city.room = now = null; ui.act.hidden = ui.out.hidden = true; document.body.classList.remove('inroom', 'walkin', 'shop'); scene.add(avatar); renderer.toneMappingExposure = was.exposure;
    release(this.scene, avatar); this.env?.dispose(); this.env = null; this.scene.environment = null; this.shot?.dispose(); city.shown?.();
    if (door) { me.x = door.x + door.nx * .5; me.z = door.z + door.nz * .5; me.yaw = me.face = atan2(-door.nx, -door.nz); me.y = me.ty = city.height(me.x, me.z, me.y); } me.pitch = me.cam === 'yeux' ? 0 : -.08; me.vx = me.vz = me.sp = 0; renderer.shadowMap.needsUpdate = true;
  }
  // sit down: the camera goes to `eye` looking at `look`; returns the way to get up. With `up`, `say` and `act` on the seat, the room keeps its buttons: get up, and one action
  sit(s) { this.seat = s; this.p.vx = this.p.vz = this.p.sp = 0; ui.act.hidden = ui.out.hidden = true; return () => { if (this.seat !== s) return; this.seat = null; this.p.x = s.back[0]; this.p.z = s.back[1]; ui.out.hidden = now !== this; }; }

  update(dt) {
    const { city, p } = this, { me, stick, keys, avatar, cam: street } = city; this.t += dt; const T = this.t, busy = ui.panel.open;
    if (!this.seat) {
      const f = busy ? 0 : (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = busy ? 0 : (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x, l = hypot(f, s), run = (me.run || keys.ShiftLeft || keys.ShiftRight) && !city.energy?.low; if (!busy) me.yaw -= ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * dt * 1.9;
      const sp = l > .08 ? run ? 4.2 : l > .93 ? 2.6 : .6 + l * 1.7 : 0, ux = l ? (-sin(me.yaw) * f + cos(me.yaw) * s) / l * sp : 0, uz = l ? (-cos(me.yaw) * f - sin(me.yaw) * s) / l * sp : 0, a = min(1, dt * (sp ? 9 : 13)); p.vx += (ux - p.vx) * a; p.vz += (uz - p.vz) * a;
      const n = max(1, ceil(hypot(p.vx, p.vz) * dt / .1)), ox = p.x, oz = p.z; for (let i = 0; i < n; i++) { const x = p.x + p.vx * dt / n, z = p.z + p.vz * dt / n; if (!this.hits(x, z, BODY) && this.steps(x, z)) { p.x = x; p.z = z; } else if (!this.hits(x, p.z, BODY) && this.steps(x, p.z)) p.x = x; else if (!this.hits(p.x, z, BODY) && this.steps(p.x, z)) p.z = z; }
      let bend = 0; if (sp) { const w = atan2(-ux, -uz); bend = atan2(sin(w - p.face), cos(w - p.face)); p.face += bend * min(1, dt * 10); const lag = atan2(sin(p.face - me.yaw), cos(p.face - me.yaw)); if (city.drag.on) this.held = T; if (T - (this.held ?? -9) > 1.1 && matchMedia('(pointer:coarse)').matches && me.cam !== 'yeux' && abs(lag) < 2) me.yaw += clamp(lag, -.7, .7) * dt * 1.2; }
      p.sp += (hypot(p.x - ox, p.z - oz) / (dt || 1) - p.sp) * min(1, dt * 12); if (p.sp > .5 && (p.stride += p.sp * dt / .74) > 1) { p.stride -= 1; city.snd.play('step', .4); }
      const fy = this.floor?.(p.x, p.z) ?? 0; p.y = !dt || p.y === undefined ? fy : p.y + (fy - p.y) * min(1, dt * 14); avatar.position.set(p.x, p.y, p.z); avatar.rotation.set(0, p.face + PI, 0); avatar.pose(dt, p.sp, 0, bend, T);
    } else { const s = this.seat; avatar.position.set(s.x, 0, s.z); avatar.rotation.set(0, s.yaw + PI, 0); avatar.pose(dt, 0, 0, 0, T); sitDown(avatar, s.high); }
    bag.hands(avatar, dt); for (const q of this.people) { q.pose(dt, 0, 0, 0, T * .9 + q.seed); if (q.sits) sitDown(q, q.sits); q.act?.(q, T); } this.tick?.(dt, T); this.look(dt); if (tick++ % 2 === 0) city.renderer.shadowMap.needsUpdate = true;
    city.snd.frame(dt, { rpm: 900, shift: false, kind: null, red: 7000, gas: 0, on: false, v: 0, skid: 0, city: this.hum ?? .12, near: 0, pan: 0, water: 0, night: false, green: 0, cross: 0 });
    if (!this.seat && !busy) { let b = null, m = 9; for (const s of this.spots) { const d = hypot(s.x - p.x, s.z - p.z); if (d > s.r) continue; const k = d / s.r, t = typeof s.label === 'function' ? s.label() : s.label; if (t && k < m) { m = k; b = s; ui.say = t; } } ui.what = b?.act; ui.act.hidden = !b; if (b && ui.act.textContent !== ui.say) ui.act.textContent = ui.say; } else if (this.seat?.up && !busy) { ui.what = this.seat.act; ui.act.textContent = ui.say = this.seat.say; ui.act.hidden = false; } else ui.act.hidden = true;
    const up = this.seat?.up; if (up) ui.out.hidden = false; if (ui.out.textContent !== (up ? 'Se lever' : 'Sortir')) ui.out.textContent = up ? 'Se lever' : 'Sortir';
  }
  look(dt) {
    const { city, p, cam, seat } = this, { me, avatar } = city; cam.aspect = innerWidth / innerHeight; const tall = cam.aspect < 1;
    if (seat) { const e = 1 - exp(-dt * 5), g = this.gaze ??= new V3(p.x, 1.3, p.z); cam.position.lerp(P.set(...seat.eye), e); g.lerp(P.set(...seat.look), e); cam.lookAt(g); cam.fov = tall ? 72 : 52; avatar.visible = false; cam.updateProjectionMatrix(); return; }
    this.gaze = null; const eyes = me.cam === 'yeux', up = p.y ?? 0, pitch = clamp(me.pitch, -1.1, eyes || this.floor ? 1.1 : .35), sy = sin(me.yaw), cy = cos(me.yaw), Y = up + (eyes ? EYES : 1.5); let ox = p.x, oz = p.z;
    if (!eyes) for (let k = 1; k <= 5; k++) { const x = p.x + cy * .07 * k, z = p.z - sy * .07 * k; if (this.hides(x, Y, z)) break; ox = x; oz = z; }
    let want = eyes ? 0 : this.reach * (tall ? 1.05 : 1), d = 0; const cp = cos(pitch), n = 18; for (let i = 1; i <= n; i++) { const q = want * i / n; if (this.hides(ox + sy * cp * q, Y - sin(pitch) * q, oz + cy * cp * q)) break; d = q; }
    this.d += (d - this.d) * min(1, dt * (d < this.d ? 30 : 4)); if (!dt) this.d = d; const D = this.d; cam.position.set(ox + sy * cp * D, max(up + .25, Y - sin(pitch) * D), oz + cy * cp * D); cam.rotation.set(pitch, me.yaw, 0, 'YXZ'); cam.fov = tall ? 74 : 60; avatar.visible = D > .62; cam.updateProjectionMatrix();
  }
}
let tick = 0, now = null;
// a chair (.5 m) or a stool (.68 m): thighs level, forearms on the table
export function sitDown(h, seat = .5) { const J = h.J, hips = h.hips ?? h.children[0]; hips.position.set(0, seat + .09, 0); hips.rotation.set(-.04, 0, 0); for (const s of [-1, 1]) { const j = J[s]; j.hp.rotation.set(-1.45, 0, s * .12); j.kn.rotation.x = seat > .6 ? 1.15 : 1.42; j.an.rotation.x = .05; j.sh.rotation.set(-.62, 0, s * -.05); j.el.rotation.set(-.95, 0, -s * .35); } }
// people who only fill the room: bodies frozen in a pose and merged, with a slow sway added on the graphics card
export function crowd(list) {
  // shared points stay shared, and every number has its place from the start: a full casino is a few MB
  const L = [], v = new V3(), q = new V3(), nm = new THREE.Matrix3(); let n = 0, M = 0; list.forEach((h, i) => { h.updateMatrixWorld(true); h.traverse(o => { if (!o.isMesh || o.userData.ink) return; const N = o.geometry.attributes.position.count; L.push([o, i, n, N]); n += N; const [, f = 0, c = o.geometry.index?.count ?? N] = o.geometry.userData.far?.[0] ?? []; M += c; o.userData.full = [f, c]; }); });
  const P = new Float32Array(n * 3), B = new Int8Array(n * 4), C = new Float32Array(n * 3), W = new Float32Array(n), J = n > 65535 ? new Uint32Array(M) : new Uint16Array(M); let w = 0; const LV = [], kept = new Map(), once = a => { let h = a.length; for (const v of a) h = Math.imul(h, 31) + v | 0; const L = kept.get(h) ?? []; let b = L.find(b => b.length === a.length && b.every((v, i) => v === a[i])); if (!b) { L.push(b = a.slice()); kept.set(h, L); } return b; };      // people of the same build share their lists
  for (const [o, i, at, N] of L) {
    const a = o.geometry.attributes, I = o.geometry.index?.array, skin = o.isSkinnedMesh; nm.getNormalMatrix(o.matrixWorld);
    // bodies bend with their skeleton: the pose has to be worked out here, since the merged copy has no bones
    for (let k = 0; k < N; k++) { v.fromBufferAttribute(a.position, k); q.fromBufferAttribute(a.normal, k); if (skin) { q.multiplyScalar(.01).add(v); o.applyBoneTransform(k, v); o.applyBoneTransform(k, q); q.applyMatrix4(o.matrixWorld); v.applyMatrix4(o.matrixWorld); q.sub(v); } else { v.applyMatrix4(o.matrixWorld); q.applyMatrix3(nm); } q.normalize(); const e = at + k; v.toArray(P, e * 3); B[e * 4] = q.x * 127; B[e * 4 + 1] = q.y * 127; B[e * 4 + 2] = q.z * 127; C[e * 3] = a.color.getX(k); C[e * 3 + 1] = a.color.getY(k); C[e * 3 + 2] = a.color.getZ(k); W[e] = i * 1.7; }
    const [f, c] = o.userData.full, far = (o.geometry.userData.far ?? [[0, f, c]]).map(([most, f, c]) => [most, once(I ? I.subarray(f, f + c) : Uint16Array.from({ length: c }, (_, m) => m))]), s = o.geometry.boundingSphere ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); LV.push({ at, far, k: 0, p: s.center.clone().applyMatrix4(o.matrixWorld) });
    for (let m = f; m < f + c; m++) J[w++] = at + (I ? I[m] : m); o.geometry.dispose(); if (skin) o.skeleton.dispose();
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(B, 4), 3, 0, true)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.setAttribute('sway', new THREE.BufferAttribute(W, 1)); G.setIndex(new THREE.BufferAttribute(J, 1)); const m = toon(), time = { value: 0 };
  m.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'attribute float sway;uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sk=max(0.,position.y-.5);transformed.x+=sin(uT*.8+sway)*.022*sk;transformed.z+=sin(uT*.57+sway*2.3)*.026*sk;transformed.y+=sin(uT*1.5+sway)*.003*sk;'); }; inked(m);
  const o = new THREE.Mesh(G, m); o.castShadow = o.receiveShadow = true; o.time = time;
  // those at the other end of the room are drawn with fewer triangles (maille.js); the list is written again only when somebody changes
  if (LV.some(q => q.far.length > 1)) o.onBeforeRender = (r, s, cam) => {
    const px = o.plain ? 0 : grain(cam, r.getRenderTarget()?.height ?? r.domElement.height), e = v.setFromMatrixPosition(cam.matrixWorld); let moved = false;
    for (const q of LV) { const d = max(0, q.p.distanceTo(e) - 1) * px; let k = 0; for (let j = 1; j < q.far.length; j++) if (q.far[j][0] <= d * (j > q.k ? .85 : 1)) k = j; if (k !== q.k) { q.k = k; moved = true; } }
    if (!moved) return; let w = 0; for (const q of LV) { const I = q.far[q.k][1]; for (let m = 0; m < I.length; m++) J[w++] = q.at + I[m]; } G.setDrawRange(0, w); G.index.needsUpdate = true;
  };
  return o;
}

/* ---------- interface ---------- */
const ui = { act: el('button', { id: 'inact', hidden: true }), out: el('button', { id: 'inout', hidden: true }, 'Sortir'), panel: el('dialog', { id: 'counter' }), what: null, say: '' };
ui.act.onclick = () => ui.what?.(); ui.out.onclick = () => now?.seat?.up ? now.seat.up() : now?.back ? town.inside.go({ open: () => now.back() }) : now?.close(); ui.panel.onclick = e => { if (e.target === ui.panel) ui.panel.close(); };
// rows: { n: name, s: small line, price, pic, act }; act resolves true to close the panel
export function panel(title, sub, rows, foot) {
  const list = el('ul'); for (const r of rows) { const b = el('button', { type: 'button' }, r.pic ? el('i', { style: `--c:${r.pic}`, textContent: r.ic ?? '' }) : '', el('span', {}, el('b', {}, r.n), el('small', {}, r.s ?? '')), el('em', {}, r.price ? gift() ? 'Offert' : `${r.price} $` : r.tag ?? '')); b.onclick = async () => { if (b.disabled) return; b.disabled = true; try { if (await r.act(b)) ui.panel.close(); } finally { b.disabled = false; } }; list.append(el('li', {}, b)); }
  ui.panel.setAttribute('aria-label', title); ui.panel.replaceChildren(el('h2', {}, title), ...(sub ? [el('p', {}, sub)] : []), list, el('div', { className: 'foot' }, ...(foot ?? []), el('button', { type: 'button', onclick: () => ui.panel.close() }, 'Fermer'))); if (!ui.panel.open) { for (const k in town.keys) town.keys[k] = false; ui.panel.showModal(); } list.scrollTop = 0;
}
export const shut = () => ui.panel.close();
// the shopkeeper does not pay in a shop of the chain
const gift = () => now?.trade && town.online?.who?.() === now.trade;
export async function pay(n, what) { if (!town.money || gift()) return true; return town.money.pay(n, what); }
export const cash = name => () => town.trade ? town.trade.atm() : town.tip('Le distributeur est en panne, reviens bientôt', 2500);
export const talk = (who, lines, rows) => panel(who, lines, rows);

/* ---------- the bag: what you bought and have not eaten yet ---------- */
export const bag = {
  a: [], boost: 0, sip: 0,
  load() { try { const a = JSON.parse(localStorage.getItem('sac') || '[]'); if (Array.isArray(a)) this.a = a.filter(q => q?.n && q.t).slice(0, 12); } catch { } this.show(); }, save() { try { localStorage.setItem('sac', JSON.stringify(this.a)); } catch { } this.show(); },
  put(q) { if (this.a.length >= 12) { town.tip('Ton sac est plein, mange ou bois quelque chose', 2500); return false; } this.a.push(q); this.save(); return true; }, show() { this.b.hidden = !this.a.length; this.b.textContent = `Sac ${this.a.length}`; },
  use(i) { const no = town.energy?.full(); if (no) return town.tip(no, 3000); const [q] = this.a.splice(i, 1); if (!q) return; this.save(); this.take(q); },
  take(q) { this.sip = 2.6; this.q = q; this.boost = max(this.boost, q.e ?? 30); town.snd.play(q.t === 'drink' ? 'click' : 'step', .5); if (town.energy) town.energy.eat(q); else town.tip(`${q.n} : ${q.t === 'drink' ? 'ça réveille' : 'ça cale'}. Tu cours plus vite pendant ${q.e ?? 30} secondes.`, 3500); },
  open() { panel('Ton sac', town.energy ? `Énergie : ${Math.round(town.energy.now)} sur 100. Manger ou boire en rend un peu.` : 'Boire ou manger te fait courir plus vite un moment.', bag.a.map((q, i) => ({ n: q.n, s: `${q.t === 'drink' ? 'Boire' : 'Manger'}, +${q.en ?? Math.round((q.e ?? 30) * .4)} d’énergie`, pic: q.c, tag: '', act: () => { bag.use(i); return true; } }))); },
  hands(h, dt) { if (this.sip <= 0) { if (this.o) this.o.visible = false; return; } this.sip -= dt; const o = this.o ??= new THREE.Mesh(new THREE.CylinderGeometry(.033, .033, .125, 14), new THREE.MeshStandardMaterial({ roughness: .3, metalness: .4 })), j = h.J[-1], k = clamp(min(2.6 - this.sip, this.sip) * 3, 0, 1); if (o.parent !== j.el) { j.el.add(o); o.position.set(0, -.30, .05); o.rotation.set(PI / 2 + .5, 0, 0); } o.material.color.set(this.q.c); o.visible = true; o.scale.setScalar(this.q.t === 'drink' ? 1 : .8); j.sh.rotation.set(-1.0 * k, .35 * k, .1); j.el.rotation.set(-1.95 * k, 0, 0); },
  b: el('button', { id: 'bag', hidden: true, onclick: () => bag.open() }),
};

/* ---------- the street seen through the shop window: one picture, taken from the door ---------- */
// The working copy: the whole town is drawn into it while the street is still in memory, so it is the moment when a phone's graphics chip gives up. What the street
// uses to finish its pictures is given back first (made again at the next one), and phones smooth this view exactly as much as they smooth the street
export function sketch(city, w, h) { city.finish?.reset(); return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: SMALL ? 2 : 4 }); }
export function outside(city, door, w = 1024, h = 512, fov = 50) {
  const r = city.renderer, rt = sketch(city, w, h), c = new THREE.PerspectiveCamera(fov, w / h, .4, 4200), lit = U.uLitOn.value; const y = city.height(door.x, door.z, city.me.y) + (door.up ?? 1.5); c.position.set(door.x, y, door.z); c.lookAt(door.x + door.nx, y, door.z + door.nz); c.updateMatrixWorld();
  const seen = city.avatar.visible; city.avatar.visible = false; U.uLitOn.value = 1; r.setRenderTarget(rt); r.clear(); r.render(city.scene, c); r.setRenderTarget(null); U.uLitOn.value = lit; city.avatar.visible = seen; return plain(r, rt);
}
// the finished picture alone: the working copy with its smooth edges weighs six times more
let copy = null; export function plain(r, rt) { copy ??= (() => { const m = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}', depthTest: false, depthWrite: false, toneMapped: false }), s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return { m, s, c: new THREE.Camera() }; })(); const o = new THREE.WebGLRenderTarget(rt.width, rt.height, { type: rt.texture.type, depthBuffer: false }), nu = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; copy.m.uniforms.t.value = rt.texture; r.setRenderTarget(o); r.render(copy.s, copy.c); r.setRenderTarget(null); copy.m.uniforms.t.value = null; r.shadowMap.needsUpdate = nu; rt.dispose(); return o; }

/* ---------- doors ---------- */
let town = null; const doors = [];
// the wall nearest to a place, and the side of it that is open air
function doorOf(city, q) {
  let b = null; for (const g of city.play.w.walls.at(q.x, q.z, 9)) { if (g.haut) continue; const l = hypot(g.s[2] - g.s[0], g.s[3] - g.s[1]); if (l < 1.5) continue; const h = project(q.x, q.z, g.s); if (h.d < 9 && (!b || h.d < b.d)) b = { ...h, g, l }; } if (!b) return null; let nx = (b.g.s[3] - b.g.s[1]) / b.l, nz = -(b.g.s[2] - b.g.s[0]) / b.l; if (city.solidAt(b.x + nx * .7, b.z + nz * .7) && !city.solidAt(b.x - nx * .7, b.z - nz * .7)) { nx = -nx; nz = -nz; } return { x: b.x + nx * 1.3, z: b.z + nz * 1.3, nx, nz };
}
export function door(place, label, open, r = 2.6) { const d = doorOf(town, place); if (!d) return null; const o = { ...d, label, open, r, place }; doors.push(o); return o; }
export async function start(city) {
  town = city; document.head.append(el('link', { rel: 'stylesheet', href: 'inside.css' })); document.body.append(ui.act, ui.out, ui.panel); document.getElementById('tools').append(bag.b); for (const t of ['keydown', 'keyup']) ui.panel.addEventListener(t, e => e.stopPropagation()); bag.load();
  const act = el('button', { id: 'door', hidden: true }), veil = el('div', { id: 'veil' }); document.body.append(act, veil); let at = null, busy = false; const { me } = city;
  const go = async d => { if (busy) return; busy = true; veil.textContent = d.name ?? ''; veil.classList.add('on'); await new Promise(r => setTimeout(r, 260)); try { await d.open(d); act.hidden = true; } catch (e) { console.error(e); city.tip('Impossible d’entrer ici pour l’instant', 3000); } requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('on'))); busy = false; };
  act.onclick = () => at && go(at);
  addEventListener('keydown', e => { if (document.querySelector('dialog[open]') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const room = now && city.room === now; if (!room) { if (e.code === 'Enter' && !e.repeat && at && !me.car && e.target.tagName !== 'BUTTON') { e.preventDefault(); go(at); } return; } if (now.seat && !now.seat.up) return; if (/^(KeyE|Enter|Space)$/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && !ui.act.hidden) ui.act.click(); } else if (e.code === 'Escape') { ui.out.click(); } else if (/^Key[BGFRV]$/.test(e.code)) e.stopImmediatePropagation(); else if (e.code === 'KeyC') { e.stopImmediatePropagation(); if (!e.repeat) city.me.cam = city.me.cam === 'yeux' ? 'dos' : 'yeux'; } }, true);
  addEventListener('wheel', e => { if (now) e.stopImmediatePropagation(); }, true); city.renderer.domElement.addEventListener('webglcontextrestored', () => { for (const r of rooms) { r.env = null; if (r === now) { r.dress?.(r.door); r.mirror(r.heart, r.shine); } } });
  let k = 0, shared = false;      // garage.js has one button for everything near you in the street
  city.hooks.push(dt => {
    if (city.room) { act.hidden = true; return; } bag.hands(city.avatar, dt); if (bag.boost > 0) { bag.boost -= dt; if (!me.car && !city.view.sky && !city.route.auto && me.sp > 3 && me.jy <= 0) city.tryMove(me.vx * dt * .3, me.vz * dt * .3); }
    if (k++ % 6) return; at = null; if (!me.car && !city.view.sky) { let m = 1; for (const d of doors) { if (d.y !== undefined && abs(d.y - me.y) > 2) continue; const q = hypot(d.x - me.x, d.z - me.z) / d.r; if (q < m) { m = q; at = d; } } } if (city.fleet) { if (!shared) { shared = true; city.fleet.near.push(() => at && !me.ride ? [at.label, () => go(at)] : null); } act.hidden = true; return; } act.hidden = !at; if (at && act.textContent !== at.label) act.textContent = at.label;
  });
  const api = { Room, door, doors, rooms, bag, go, panel };
  city.inside = api; for (const m of [import('./ezymart.js'), import('./star.js'), import('./fuel.js')]) m.then(m => m.start(city)).catch(e => console.error('inside.js', e));      // named in full: tools/build.mjs joins every file into one
}
export const rooms = [];
