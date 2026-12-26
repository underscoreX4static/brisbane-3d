// What must not be lost when the page closes in the middle of something: the mission under way. Why it closed is kept by boite.js.
const KEY = 'brisbane.reprise', FRESH = 20 * 60e3, get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing */ } };
export const keep = {
  save(o) { put(KEY, { ...o, at: Date.now() }); }, clear() { put(KEY, null); },
  take(who) { const o = get(KEY); if (!o || o.who !== who || !Array.isArray(o.p) || !(Date.now() - o.at < FRESH)) return null; return o; },
};
