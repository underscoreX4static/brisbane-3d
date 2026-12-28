// iPhone and iPad: Safari magnifies the page on a double tap or when a small field is typed in, whatever the page asks, and the game then stays too big.
// The second of two quick taps no longer reaches Safari, only the button under it. And if the page is magnified all the same, it is put back, and two fingers can always make it small again.
const FIELD = 'input,textarea,select,[contenteditable]', SURE = { passive: false, capture: true }, BIG = 1.01;
export function still(win = window) {
  if (!('ongesturestart' in win)) return false; const doc = win.document, V = win.visualViewport, root = doc.documentElement, meta = doc.querySelector('meta[name=viewport]'), plain = meta?.content, zoomed = () => (V?.scale ?? 1) > BIG;
  let from = null, last = { t: -1e9, x: 0, y: 0 };
  win.addEventListener('touchstart', e => { const p = e.changedTouches[0]; from = e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null; }, { passive: true, capture: true });
  win.addEventListener('touchend', e => {
    const p = e.changedTouches[0], t = e.timeStamp, tap = p && Math.hypot(p.clientX - last.x, p.clientY - last.y) < 60 && t - last.t < 400; if (p) last = { t, x: p.clientX, y: p.clientY }; if (!tap || !e.cancelable || e.target.closest?.(FIELD)) return;
    e.preventDefault(); const a = from; from = null; if (!a || e.touches.length || Math.hypot(p.clientX - a.x, p.clientY - a.y) > 12 || e.target.closest?.(':disabled')) return;      // the click Safari would have made
    e.target.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, view: win, clientX: p.clientX, clientY: p.clientY }));
  }, SURE);
  for (const k of ['gesturestart', 'gesturechange']) win.addEventListener(k, e => { if (!zoomed()) e.preventDefault(); }, SURE);
  let wait = 0; const back = () => { clearTimeout(wait); root.classList.toggle('grossi', zoomed()); if (!zoomed()) return; wait = setTimeout(() => { if (!zoomed() || doc.activeElement?.matches?.(FIELD) || !meta) return; meta.content = plain.replace('maximum-scale=1', 'maximum-scale=1.001'); win.requestAnimationFrame(() => { meta.content = plain; win.scrollTo(0, 0); }); }, 250); };
  V?.addEventListener('resize', back); doc.addEventListener('focusout', () => setTimeout(back, 300)); back(); return true;
}
