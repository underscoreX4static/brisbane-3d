// Fist fights: you, the passers-by who stand up to you, and your friends. A passer-by in a fight leaves the crowd and gets a body of their own, with a life bar.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { clamp, project } from './kit.js';
import { makeHero } from './hero.js';
import { OPT } from './people.js';
import { GOODS } from './trade.js';
import { pool } from './impacts.js';
const { sin, cos, atan2, hypot, min, max, abs, PI, random, ceil, round } = Math, $ = id => document.getElementById(id), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, near = (a, b) => atan2(sin(a - b), cos(a - b));
// left straight, right straight, hook, kick: how long, when it lands, how much it hurts, how far it pushes
const BLOWS = [[.34, .13, 11, .25], [.38, .15, 14, .35], [.46, .19, 18, .5], [.62, .27, 26, 1.1]], LIFE = 100, CROWD = 6, LIE = 32, hex = c => '#' + c.getHexString();

// arms and legs over the ordinary walk. k: which blow, u: 0..1 through it; guard: 0..1
export function strike(b, k, u, guard = 0) {
  const J = b.J, L = J[1], R = J[-1]; if (guard > 0) for (const s of [-1, 1]) { const j = J[s]; j.sh.rotation.set(-1.05 * guard, 0, s * -.10 * guard); j.el.rotation.set(-1.95 * guard - .2 * (1 - guard), 0, 0); } if (k === null) return;
  const e = u < .38 ? sin(u / .38 * PI / 2) : cos((u - .38) / .62 * PI / 2), a = k === 0 ? L : R, s = k === 0 ? 1 : -1; b.hips && (b.hips.rotation.y += (k === 0 ? -.35 : k === 3 ? .25 : .55) * e);
  if (k < 2) { a.sh.rotation.set(-1.05 - .55 * e, s * -.18 * e, s * -.06); a.el.rotation.set(-1.95 * (1 - e) - .06, 0, 0); } else if (k === 2) { a.sh.rotation.set(-1.35, 0, s * (.75 - 1.15 * e)); a.el.rotation.set(-1.25 + .35 * e, 0, 0); } else { a.hp.rotation.x = -1.45 * e; a.kn.rotation.x = 1.5 * (u < .38 ? 1 - e * .85 : (1 - e) * .8 + .15); a.an.rotation.x = .35 * e; }
}
const mortal = s => !s.actor && !window.city?.reseau?.team?.includes(s);
const lie = (b, k) => { b.rotation.order = 'YXZ'; b.rotation.x = -PI / 2 * k; for (const s of [-1, 1]) { const j = b.J[s]; j.sh.rotation.set(-.15, 0, s * 1.0 * k); j.el.rotation.set(-.35, 0, 0); j.hp.rotation.set(-.10 * k * (s > 0 ? 3 : 1), 0, s * .16 * k); j.kn.rotation.x = .25 * k * (s > 0 ? 2.4 : 1); } };
const reel = (b, k) => { b.hips && (b.hips.rotation.x -= .20 * k); for (const s of [-1, 1]) b.J[s].hp.rotation.x += .20 * k; b.J[1].sh.rotation.x -= .5 * k; b.J[-1].sh.rotation.x -= .4 * k; };

// what one bullet takes from a whole life: three in the chest, six in the legs, one in the head
export const WOUND = { head: 1, body: .36, leg: .18 };

