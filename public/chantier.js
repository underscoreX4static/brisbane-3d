// A day on the building site is one of four games: the wall (boulot.js) or one of these three: driving nails, pouring concrete, keeping a beam level.
// Each gets { add(points), pop(text, good), end(), size() } and answers press, release and draw. Points add up to 1 over the whole game.
const { sin, cos, PI, min, max, abs, random, floor } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const JEUX = ['mur', 'clous', 'beton', 'niveau'];
export const SAY = { clous: ['La charpente', 'Touche quand le trait est dans le vert.', 45], beton: ['La dalle', 'Reste appuyé pour couler, lâche pile au trait.', 50], niveau: ['La poutre', 'Appuie à gauche ou à droite pour garder la bulle au milieu.', 45] };
// how good a blow, a pour: shared with the test
export const blow = e => e < .07 ? 2 : e < .2 ? 1 : 0, pour = d => d > .03 ? 0 : abs(d) <= .03 ? 1 : max(0, 1 + (d + .03) * 5);
let last = null; export const next = () => { const L = JEUX.filter(k => k !== last); return last = L[floor(random() * L.length)]; };

const sky = (g, W, H) => { const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#79b4e0'); s.addColorStop(1, '#e6e4d4'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.fillStyle = '#93a9b5'; for (let i = 0; i < 9; i++) { const w = W * .09, h = H * (.12 + .2 * ((i * 37) % 10) / 10); g.fillRect(i * W / 8.4 - w * .2, H * .72 - h, w, h); } g.fillStyle = '#b9a78a'; g.fillRect(0, H * .72, W, H * .28); }, round = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

export function clous(o) {
  const N = 7, nails = Array.from({ length: N }, () => ({ d: 0, bent: 0, hits: 0, miss: 0 })); let i = 0, t = 0, swing = 0, wait = 0; const mark = () => sin(t * (2.3 + i * .28));
  const press = () => { if (wait > 0 || i >= N) return; const n = nails[i], k = blow(abs(mark())); swing = 1; n.hits++; navigator.vibrate?.(k ? 14 : 30); if (k) { n.d = min(1, n.d + (k === 2 ? .5 : .34)); o.pop(k === 2 ? 'Parfait' : 'Bien', k === 2); } else { n.miss++; n.bent += (random() < .5 ? -1 : 1) * .35; o.pop('Tordu', false, 1); } if (n.d >= .98 || n.miss > 2) { if (n.d >= .98) o.add(clamp(1 - (n.hits - 2) * .15, .3, 1) / N); wait = .4; setTimeout(() => { i++; if (i >= N) o.end(); }, 380); } };
  return { press, get mark() { return mark(); }, get i() { return i; }, draw(g, W, H, dt, over) {
    if (!over) { t += dt; wait = max(0, wait - dt); } swing = max(0, swing - dt * 5); sky(g, W, H); const y = H * .62, L = min(W * .9, 760), x0 = (W - L) / 2, h = min(74, H * .15);
    for (const e of [.12, .88]) round(g, x0 + L * e - 16, y + h, 32, H, 3, '#8d6a42'); round(g, x0, y, L, h, 4, '#c99a5e'); g.strokeStyle = '#a87b44'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0, y + h * (.2 + k * .2)); for (let q = 0; q <= 12; q++) g.lineTo(x0 + L * q / 12, y + h * (.2 + k * .2) + 3 * sin(q * 1.3 + k * 2)); g.stroke(); }
    const len = h * .85, X = k => x0 + L * (.08 + .84 * k / (N - 1)); nails.forEach((n, k) => { const up = len * (1 - n.d); g.save(); g.translate(X(k), y); g.rotate(n.bent * (1 - n.d)); g.fillStyle = k === i ? '#5d666d' : '#7c858c'; g.fillRect(-2.5, -up, 5, up); g.fillRect(-8, -up - 4, 16, 5); g.restore(); });
    if (i < N) { const n = nails[i], up = len * (1 - n.d), a = -1.05 + 1.05 * swing; g.save(); g.translate(X(i) + h * 1.15, y - up - 6); g.rotate(a + .0); round(g, -h * 1.0, -5, h * 1.15, 10, 4, '#a3532c'); round(g, -h * 1.33, -h * .22, h * .36, h * .44, 4, '#3d454c'); g.restore(); }
    const w = min(W * .7, 420), bx = (W - w) / 2, by = H * .27; round(g, bx - 4, by - 4, w + 8, 30, 15, '#1b2126'); round(g, bx, by, w, 22, 11, '#c8543c'); round(g, bx + w * .4, by, w * .2, 22, 0, '#e8b93c'); round(g, bx + w * .465, by, w * .07, 22, 0, '#4fc36c'); round(g, bx + w / 2 + mark() * w / 2 - 3, by - 7, 6, 36, 3, '#fff');
  } };
}

