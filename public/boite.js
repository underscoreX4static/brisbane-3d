// The black box: when the game dies on somebody's phone, the next start says what it was doing. Also draws once, out of sight, what the first shots need, so that nothing has to be built in the middle of a gunfight.
import { pool } from './impacts.js';
const NOW = 'brisbane.boite', LAST = 'brisbane.panne', get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing */ } };
let s = null, city = null;
// after a crash the picture is a little lighter for a day, and more so after a second one: 0, 1 or 2. Ten minutes played without trouble take one step back
// A game that ends without a word has crashed, or its app was swept away by hand: the phone tells neither. After a crash the page comes back at once, by itself or with one tap;
// later than that, it is written down but the picture stays as it is
const CALM = 200, SOON = 60e3;      // beats of 3 seconds; ms
const before = get(NOW), stopped = !!globalThis.__charge && !globalThis.__charge.err && !globalThis.__charge.fond, cut = !!before && !before.gl && !before.fin && !before.bg, soon = cut && Date.now() - (before.t ?? before.at) < SOON, bad = stopped || !!before?.gl || soon, CARE = 'brisbane.prudent', care = get(CARE), level = care && care.t > Date.now() ? Math.max(0, care.n - (!bad && !cut && before?.vu >= CALM ? 1 : 0)) : 0;
export const prudent = bad ? Math.min(2, level + 1) : level; if (cut && !bad) { put(LAST, { ...before, doute: 1 }); before.fin = 1; put(NOW, before); }
if (bad) { put(CARE, { n: prudent, t: Date.now() + 864e5 }); if (stopped) put(LAST, { at: globalThis.__charge.at, t: globalThis.__charge.t, step: globalThis.__charge.step }); else { put(LAST, before); before.fin = 1; before.gl = before.vu = 0; put(NOW, before); } } else if (care && level < care.n) { if (level) put(CARE, { n: level, t: care.t }); else try { localStorage.removeItem(CARE); } catch { /* private browsing */ } before.vu = 0; put(NOW, before); }
const save = () => { if (s) put(NOW, s); };
// something went wrong in one picture: remembered, and the game goes on
export function oops(e) { const m = String(e?.stack ?? e).replace(/https?:\/\/[^\s)]*\//g, '').split('\n').slice(0, 3).join(' | ').slice(0, 260); console.error(e); if (!s) return; s.n = (s.n ?? 0) + 1; if (s.err !== m) { s.err = m; save(); } }
export function start(c, canvas) {
  city = c; s = { at: Date.now() };
  const beat = () => { if (document.hidden) return; const P = city.play, i = city.renderer.info; Object.assign(s, { t: Date.now(), vu: (s.vu ?? 0) + 1, arme: P.mode === 'gun' ? P.kind : '', tir: P.shot === undefined ? null : Math.round(P.t - P.shot), geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs.length, net: +city.sharp.ratio.toFixed(2), pol: city.police?.units?.length ?? 0, gens: P.fight.L.length, joueurs: city.online?.players?.size ?? 0, auto: city.me.car ?? '' }); save(); }; setInterval(beat, 3000);
  // a phone takes the graphics chip back from a page left in the background, and tells it then or when it returns: that is not a crash
  let back = -1e9; document.addEventListener('visibilitychange', () => { if (!document.hidden) back = performance.now(); });
  canvas.addEventListener('webglcontextlost', () => { if (document.hidden || performance.now() - back < 3000) return; s.gl = 1; save(); });
  addEventListener('pagehide', () => { s.fin = 1; save(); }); addEventListener('pageshow', () => { s.fin = 0; save(); }); document.addEventListener('visibilitychange', () => { s.bg = document.hidden ? 1 : 0; save(); }); addEventListener('error', e => e.error && oops(e.error)); addEventListener('unhandledrejection', e => oops(e.reason));
}
// the last time it stopped by itself: [title, details]
export function panne() {
  const q = get(LAST); if (!q) return null; const d = new Date(q.t ?? q.at), h = `${d.getDate()}/${d.getMonth() + 1} à ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
  if (q.step) return [`Dernier plantage : ${h}`, `Le jeu s’est arrêté pendant le chargement, à : ${q.step}.`];
  return [`${q.doute ? 'Dernier arrêt' : 'Dernier plantage'} : ${h}`, `${q.gl ? 'La puce graphique a lâché' : q.doute ? 'Appli fermée d’un coup, ou plantage,' : 'Le téléphone a coupé le jeu'} après ${Math.round(((q.t ?? q.at) - q.at) / 60e3)} min.${q.arme ? ` Arme : ${q.arme}, dernier tir ${q.tir} s avant.` : ''} Code ${[q.geo, q.tex, q.prog, q.net, q.pol, q.gens, q.joueurs, q.auto || '-'].join('/')}.${q.err ? ` Erreur (${q.n}) : ${q.err}` : ''}`];
}
export function warm(draw) {
  const P = city.play, F = P.fx, { scene } = city, L = [], own = P.flash.parent, was = [P.trace, F.sparks, F.puffs[0], P.flash].map(o => [o, o.visible]), n0 = city.renderer.info.programs.length;
  try {
    for (const k of ['metal', 'glass', 'brick', 'stone', 'tar']) F.set(k); for (const [o] of was) o.visible = true; scene.add(P.flash); L.push(pool(), ...(city.police?.models?.() ?? [])); for (const o of L) { scene.add(o); o.position.set(city.me.x, city.me.y - 60, city.me.z); o.traverse(m => { m.userData.cull = m.frustumCulled; m.frustumCulled = false; }); }
    const cull = P.flash.frustumCulled; P.flash.frustumCulled = false; draw(); P.flash.frustumCulled = cull;
  } catch (e) { oops(e); } finally { for (const [o, v] of was) o.visible = v; P.flash.removeFromParent(); own?.add(P.flash); for (const o of L) { o.removeFromParent(); o.free?.(); } }
  return city.renderer.info.programs.length - n0;
}