export class Fight {
  constructor(play) {
    this.play = play; this.w = play.w; this.life = LIFE; this.t = 0; this.calm = 9; this.L = []; this.act = null; this.combo = 0; this.guard = 0; this.hurt = 0; this.ko = 0; this.ghosts = new Map(); this.v = new THREE.Vector3();
    const b = el('button', { id: 'fist' }, 'Bagarre'); b.setAttribute('aria-pressed', 'false'); b.onclick = () => play.set(play.mode === 'fist' ? null : 'fist'); const g = el('button', { id: 'guard' }, 'Parer'); g.onpointerdown = e => { e.preventDefault(); g.setPointerCapture(e.pointerId); this.up = true; }; g.onpointerup = g.onpointercancel = () => { this.up = false; }; g.oncontextmenu = e => e.preventDefault(); $('tools').append(b, g);
    this.bar = el('div', { id: 'vie', hidden: true }, el('span', {}, 'Vie'), el('i', {}, el('b'))); this.tags = el('div', { id: 'lives' }); this.flash = el('div', { id: 'ouch' }); this.black = el('div', { id: 'ko', hidden: true }, el('p', {}, 'K.O.')); document.body.append(this.bar, this.tags, this.flash, this.black);
    addEventListener('keydown', e => { if (e.repeat || document.querySelector('dialog[open]') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || window.city?.room) return; if (e.code === 'KeyH') b.click(); if (e.code === 'KeyQ') this.up = true; }); addEventListener('keyup', e => { if (e.code === 'KeyQ') this.up = false; });
  }
  get net() { return this.play.net; }
  /* ---------- people ---------- */
  // a passer-by steps out of the crowd; brave ones hit back
  engage(o, brave = random() < .5, must) {
    const had = this.L.find(n => n.o === o); if (had) return had; const P = this.L.filter(n => !n.cop); if (P.length >= CROWD) { const f = P.find(n => n.st === 'flee' || n.st === 'down' && n.robbed); if (!f && !must) return null; this.free(f ?? P.find(n => n.st === 'down') ?? P[0]); }
    const q = o.look, body = makeHero({ jacket: hex(q.top), jean: hex(q.bot), hair: hex(q.hair), skin: hex(q.skin), fem: q.fem, long: q.f & OPT.long, bag: q.f & OPT.bag, skirt: q.f & OPT.skirt, short: q.f & OPT.short, shorts: q.f & 16 }); body.scale.setScalar(q.size);
    const n = { o, i: this.w.peds.a.indexOf(o), b: body, x: o.x, z: o.z, y: this.w.floor(o.x, o.z, this.w.me.y), h: PI / 2 - o.a, sp: 0, hp: brave ? 70 + random() * 45 : 45 + random() * 25, brave, st: 'fight', cool: .5 + random() * .5, act: null, hit: 0, t: 0, push: [0, 0], tag: el('span', { hidden: true }, el('i', {}, el('b'))) }; n.max = n.hp; o.busy = true; if (o.calm) { o.v = o.calm; o.fear = 0; } this.w.scene.add(body); this.tags.append(n.tag); this.L.push(n); return n;
  }
  free(n) { const i = this.L.indexOf(n); if (i >= 0) this.L.splice(i, 1); n.b.removeFromParent(); n.b.free?.(); n.b.traverse(o => { if (o.isSkinnedMesh) { o.geometry.dispose(); o.skeleton.dispose(); } }); n.tag.remove(); n.stain?.removeFromParent(); n.stain?.geometry.dispose(); n.o.busy = false; n.o.x = n.x; n.o.z = n.z; if (n.dead) this.w.away(n.o); }
  open(x, z) { const w = this.w; if (w.solidAt(x, z) || w.wet(x, z)) return false; for (const s of w.walls.at(x, z, .5)) if (project(x, z, s.s).d < .34) return false; return true; }
  step(n, dx, dz) { if (this.open(n.x + dx, n.z + dz)) { n.x += dx; n.z += dz; return true; } if (this.open(n.x + dx, n.z)) { n.x += dx; return true; } if (this.open(n.x, n.z + dz)) { n.z += dz; return true; } return false; }
  // the street reacts: most run, now and then somebody steps in
  alarm(x, z) { const { peds, me } = this.w; for (const o of peds.a) { if (o.busy || o.x == null || o.fear > 0) continue; const d = hypot(o.x - x, o.z - z); if (d > 16) continue; if (d < 9 && random() < .06 && this.L.filter(n => n.st === 'fight').length < 2) { this.engage(o, true); continue; } o.calm ||= o.v; o.v = 3.3 + random(); o.fear = 6; if (cos(o.a) * (o.x - me.x) + sin(o.a) * (o.z - me.z) < 0) { o.f = -o.f; o.s = o.w.len - o.s; } } }

