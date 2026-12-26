// Work, as three short games on one canvas: pick what is ripe, wash the plates, stack the bricks. Resolves with a score from 0 to 1, or null when you give up.
const { sin, cos, PI, min, max, abs, hypot, random, floor } = Math;
const SAY = { ferme: ['La récolte', 'Touche les fruits rouges. Pas les verts, pas les pourris.'], plonge: ['La plonge', 'Frotte chaque assiette avec le doigt.'], chantier: ['Le mur', 'Touche pour poser la brique, bien alignée.'] };
export function work(kind, look = {}) {
  return new Promise(done => {
    const [title, how] = SAY[kind], box = document.createElement('section'), c = document.createElement('canvas'), g = c.getContext('2d'), quit = document.createElement('button'), head = document.createElement('p'); box.id = 'boulot'; box.setAttribute('aria-label', title); quit.textContent = 'Abandonner'; head.innerHTML = `<b>${title}</b><span>${how}</span><em></em>`; box.append(c, head, quit); document.body.append(box);
    let W = 1, H = 1, over = false, score = 0, t0 = performance.now(), last = t0, down = null; const TIME = { ferme: 32, plonge: 30, chantier: 60 }[kind], u = min(2, devicePixelRatio || 1), size = () => { W = c.clientWidth || innerWidth; H = c.clientHeight || innerHeight; c.width = W * u; c.height = H * u; };
    size(); addEventListener('resize', size); const pops = [], pop = (x, y, t, k) => pops.push({ x, y, t, k, a: 1 });
    const end = s => { if (over) return; over = true; removeEventListener('resize', size); box.classList.add('fin'); if (s !== null) head.querySelector('em').textContent = s > .85 ? 'Super boulot !' : s > .5 ? 'Pas mal' : 'Le patron fait la tête'; setTimeout(() => { box.remove(); done(s); }, s === null ? 0 : 1100); };
    quit.onclick = () => end(null);
    /* ---------- the field ---------- */
    const plants = [], RIPE = look.fruit === 'pomme' ? ['#c9302a', '#7fae3a'] : ['#e23b26', '#6f9e36']; if (kind === 'ferme') for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) plants.push({ i, j, fruit: null, wait: random() * 2.5 }); const posOf = p => { const n = W > H ? 6 : 3, k = p.j * 6 + p.i, r = 18 / n, x = (k % n + .5) / n * W, y = H * .24 + (floor(k / n) + .5) / r * H * .68; return [x, y, min(W / n, H * .68 / r) * .42]; };
    /* ---------- the sink ---------- */
    let plate = null; const fresh = () => { plate = { d: Array.from({ length: 11 }, () => { const a = random() * 7, r = random() ** .5 * .78; return { x: cos(a) * r, y: sin(a) * r, s: .11 + random() * .12, k: 1, c: ['#8a4b22', '#b5351f', '#6b7a2a'][floor(random() * 3)] }; }), in: 0 }; }; if (kind === 'plonge') fresh();
    /* ---------- the wall ---------- */
    const wall = [], brick = { x: 0, w: .34, d: 1 }; if (kind === 'chantier') wall.push({ x: 0, w: .34 });
    const lay = () => { const top = wall.at(-1), off = brick.x - top.x, lost = min(abs(off), brick.w); if (lost >= brick.w * .95) { pop(W / 2, H * .4, 'Raté', '#ff7a5c'); score = max(0, score - .5); return; } const good = abs(off) < .018; const w = good ? brick.w : max(.10, brick.w - lost * .6); wall.push({ x: good ? top.x : top.x + off / 2, w }); score += good ? 1 : max(.25, 1 - lost * 4); pop(W / 2, H * .35, good ? 'Parfait' : 'Posée', good ? '#7dffa0' : '#ffe08a'); brick.w = w; if (wall.length > 12) end(min(1, score / 11)); };
    const hit = (x, y) => {
      if (over) return; if (kind === 'chantier') return lay(); if (kind === 'ferme') for (const p of plants) { const [px, py, r] = posOf(p), f = p.fruit; if (!f || hypot(px - x, py - y) > r * 1.05) continue; const age = f.t; p.fruit = null; p.wait = .5 + random() * 1.6; if (age > 1.1 && age < 4.2) { score++; pop(px, py, '+1', '#7dffa0'); navigator.vibrate?.(8); } else { score = max(0, score - 1); pop(px, py, age <= 1.1 ? 'Trop vert' : 'Pourri', '#ff7a5c'); } return; }
    };
    const rub = (x, y) => { if (kind !== 'plonge' || !plate || over) return; const R = min(W, H) * .30, X = (x - W / 2) / R, Y = (y - H * .56) / R; for (const d of plate.d) if (hypot(d.x - X, d.y - Y) < d.s + .16) d.k = max(0, d.k - .16); if (plate.d.every(d => d.k <= 0)) { score++; pop(W / 2, H * .35, 'Propre', '#7dffa0'); fresh(); } };
    c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture?.(e.pointerId); down = 1; hit(e.offsetX, e.offsetY); rub(e.offsetX, e.offsetY); }; c.onpointermove = e => down && rub(e.offsetX, e.offsetY); c.onpointerup = c.onpointercancel = () => { down = null; };
    const key = e => { if (e.code === 'Escape') { e.stopPropagation(); end(null); } if (e.code === 'Space' && kind === 'chantier') { e.preventDefault(); lay(); } }; addEventListener('keydown', key, true);
    const disc = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    function frame(now) {
      if (!box.isConnected) { removeEventListener('keydown', key, true); return; } const dt = max(0, min(.05, (now - last) / 1e3)), T = max(0, now - t0) / 1e3; last = now; g.setTransform(u, 0, 0, u, 0, 0);
      if (kind === 'ferme') {
        const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#8cc6ee'); s.addColorStop(.22, '#e8efdc'); s.addColorStop(.221, '#a4673a'); s.addColorStop(1, '#6d3f22'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.fillStyle = '#6c8f6a'; g.beginPath(); g.moveTo(0, H * .22); for (let i = 0; i <= 20; i++) g.lineTo(i / 20 * W, H * (.17 + .03 * sin(i * 1.3))); g.lineTo(W, H * .22); g.fill();
        for (const p of plants) { const [x, y, r] = posOf(p); g.fillStyle = '#0003'; g.beginPath(); g.ellipse(x, y + r * .95, r, r * .22, 0, 0, 7); g.fill(); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = r * (.35 + .5 * ((i * 7) % 5) / 5); disc(x + cos(a) * q * .9, y + sin(a) * q * .75, r * .34, ['#2f6b2c', '#3f8238', '#28592a'][i % 3]); } if (!over) { if (!p.fruit) { if ((p.wait -= dt) < 0) p.fruit = { t: 0 }; } else if ((p.fruit.t += dt) > 5.6) { p.fruit = null; p.wait = random() * 1.5; } } const f = p.fruit; if (f) { const k = min(1, f.t * 1.6), q = r * .42 * k; disc(x, y, q, f.t < 1.1 ? RIPE[1] : f.t < 4.2 ? RIPE[0] : '#5b3a26'); disc(x - q * .3, y - q * .35, q * .22, '#fff8'); g.fillStyle = '#2f6b2c'; g.fillRect(x - 2, y - q - 5, 4, 7); } }
        if (T > TIME) end(min(1, score / 24));
      } else if (kind === 'plonge') {
        g.fillStyle = '#7f9298'; g.fillRect(0, 0, W, H); const s = g.createRadialGradient(W / 2, H * .56, 10, W / 2, H * .56, max(W, H) * .6); s.addColorStop(0, '#a9d3dc'); s.addColorStop(1, '#4d6f79'); g.fillStyle = s; g.fillRect(W * .04, H * .18, W * .92, H * .78); for (let i = 0; i < 26; i++) disc(W * (.08 + (i * 37 % 84) / 100), H * (.24 + (i * 53 % 68) / 100) + sin(T + i) * 4, 6 + i % 5 * 4, '#ffffff44');
        plate.in = min(1, plate.in + dt * 5); const R = min(W, H) * .30 * plate.in, x = W / 2, y = H * .56; disc(x, y + 6, R * 1.02, '#0003'); disc(x, y, R, '#f7f6f1'); disc(x, y, R * .72, '#e9e7df'); disc(x, y, R * .69, '#fbfaf6'); for (const d of plate.d) if (d.k > 0) { g.globalAlpha = d.k; disc(x + d.x * R, y + d.y * R, d.s * R, d.c); g.globalAlpha = 1; }
        if (T > TIME) end(min(1, score / 8));
      } else {
        const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#79b4e0'); s.addColorStop(1, '#dfe6da'); g.fillStyle = s; g.fillRect(0, 0, W, H); const S = min(W, 620), h = min(34, H * .055), base = H * .90 + max(0, wall.length - 9) * h; g.fillStyle = '#8b8a84'; g.fillRect(0, H * .90 + max(0, wall.length - 9) * h, W, H); wall.forEach((b, i) => { const y = base - (i + 1) * h, x = W / 2 + (b.x - b.w / 2) * S; g.fillStyle = i % 2 ? '#a8492f' : '#b65638'; g.fillRect(x, y, b.w * S, h - 3); g.fillStyle = '#d8d2c6'; g.fillRect(x, y + h - 3, b.w * S, 3); });
        if (!over) { brick.x += brick.d * dt * (.42 + wall.length * .035); if (abs(brick.x) > .42) brick.d = -Math.sign(brick.x); } const y = base - (wall.length + 1) * h - 16; g.fillStyle = '#c96542'; g.fillRect(W / 2 + (brick.x - brick.w / 2) * S, y, brick.w * S, h - 3); g.strokeStyle = '#2b2d30'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 + brick.x * S, 0); g.lineTo(W / 2 + brick.x * S, y); g.stroke();
        if (T > TIME) end(min(1, score / 11));
      }
      for (const p of [...pops]) { p.a -= dt * 1.3; p.y -= dt * 46; if (p.a <= 0) { pops.splice(pops.indexOf(p), 1); continue; } g.globalAlpha = p.a; g.font = '800 22px Figtree,sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#14191e'; g.strokeText(p.t, p.x, p.y); g.fillStyle = p.k; g.fillText(p.t, p.x, p.y); g.globalAlpha = 1; }
      if (!over) head.querySelector('em').textContent = `${max(0, Math.ceil(TIME - T))} s`; requestAnimationFrame(frame);
    } requestAnimationFrame(frame); box.score = () => score; box.end = end;
  });
}
