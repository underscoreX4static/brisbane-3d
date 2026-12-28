// Full screen. Android, iPad and computers can do it from a button. An iPhone cannot, in any browser: only the game added to the home screen opens without bars, so there the button shows how.
const $ = id => document.getElementById(id), D = document, R = D.documentElement;
const el = (t, p = {}, ...k) => { const e = Object.assign(D.createElement(t), p); e.append(...k); return e; }, svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SHARE = svg('<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>'), PLUS = svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>');
const memo = { get: () => { try { return localStorage.getItem('guide'); } catch { return null; } }, set: () => { try { localStorage.setItem('guide', 1); } catch { /* private browsing */ } } };

// a browser says once, early, that the game can be installed: keep it for later
let offer = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; }); addEventListener('appinstalled', () => offer = null);

// the way to the home screen, for the browser one is in
export function steps(ua = navigator.userAgent) {
  const add = ['Choisis « Sur l’écran d’accueil », puis Ajouter', PLUS], open = ['Ouvre le jeu avec sa nouvelle icône', ''];
  if (/Instagram|FBAN|FBAV|Snapchat|TikTok|musical_ly|WhatsApp|Messenger/i.test(ua)) return [['Ouvre d’abord cette page dans Safari ou Chrome', ''], ['Touche Partager', SHARE], add, open];
  if (/CriOS/.test(ua)) return [['Touche Partager, dans la barre d’adresse de Chrome', SHARE], add, open];
  if (/iPhone|iPod/.test(ua)) return [['Touche Partager. Si tu ne le vois pas, il est derrière les trois points', SHARE], add, open];
  return [['Ouvre le menu de ton navigateur', ''], ['Choisis « Ajouter à l’écran d’accueil » ou « Installer »', PLUS], open];
}

export function start(city) {
  const ask = R.requestFullscreen ?? R.webkitRequestFullscreen, can = !!ask && (D.fullscreenEnabled ?? D.webkitFullscreenEnabled ?? true), on = () => !!(D.fullscreenElement ?? D.webkitFullscreenElement), app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || !on() && matchMedia('(display-mode: fullscreen)').matches;
  const small = el('button', { id: 'grand', ariaLabel: 'Plein écran', innerHTML: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>') }), touch = matchMedia('(pointer:coarse)').matches; D.body.append(small);
  const show = () => { small.hidden = app || on() || !touch || !can && !!memo.get(); }; $('plein').hidden = app; show(); for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, show);
  function guide() {
    let g = $('guide'); if (!g) { g = el('dialog', { id: 'guide' }); g.setAttribute('aria-label', 'Jouer en plein écran'); D.body.append(g); g.addEventListener('close', () => { memo.set(); show(); }); }
    const ok = el('button', { textContent: 'Compris', onclick: () => g.close() }), iphone = /iPhone|iPod/.test(navigator.userAgent); g.replaceChildren(el('h2', { textContent: 'Jouer en plein écran' }), el('p', { textContent: iphone ? 'L’iPhone ne laisse aucun navigateur passer un jeu en plein écran. En l’ajoutant à ton écran d’accueil, il s’ouvre sans aucune barre.' : 'Ce navigateur ne le permet pas. Ajoute le jeu à ton écran d’accueil : il s’ouvre sans aucune barre.' }), el('ol', {}, ...steps().map(([t, i]) => el('li', { innerHTML: `<span>${t}</span>${i}` }))), ok); g.showModal(); ok.focus({ preventScroll: true }); g.scrollTop = 0;
  }
  async function toggle() { city.snd?.play('tap'); if (on()) return (D.exitFullscreen ?? D.webkitExitFullscreen).call(D); if (!can) return guide(); try { await ask.call(R, { navigationUI: 'hide' }); } catch { guide(); } }
  async function install() { const o = offer; if (!o) return guide(); offer = null; await o.prompt(); }
  $('plein').onclick = small.onclick = toggle; return city.ecran = { can, on, toggle, guide, install, get offer() { return !!offer; } };
}
