// What must not be lost when the page closes in the middle of something: the mission under way, and why the page closed.
const KEY = 'brisbane.reprise', LIFE = 'brisbane.veille', LOG = 'brisbane.pannes', FRESH = 20 * 60e3, get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing */ } };
export const keep = {
  save(o) { put(KEY, { ...o, at: Date.now() }); }, clear() { put(KEY, null); },
  take(who) { const o = get(KEY); if (!o || o.who !== who || !Array.isArray(o.p) || !(Date.now() - o.at < FRESH)) return null; return o; },
};
/* ---------- why the page closed: shown under Réglages, so that it can be told ---------- */
export const WHY = { image: 'Le téléphone a coupé l’image', version: 'Nouvelle version, touché par toi', memoire: 'Fermée par le téléphone, sans doute la mémoire' };
export const faults = () => get(LOG) ?? [];
let now = () => '';
export const because = why => put(LIFE, { ...get(LIFE), at: Date.now(), doing: now(), why });
export function watch(doing) {
  now = doing;   const last = get(LIFE); if (last && (last.why || !last.shut) && Date.now() - last.at < 90e3) put(LOG, [{ at: last.at, why: last.why ?? 'memoire', doing: last.doing }, ...faults()].slice(0, 5));
  const beat = () => put(LIFE, { at: Date.now(), doing: doing() }); beat(); setInterval(() => { if (!document.hidden) beat(); }, 4000);
  addEventListener('pagehide', () => { const o = get(LIFE); if (o) put(LIFE, { ...o, shut: true }); }); addEventListener('pageshow', e => { if (e.persisted) beat(); });
  document.addEventListener('visibilitychange', () => { const o = get(LIFE); if (o) put(LIFE, { ...o, at: Date.now(), shut: document.hidden }); });      // closed in the background is not a fault
}
