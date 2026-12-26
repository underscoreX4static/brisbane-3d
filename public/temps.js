// The day goes by: the light slides from one hour to the next, an afternoon storm comes some days, the streets shine and then dry.
// The hour comes from the clock of the device, so everybody online lives the same moment without any message.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { LOOK, hash } from './kit.js';
const { sin, cos, max, min, floor, PI, abs, exp } = Math, ss = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, C = v => new THREE.Color(v);
const TINT = ['top', 'hor', 'sun', 'ac', 'ground', 'cloud'], NUM = ['si', 'amb', 'night', 'exp', 'fog', 'vol'], own = (k, o = {}) => { const L = { ...LOOK[k], ...o }; for (const t of TINT) L[t] = C(L[t]); L.wet = L.rain = 0; return L; };
const NIGHT = own('nuit'), DAY = own('jour'), DUSK = own('soir'), DAWN = own('soir', { top: '#4f6fa8', hor: '#f1c3a0', sun: '#ffc08a', cloud: '#f7cdb4', si: 5.4, night: .22, fog: .0013, vol: .012 }), NOON = own('jour', { si: 7.8, sun: '#fff1da', top: '#2a63ac' }), STORM = own('jour', { top: '#2c3743', hor: '#77838c', sun: '#b9c4cc', si: .7, amb: 2.3, ac: '#a9b6c2', ground: '#6d6a66', cloud: '#59646e', night: .16, exp: .98, fog: .0022, vol: .02 });
const KEYS = [[0, NIGHT], [4.5, NIGHT], [5.3, DAWN], [6.8, DAY], [12, NOON], [16.6, DAY], [18.1, DUSK], [18.7, DUSK], [19.6, NIGHT], [24, NIGHT]];
export const DAYLONG = 24;      // minutes for a whole day of the game
// mode 1: a day in 24 minutes; mode 2: the real hour of Brisbane
export function clock(mode, now = Date.now()) { const m = now / 6e4; if (mode === 2) { const h = (m / 60 + 10) % 24; return { h, d: floor((m / 60 + 10) / 24), rate: 1 / 3600 }; } return { h: (m / DAYLONG * 24 + 9) % 24, d: floor((m / DAYLONG * 24 + 9) / 24), rate: 24 / (DAYLONG * 60) }; }
export const storms = d => hash(d * 5.17 + .3) < .42 ? { a: 14.6 + 1.6 * hash(d + 7), n: 1.1 + .7 * hash(d + 13) } : null;
export function skyAt({ h, d }) {
  let i = 1; while (KEYS[i][0] < h) i++; const [a, A] = KEYS[i - 1], [b, B] = KEYS[i], t = ss(0, 1, (h - a) / (b - a)), L = {}; for (const k of TINT) L[k] = A[k].clone().lerp(B[k], t); for (const k of NUM) L[k] = A[k] + (B[k] - A[k]) * t;
  // the sun of the southern hemisphere: up in the east, high in the north at noon, down in the west. The moon takes over while both are faint
  const up = h > 5.05 && h < 19.05, u = (h - 5) / 14 * PI; L.dir = up ? [cos(u), .045 + .93 * sin(u), .34 - .72 * sin(u)] : NIGHT.dir; L.si *= .02 + .98 * min(1, abs(h - 5.05) / .35) * min(1, abs(h - 19.05) / .35); L.wet = .10 * ss(18, 20, h) + .10 * (1 - ss(4, 6.5, h)); L.rain = 0; L.name = h < 4.9 || h >= 19.2 ? 'nuit' : h > 17.3 || h < 5.7 ? 'soir' : 'jour'; L.storm = 0;
  const S = storms(d); if (S) { const k = ss(S.a - .7, S.a, h) * (1 - ss(S.a + S.n, S.a + S.n + .7, h)), r = ss(S.a - .12, S.a + .10, h) * (1 - ss(S.a + S.n - .25, S.a + S.n + .15, h)); if (k > 0) { for (const q of TINT) L[q].lerp(STORM[q], k); for (const q of NUM) L[q] += (STORM[q] - L[q]) * k; } L.storm = k; L.rain = r; const end = S.a + S.n; L.wet = max(L.wet, h < end ? ss(S.a - .1, S.a + .35, h) : exp(-(h - end) * .85)); if (r > .5) L.name = 'orage'; } return L;
}
LOOK.orage = { ...LOOK.jour, rain: 1, wet: 1, night: .16 };
export const hhmm = h => `${String(floor(h)).padStart(2, '0')}:${String(floor(h % 1 * 60)).padStart(2, '0')}`;
