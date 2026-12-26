// "Filmer la rue": camera, position and compass of the phone, and the guide drawn over them. A page of its own: the game is closed meanwhile, which leaves its memory to the camera.
// ?essai plays a walk along Felix Street, to see the guide without going out; such a film says so in its track.
import { Guide, HOME, aim, local, osm, query, square, turn, tail } from './filmer-guide.js';
const $ = id => document.getElementById(id), { PI, min, max, abs, hypot, round } = Math, RAD = PI / 180, KEEP = 'brisbane.filme', DEMO = new URLSearchParams(location.search).has('essai');
const EAST = 11 * RAD;      // in Brisbane a compass points about 11° east of true north
const LONG = 62 * RAD, SHORT = 37 * RAD;      // what the main camera sees in 16:9 video
const load = () => { try { return JSON.parse(localStorage.getItem(KEEP)) || []; } catch { return []; } }, keep = L => { try { localStorage.setItem(KEEP, JSON.stringify(L)); } catch { /* private browsing */ } };
const S = { gps: null, raw: null, a: null, off: null, spin: 0, pace: 0, dark: false, blur: false, rec: null, parts: [], track: [], t0: 0, lock: null, film: null }; let guide = null, stream = null, last = 0, loop = 0;
const data = Promise.all(['city.json', 'valley.json'].map(f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.json(); }))).then(L => guide = new Guide(L.flat(), load())); data.catch(() => { });

/* ---------- outside the game's map ---------- */
const ROUND = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'], tiles = new Map(); let gap = '';
async function beyond([lat, lon]) {
  const [x, z] = local(lat, lon); gap = ''; if (x > HOME.x0 && x < HOME.x1 && z > HOME.z0 && z < HOME.z1) return; const q = square(lat, lon), k = q.join(), o = tiles.get(k); if (o === 1) return;
  gap = o === 0 || o === undefined || performance.now() - o > 15000 ? 'Je charge ta rue…' : 'Ta rue ne charge pas. Je réessaie…'; if (o === 0 || o > performance.now() - 15000) return; tiles.set(k, 0);
  for (const u of ROUND) try { const r = await fetch(u, { method: 'POST', body: new URLSearchParams({ data: query(q) }), signal: AbortSignal.timeout(30000) }); if (!r.ok) continue; const d = await r.json(), L = osm(d); if (d.remark && !L.length) continue; guide.add(L, true); tiles.set(k, 1); return; } catch { /* the next one */ }
  tiles.set(k, performance.now());
}

/* ---------- sensors ---------- */
function tilt(e) {
  if (e.alpha === null || e.beta === null) return; const a = aim(e.alpha, e.beta, e.gamma), c = e.webkitCompassHeading; S.a = a;
  // iPhone: alpha is smooth but starts anywhere. The compass gives the north, when the top edge of the phone really points somewhere.
  if (typeof c === 'number' && c >= 0 && (e.webkitCompassAccuracy ?? 0) >= 0 && a.flat > .35 && a.same > -.1) { const o = turn(c * RAD + EAST - a.top); S.off = S.off === null ? o : S.off + turn(o - S.off) * .03; }
  else if (e.absolute) S.off = EAST;
}
const spin = e => { const r = e.rotationRate; if (r) S.spin += (hypot(r.alpha || 0, r.beta || 0, r.gamma || 0) - S.spin) * .25; };
function where(p) { const c = p.coords, t = p.timestamp / 1000; S.raw = [c.latitude, c.longitude, c.accuracy]; S.pace = c.speed > 0 ? c.speed : 0; if (guide) S.gps = guide.fix(c.latitude, c.longitude, c.accuracy, t); }
// how sharp and how bright the picture is, on a very small copy of it
const eye = document.createElement('canvas'); eye.width = 96; eye.height = 54; const ink = eye.getContext('2d', { willReadFrequently: true }); let usual = 0;
function judge() { const v = $('v'); if (v.readyState < 2) return [0, 0]; ink.drawImage(v, 0, 0, 96, 54); const d = ink.getImageData(0, 0, 96, 54).data, g = i => d[4 * i + 1]; let m = 0, s = 0; for (let y = 1; y < 53; y++) for (let x = 1; x < 95; x++) { const i = y * 96 + x; m += g(i); s += abs(4 * g(i) - g(i - 1) - g(i + 1) - g(i - 96) - g(i + 96)); } m /= 52 * 94; s /= 52 * 94; usual = usual ? usual + (s - usual) * .03 : s; S.dark = m < 50; S.blur = s < usual * .4; return [round(m), +s.toFixed(1)]; }