  /* ---------- giving ---------- */
  hit() {
    if (this.ko || this.act || this.guard > .6 || this.w.me.jy > 0) return; const { me } = this.w; this.combo = this.t - (this.last ?? -9) < .95 ? (this.combo + 1) % 4 : 0; this.act = { k: this.combo, u: 0, done: false };
    // turn to whoever is closest, a little ahead of being in reach
    let best = null, m = 2.7; for (const q of this.targets()) { const d = hypot(q.x - me.x, q.z - me.z) + abs(near(atan2(q.x - me.x, q.z - me.z), me.yaw + PI)) * .35; if (d < m) { m = d; best = q; } } this.aim = best; if (best) { const a = atan2(best.x - me.x, best.z - me.z), d = hypot(best.x - me.x, best.z - me.z); me.face = a + PI; if (d > 1.05) this.lunge = [sin(a), cos(a), min(.7, d - .95)]; } this.net?.send('act', { a: this.combo }); this.play.sound('step', .4);
  }
  *targets() { for (const n of this.L) if (n.st !== 'down' && n.st !== 'up') yield n; const { me, peds } = this.w; for (const o of peds.a) if (!o.busy && o.x != null && hypot(o.x - me.x, o.z - me.z) < 3.2) yield { x: o.x, z: o.z, ped: o }; for (const s of peds.still) if (s.x != null && !s.hidden && !s.rue && hypot(s.x - me.x, s.z - me.z) < 3) yield { x: s.x, z: s.z, still: s }; const P = this.net?.players; if (P) for (const p of P.values()) if (p.x !== undefined && !p.car && !p.r && !p.st?.busy && p.body.visible && !p.down) yield { x: p.x, z: p.z, p }; }
  land() {
    const { me } = this.w, [, , dmg, push] = BLOWS[this.act.k], f = me.face + PI; let best = null, m = 1.75; for (const q of this.targets()) { const d = hypot(q.x - me.x, q.z - me.z); if (d < m && abs(near(atan2(q.x - me.x, q.z - me.z), f)) < 1.05) { m = d; best = q; } } if (!best) return; this.last = this.t; this.calm = 0; this.play.sound('kick', .5); this.play.sound('chip', .25); const dir = [sin(f), cos(f)];
    if (best.p) return this.net.send('hit', { to: best.p.id, d: dmg, x: +dir[0].toFixed(2), z: +dir[1].toFixed(2) }); if (best.still) { best.ped = this.stand(best.still); if (!best.ped) return; } const n = best.ped ? this.engage(best.ped) : best; if (!n) return; if (best.ped || n.hp === n.max) this.alarm(n.x, n.z); window.city?.police?.crime(n.cop ? 'hurt' : 'punch', n.x, n.z);
    n.hp -= dmg * (.85 + random() * .3) * (n.st === 'flee' ? 1.2 : 1); n.hit = 1; n.act = null; n.cool = max(n.cool, .35 + random() * .4); n.push = [dir[0] * push * 5, dir[1] * push * 5]; if (n.st === 'flee' && random() < .3) n.st = 'fight'; if (n.cop) { } else if (!n.brave && n.hp > 0) { n.st = 'flee'; n.t = 0; } if (!n.cop && n.brave && n.hp < n.max * .22 && random() < .5) { n.st = 'flee'; n.t = 0; } if (n.hp <= 0) { n.hp = 0; n.st = 'down'; n.t = 0; n.h = f + PI; this.play.sound('kick', .8); }
  }
  // somebody who was not walking gets up; the people who live in the street are left out of it: they shout and go away (rue.js)
  // a bullet makes no difference between people: those who live in the street die like the others. Only the characters of the story and the sellers of a den are spared
  stand(s, bullet) { if (s.rue && !(bullet && mortal(s))) { window.city?.rue?.hurt?.(s); return null; } const o = this.w.rouse(s); if (o && s.rue) window.city?.rue?.gone?.(s); return o; }
  // a bullet: who is a passer-by or somebody already out of the crowd
  shot(who, zone, d, p, hurt = 1) {
    if (!who) return; const n = who.b ? who : this.engage(who, false, true); if (!n || n.dead) return; const l = hypot(d.x, d.z) || 1, x = d.x / l, z = d.z / l; n.shot = true; n.hp -= n.max * WOUND[zone] * (zone === 'head' ? max(.5, min(1, hurt * 2)) : hurt * (.95 + random() * .12)); n.hit = 1; n.act = null; n.push = [x * 1.6, z * 1.6]; if (this.thud !== this.t) { this.thud = this.t; this.play.sound('kick', .35 / (1 + hypot(n.x - this.w.me.x, n.z - this.w.me.z) / 15)); }
    if (zone === 'leg') n.limp = 1; else n.held = 1; if (n.hp <= n.max * .001) { n.hp = 0; n.dead = true; window.city?.police?.crime(n.cop ? 'cop' : 'kill', n.x, n.z); if (n.st !== 'down') { n.st = 'down'; n.t = 0; n.h = atan2(-x, -z); } } else if (n.st !== 'down') { window.city?.police?.crime(n.cop ? 'cop' : 'hurt', n.x, n.z); if (!n.cop) { n.st = 'flee'; n.brave = false; n.t = 0; } } this.play.mark(n.dead);
  }
  /* ---------- taking ---------- */
  take(dmg, dir, bullet) {
    const wheel = this.w.me.car && !this.w.me.ride; if (this.ko || this.w.me.car && !(bullet && wheel) || window.city?.room) return; const k = !bullet && this.guard > .6 ? .15 : 1; this.life = max(0, this.life - dmg * k); this.calm = 0; this.hurt = k; this.shove = [dir[0] * 2.2 * k, dir[1] * 2.2 * k]; this.play.sound('kick', .55 * k + .15); if (k === 1) { this.act = null; this.flash.classList.remove('on'); void this.flash.offsetWidth; this.flash.classList.add('on'); this.w.look((random() - .5) * 14, (random() - .5) * 9); if (!bullet && this.play.mode !== 'fist') this.play.set('fist'); }
    if (!this.life) { if (wheel) window.city.leaveCar(true); this.ko = .001; this.fallen = atan2(-dir[0], -dir[1]); this.act = null; this.fate = window.city?.online?.call?.({ t: 'ko' }); this.net?.send('act', { a: 'ko' }); this.play.sound('kick', .9); }
  }
  async wake() { const c = window.city, r = await this.fate; const H = c?.online?.carry?.('hopital') ?? (c?.online?.home?.(), 'l’hôpital'); c?.police?.forget(); for (const n of [...this.L]) this.free(n); this.life = LIFE; this.ko = 0; this.calm = 9; this.black.hidden = true; this.play.set(null); this.net?.send('act', { a: 'up' }); const usd = n => `${n.toLocaleString('fr')} $`, lost = [r?.n ? usd(r.n) : '', r?.k ? `${r.k} objet${r.k > 1 ? 's' : ''}` : ''].filter(Boolean).join(' et '); this.w.tip(`${r?.by ? `${r.by} t’a mis à terre${lost ? ` : tu as lâché ${lost}` : ''}. ` : ''}Tu te réveilles à l’hôpital. Facture : ${usd(r?.bill ?? 0)}${(c?.money?.bank ?? 0) < 0 ? `. Tu es à découvert de ${usd(-c.money.bank)}` : ''}.`, 8000); }

