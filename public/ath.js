// What the screen shows, and when. One place for each thing, and only what is useful now: the objective (top left), the map with life and energy (top right),
import { bag } from './inside.js';
// the button for what is in reach (bottom middle, garage.js), the thumbs (bottom corners). Also: keys, mouse, gamepad, help with aiming, first lessons.
// The look is in ath.css, loaded last.
import { bed, homes } from './vie.js';
const { sin, cos, PI, hypot, min, max, abs, round, atan2 } = Math, $ = id => document.getElementById(id), C = document.body.classList;
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, metres = d => `${d < 20 ? round(d) : round(d / 10) * 10} m`;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private browsing */ } } };
const svg = d => `<svg viewBox="0 0 24 24">${d}</svg>`;

// every command, for the page in the phone
export const KEYS = [
  ['Au doigt', [['Marcher', 'Pouce gauche, n’importe où en bas'], ['Courir', 'Pousse le rond plus loin que son bord'], ['Regarder', 'Pouce droit, n’importe où'], ['Sortir ou ranger une arme', 'Touche le bouton à côté de « Sauter »'], ['Choisir une arme', 'Reste appuyé sur ce même bouton'], ['Recharger', 'Touche le nombre de balles'], ['Pilote auto, Uber, abandonner', 'Touche l’objectif, en haut à gauche'], ['Ouvrir ton sac', 'Touche le sac, à côté de la carte'], ['Prendre un véhicule, aller quelque part', 'Touche le bouton sous le sac : véhicules à pied, GPS au volant'], ['Relancer le pilote auto', 'Touche « Pilote auto », en bas au milieu']]],
  ['Clavier et souris', [['ZQSD ou flèches', 'Marcher, conduire'], ['Majuscule', 'Courir'], ['Espace', 'Sauter, frein à main'], ['E ou Entrée', 'L’action proposée : entrer, parler, monter, descendre'], ['T', 'La deuxième action, quand il y en a deux'], ['Clic gauche', 'Tirer, frapper'], ['Clic droit ou V', 'Viser'], ['R', 'Recharger'], ['Tab', 'Choisir une arme, puis 1 à 9'], ['G, H, A', 'Arme, poings, parer'], ['I', 'Ton sac'], ['B', 'Tes véhicules, ou le GPS au volant'], ['P, M', 'Téléphone, carte'], ['C', 'Caméra'], ['F, X', 'Pilote auto, trois fois plus vite'], ['Échap', 'Libérer la souris']]],
  ['Manette', [['Stick gauche', 'Marcher, tourner. Appuyer pour courir'], ['Stick droit', 'Regarder'], ['A', 'Sauter, frein à main'], ['X', 'L’action proposée'], ['Y', 'La deuxième action, ou descendre de voiture'], ['B', 'Recharger, retour'], ['Gâchettes', 'Viser et tirer, frein et gaz'], ['LB, RB', 'Choisir une arme, sortir ou ranger'], ['Start, Select', 'Téléphone, carte'], ['Croix', 'Se déplacer dans les menus']]],
];

