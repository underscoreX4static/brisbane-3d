// One button that compares two versions of the game on this device, always from the same place, at the same hour, with the same sharpness.
// It loads the game without the option, tests, loads it with the option, tests again, and shows both. Shown only with ?test=1 or ?points=1 in the address.
import { run } from './essai.js';
import { shared } from './leger.js';

const KEY = 'brisbane.compare', SPOT = { x: -300, z: 200, yaw: 2 };      // a street of the CBD: buildings, traffic, trees
const LINES = [['Image complète', r => r.tout[0]], ['Presque sans pixels', r => r.petit[0]], ['Préparation', r => r.tout[1]], ['Matières', r => r.parts.matieres], ['Formes et objets', r => r.parts.objets], ['Lissage', r => r.parts.lissage]];
const rest = ms => new Promise(r => setTimeout(r, ms));
const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
const write = s => { try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); return true; } catch { return false; } };
const load = on => location.replace(location.pathname + (on ? '?points=1&test=1' : '?points=0&test=1'));

function go(city, { x, y, z, yaw }) { const m = city.me; m.x = x; m.z = z; m.y = m.ty = y ?? city.height(x, z, 9); m.vx = m.vz = 0; m.yaw = yaw; }

// same street, same light, same number of pixels; everything is put back afterwards
async function test(city, say) {
  const R = city.renderer, was = { ratio: R.getPixelRatio(), hour: city.set.heure, look: city.look() };
  city.essai = true; city.set.heure = 0; city.setLook('jour', true); go(city, SPOT);
  for (let i = 0; i < 90; i++) { city.update(1 / 30); if (i % 10 === 9) await rest(0); }
  R.setPixelRatio(Math.min(devicePixelRatio || 1, city.small ? 1 : 1.5)); city.finish.k = 1; for (let i = 0; i < 6; i++) { city.render(); await rest(20); }
  try { const r = await run(city, say); return r && { tout: r.tout, petit: r.petit, parts: r.parts, texte: r.texte }; }
  finally { city.essai = false; R.setPixelRatio(was.ratio); city.setLook(was.look, true); city.set.heure = was.hour; }
}

function box(title, ...kids) {
  const shut = el('button', { type: 'button', className: 'quiet' }, 'Fermer'), d = el('dialog', { id: 'essai' }, el('h2', {}, title), ...kids, el('div', { className: 'row' }, shut));
  d.setAttribute('aria-label', title); shut.onclick = () => d.close(); d.onclose = () => d.remove(); document.body.append(d); d.showModal(); return d;
}

function show([a, b]) {
  const n = v => v.toFixed(1), gain = Math.round(100 - 100 * b.tout[0] / a.tout[0]), verdict = Math.abs(gain) < 4 ? 'Pas de vraie différence.' : gain > 0 ? `${gain} % plus rapide avec l’option.` : `${-gain} % plus lent avec l’option.`;
  const text = ['COMPARAISON, sans puis avec les points partagés', verdict, ...LINES.map(([k, f]) => `${k} : ${n(f(a))} -> ${n(f(b))} ms`), '', 'SANS', a.texte, '', 'AVEC', b.texte].join('\n');
  const code = el('textarea', { readOnly: true, rows: 5, value: text }), copy = el('button', { type: 'button', className: 'go' }, 'Copier le résultat');
  copy.onclick = async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copié'; } catch { code.focus(); code.select(); copy.textContent = 'Sélectionné : copie-le'; } };
  box('Comparaison terminée', el('p', {}, `${verdict} Sans l’option, puis avec :`), el('dl', { className: 'essai' }, ...LINES.flatMap(([k, f]) => [el('dt', {}, k), el('dd', {}, `${n(f(a))} → ${n(f(b))} ms`)])), code, copy);
}

export async function start(city) {
  const s = read(), button = el('button', { id: 'comparer', type: 'button' }, 'Comparer les 2 versions');
  button.style.cssText = 'position:fixed;z-index:60;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 64px);min-height:46px;padding:0 18px;border:0;border-radius:23px;background:#fff;color:#14191e;font:700 15px Figtree,system-ui,sans-serif;box-shadow:0 2px 12px #0006';
  button.onclick = () => {
    if (city.room || city.me.car) { button.textContent = city.room ? 'Sors d’abord dans la rue' : 'Descends d’abord de la voiture'; setTimeout(() => { button.textContent = 'Comparer les 2 versions'; }, 2500); return; }
    const m = city.me; if (write({ step: 0, tries: 0, back: { x: m.x, y: m.y, z: m.z, yaw: m.yaw }, got: [] })) load(false);
  };
  document.body.append(button); if (!s) return;
  button.disabled = true; const say = t => { button.textContent = `Test ${s.step + 1} sur 2 : ${t}`; }, end = () => { write(null); button.disabled = false; button.textContent = 'Comparer les 2 versions'; if (s.back) go(city, s.back); };
  if (++s.tries > 2 || shared.on !== (s.step === 1)) { end(); box('Test arrêté', el('p', {}, `La page s’est rechargée toute seule pendant le test ${s.step + 1}, ${s.step ? 'avec' : 'sans'} l’option. Dis-le : c’est un résultat aussi.`)); return; }
  write(s); say('le jeu se pose');
  for (let i = 0; i < 80 && !city.online?.me?.who; i++) await rest(500); await rest(4000);
  let r = null; try { r = await test(city, k => say(k === 'tout' ? 'image complète' : k)); } catch (e) { console.error('compare.js', e); }
  if (!r) { end(); box('Test arrêté', el('p', {}, 'Le test n’a pas pu finir. Relance-le.')); return; }
  s.got.push(r); s.step++; s.tries = 0;
  if (s.step < 2) { write(s); load(true); return; }
  end(); show(s.got);
}