  /* ---------- pockets ---------- */
  prey() { const { me } = this.w; if (me.car || this.ko) return null; return this.L.find(n => n.st === 'down' && n.t > .7 && !n.robbed && hypot(n.x - me.x, n.z - me.z) < 1.9) ?? null; }
  async rob(n) { if (n.robbed) return; n.robbed = true; this.bend = 1; window.city?.police?.crime('rob', n.x, n.z); this.play.sound('step', .5); const r = await window.city?.online?.call?.({ t: 'rob' }); if (!r?.ok) { n.robbed = false; return this.w.tip(r ? 'Doucement, une poche après l’autre' : 'Pas de connexion, réessaie', 2500); } this.play.sound(r.n || r.g ? 'chip' : 'click', .6); const G = GOODS[r.g]; this.w.tip(G ? `${G.p >= 700 ? 'Jackpot ! ' : ''}Dans ses poches : ${G.n.toLowerCase().replace('macbook', 'MacBook')}${r.n ? ` et ${r.n.toLocaleString('fr')} $` : ''}` : r.n ? r.n > 1500 ? `Jackpot ! Une liasse de billets : +${r.n.toLocaleString('fr')} $` : r.n >= 150 ? `Le gros lot ! Portefeuille bien garni : +${r.n} $` : `Tu lui fais les poches : +${r.n} $` : 'Ses poches sont vides', 3000); }

