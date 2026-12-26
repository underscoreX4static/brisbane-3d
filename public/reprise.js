// Picking up where the page died: what one was in the middle of (a mission, a delivery, Uber, a car, a gun in hand, a destination) is noted every two seconds, and given back after a reload.
import { parse } from './roues.js';
const KEEP = 'brisbane.reprise', LIFE = 15 * 60e3, nap = ms => new Promise(r => setTimeout(r, ms));
let was = null; try { was = JSON.parse(localStorage.getItem(KEEP)); } catch { /* private browsing */ }
export async function start(city, online) {
  const { me, route } = city, who = () => online.me?.who; let on = false;
  const note = () => { if (!on || !who() || !online.id) return; const R = city.jobs?.saved?.(), t = city.vie?.trip, to = !route.roam && route.path && route.to; const s = { at: Date.now(), who: who(), gun: city.play.mode === 'gun', car: me.car || null, uber: !!city.jobs?.uber, mission: R || null, trip: t ? { id: t.p.id, left: t.end - performance.now(), pay: t.pay } : null, to: to && !R && !t ? { x: to.x, z: to.z, n: to.n } : null }; try { localStorage.setItem(KEEP, JSON.stringify(s)); } catch { /* full or private */ } };
  setInterval(note, 2000); addEventListener('pagehide', note);
  try {
    for (let i = 0; i < 1200 && !(who() && online.id && city.vie && city.jobs && city.roues); i++) await nap(100); const s = was; was = null; if (!s || s.who !== who() || !(Date.now() - s.at < LIFE)) return; await nap(1200); if (city.room || city.race?.now) return;
    let back = false; if (s.car && !me.car) { const own = parse(s.car) ? city.roues.mine?.k === s.car || online.me.inv.vol?.k === s.car : online.may?.(s.car); if (own) { if (parse(s.car)) await city.roues.deliver(s.car); else await city.enterCar(s.car); back = true; } }
    if (s.mission) back = city.jobs.resume(s.mission) || back; else if (s.trip) back = city.vie.resume(s.trip) || back; else if (s.uber) { city.jobs.setUber(true); back = true; }
    if (s.gun && !me.car && !city.play.mode) { city.play.set('gun'); back = true; } if (s.to && !route.path) { city.go(s.to); back = true; } if (back) setTimeout(() => city.tip('On reprend là où tu en étais.', 4000), 700);
  } catch (e) { console.error(e); } finally { on = true; }
}