/* ---------- a walk that is played, for ?essai ---------- */
const WALK = [[15.1, 67.7], [33.1, 51.6], [36.7, 42], [33.8, 33.3], [-23.2, -29.4]];
function played(t) { let d = t * 1.2; for (let i = 0; i + 1 < WALK.length; i++) { const [a, b] = WALK[i], [c, e] = WALK[i + 1], l = hypot(c - a, e - b); if (d < l || i + 2 === WALK.length) { const f = min(1, d / l); return { x: a + (c - a) * f, z: b + (e - b) * f, yaw: Math.atan2(c - a, -(e - b)) - 1.25, pitch: .3 + .42 * Math.sin(t * .9) }; } d -= l; } }

/* ---------- five times a second ---------- */
function step() {
  const now = performance.now(), dt = min(.5, (now - last) / 1000); last = now; const [light, sharp] = judge(); let q = null, h = SHORT, v = LONG;
  if (guide && !S.gps && S.raw) S.gps = guide.fix(...S.raw, Date.now() / 1000);      // the position came before the city had loaded
  if (guide && S.raw && !DEMO) beyond(S.raw);
  if (DEMO) { q = played(S.rec ? (now - S.t0) / 1000 : 0); h = LONG; v = SHORT; S.gps = { x: q.x, z: q.z, acc: 5 }; S.spin = 0; S.blur = false; }
  else if (S.gps && S.a && S.off !== null) { q = { x: S.gps.x, z: S.gps.z, yaw: turn(S.a.yaw + S.off), pitch: S.a.pitch }; if (!S.a.upright) { h = LONG; v = SHORT; } }
  const dire = (t, k = '') => { if ($('dire').textContent !== t) $('dire').textContent = t; $('dire').className = k; }; let note = DEMO ? 'Démo : une marche jouée sur Felix Street' : S.dark ? 'Il fait trop sombre : les couleurs ne seront pas bonnes' : '';
  if (S.rec) { const s = (now - S.t0) / 1000; $('temps').textContent = `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`; S.track.push([+s.toFixed(2), ...(q ? [+q.x.toFixed(2), +q.z.toFixed(2), +q.yaw.toFixed(3), +q.pitch.toFixed(3)] : [null, null, null, null]), S.a && !S.a.upright ? 1 : 0, ...(S.raw ?? [null, null, null]), round(S.spin), light, sharp]); }
  if (!guide) return dire('Chargement de la ville…'); if (!q) return dire(!S.gps ? 'Je cherche ta position…' : !S.a && now - S.since > 5000 ? 'Mouvements bloqués : recharge la page et accepte' : 'Incline le téléphone vers le sol, puis relève-le');
  if (gap) return dire(gap);
  const good = S.spin < 70 && S.gps.acc < 40 && !S.blur; guide.look({ ...q, h, v, dt, good: good && !!S.rec });
  if (S.rec) dire(...guide.say({ ...q, acc: S.gps.acc, spin: S.spin, pace: S.pace })); else dire('Appuie sur le bouton rouge pour filmer');
  $('note').hidden = !note; $('note').textContent = note; const p = guide.share(q.x, q.z, 40), r = guide.street(q.x, q.z); $('part').textContent = p === null ? 'Pas d’immeuble connu ici' : `${r?.d < 40 ? r.n : 'Ici'} : ${round(p * 100)} %`;
  const c = $('mini'), u = min(2, devicePixelRatio || 1), W = c.clientWidth * u | 0, H = c.clientHeight * u | 0; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } guide.draw(c.getContext('2d'), W, H, q);
}

