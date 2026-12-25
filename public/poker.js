// The poker table seen from the seat: Texas hold'em against three invented players of the house. rules.js decides and lists what happened (view.log); this plays that list back.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { makeHero } from './hero.js';
import { V3, WHY, around, card, chip, el, paint, seat, sounds, stackOf, std } from './tables.js';
const { sin, cos, PI, min, max, random, floor } = Math, RX = 1.0, RZ = .64, CZ = -.22;
const KIND = ['Carte haute', 'Paire', 'Double paire', 'Brelan', 'Suite', 'Couleur', 'Full', 'Carré', 'Quinte flush'];
// seat 0 is the player; the others go round the table clockwise
const SEATS = [{ n: 'Toi', a: 0 }, { n: 'Rosa', a: -1.72, look: { jacket: '#7a3f8f', jean: '#23272e', hair: '#17120e' } }, { n: 'Tonton', a: PI, look: { jacket: '#6b4a2c', jean: '#2f3439', hair: '#b9b4ab' } }, { n: 'Le Muet', a: 1.72, look: { jacket: '#1d1f22', jean: '#1a1b1d', hair: '#3a2415' } }];
const spot = (i, k, side = 0, y = 0) => { const a = SEATS[i].a, x = sin(a) * RX * k, z = cos(a) * RZ * k; return new V3(x + cos(a) * side, y, CZ + z - sin(a) * side); };

function furniture(S, place) {
  const { scene } = S; around(S.city, scene, place); const felt = paint(1536, 1024, (x, w, h) => {
    x.fillStyle = '#173d5e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { x.fillStyle = random() < .5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.045)'; x.fillRect(random() * w, random() * h, 3, 1.5); }
    x.strokeStyle = '#e2c88f'; x.lineWidth = 4; x.beginPath(); x.ellipse(w / 2, h / 2, w * .335, h * .30, 0, 0, 7); x.stroke(); x.lineWidth = 3; x.strokeStyle = '#e2c88f66'; for (let i = 0; i < 5; i++) { x.beginPath(); x.roundRect(w / 2 + (i - 2) * .138 / 2 / RX * w - .064 / 2 / RX * w, h / 2 - .09 / 2 / RZ * h - .045 * h, .128 / 2 / RX * w, .177 / 2 / RZ * h, 10); x.stroke(); }
  });
  const g = new THREE.CircleGeometry(1, 72), top = new THREE.Mesh(g, std({ map: felt, roughness: .95, envMapIntensity: .35 })); top.scale.set(RX, RZ, 1); top.rotation.x = -PI / 2; top.position.z = CZ; top.receiveShadow = true; scene.add(top);
  const edge = (w, y, k, m) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => new V3(sin(i / 24 * PI) * (RX + k), 0, cos(i / 24 * PI) * (RZ + k))), true), t = new THREE.Mesh(new THREE.TubeGeometry(c, 120, w, 14, true), m); t.position.set(0, y, CZ); t.castShadow = t.receiveShadow = true; scene.add(t); };
  edge(.052, .002, .045, std({ color: '#1c1210', roughness: .38 })); edge(.005, .004, -.012, std({ color: '#d2a24c', roughness: .25, metalness: 1 }));
  return SEATS.map((s, i) => {
    if (!i) return null; const h = makeHero(s.look), p = spot(i, 1.0); h.position.set(p.x + sin(s.a) * .27, -1.02, p.z + cos(s.a) * .27); h.rotation.y = s.a + PI; scene.add(h); h.act = 0; h.out = 0; h.gone = false; h.ahead = 0; h.want = 0;
    S.ticks.push((dt, t) => { h.pose(dt, 0, 0, 0, t + i * 7); h.act = max(0, h.act - dt * 1.7); h.out += ((h.gone ? 1 : 0) - h.out) * min(1, dt * 3); h.ahead += (h.want - h.ahead) * min(1, dt * 4); for (const q of [-1, 1]) { const J = h.J[q], r = q > 0 ? sin(min(1, h.act) * PI) : 0; J.sh.rotation.set(-.60 - .5 * r + .28 * h.out, 0, q * .10); J.el.rotation.set(-1.02 + .5 * r + .1 * h.out, 0, -q * (.35 - .2 * h.out)); } });
    return h;
  });
}

