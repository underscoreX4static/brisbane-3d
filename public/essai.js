// "Tester mon appareil": draws the street the player is looking at again and again, each time without one thing, and tells where the time of a picture goes on this very device.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { facade, ground } from './kit.js';
import { shared } from './leger.js';
const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; }, rest = ms => new Promise(r => setTimeout(r, ms)), mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];
// Safari counts whole milliseconds: the middle half, averaged, says more than the one in the middle
const fair = a => { const s = [...a].sort((x, y) => x - y), k = a.length >> 2, m = s.slice(k, a.length - k); return m.reduce((x, y) => x + y, 0) / m.length; };
const LINES = [['pixels', 'Nombre de pixels (moitié moins)'], ['lissage', 'Lissage des bords'], ['matieres', 'Matières : sol, façades, lumière'], ['sol', '– dont le sol'], ['facades', '– dont les façades'], ['fixes', '– dont ce qui ne dépend pas des pixels'], ['prepa', 'Préparation des matières'], ['effets', 'Effets d’image'], ['ombres', 'Ombres refaites'], ['objets', 'Formes et objets de la ville'], ['jeu', 'Calculs du jeu']];
let busy = false;
// ms for one picture, the graphics card having really finished; cpu: the part spent preparing it
async function measure(city, n = 20) {
  const G = city.renderer.getContext(), px = new Uint8Array(4), all = [], cpu = []; const one = () => { const t = performance.now(); city.render(); const c = performance.now(); city.renderer.setRenderTarget(null); G.readPixels(0, 0, 1, 1, G.RGBA, G.UNSIGNED_BYTE, px); return [performance.now() - t, c - t]; };
  for (let i = 0; i < 4; i++) one(); await rest(30); for (let i = 0; i < n; i++) { const [a, c] = one(); all.push(a); cpu.push(c); if (i % 5 === 4) await rest(0); } return [fair(all), fair(cpu)];
}
export async function run(city, say = () => { }) {
  if (busy || city.room) return null; busy = city.essai = true; const R = city.renderer, F = city.finish, S = R.shadowMap, was = { careful: F.careful, graph: city.set.graph, need: S.needsUpdate }, size = R.getDrawingBufferSize(new THREE.Vector2()), ratio = R.getPixelRatio(), out = {}, grey = new THREE.MeshBasicMaterial({ color: '#8a8d90', side: THREE.DoubleSide });
  const step = async (k, on, off) => { say(k); await rest(60); on(); try { out[k] = await measure(city); } finally { off(); } };
  try {
    const hz = await new Promise(r => { const L = []; let p = 0; const f = t => { if (p) L.push(t - p); p = t; L.length < 24 ? requestAnimationFrame(f) : r(1000 / mid(L)); }; requestAnimationFrame(f); }); out.ecran = Math.round(hz);
    S.needsUpdate = false; await step('tout', () => { }, () => { });
    await step('pixels', () => { R.setPixelRatio(ratio * Math.SQRT1_2); }, () => { R.setPixelRatio(ratio); });
    await step('lissage', () => { F.careful = 2; F.reset(); }, () => { F.careful = was.careful; F.reset(); });
    await step('matieres', () => { city.scene.overrideMaterial = grey; }, () => { city.scene.overrideMaterial = null; });
    // which materials, and whether it is the painting or everything that comes before it: a sixteenth of the pixels, with and without materials
    for (const [k, one] of [['sol', ground], ['facades', facade]]) { const L = []; city.scene.traverse(o => { if (o.isMesh && o.material === one) L.push(o); }); await step(k, () => { for (const o of L) o.material = grey; }, () => { for (const o of L) o.material = one; }); }
    const tiny = [() => R.setPixelRatio(ratio / 4), () => R.setPixelRatio(ratio)];
    await step('petit', ...tiny); await step('petitgris', () => { tiny[0](); city.scene.overrideMaterial = grey; }, () => { tiny[1](); city.scene.overrideMaterial = null; });
    await step('effets', () => { city.set.graph = 0; }, () => { city.set.graph = was.graph; });
    { say('ombres'); const f = city.render; city.render = () => { S.needsUpdate = true; f(); }; try { out.ombres = await measure(city); } finally { city.render = f; } }
    { const L = city.scene.children.filter(o => o.visible && !o.isLight); await step('objets', () => { for (const o of L) o.visible = false; city.scene.overrideMaterial = grey; }, () => { for (const o of L) o.visible = true; city.scene.overrideMaterial = null; }); }
    { say('jeu'); const T = []; for (let i = 0; i < 40; i++) { const t = performance.now(); city.update(1 / 60); T.push(performance.now() - t); } out.jeu = T.reduce((a, b) => a + b) / T.length; }
    S.needsUpdate = false; await step('fin', () => { }, () => { });
    const a = out.tout[0], cut = k => Math.max(0, a - out[k][0]);      // what each thing costs: the picture with it, less the picture without
    out.parts = { pixels: cut('pixels'), lissage: cut('lissage'), matieres: cut('matieres'), sol: cut('sol'), facades: cut('facades'), fixes: Math.max(0, out.petit[0] - out.petitgris[0]), prepa: Math.max(0, out.tout[1] - out.matieres[1]), effets: cut('effets'), ombres: Math.max(0, out.ombres[0] - a), objets: Math.max(0, out.matieres[0] - out.objets[0]), jeu: out.jeu };
    const i = R.info, x = v => v.toFixed(1); i.autoReset = false; i.reset(); S.needsUpdate = false; city.render(); const tri = i.render.triangles, calls = i.render.calls; i.autoReset = true; out.tri = tri;
    out.texte = [`Test du ${new Date().toLocaleString('fr')}`, `${navigator.userAgent.replace(/Mozilla\/5\.0 /, '').slice(0, 110)}`, `Écran ${out.ecran} Hz, ${innerWidth}x${innerHeight} @${devicePixelRatio}, dessiné en ${size.x}x${size.y}, graphismes ${was.graph}, prudence ${was.careful}`, `Lieu ${Math.round(city.me.x)},${Math.round(city.me.z)} cap ${city.me.yaw.toFixed(1)} ${city.look()}`, `Image complète ${x(a)} ms, dont préparation ${x(out.tout[1])} ; en fin de test ${x(out.fin[0])} ; presque sans pixels ${x(out.petit[0])}`, ...LINES.map(([k, n]) => `${n} : ${x(out.parts[k])} ms`), `${tri} triangles, ${calls} appels, ${i.programs.length} programmes, ${i.memory.geometries} formes, ${i.memory.textures} textures, points partagés : ${shared.on ? `oui (${(shared.before / 1e6).toFixed(1)} → ${(shared.after / 1e6).toFixed(1)} M, ${shared.ms.toFixed(0)} ms)` : 'non'}`].join('\n');
    return out;
  } finally { S.needsUpdate = true; grey.dispose(); busy = city.essai = false; }
}
export function open(city) {
  const now = el('p', {}, 'Mets-toi dans la rue, là où ça rame. Le test dure environ 40 secondes, l’image va changer d’aspect, c’est normal.'), list = el('dl', { className: 'essai' }), code = el('textarea', { readOnly: true, hidden: true, rows: 6 }), go = el('button', { type: 'button', className: 'go' }, 'Lancer le test'), copy = el('button', { type: 'button', className: 'go', hidden: true }, 'Copier le résultat'), shut = el('button', { type: 'button', className: 'quiet' }, 'Fermer');
  const box = el('dialog', { id: 'essai' }, el('h2', {}, 'Tester mon appareil'), now, list, code, el('div', { className: 'row' }, go, copy, shut)); box.setAttribute('aria-label', 'Tester mon appareil'); shut.onclick = () => box.close(); box.onclose = () => box.remove(); box.oncancel = e => busy && e.preventDefault();
  go.onclick = async () => {
    if (city.room) { now.textContent = 'Sors d’abord dans la rue.'; return; } go.disabled = shut.disabled = true; let r = null; try { r = await run(city, k => { now.textContent = `En cours : ${LINES.find(l => l[0] === k)?.[1] ?? 'image complète'}…`; }); } catch (e) { console.error(e); } go.disabled = shut.disabled = false; if (!r) { now.textContent = 'Le test n’a pas pu finir. Relance-le.'; return; }
    now.textContent = `Une image prend ${r.tout[0].toFixed(0)} ms ici. Il faut moins de 33 ms pour 30 images par seconde, moins de 16 pour 60.`; list.replaceChildren(...LINES.map(([k, n]) => [n, r.parts[k]]).sort((a, b) => b[1] - a[1]).flatMap(([n, v]) => [el('dt', {}, n), el('dd', {}, `${v.toFixed(1)} ms`)])); code.value = r.texte; code.hidden = copy.hidden = false; go.textContent = 'Refaire';
  };
  copy.onclick = async () => { try { await navigator.clipboard.writeText(code.value); copy.textContent = 'Copié'; } catch { code.focus(); code.select(); copy.textContent = 'Sélectionné : copie-le'; } };
  document.body.append(box); box.showModal(); return box;
}