  /* ---------- friends ---------- */
  listen() {
    const n = this.net; if (!n?.on || this.hears === n) return; this.hears = n; n.on('hit', d => { if (d?.to === n.id && d.d > 0 && !n.phone()?.me.busy) this.take(min(d.g ? 100 : 30, d.d), [clamp(+d.x || 0, -1, 1), clamp(+d.z || 0, -1, 1)], !!d.g); });
    n.on('act', (d, p) => { if (!d) return; if (d.a === 'ko') { p.down = .001; } else if (d.a === 'up') { p.down = 0; p.body.rotation.x = 0; } else if (BLOWS[d.a]) p.blow = { k: d.a, u: 0 }; if (Array.isArray(d.n)) this.mirror(p, d.n); });
    window.city.fleet?.near.unshift(() => { const q = this.prey(); return q && ['Lui faire les poches', () => this.rob(q)]; });
  }
  // the passers-by a friend is fighting, as they see them
  mirror(p, L) { const now = this.t; for (const q of L.slice(0, CROWD)) { if (!Array.isArray(q) || !q.every(Number.isFinite)) continue; const [i, x, z, h, st, k] = q, o = this.w.peds.a[i % this.w.peds.n]; if (!o) continue; const id = p.id + i; let g = this.ghosts.get(id); if (!g) { if (this.ghosts.size >= CROWD) continue; const l = o.look, b = makeHero({ jacket: hex(l.top), jean: hex(l.bot), hair: hex(l.hair), skin: hex(l.skin), fem: l.fem, long: l.f & OPT.long, skirt: l.f & OPT.skirt, short: l.f & OPT.short, shorts: l.f & 16 }); this.w.scene.add(b); this.ghosts.set(id, g = { b, x, z, h, k: 0, sp: 0 }); } Object.assign(g, { tx: x, tz: z, th: h, st, blow: k >= 0 ? k : null, at: now }); if (k >= 0) g.u ??= 0; } }
  // called by online.js after a friend's body took its pose
  other(p, dt) { if (p.blow) { p.blow.u += dt / BLOWS[p.blow.k][0]; if (p.blow.u >= 1) p.blow = null; else strike(p.body, p.blow.k, p.blow.u, .7); } if (p.down) { p.down = min(1, p.down + dt * 2.2); lie(p.body, p.down * p.down); p.body.position.y += .11 * p.down; } }