export function start(city) {
  const { me, play, set, view, hooks, route, stick, pedal, keys, tip, snd } = city, touch = matchMedia('(pointer:coarse)').matches, V = () => city.vie?.state, wanted = () => city.police?.level ?? 0;
  Object.defineProperty(city, 'danger', { get: () => wanted() > 0 || play.mode === 'gun' || play.mode === 'fist' });
  const busy = () => !!document.querySelector('dialog[open]'), typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target?.tagName ?? ''), driving = () => !!me.car && !me.ride;

  /* ---------- the pieces ---------- */
  const goal = el('button', { id: 'but', hidden: true }, el('i'), el('b'), el('span')), bars = el('button', { id: 'jauges' }), exit = el('button', { id: 'sortie', hidden: true }), away = el('p', { id: 'reste', hidden: true }, el('b'), el('span')), fists = el('button', { id: 'poing' }), ammo = el('button', { id: 'balles', ariaLabel: 'Recharger' }), arc = el('i', { id: 'coup' });
  bars.innerHTML = `<span>${svg('<path d="M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z"/>')}<u><b></b></u></span><span>${svg('<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>')}<u><b></b></u></span>`;
  // the bag, beside the map, one touch away wherever you are; the autopilot, offered again when you have taken over
  const sack = el('button', { id: 'sacoche', ariaLabel: 'Ton sac' }), again = el('button', { id: 'reprendre', hidden: true }); sack.innerHTML = `${svg('<path d="M8.500 8V6.500a3.500 3.500 0 0 1 7 0V8h-1.800V6.500a1.700 1.700 0 0 0-3.400 0V8zM5.500 8h13A1.500 1.500 0 0 1 20 9.500V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9.500A1.500 1.500 0 0 1 5.500 8zM8 13.500v2h3.200V17h1.600v-1.500H16v-2z"/>')}<b></b>`;
  sack.onclick = () => { snd.play('tap'); city.trade ? city.trade.mine() : city.tip('Une seconde', 1200); }; again.onclick = () => { snd.play('tap'); if (route.path && !route.auto) city.toggleAuto(); };
  // at the wheel it leaves the middle of the road: above the brake, on the thumb's side. Measured again only when the screen or the settings change
  let laid = ''; const aside = () => {
    const out = !!me.car, home = out ? document.body : $('agir'); if (home && again.parentNode !== home) home.prepend(again); C.toggle('acote', out && !again.hidden); if (!out || again.hidden) return;
    const k = [innerWidth, innerHeight, set.taille, C.contains('gaucher'), C.contains('btnsteer'), $('mini').offsetHeight].join(); if (k === laid) return; laid = k; const w = again.offsetWidth, h = again.offsetHeight, q = $('brake').getBoundingClientRect(), left = C.contains('gaucher'), s = again.style;
    let x = innerWidth - w - 26, y = innerHeight - h - 84; if (q.width) { let r = left ? q.left + w : q.right, gap = 12; for (const e of ['jauges', 'cash']) { const c = $(e).getBoundingClientRect(), free = q.top - h - c.bottom; if (r < c.left - 8 || free > 20) continue; if (free < 4) { r = c.left - 8; gap = 20; } else gap = min(gap, free / 2); } x = r - w; y = q.top - h - gap; }      // big buttons on a small screen: beside the money, not on it
    s.left = `${round(x)}px`; s.top = `${round(y)}px`; document.documentElement.style.setProperty('--cote', y + h > innerHeight - 156 ? `${round(2 * min(abs(innerWidth / 2 - x), abs(x + w - innerWidth / 2)) - 16)}px` : '480px');
  };
  document.body.append(goal, bars, exit, arc, sack, away); $('tools').append(fists, ammo); document.body.append($('tel'), $('where'));
  const [life, energy] = bars.querySelectorAll('b'), text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  if (city.tel) { city.tel.w.hour = () => set.heure ? $('heure').textContent : ''; }

  /* ---------- settings ---------- */
  let taps = +store.get('gestes') || 0; const names = () => C.toggle('sansnom', set.noms === 0 || set.noms === 1 && taps > 14);
  const apply = () => { const s = document.documentElement.style; s.setProperty('--t', set.taille); s.setProperty('--op', set.voile); C.toggle('gaucher', !!set.gaucher); C.toggle('boutoncourir', !!set.courir); if (set.courir === false && !stick.on) me.run = false; $('run').setAttribute('aria-pressed', !!me.run); names(); };
  addEventListener('reglages', apply); apply(); for (const b of [$('jump'), fists, ammo, $('sight')]) b?.addEventListener('pointerdown', () => { if (taps < 20) { store.set('gestes', ++taps); names(); } });

  /* ---------- one button for every weapon: touch to take it out or put it away, hold to choose ---------- */
  let last = store.get('poing') === 'gun' ? 'gun' : 'fist', held = 0; const draw = () => play.set(play.mode ? null : last), wheel = on => play.menu.toggle(on);
  const holds = (b, tap) => { b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); held = setTimeout(() => { held = 0; snd.play('tap'); navigator.vibrate?.(12); wheel(true); }, 340); }; b.onpointerup = () => { if (held) { clearTimeout(held); held = 0; tap(); } }; b.onpointercancel = () => { clearTimeout(held); held = 0; }; b.oncontextmenu = e => e.preventDefault(); };
  holds(fists, () => { draw(); if (!store.get('roue')) { store.set('roue', 1); tip('Reste appuyé sur ce bouton pour choisir une autre arme.', 4500); } }); holds(ammo, () => play.refill());

  /* ---------- the objective: one line; touching it opens what one can do about it ---------- */
  const MIN = 1.5; let closing = 0, offered = null; const unfold = (on, ms = 7000) => { C.toggle('ouvert', on); goal.setAttribute('aria-expanded', on); clearTimeout(closing); if (on) closing = setTimeout(() => unfold(false), ms); };
  for (const k of ['auto', 'uber', 'stop']) $(k).addEventListener('click', () => unfold(false)); $('job')?.addEventListener('click', () => unfold(false));
  const turn = () => { const m = /^(Demi-tour|À droite|À gauche) dans ([\d ]+ m)(?:, (.*))?$/.exec($('turn').textContent); return m ? { t: `${{ 'Demi-tour': '↩', 'À droite': '↱', 'À gauche': '↰' }[m[1]]} ${m[3] ?? m[1]}`, far: m[2] } : { t: `↑ ${route.to?.n ?? 'Tout droit'}`, far: /([\d ]+ m)$/.exec($('turn').textContent)?.[1] ?? '' }; };
  // the first days in town, one thing at a time; later, only what cannot wait
  const lead = k => () => city.trade?.lead(k), page = s => () => city.tel.toggle(s);
  function step() {
    const v = V(); if (!v || !v.du || !set.etapes || !city.online?.me) return null; const debts = Object.keys(v.du).length, e = city.energy?.now ?? 100, who = city.online.who?.() ?? city.online.me.who, first = !store.get('etapes');
    if (debts) return { t: `Paie tes factures (${debts})`, go: page('vie') }; if (e < 15) return { t: 'Mange un peu, ou va dormir', go: page('vie') }; if (!first) return null;
    if (!v.sim) return { t: 'Achète une carte SIM', go: () => city.lignes?.lead() }; if (!v.compte) return { t: 'Ouvre un compte en banque', go: page('papiers') }; if (city.pistes && !city.pistes.open('papiers')) return { t: 'Va voir Théo, au Tequila', go: city.pistes.home }; if (v.tfn === null) return { t: 'Demande ton TFN', go: page('papiers') };
    if (!bed(v) && !homes(v, who).length) return { t: 'Trouve un lit pour la nuit', go: page('vie') }; if (!Object.keys(v.papiers ?? {}).length) return { t: 'Passe un papier pour travailler', go: page('papiers') };
    if (city.pistes && city.pistes.left().length > 8) return { t: 'Parle à Bruno, au Tequila', go: city.pistes.home }; if (!store.get('paie')) return { t: 'Fais ton premier boulot', go: page('boulots') }; store.set('etapes', 1); tip('Tu sais te débrouiller. La ville est à toi.', 6000); return null;
  }
  let act = null, stepAt = 0, now_ = null; goal.onclick = () => { snd.play('tap'); if (act) return act(); unfold(!C.contains('ouvert')); };
  function objective() {
    const job = $('job'), trip = city.vie?.trip, J = city.jobs, going = !!route.path && !route.roam; let q = null; act = null;
    if (city.race?.now || view.sky || C.contains('cine') || me.fare) q = null;
    else if (job && !job.hidden) { const g = J?.goal, s = job.children[1].textContent || job.children[0].textContent; q = { t: s, far: job.children[2].textContent || (g ? metres(hypot(g.x - me.x, g.z - me.z)) : '') , hot: job.classList.contains('late') }; }
    else if (trip) { const s = max(0, Math.ceil((trip.end - performance.now()) / 1e3)); q = { t: `Repas pour ${trip.p.n}`, far: s ? `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}` : 'En retard', hot: s < 15 }; }
    else if (city.filons?.hud() && !wanted()) { q = city.filons.hud(); if (!going) act = () => city.tel?.toggle('filons'); } else if (going) q = turn(); else if (wanted()) { q = { t: 'Sème la police', far: '' }; act = () => tip('Sors de leur vue et attends que les étoiles tombent. Ou laisse-toi approcher pour te rendre.', 6000); }
    else { if (performance.now() - stepAt > 1500) { stepAt = performance.now(); now_ = step(); } if (now_) { q = { t: now_.t, far: '›', soft: 1 }; act = now_.go; } }
    goal.hidden = !q; if (!q) { if (C.contains('ouvert')) unfold(false); return; } text(goal.children[1], q.t); text(goal.children[2], q.far); goal.classList.toggle('late', !!q.hot); goal.classList.toggle('conseil', !!q.soft);
    if (going && route.to !== offered) { offered = route.to; if (!C.contains('working') && !wanted() && !route.auto && !$('uber').hidden) unfold(true, 5000); } if (!going) offered = null; if (act && C.contains('ouvert')) unfold(false);
  }

  // the film view hides the objective: how far it still is, and its name, stay under the street
  function remains() {
    const J = city.jobs?.goal, P = city.vie?.trip?.p, to = J && !$('job')?.hidden ? J : P?.x != null ? P : null, going = !!route.path && !route.roam, on = C.contains('cine') && !city.room && !view.sky && !city.race?.now && (going || !!to); away.hidden = !on; if (!on) return;
    text(away.children[0], metres(going ? max(0, route.len - route.at) : hypot(to.x - me.x, to.z - me.z))); text(away.children[1], (going ? route.to?.n : to.n) ?? ''); away.style.top = `${round($('where').getBoundingClientRect().bottom + 8)}px`;
  }

  /* ---------- the way out of the film view, the view from above and the automatic trip ---------- */
  exit.onclick = () => { snd.play('tap'); if (view.sky) return city.setSky(false); if (route.auto) { city.toggleAuto(); if (me.cam === 'cine') city.setCam('dos'); return; } city.setCam('dos'); };
  /* ---------- money: when it moves, when one asks, in a shop ---------- */
  let had = null, until = 0; const money = () => { until = performance.now() + 5000; }; bars.onclick = () => { snd.play('tap'); money(); };

  /* ---------- getting in and out of a car, after everything else ---------- */
  const offer = () => { if (me.ride || city.race?.now || me.fare) return null; if (me.car) return abs(city.drive.v) < MIN && !route.auto ? ['Descendre', () => $('drive').click(), 'auto'] : null; const k = me.jy > 0 ? null : city.nearCar(3.4); return k ? ['Monter', () => city.enterCar(k), 'auto'] : null; }; let joined = false;

  /* ---------- where a blow comes from ---------- */
  const F = play.fight, take = F.take.bind(F); F.take = (d, dir, bullet) => { const was = F.life; take(d, dir, bullet); if (F.life < was && dir) { const x = -dir[0], z = -dir[1], a = atan2(x * cos(me.yaw) - z * sin(me.yaw), -x * sin(me.yaw) - z * cos(me.yaw)); arc.style.rotate = `${a}rad`; arc.classList.remove('on'); void arc.offsetWidth; arc.classList.add('on'); } };

  /* ---------- a little help to aim with a thumb or a stick: the view slides towards somebody already in the fight, never towards a player or a passer-by ---------- */
  const P = play.trace.position.clone(); let pad = null; function help(dt) {
    if (!set.visee || play.mode !== 'gun' || me.car || view.sky || !(touch || pad) || !(city.drag?.on || play.hold !== false || pad?.look)) return; const cone = set.visee === 2 ? .20 : .11, cam = city.cam; let b = null, m = cone;
    for (const n of F.L) { if (n.dead || n.st === 'down' || n.st === 'flee') continue; const d = hypot(n.x - me.x, n.z - me.z); if (d > 45 || d < 1) continue; P.set(n.x, n.y + 1.15, n.z).project(cam); if (P.z > 1) continue; const q = hypot(P.x * cam.aspect, P.y); if (q < m && play.w.clear(me.x, me.z, n.x, n.z)) { m = q; b = [P.x, P.y]; } }
    if (!b) return; const f = cam.fov * PI / 360, k = min(1, dt * (set.visee === 2 ? 7 : 3.5)); me.yaw -= b[0] * Math.tan(f) * cam.aspect * k; me.pitch += b[1] * Math.tan(f) * k;
  }

  /* ---------- first lessons: one command at a time, over as soon as it is done ---------- */
  const card = el('div', { id: 'lecon', hidden: true }, el('p'), el('button', { onclick: () => end() }, 'Passer')); document.body.append(card); let les = -1, from = null, t0 = 0;
  const LESSONS = [[touch ? 'Pose ton pouce à gauche et glisse pour marcher' : 'ZQSD ou les flèches pour marcher', () => hypot(me.x - from.x, me.z - from.z) > 3], [touch ? 'Glisse ton pouce à droite pour regarder autour' : 'Clique dans la ville, puis bouge la souris pour regarder', () => abs(me.yaw - from.yaw) > .7], [touch ? 'Pousse le rond plus loin que son bord pour courir' : 'Garde Majuscule pour courir', () => me.sp > 5 || city.energy?.low], ['Ton téléphone est en haut à gauche : carte, boulots, papiers', () => city.tel.open], ['Sous la carte : ta vie, puis ton énergie. Manger et dormir la font remonter', () => performance.now() - t0 > 5500], [touch ? 'Le bouton rouge apparaît quand il y a quelque chose à faire' : 'E pour faire ce que propose le bouton rouge', () => performance.now() - t0 > 5500]];
  function lesson(again) { if (again) store.set('lecon', ''); les = 0; next(); } function next() { if (les >= LESSONS.length) return end(); from = { x: me.x, z: me.z, yaw: me.yaw }; t0 = performance.now(); card.children[0].textContent = LESSONS[les][0]; } function end() { les = -1; card.hidden = true; store.set('lecon', 1); }
  function learn() { if (les < 0) { if (!store.get('lecon') && !window.__still && city.online?.me && !busy() && !city.room) lesson(); return; } const show = !busy() && !city.room && !me.car && !city.danger && !view.sky; card.hidden = !show || city.tel.open; if (show && performance.now() - t0 > 700 && LESSONS[les][1]()) { snd.play('good', .35); les++; next(); } }

  /* ---------- keys ---------- */
  const press = id => { const b = $(id); if (b && !b.hidden) { b.click(); return true; } };
  addEventListener('keydown', e => {
    if (e.repeat || e.defaultPrevented || typing(e) || busy() || city.room) return; const k = e.code;
    if (k === 'KeyE' || k === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (city.tel.open) return; if (!press('ctx') && me.car) $('drive').click(); }
    else if (k === 'KeyT') press('ctx2'); else if (k === 'KeyI') { free(); sack.click(); } else if (k === 'KeyM') { free(); city.tel.toggle('carte'); } else if (k === 'KeyP') free(); else if (k === 'F1') { e.preventDefault(); free(); if (city.tel.screen !== 'touches' || !city.tel.open) { if (city.tel.open) city.tel.show('touches'); else city.tel.toggle('touches'); } }
    else if (k === 'Tab' && !city.tel.open && !me.car) { e.preventDefault(); wheel(); if (play.menu.open) free(); }
  });

  /* ---------- mouse: the first click catches it, Escape lets it go ---------- */
  const canvas = $('view'), locked = () => document.pointerLockElement === canvas, free = () => { if (locked()) document.exitPointerLock(); };
  function mouse(e) { if (e.pointerType !== 'mouse' || !set.souris || view.sky || city.room) return false; if (locked()) { if (e.button === 0 && !me.car) { if (play.mode) play.down(); } return true; } return false; }
  canvas.addEventListener('click', e => { if (touch || !set.souris || locked() || view.sky || city.room || busy() || city.drag.moved > 8 || !canvas.requestPointerLock) return; try { canvas.requestPointerLock()?.catch?.(() => 0); } catch { /* the old way still works: hold and slide */ } });
  addEventListener('pointerup', e => { if (locked() && e.button === 0) play.up(); }); document.addEventListener('mousemove', e => { if (!locked()) return; const x = max(-120, min(120, e.movementX)), y = max(-120, min(120, e.movementY)), k = set.sens * (play.aiming ? .5 : 1); if (me.car) city.chase.look -= x * .0022 * set.sens; else { me.yaw -= x * .0024 * k; me.pitch = max(-1.2, min(1.35, me.pitch - y * .0020 * k)); } });

  /* ---------- gamepad ---------- */
  const was = {}, dead = v => abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84; let used = false;
  const within = () => { const d = [...document.querySelectorAll('dialog[open]')].at(-1) ?? (city.tel?.open ? $('phone') : $('arms') && !$('arms').hidden ? $('arms') : null); return d && [d, [...d.querySelectorAll('button:not(:disabled),input,select,a[href]')].filter(b => b.offsetParent !== null || b.getClientRects().length)]; };
  function gamepad(dt) {
    const g = navigator.getGamepads && [...navigator.getGamepads()].find(q => q?.connected && q.buttons.length > 9); if (!g) { if (used) { used = false; pad = null; stick.x = stick.y = 0; pedal.gas = pedal.brake = pedal.hand = 0; } return; } const B = g.buttons.map(b => b.pressed || b.value > .4), hit = i => B[i] && !was[i], up = i => !B[i] && was[i], x = dead(g.axes[0] ?? 0), y = dead(g.axes[1] ?? 0), rx = dead(g.axes[2] ?? 0), ry = dead(g.axes[3] ?? 0);
    if (!used && (x || y || rx || ry || B.some(Boolean))) used = true; if (used) { pad = { look: !!(rx || ry) }; const menu = within();
      if (menu) { const [box, L] = menu, i = L.indexOf(document.activeElement), go = d => { const b = L[(i + d + L.length) % L.length] ?? L[0]; b?.focus({ focusVisible: true }); b?.scrollIntoView({ block: 'nearest' }); }; if (hit(13) || hit(15)) go(1); if (hit(12) || hit(14)) go(i < 0 ? 0 : -1); if (hit(0) && i >= 0) L[i].click(); if (hit(1)) { if (box.tagName === 'DIALOG') { if (box.id !== 'persos') box.close(); } else if (box.id === 'arms') wheel(false); else if (city.tel.screen) city.tel.back.click(); else city.tel.toggle(); } if (hit(9) && box.id === 'phone') city.tel.toggle(city.tel.screen); stick.x = stick.y = 0; pedal.gas = pedal.brake = 0; }
      else if (city.room) { stick.x = x; stick.y = y; me.yaw -= rx * dt * 2.6 * set.sens; me.pitch = max(-1.1, min(.9, me.pitch - ry * dt * 1.7)); if (hit(0) || hit(2)) [...document.querySelectorAll('#inact,#roomui .act')].find(b => b.getClientRects().length)?.click(); if (hit(1)) [...document.querySelectorAll('#inout,#roomui .out')].find(b => b.getClientRects().length)?.click(); }
      else { stick.x = x; stick.y = me.car ? 0 : y; const aimed = play.aiming ? .5 : 1; if (me.car) { city.chase.look -= rx * dt * 2.4; if (rx) city.chase.idle = 0; pedal.gas = g.buttons[7].value > .1 ? g.buttons[7].value : 0; pedal.brake = g.buttons[6].value > .1 ? g.buttons[6].value : 0; pedal.hand = B[0] ? 1 : 0; } else { me.yaw -= rx * abs(rx) * dt * 3.4 * set.sens * aimed; me.pitch = max(-1.2, min(1.35, me.pitch - ry * abs(ry) * dt * 2.2 * set.sens * aimed)); if (hit(10)) me.run = !me.run; if (!x && !y) me.run = false; if (hit(0)) play.ring ? play.down() : city.jump(); if (hit(7) && play.mode) play.down(); if (up(7)) play.up(); if (play.mode === 'gun' && B[6] !== !!play.aiming && (hit(6) || up(6))) play.sight(B[6]); if (play.mode === 'fist') F.up = B[6]; if (hit(1) && play.mode === 'gun') play.refill(); if (hit(5)) draw(); if (hit(4)) wheel(true); }
        if (hit(2)) press('ctx'); if (hit(3) && !press('ctx2') && me.car) $('drive').click(); if (hit(9)) city.tel.toggle(); if (hit(8)) city.tel.toggle('carte'); if (hit(11)) $('cam').click(); }
    } B.forEach((b, i) => was[i] = b);
  }

  /* ---------- every frame, and a few times a second ---------- */
  let n = 0, mode, bal = null; hooks.push(dt => {
    gamepad(dt); help(dt); if (locked() && (busy() || city.room || view.sky || city.tel?.open)) free(); if (!joined && city.fleet) { joined = true; city.fleet.near.push(offer); }
    if (play.mode !== mode) { mode = play.mode; if (mode === 'gun' || mode === 'fist') store.set('poing', last = mode); C.toggle('mains', !!mode); fists.dataset.k = mode ?? last; text(fists, mode ? 'Ranger' : last === 'gun' ? 'Arme' : 'Poings'); }
    if (n++ % 6) return; const lv = wanted(), film = C.contains('cine'), out = !city.room && (film || view.sky || route.auto);
    { const k = (city.trade?.count() ?? 0) + bag.a.length; text(sack.lastChild, k ? String(min(99, k)) : ''); again.hidden = !(route.cut && route.path && !route.auto) || !!city.race?.now || !!me.fare; if (!again.hidden) text(again, me.car ? 'Pilote auto' : 'Marche auto'); aside(); }
    C.toggle('danger', !!city.danger); C.toggle('cherche', lv > 0); C.toggle('ciel', !!view.sky); exit.hidden = !out; if (out) text(exit, view.sky ? 'Revenir dans la rue' : route.auto ? 'Reprendre la main' : 'Quitter le cinéma');
    const L = max(0, round(F.life)), E = round(city.energy?.now ?? 100), k = `${L}|${E}`; if (bars.dataset.k !== k) { bars.dataset.k = k; life.style.width = `${L}%`; energy.style.width = `${E}%`; life.parentNode.classList.toggle('bas', L < 35); energy.parentNode.classList.toggle('bas', E < 15); bars.setAttribute('aria-label', `Vie : ${L} sur 100. Énergie : ${E} sur 100. Toucher pour voir ton argent`); }
    if (mode === 'gun') text(ammo, $('score').textContent.replace(' / ', '\n')); const m = city.money, b = m ? `${m.balance}|${m.bank}` : null; if (b !== bal) { if (bal !== null && had) money(); bal = b; if (city.online?.me) had = 1; } C.toggle('argent', performance.now() < until || !!$('counter')?.open);
    const v = V(), alert = !!(city.lignes?.unread() || v && Object.keys(v.du).length || city.reseau?.state?.cmd?.length || city.reseau?.state?.four?.raid || city.online?.phone?.()?.asked && !city.online.phone().gang); $('tel').classList.toggle('neuf', alert);
    objective(); remains(); learn(); const e = $('tip'), o = $('tip2'); if (!o.classList.contains('off')) { const r = e.classList.contains('off') ? null : e.getBoundingClientRect(); o.style.top = r ? `${round(r.bottom + 6)}px` : ''; }
  });
  // a first pay, whatever the job: the server answered to the end of a shift, a ride or a delivery
  const watch = () => { const o = city.online; if (!o?.call || o.watched) return; o.watched = true; const call = o.call; o.call = async m => { const r = await call.call(o, m); if (r?.ok && r.n > 0 && (m.t === 'vie' && m.do === 'fini' || m.t === 'job' && m.do === 'end')) store.set('paie', 1); return r; }; }; hooks.push(() => n % 60 === 1 && watch());
  setTimeout(() => C.add('credits-vus'), 14e3);
  return city.ath = { mouse, lesson, keys: KEYS, unfold, objective, step, get lesson_() { return les; }, wheel, draw };
}
