// The first time in town: your name, your face, and you are off. Also how a guest changes their look later.
import { BASIC, LISTS, PALETTE, fullLook } from './look.js';
import { PERSOS } from './persos.js';
const ROWS = [['peau', 'Peau'], ['coupe', 'Coupe'], ['hair', 'Couleur des cheveux'], ['barbe', 'Barbe'], ['yeux', 'Yeux'], ['haut', 'Haut'], ['jacket', 'Couleur du haut']], ALSO = ['bas', 'jean', 'pieds', 'shoe'];
const of = k => PALETTE[k] ?? (LISTS[k] ?? []).map((_, i) => i).filter(i => i < (BASIC[k] ?? 99)), any = L => L[Math.floor(Math.random() * L.length)];
export const chance = () => { const l = { ...PERSOS.invite.look }; for (const k of [...ROWS.map(r => r[0]), ...ALSO]) { const L = of(k); if (L.length) l[k] = any(L); } return l; };
// tools: { el, button, portrait }. done(name, look); back: there is somewhere to go back to
export function creator({ el, button, portrait }, { name = '', look = null, title, go, done, back }) {
  let draft = look ? { ...look } : chance(), later; const pic = el('img', { alt: 'Ton perso', className: 'moi' }), draw = () => { clearTimeout(later); later = setTimeout(() => { pic.src = portrait({ who: 'invite', ...draft }); }, 30); };
  const field = el('input', { type: 'text', maxLength: 16, value: name, autocomplete: 'off', placeholder: 'Ton prénom ou ton pseudo', id: 'nom' }), err = el('p', { className: 'err' }), rows = el('div', { className: 'traits' });
  const fill = () => rows.replaceChildren(...ROWS.map(([k, t]) => { const w = el('div', { className: 'choix' }), now = fullLook(draft)[k]; w.setAttribute('role', 'group'); w.setAttribute('aria-label', t); of(k).forEach((v, i) => { const b = el('button', { type: 'button', onclick: () => { draft[k] = v; for (const q of w.children) q.setAttribute('aria-pressed', q === b); draw(); } }, PALETTE[k] ? '' : LISTS[k][v]); if (PALETTE[k]) { b.className = 'teinte'; b.style.setProperty('--c', v); b.setAttribute('aria-label', `${t} ${i + 1}`); } b.setAttribute('aria-pressed', v === now); w.append(b); }); return el('div', { className: 'trait' }, el('b', {}, t), w); }));
  fill(); draw();
  return el('form', { className: 'creer', onsubmit: e => { e.preventDefault(); const n = field.value.trim(); if (!n) { err.textContent = 'Écris ton prénom ou un pseudo.'; return field.focus(); } clearTimeout(later); done(n, draft); } },
    el('div', { className: 'vue' }, pic, button('Au hasard', () => { draft = chance(); fill(); draw(); }, 'quiet')),
    el('div', { className: 'fiche' }, el('h2', {}, title), el('label', { htmlFor: 'nom' }, 'Comment tu t’appelles ?'), field, err, rows, el('div', { className: 'fin' }, el('button', { className: 'go', type: 'submit' }, go), ...(back ? [button('Retour', back, 'quiet')] : []))));
}