export function beton(o) {
  const N = 6; let i = 0, m = null, on = false, wait = 0, shut = 0; const fresh = () => { m = { w: .35 + random() * .4, to: .45 + random() * .4, v: 0, y: 0 }; }; fresh(); const speed = () => .30 / (.55 + m.w) * (1 + i * .12);
  const release = () => { if (!on) return; on = false; const d = m.y - m.to, p = pour(d); m.done = true; o.add(p / N); o.pop(p === 1 ? 'Parfait' : d > 0 ? 'Ça déborde' : p > .6 ? 'Presque' : 'Pas assez', p === 1, p < .4); navigator.vibrate?.(12); wait = 1.5; };
  return { press() { if (wait <= 0 && !m.done) on = true; }, release, get m() { return m; }, get i() { return i; }, get on() { return on; }, draw(g, W, H, dt, over) {
    if (!over) { if (on) { m.v = min(1, m.v + dt * 2.2); m.y += speed() * m.v * dt; if (m.y > m.to + .12) release(); } if (m.done && (wait -= dt) <= 0) { if (++i >= N) { m.done = false; wait = 9; o.end(); } else fresh(); } } shut += ((on ? 1 : 0) - shut) * min(1, dt * 12); sky(g, W, H);
    const w = min(W * .8, 560) * m.w + 60, h = H * .34, x = (W - w) / 2, b = H * .88, top = b - h; round(g, x - 14, top - 8, 14, h + 14, 2, '#b98a4e'); round(g, x + w, top - 8, 14, h + 14, 2, '#b98a4e'); round(g, x - 14, b, w + 28, 14, 2, '#a5783f'); g.fillStyle = '#6e5a45'; g.fillRect(x, top, w, h); g.strokeStyle = '#7b8389'; g.lineWidth = 3; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x, b - h * k * .19); g.lineTo(x + w, b - h * k * .19); g.stroke(); }
    const f = h * min(1.06, m.y); g.fillStyle = '#a7aaa8'; g.beginPath(); g.moveTo(x, b); g.lineTo(x, b - f); for (let k = 0; k <= 16; k++) g.lineTo(x + w * k / 16, b - f + (on ? 3 * sin(k * 1.7 + performance.now() / 90) : 0)); g.lineTo(x + w, b); g.fill(); g.fillStyle = '#c3c6c4'; if (f > 3) g.fillRect(x, b - f, w, 3);
    const ly = b - h * m.to; g.setLineDash([12, 8]); g.strokeStyle = '#ffdf3f'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 24, ly); g.lineTo(x + w + 24, ly); g.stroke(); g.setLineDash([]);
    round(g, W / 2 - 70, -10, 140, H * .20, 10, '#e0912f'); g.fillStyle = '#3b4248'; g.beginPath(); g.moveTo(W / 2 - 34, H * .19); g.lineTo(W / 2 + 34, H * .19); g.lineTo(W / 2 + 15, H * .28); g.lineTo(W / 2 - 15, H * .28); g.fill(); if (shut > .05) { g.fillStyle = '#a7aaa8'; const q = 13 * shut; g.fillRect(W / 2 - q, H * .28, q * 2, b - f - H * .28); }
    for (let k = 0; k < N; k++) round(g, W / 2 - N * 11 + k * 22, H * .945, 14, 14, 3, k < i ? '#4fc36c' : k === i ? '#ffdf3f' : '#0004');
  } };
}