export async function poker(city, o) {
  const S = seat(city, o, 'Poker'), { scene, cam } = S, snd = S.snd = sounds(city.snd), money = city.money, who = furniture(S, o.place), $ = n => money.text(n); S.ui.classList.add('poker');
  S.look = (tall, t) => { cam.fov = tall ? 76 : 67; cam.position.set(sin(t * .3) * .012, tall ? 1.22 : .62, tall ? 1.22 : .80); cam.lookAt(0, tall ? .06 : .09, -.26); };
  const POT = new V3(-.05, 0, -.04), MID = new V3(0, .03, CZ), boardAt = j => new V3((j - 2) * .138, .002, CZ - .057), cardAt = (i, j) => i ? spot(i, .74, (j - .5) * .075, .002 + j * .0012) : new V3(-.075 + j * .145, .002 + j * .0012, .19), betAt = i => i ? spot(i, .47, .05) : new V3(.27, 0, .10);
  let view = { over: true }, busy = false, cards = [[], [], [], []], board = [], bets = [null, null, null, null], potPile = null, left = [0, 0, 0, 0], round = [0, 0, 0, 0], spent = 0, blind = null, raise = 0;
  const plates = SEATS.map((s, i) => i ? S.mark('', spot(i, i === 2 ? .98 : .92, 0, i === 2 ? .12 : .10), 'plate') : null), potTag = S.mark('', new V3(.0, .01, .012), 'sum'), myTag = S.mark('', new V3(.21, .01, .22), 'sum'), say = (i, t) => { const p = plates[i]; if (p) p.replaceChildren(el('b', {}, SEATS[i].n), el('i', {}, t ?? ''), el('small', {}, $(left[i]))); }, pot = n => { potTag.textContent = n ? `Pot ${$(n)}` : ''; };
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .008, 32), [std({ color: '#f4f0e6' }), std({ roughness: .4, map: paint(128, 128, (x, w) => { x.fillStyle = '#f4f0e6'; x.fillRect(0, 0, w, w); x.fillStyle = '#17181b'; x.font = '800 74px Figtree,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.translate(w / 2, w / 2); x.rotate(PI / 2); x.fillText('D', 0, 6); }) }), std({ color: '#f4f0e6' })]); puck.castShadow = true; puck.visible = false; scene.add(puck);
  const piles = SEATS.map((_, i) => { const g = new THREE.Group(); [[25, 9], [100, 7], [5, 6]].forEach(([v, n], k) => { for (let j = 0; j < n; j++) { const c = chip(v); c.position.set(k * .068, (j + .5) * .0052, (random() - .5) * .003); g.add(c); } }); g.position.copy(i ? spot(i, .80, -.24) : new V3(-.36, 0, .24)); if (i) g.rotation.y = SEATS[i].a; scene.add(g); return g; });
  const setBet = (i, n) => { bets[i]?.removeFromParent(); bets[i] = null; if (!n) return; const s = bets[i] = stackOf(n); s.position.copy(i ? spot(i, .78) : new V3(.2, .02, .62)); scene.add(s); snd.chip(); return S.go(s, betAt(i), .34, { up: .05 }); };
  const collect = async n => { const l = bets.filter(Boolean); bets = [null, null, null, null]; if (l.length) { snd.chip(); await Promise.all(l.map(s => S.go(s, POT, .32, { up: .03 }).then(() => s.removeFromParent()))); } potPile?.removeFromParent(); potPile = stackOf(n); potPile.position.copy(POT); scene.add(potPile); round = [0, 0, 0, 0]; pot(n); };
  const place = (c, to, { from = MID, y = 0, z = 0, d = .36 } = {}) => { const m = card(c); m.position.copy(from); m.rotation.set(0, y, PI); scene.add(m); snd.card(); m.arrive = S.go(m, to, d, { y, z }); return m; };
  const fold = async i => { if (who[i]) who[i].gone = true; await Promise.all(cards[i].splice(0).map(m => S.go(m, new V3(-.30, .01, CZ - .20), .4, { z: PI, up: .04 }).then(() => m.removeFromParent()))); };
  const clear = async () => { S.say(''); myTag.textContent = ''; const all = [...cards.flat(), ...board]; cards = [[], [], [], []]; board = []; for (const s of [...bets, potPile]) s?.removeFromParent(); bets = [null, null, null, null]; potPile = null; pot(0); for (const h of who) if (h) { h.gone = false; h.want = 0; } snd.card(); await Promise.all(all.map(m => S.go(m, MID, .35, { z: PI, up: .05 }).then(() => m.removeFromParent()))); };
  const faceUp = async (i, c) => { snd.card(); await Promise.all(cards[i].map((m, j) => { m.know(c[j]); return S.go(m, i === 0 ? m.position : cardAt(i, j).add(new V3((j - .5) * (i === 2 ? .06 : 0), 0, (j - .5) * (i === 2 ? 0 : .06) * (i === 1 ? 1 : -1))), .4, { y: 0, z: 0, up: .08 }); })); };
  const words = e => ({ blind: 'Blinde', check: 'Parole', call: `Suit ${$(e.bet)}`, raise: `${round.some(Boolean) ? 'Relance à' : 'Mise'} ${$(e.bet)}`, fold: 'Se couche', all: `Tapis ${$(e.bet)}` })[e.k];

  // play back what the rules say happened, one gesture at a time
  async function show(v, fresh, quick) {
    if (fresh || quick) { puck.visible = true; puck.position.copy(v.btn ? spot(v.btn, .60, .20, .004) : new V3(-.21, .004, .13)); }
    if (quick) { round = v.s.map(p => p.bet); left = v.s.map(p => p.n); v.s.forEach((p, i) => { if (!p.out) cards[i] = [0, 1].map(j => { const m = place(p.c?.[j] ?? -1, cardAt(i, j), { y: SEATS[i].a, z: p.c ? 0 : PI, d: .2 }); return m; }); else if (who[i]) who[i].gone = true; setBet(i, p.bet); say(i, p.out ? 'Couché' : ''); }); board = v.board.map((c, j) => place(c, boardAt(j), { d: .2 })); const mid = v.pot - v.s.reduce((t, p) => t + p.bet, 0); if (mid) { potPile = stackOf(mid); potPile.position.copy(POT); scene.add(potPile); } pot(v.pot); await S.wait(.3); }
    let dealt = !fresh; const deal = async () => { dealt = true; for (const j of [0, 1]) for (let k = 1; k < 5; k++) { const i = (v.btn + k) % 4; cards[i].push(place(i ? -1 : v.s[0].c[j], cardAt(i, j), { y: i ? SEATS[i].a : (j - .5) * -.10, z: i ? PI : 0, d: .3 })); await S.wait(.11); } await S.wait(.35); };
    for (const e of v.log) {
      if (S.closed) return; if (e.k !== 'blind' && !dealt) await deal();
      if (e.k === 'board') { await S.wait(.25); await collect(e.pot); for (let i = 1; i < 4; i++) if (cards[i].length) say(i, left[i] ? '' : 'Tapis'); while (board.length < e.n) { const j = board.length; board.push(place(v.board[j], boardAt(j), { d: .4 })); await S.wait(.2); } await S.wait(.35); continue; }
      if (e.i && e.k !== 'blind') { if (who[e.i]) who[e.i].want = 1; await S.wait(.45 + random() * .55); } const more = e.bet - round[e.i]; if (more > 0) { left[e.i] -= more; if (who[e.i]) who[e.i].act = 1; if (!e.i) { spent += more; money.hold(before - spent); } }
      say(e.i, words(e)); round[e.i] = e.bet; pot(e.pot); if (e.k === 'fold') await fold(e.i); else if (more > 0) await setBet(e.i, e.bet); else if (e.i) snd.tick(); if (who[e.i]) who[e.i].want = 0; await S.wait(e.k === 'blind' ? .05 : .2);
    }
    if (!dealt) await deal(); if (!v.over) { round = v.s.map(p => p.bet); left = v.s.map(p => p.n); return; }
    await S.wait(.3); await collect(v.pot); if (v.shown) for (let i = 1; i < 4; i++) if (v.s[i].c) { await faceUp(i, v.s[i].c); say(i, KIND[v.s[i].kind]); await S.wait(.25); } if (v.shown && v.s[0].kind !== null) myTag.textContent = KIND[v.s[0].kind]; await S.wait(.4);
    const mine = v.s[0].win, net = mine - v.put, best = v.s.reduce((b, p, i) => p.win > v.s[b].win ? i : b, 0), split = v.s.filter(p => p.win).length > 1; potPile?.removeFromParent(); potPile = null; pot(0); v.s.forEach((p, i) => { left[i] += p.win; if (!p.win) return; const s = stackOf(p.win); s.position.copy(POT); scene.add(s); bets[i] = s; S.go(s, betAt(i), .5, { up: .05 }); if (i) say(i, v.shown ? `${KIND[p.kind]}, gagne` : 'Gagne'); }); snd.chip();
    S.say(net > 0 ? `${v.shown ? KIND[v.s[0].kind] + ', ' : ''}+${$(net)}` : mine ? 'Partage du pot' : v.s[0].out ? 'Tu te couches' : `${SEATS[best].n} gagne${v.shown ? `, ${KIND[v.s[best].kind].toLowerCase()}` : ''}${split ? ' (pot partagé)' : ''}`, net > 0 ? 'won' : ''); if (net > 0) snd.win(); money.free(); await S.wait(.5);
  }
  let before = 0; async function act(a) {
    if (busy || S.closed) return; busy = true; S.quit.disabled = true; for (const b of S.bar.querySelectorAll('button')) b.disabled = true; const fresh = a.do === 'deal'; if (fresh) { await clear(); left = [min(money.balance, a.bet * 100), ...[1, 2, 3].map(() => a.bet * 100)]; round = [0, 0, 0, 0]; for (let i = 1; i < 4; i++) say(i); } before = money.balance; spent = 0; money.hold(before); const r = await money.play('poker', a);
    if (S.closed) return; if (!r.ok) { money.free(); S.say(WHY[r.why] ?? 'Ça n’a pas marché, réessaie.'); } else { view = r.v; await show(r.v, fresh); } busy = false; if (S.closed) return; S.quit.disabled = false; if (!view.over) money.free(); buttons();
  }
  const least = max(20, o.min ?? 20), LEVELS = [1, 5, 25].map(k => least * k); blind = LEVELS[0];
  function buttons() {
    if (view.over) { const go = el('button', { className: 'hot', onclick: () => act({ do: 'deal', bet: blind }) }, 'Distribuer'); go.disabled = money.balance < blind * 2; if (go.disabled) S.say(WHY.money); return S.bar.replaceChildren(el('span', { className: 'bet' }, 'Grosse blinde'), ...LEVELS.map(n => el('button', { className: n === blind ? 'pick' : '', ariaPressed: n === blind, onclick() { blind = n; S.say(''); buttons(); } }, $(n))), go); }
    const { need, least: lo, most, pot: P, bb } = view, can = most > need + view.s[0].bet; raise = lo; const label = el('span'), up = el('button', { className: 'up', onclick: () => act({ do: 'raise', to: raise }) }, label), set = n => { raise = max(lo, min(most, n)); label.textContent = raise === most ? `Tapis ${$(most)}` : `${need || view.s[0].bet ? 'Relancer à' : 'Miser'} ${$(raise)}`; }, step = q => el('button', { className: 'step', ariaLabel: q > 0 ? 'Miser plus' : 'Miser moins', onclick() { snd.tick(); set(raise + q * max(bb, floor(raise * .35 / bb) * bb)); } }, q > 0 ? '+' : '−');
    set(lo); S.bar.replaceChildren(el('button', { onclick: () => act({ do: 'fold' }) }, 'Se coucher'), el('button', { className: 'hot', onclick: () => act({ do: 'call' }) }, need ? `Suivre ${$(need)}` : 'Parole'), ...(can ? [step(-1), up, step(1), el('button', { className: 'wide', onclick() { set(min(most, (view.s[0].bet + need) + P + need)); } }, 'Pot')] : []));
  }
  for (let i = 1; i < 4; i++) { left[i] = blind * 100; say(i); }
  const r = await money.play('poker', { do: 'look' }); if (S.closed) return; if (r.ok && !r.v.over) { view = r.v; busy = true; S.quit.disabled = true; show(r.v, false, true).then(() => { busy = false; S.quit.disabled = false; if (!S.closed) buttons(); }); } else buttons();
  Object.defineProperty(S, 'view', { get: () => view }); Object.defineProperty(S, 'busy', { get: () => busy }); return S.done;
}