/* ---------- filming ---------- */
async function open() {
  const no = t => { $('souci').textContent = t; $('oui').disabled = false; }; $('oui').disabled = true; $('souci').textContent = '';
  // iPhone only lets a page ask for the motion sensors first thing after a touch
  const ask = async C => { try { return !C?.requestPermission || await C.requestPermission() === 'granted'; } catch { return false; } }, moves = [ask(window.DeviceOrientationEvent), ask(window.DeviceMotionEvent)];
  await Promise.all(moves);      // a refusal shows as sensors that never speak, see step()
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } }); } catch { return no('La caméra est bloquée. Autorise-la pour ce site dans les réglages du navigateur, puis recharge.'); }
  $('v').srcObject = stream; $('v').play().catch(() => { }); addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', tilt); addEventListener('devicemotion', spin);
  if (!DEMO) navigator.geolocation.watchPosition(where, e => { if (e.code === 1) { $('note').hidden = false; $('note').textContent = 'La position est bloquée : autorise-la pour ce site, puis recharge'; } }, { enableHighAccuracy: true, maximumAge: 0 });
  data.catch(() => no('La ville n’a pas chargé. Vérifie ta connexion et recharge.')); $('debut').hidden = true; $('vue').hidden = false; last = S.since = performance.now(); loop = setInterval(step, 200);
}
const awake = async () => { try { S.lock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed right now */ } };
function start() {
  if (!window.MediaRecorder) { $('dire').textContent = 'Ce navigateur ne sait pas filmer. Mets-le à jour.'; return clearInterval(loop); }
  const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); S.parts = []; S.track = []; const r = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6 });
  r.ondataavailable = e => e.data.size && S.parts.push(e.data); r.onstart = () => S.t0 = performance.now(); r.onstop = end; S.t0 = performance.now(); S.rec = r; r.start(1000); $('rec').classList.add('on'); $('rec').ariaLabel = 'Arrêter'; $('sortir').hidden = true; awake();
}
function stop() { const r = S.rec; if (!r) return; S.rec = null; $('rec').classList.remove('on'); $('rec').ariaLabel = 'Filmer'; S.lock?.release?.().catch(() => { }); if (r.state !== 'inactive') r.stop(); }
function end() {
  const type = (S.parts[0]?.type || 'video/mp4').split(';')[0], mp4 = /mp4/.test(type), s = S.track.at(-1)?.[0] ?? 0, k = S.gps, name = k && guide?.street(k.x, k.z), d = new Date(), z = n => String(n).padStart(2, '0');
  const track = { v: 1, essai: DEMO || undefined, at: d.toISOString(), ua: navigator.userAgent, size: [$('v').videoWidth, $('v').videoHeight], cols: ['t', 'x', 'z', 'yaw', 'pitch', 'land', 'lat', 'lon', 'acc', 'spin', 'light', 'sharp'], rows: S.track };
  const street = name?.d < 60 ? name.n.normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-') : 'rue'; S.film = new File([...S.parts, tail(track, mp4)], `${street}-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}h${z(d.getMinutes())}.${mp4 ? 'mp4' : 'webm'}`, { type }); S.parts = [];
  const p = k && guide?.share(k.x, k.z, 40); $('bravo').textContent = p >= .9 ? 'Portion complète' : 'Vidéo prête'; $('bilan').textContent = `${round(s)} secondes, ${max(1, round(S.film.size / 1e6))} Mo.${p !== null && p !== undefined ? ` Autour de toi, ${round(p * 100)} % des façades sont bien filmées.` : ''}`; $('suite').textContent = ''; $('vue').hidden = true; $('fin').hidden = false;
}
async function save() {
  const f = S.film, ok = () => { if (!DEMO && guide) keep(guide.finished()); $('suite').textContent = 'Garde le fichier tel quel : ton trajet est dedans. Ne le recoupe pas et ne l’envoie pas par une messagerie qui compresse.'; };
  if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return ok(); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60e3); ok();
}
$('oui').onclick = open; $('rec').onclick = () => S.rec ? stop() : start(); $('garder').onclick = save; $('encore').onclick = () => { $('fin').hidden = true; $('vue').hidden = false; $('sortir').hidden = false; $('temps').textContent = ''; $('v').play().catch(() => { }); };
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }); addEventListener('beforeunload', e => { if (S.rec) e.preventDefault(); });
window.filmer = { S, get guide() { return guide; } };
