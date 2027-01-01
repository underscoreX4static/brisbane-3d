// Trial of the V3 by Astra: what stands wholly behind a wall is not drawn. Nothing of it exists without ?v3=1 in the address (or window.__v3, set by the trial page).
// Two buttons: with or without the V3 while playing, and a measure of both in six streets. Nothing is sent anywhere: the player copies the result.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import * as kit from './kit.js';
import { M } from './felix.js';
import { Inventory } from './v3-murs.js';
import { attach } from './v3-passe.js';

const on = !!window.__v3 || /[?&]v3=1\b/.test(location.search);
// the real walls, noted while the city is built, before its points are given back. null: the game as it is
export const murs = on ? new Inventory(THREE, kit, M) : null;

export const RUES = { 'Felix Street': [24, 33, .72], 'Mary Street': [-120, 60, 1.5], 'Queen Street': [-454, -60, .8], 'CBD, conduite': [-560, 420, .8], 'Fortitude Valley': [398, -1490, 2.2], 'South Bank': [-850, 900, .5] };
const rest = ms => new Promise(r => setTimeout(r, ms)), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const mid = a => { const s = [...a].sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
// Safari counts whole milliseconds: the middle half, averaged
const fair = a => { const s = [...a].sort((x, y) => x - y), k = a.length >> 2, m = s.slice(k, a.length - k); return m.reduce((x, y) => x + y, 0) / m.length; };
const x1 = v => v.toFixed(1).replace('.', ',');

// each round is one set of blocks without and one with, over the six streets. A gain counts only if it comes back round after round
export function verdict(rounds) {
  const G = rounds.map(([a, b]) => 100 - 100 * b / a), g = mid(G), same = G.filter(v => v * g > 0).length;
  if (Math.abs(g) < 3 || same < G.length - 1) return 'Pas de différence claire avec la V3.';
  return g > 0 ? `${Math.round(g)} % plus rapide avec la V3.` : `${Math.round(-g)} % plus lent avec la V3.`;
}

// the same picture again and again, without and with in turn, the graphics card having really finished each one
export async function mesurer(city, ctl, say = () => { }, { tours = 6, images = 10, chauffe = 6, suite = 1500 } = {}) {
  const R = city.renderer, G = R.getContext(), S = R.shadowMap, me = city.me, px = new Uint8Array(4), was = { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, look: city.look(), hour: city.set.heure, on: ctl.enabled };
  const rows = [], rounds = Array.from({ length: tours }, () => [0, 0]); let away = false; const hid = () => { away ||= document.hidden; }; document.addEventListener('visibilitychange', hid); city.essai = true;
  const one = v3 => { ctl.enabled = v3; ctl.stats = null; const t = performance.now(); city.render(); const c = performance.now(); R.setRenderTarget(null); G.readPixels(0, 0, 1, 1, G.RGBA, G.UNSIGNED_BYTE, px); return [performance.now() - t, c - t]; };
  const calls = v3 => { const i = R.info, auto = i.autoReset; i.autoReset = false; i.reset(); one(v3); const n = i.render.calls; i.autoReset = auto; return n; };
  try {
    city.set.heure = 0; city.setLook('jour', true); for (const k in city.keys) city.keys[k] = false; city.stick.x = city.stick.y = 0;
    for (const [name, [x0, z0, yaw]] of Object.entries(RUES)) {
      say(name); await rest(60); let x = x0, z = z0; const q = city.nearest(x, z, 80, w => w.cnet); if (city.solidAt(x, z) && q) { x = q.x; z = q.z; }
      for (let i = 0; i < 60; i++) { me.x = x; me.z = z; me.y = me.ty = city.groundY(x, z) + .15; me.vx = me.vz = 0; me.yaw = yaw; me.pitch = 0; city.update(1 / 30); if (i % 10 === 9) await rest(0); }
      for (let i = 0; i < chauffe; i++) { one(false); one(true); await rest(0); }
      S.needsUpdate = false; const n = [calls(false), calls(true)], active = !!ctl.stats?.active, all = [[], []], prep = [[], []], tri = [];
      for (let r = 0; r < tours; r++) for (const v of r % 2 ? [1, 0] : [0, 1]) {
        const T = [], C = []; one(!!v); one(!!v); for (let i = 0; i < images; i++) { const [t, c] = one(!!v); T.push(t); C.push(c); if (v && ctl.stats) tri.push(ctl.stats.ms); }
        all[v].push(fair(T)); prep[v].push(fair(C)); rounds[r][v] += all[v].at(-1); await rest(0); if (away) return null;
      }
      const row = { name, image: all.map(mid), prep: prep.map(mid), tri: tri.length ? fair(tri) : 0, appels: n, active };
      // as in the game: pictures that follow one another at the pace of the screen
      if (suite && (name === 'Felix Street' || name === 'Fortitude Valley')) { const fps = [[], []]; for (const v of [0, 1, 1, 0]) { ctl.enabled = !!v; fps[v].push(await new Promise(done => { let k = 0, t0 = 0; const f = t => { if (away) return done(0); t0 ||= t; if (t - t0 >= suite) return done(1000 * k / (t - t0)); k++; city.render(); requestAnimationFrame(f); }; requestAnimationFrame(f); })); } if (away) return null; row.fps = fps.map(a => (a[0] + a[1]) / 2); }
      rows.push(row); if (ctl.errors.length) break;
    }
    const d = G.getExtension('WEBGL_debug_renderer_info'), s = R.getDrawingBufferSize(new THREE.Vector2()), sum = k => [0, 1].map(v => rows.reduce((t, r) => t + r[k][v], 0) / rows.length);
    const head = ctl.errors.length ? 'La V3 s’est arrêtée : ' + ctl.errors[0] : rows.some(r => !r.active) ? 'La V3 n’a pas pu s’allumer partout sur cet appareil.' : verdict(rounds);
    const texte = ['ESSAI V3, sans puis avec', head, `Image ${sum('image').map(x1).join(' → ')} ms, processeur ${sum('prep').map(x1).join(' → ')} ms`, '', ...rows.map(r => `${r.name} : image ${r.image.map(x1).join(' → ')} ms, processeur ${r.prep.map(x1).join(' → ')} ms dont tri ${x1(r.tri)}, appels ${r.appels.join(' → ')}${r.fps ? `, ${r.fps.map(v => Math.round(v)).join(' → ')} images/s` : ''}${r.active ? '' : ', V3 inactive'}`), '', `Tours : ${rounds.map(([a, b]) => x1(100 - 100 * b / a)).join(' ; ')} %`, `Dessiné en ${s.x}x${s.y}, graphismes ${city.set.graph}, ${d ? G.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'puce inconnue'}`, navigator.userAgent.replace(/Mozilla\/5\.0 /, '').slice(0, 110)].join('\n');
    return { head, rows, rounds, texte };
  } finally {
    document.removeEventListener('visibilitychange', hid); ctl.enabled = was.on; me.x = was.x; me.z = was.z; me.y = me.ty = was.y; me.yaw = was.yaw; me.pitch = was.pitch; me.vx = me.vz = 0; city.set.heure = was.hour; city.setLook(was.look, true); S.needsUpdate = true; city.essai = false;
  }
}

function show(r) {
  const code = el('textarea', { readOnly: true, rows: 5, value: r.texte }), copy = el('button', { type: 'button', className: 'go' }, 'Copier le résultat'), shut = el('button', { type: 'button', className: 'quiet' }, 'Fermer');
  copy.onclick = async () => { try { await navigator.clipboard.writeText(r.texte); copy.textContent = 'Copié'; } catch { code.focus(); code.select(); copy.textContent = 'Sélectionné : copie-le'; } };
  const d = el('dialog', { id: 'essai' }, el('h2', {}, r.head), el('p', {}, 'Temps d’une image, sans puis avec la V3 :'), el('dl', { className: 'essai' }, ...r.rows.flatMap(q => [el('dt', {}, q.name), el('dd', {}, `${q.image.map(x1).join(' → ')} ms`)])), code, el('div', { className: 'row' }, copy, shut));
  d.setAttribute('aria-label', 'Résultat de l’essai V3'); shut.onclick = () => d.close(); d.onclose = () => d.remove(); document.body.append(d); d.showModal();
}

export async function start(city) {
  for (let i = 0; i < 400 && !(city.online?.me && city.many && city.fleet?.stand && !document.querySelector('dialog[open]')); i++) await rest(500);
  const ctl = city.v3 = attach(city, murs); ctl.enabled = false;
  const css = 'min-height:44px;padding:0 16px;border:0;border-radius:22px;color:#fff;font:700 15px Figtree,system-ui,sans-serif;white-space:nowrap;', pick = el('button', { type: 'button', id: 'v3-choix' }), go = el('button', { type: 'button', id: 'v3-mesure' }, 'Mesurer');
  const bar = el('div', { id: 'v3' }, pick, go); bar.style.cssText = 'position:fixed;z-index:60;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 64px);display:flex;gap:8px'; go.style.cssText = css + 'background:#14191ee6';
  const paint = () => { pick.textContent = ctl.errors.length ? 'V3 arrêtée' : ctl.enabled ? 'Avec V3' : 'Sans V3'; pick.setAttribute('aria-pressed', ctl.enabled); pick.style.cssText = css + `background:${ctl.enabled ? '#1d7a4b' : '#14191ee6'}`; }; paint();
  const tell = t => { go.textContent = t; setTimeout(() => { go.textContent = 'Mesurer'; }, 3000); };
  pick.onclick = () => { if (city.essai || ctl.errors.length) return; ctl.enabled = !ctl.enabled; paint(); };
  go.onclick = async () => {
    if (city.essai) return; if (city.room || city.me.car) return tell(city.room ? 'Sors d’abord dans la rue' : 'Descends d’abord de la voiture');
    const glass = el('div'); glass.style.cssText = 'position:fixed;inset:0;z-index:59;touch-action:none'; document.body.append(glass); pick.hidden = true; let r = null, bad = false;
    try { r = await mesurer(city, ctl, k => { go.textContent = `Mesure : ${k}`; }, window.__v3reglages); } catch (e) { bad = true; console.error('v3.js', e); } finally { glass.remove(); pick.hidden = false; go.textContent = 'Mesurer'; paint(); }
    r ? show(r) : tell(bad ? 'La mesure a échoué' : 'Mesure arrêtée : garde la page ouverte');
  };
  document.body.append(bar);
}