  update(dt) {
    this.t += dt; this.listen(); const { me, avatar, cam } = this.w, fist = this.play.mode === 'fist' && !me.car; this.calm += dt; if (this.calm > 7 && !this.ko) this.life = min(LIFE, this.life + dt * 9); this.hurt = max(0, this.hurt - dt * 4); this.bend = max(0, (this.bend || 0) - dt * 1.3);
    const g = fist && this.up && !this.ko ? 1 : 0; this.guard += (g - this.guard) * min(1, dt * 16);
    if (this.shove) { const [x, z] = this.shove; this.w.move(x * dt, z * dt); this.shove = hypot(x, z) < .15 ? null : [x * (1 - dt * 6), z * (1 - dt * 6)]; }
    if (this.act) { const B = BLOWS[this.act.k]; this.act.u += dt / B[0]; if (this.lunge) { const s = min(this.lunge[2], dt * 4.5); this.w.move(this.lunge[0] * s, this.lunge[1] * s); this.lunge[2] -= s; if (this.lunge[2] <= .01) this.lunge = null; } if (this.aim && this.act.u < .5) me.face = atan2(this.aim.x - me.x, this.aim.z - me.z) + PI; if (!this.act.done && this.act.u * B[0] >= B[1]) { this.act.done = true; this.last = this.t; this.land(); } if (this.act.u >= 1) this.act = null; }
    if (!me.car) { if (this.act) strike(avatar, this.act.k, this.act.u, .75); else if (fist && (this.guard > .02 || this.L.some(n => n.st === 'fight'))) strike(avatar, null, 0, max(this.guard, .55)); if (this.hurt > 0) reel(avatar, this.hurt); if (this.bend > 0) { const k = sin(min(1, this.bend) * PI); avatar.hips && (avatar.hips.rotation.x += .75 * k, avatar.hips.position.y -= .28 * k); for (const s of [-1, 1]) { avatar.J[s].hp.rotation.x -= 1.25 * k; avatar.J[s].kn.rotation.x += 1.15 * k; avatar.J[s].sh.rotation.x -= .5 * k; } } }
    if (this.ko) { const was = this.ko; this.ko += dt; const k = min(1, this.ko * 2.2); avatar.rotation.y = this.fallen; lie(avatar, k * k); avatar.position.y += .11 * k; if (was < 1.1 && this.ko >= 1.1) this.black.hidden = false; if (was < 3.2 && this.ko >= 3.2) this.wake(); }
    else if (avatar.rotation.x && !me.car) avatar.rotation.x = 0;
    this.people(dt, cam); for (const [id, q] of this.ghosts) { if (this.t - q.at > 1.2) { q.b.removeFromParent(); q.b.traverse(o => o.isSkinnedMesh && o.geometry.dispose()); this.ghosts.delete(id); continue; } const e = min(1, dt * 8), ox = q.x, oz = q.z; q.x += (q.tx - q.x) * e; q.z += (q.tz - q.z) * e; q.h += near(q.th, q.h) * e; q.sp += (hypot(q.x - ox, q.z - oz) / (dt || 1) - q.sp) * e; q.b.rotation.set(0, q.h, 0); q.b.position.set(q.x, this.w.floor(q.x, q.z, me.y), q.z); q.b.pose(dt, q.st === 1 ? 0 : q.sp, 0, 0, this.t); if (q.st === 1) { q.k = min(1, q.k + dt * 2.2); lie(q.b, q.k * q.k); q.b.position.y += .11 * q.k; } else { q.k = 0; if (q.blow !== null) { q.u = (q.u || 0) + dt / BLOWS[q.blow][0]; if (q.u >= 1) { q.u = 0; q.blow = null; } else strike(q.b, q.blow, q.u, .7); } } }
    // tell friends about the people I am fighting, five times a second
    if (this.L.length && this.net?.players?.size && this.t - (this.sent ?? 0) > .2) { this.sent = this.t; const r = v => +v.toFixed(2); this.net.send('act', { n: this.L.map(n => [n.i, r(n.x), r(n.z), r(n.h), n.st === 'down' ? 1 : 0, n.act ? n.act.k : -1]) }); }
    const show = !window.city?.room && (fist || this.life < LIFE - .5); this.bar.hidden = !show; if (show) { const b = this.bar.querySelector('b'); b.style.width = `${round(this.life)}%`; this.bar.classList.toggle('low', this.life < 35); }
  }
  spill(n) { const s = pool(), x = n.x - sin(n.h) * 1.15, z = n.z - cos(n.h) * 1.15; s.position.set(x, this.w.floor(x, z, n.y) + .02, z); s.rotation.y = random() * 6; this.w.scene.add(s); return s; }
  people(dt, cam) {
    const { me } = this.w; for (const n of [...this.L]) {
      n.t += dt; n.hit = max(0, n.hit - dt * 3.4); const dx = me.x - n.x, dz = me.z - n.z, d = hypot(dx, dz) || .01, a = atan2(dx, dz), ox = n.x, oz = n.z; if (d > (n.shot ? 190 : 42)) { this.free(n); continue; } n.y = this.w.floor(n.x, n.z, n.y + .3);
      if (n.push[0] || n.push[1]) { this.step(n, n.push[0] * dt, n.push[1] * dt); const k = max(0, 1 - dt * 7); n.push = [n.push[0] * k, n.push[1] * k]; if (hypot(...n.push) < .1) n.push = [0, 0]; }
      if (n.st === 'cop') window.city?.police?.walk(n, dt, dx, dz, d, a);
      else if (n.st === 'fight') {
        n.h += near(a, n.h) * min(1, dt * 9); if (this.ko || me.car && d > 4 || d > 22) { n.st = 'flee'; n.t = 0; }
        else if (!n.act && n.hit < .3) { if (d > 1.35) { const v = d > 4 ? 3.6 : 2.0, k = min(v * dt, d - 1.2); if (!this.step(n, dx / d * k, dz / d * k)) this.step(n, dz / d * k * n.side_ || 0, -dx / d * k * (n.side_ ??= random() < .5 ? 1 : -1)); } else { if (d < .85) this.step(n, -dx / d * dt, -dz / d * dt); if ((n.cool -= dt) < 0) { n.act = { k: random() < .75 ? floor2() : 3, u: 0, wait: .30 + random() * .18, done: false }; } } }
        if (n.act) { if (n.act.wait > 0) n.act.wait -= dt; else { const B = BLOWS[n.act.k]; n.act.u += dt / B[0]; if (!n.act.done && n.act.u * B[0] >= B[1]) { n.act.done = true; if (d < 1.75) this.take(B[2] * .62, [dx / d, dz / d]); } if (n.act.u >= 1) { n.act = null; n.cool = .55 + random() * 1.0; } } }
      } else if (n.st === 'flee') { const s = n.turn ??= 0, h = a + PI + s; n.h += near(h, n.h) * min(1, dt * 8); const v = 3.7 * (n.limp ? .34 : n.held ? .55 + .45 * n.hp / n.max : 1); if (!this.step(n, sin(n.h) * v * dt, cos(n.h) * v * dt)) n.turn += (n.turn < 0 ? -1 : 1) * dt * 5; else n.turn *= 1 - dt * .5; }
      else if (n.dead) { if (n.t > 1.2) { const s = n.stain ??= this.spill(n); s.scale.setScalar(.15 + .95 * (1 - Math.exp(-(n.t - 1.2) / 5))); } if (n.t > 90 && d > 14) { this.free(n); continue; } } else if (n.st === 'down') { if (n.t > LIE) { n.st = 'up'; n.t = 0; } } else if (n.st === 'up' && n.t > 1) { n.st = n.cop ? 'cop' : 'flee'; n.hp = n.cop ? 60 : 20; n.brave = !!n.cop; n.t = 0; }
      // two people never stand in the same place
      if (n.st !== 'down') { if (d < .55) this.step(n, -dx / d * (.55 - d), -dz / d * (.55 - d)); for (const q of this.L) if (q !== n && q.st !== 'down') { const x = n.x - q.x, z = n.z - q.z, l = hypot(x, z) || .01; if (l < .7) this.step(n, x / l * (.7 - l) * .5, z / l * (.7 - l) * .5); } }
      n.sp += (hypot(n.x - ox, n.z - oz) / (dt || 1) - n.sp) * min(1, dt * 10); const b = n.b, fall = n.st === 'down' ? min(1, n.t * 2.4) : n.st === 'up' ? 1 - min(1, n.t) : 0; b.rotation.set(0, n.h, 0, 'YXZ'); b.position.set(n.x, n.y, n.z); b.pose(dt, n.st === 'down' || n.st === 'up' ? 0 : n.sp, 0, 0, this.t + n.i); if (fall) { lie(b, fall * fall); b.position.y += .11 * fall; } else { if (n.act) strike(b, n.act.k, n.act.wait > 0 ? 0 : n.act.u, .8); else if (n.st === 'fight') strike(b, null, 0, .75); else if (n.st === 'cop') window.city?.police?.pose(n); if (n.hit) reel(b, n.hit); if (n.st === 'flee' && n.limp) { const j = b.J[1]; j.kn.rotation.x *= .25; j.hp.rotation.x *= .45; b.hips && (b.hips.rotation.z += .12, b.hips.rotation.x += .16); } if (n.st === 'flee' && n.held) { const j = b.J[-1]; j.sh.rotation.set(-.55, 0, .35); j.el.rotation.set(-1.75, 0, 0); b.hips && (b.hips.rotation.x += .14); } } n.o.x = n.x; n.o.z = n.z;
      const T = n.tag; this.v.set(n.x, n.y + 2.02, n.z).project(cam); const on = n.st !== 'down' && n.st !== 'up' && this.v.z < 1 && abs(this.v.x) < 1 && abs(this.v.y) < 1 && d < 14; T.hidden = !on; if (on) { T.style.transform = `translate(${((this.v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - this.v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; T.querySelector('b').style.width = `${ceil(n.hp / n.max * 100)}%`; }
    }
  }
}
const floor2 = () => Math.floor(random() * 3);