export function niveau(o) {
  const N = 4, HOLD = 3.6; let i = 0, a = .5, v = 0, side = 0, held = 0, wait = 0, t = 0, gust = 0, push = 0; const good = () => abs(a) < .13;
  return { press(x, W) { side = x < W / 2 ? -1 : 1; }, release() { side = 0; }, get a() { return a; }, get i() { return i; }, get held() { return held; }, draw(g, W, H, dt, over) {
    if (!over && i < N) { t += dt; if (wait > 0) { if ((wait -= dt) <= 0) { a = (random() < .5 ? -1 : 1) * (.45 + random() * .3); v = 0; held = 0; } } else { if ((gust -= dt) < 0) { gust = .7 + random() * 1.1; push = (random() - .5) * (1.1 + i * .45); } v += (push + side * 2.6 + a * .35) * dt; v *= Math.exp(-dt * 1.5); a = clamp(a + v * dt, -1, 1); if (abs(a) === 1) v *= -.2; if (good()) { held += dt; o.add(dt / HOLD / N); } if (held >= HOLD) { o.pop('Vissée', true); navigator.vibrate?.(20); wait = .9; v = 0; if (++i >= N) { o.end(); } } } }
    sky(g, W, H); const L = min(W * .86, 700), cx = W / 2, cy = H * .60, r = a * .22; round(g, cx - L * .42 - 14, cy + 20, 28, H, 3, '#7a8288'); round(g, cx + L * .42 - 14, cy + 20, 28, H, 3, '#7a8288'); g.save(); g.translate(cx, cy); g.rotate(wait > 0 ? 0 : r); round(g, -L / 2, -20, L, 40, 3, '#b4492c'); g.fillStyle = '#d2694a'; g.fillRect(-L / 2, -20, L, 7); g.fillStyle = '#8d351e'; g.fillRect(-L / 2, 13, L, 7); for (const e of [-.42, .42]) for (const q of [-9, 9]) { g.fillStyle = '#2d3338'; g.beginPath(); g.arc(L * e + q, 0, 4, 0, 7); g.fill(); } g.restore(); g.strokeStyle = '#2b2d30'; g.lineWidth = 2; for (const e of [-.3, .3]) { g.beginPath(); g.moveTo(cx, -10); g.lineTo(cx + L * e, cy - 20 + sin(r) * L * e); g.stroke(); }
    const w = min(W * .62, 380), h = 46, x = cx - w / 2, y = H * .27; round(g, x - 26, y - 10, w + 52, h + 20, 8, '#e0b52c'); round(g, x, y, w, h, h / 2, '#b9e86a'); g.fillStyle = '#ffffff66'; g.fillRect(x + 20, y + 6, w - 40, 6); const zone = w / 2 * .13 + 26; g.strokeStyle = '#1d2a12'; g.lineWidth = 3; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(cx + e * zone, y); g.lineTo(cx + e * zone, y + h); g.stroke(); } g.fillStyle = good() || wait > 0 ? '#f4ffe0' : '#ffe3c9'; g.strokeStyle = '#6b8f35'; g.beginPath(); g.ellipse(cx - (wait > 0 ? 0 : a) * (w / 2 - 26), y + h / 2, 24, 15, 0, 0, 7); g.fill(); g.stroke();
    round(g, x, y + h + 18, w, 10, 5, '#0004'); round(g, x, y + h + 18, max(10, w * min(1, wait > 0 ? 1 : held / HOLD)), 10, 5, '#4fc36c'); for (let k = 0; k < N; k++) round(g, cx - N * 11 + k * 22, H * .945, 14, 14, 3, k < i ? '#4fc36c' : k === i ? '#ffdf3f' : '#0004'); g.globalAlpha = .75; g.fillStyle = '#fff'; g.font = '800 44px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('◀', W * .09, H * .82); g.fillText('▶', W * .91, H * .82); g.globalAlpha = 1;
  } };
}
export const MAKE = { clous, beton, niveau };
