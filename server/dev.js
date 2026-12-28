// Dev mode: whoever has the owner's code sees every character of the city and can play any of them. Only the SHA-256 of the code is written here.
// To turn it off: empty CODE. The passes it gave stop working at once; the players' own keys never change.
const CODE = '3448a5ddc7903f7652b9b213377b4d5c2e83c40ada9ab9d69f08a5250a28d1f8';
// env.DEV: the SHA-256 of another code, for the tests
export const master = (env, tok) => { const c = env.DEV ?? CODE; return !!c && tok === c; };
export const setup = sql => sql.exec('CREATE TABLE IF NOT EXISTS passes (tok TEXT PRIMARY KEY, id TEXT, at INTEGER)');
export const pass = (sql, env, tok) => (env.DEV ?? CODE) ? sql.exec('SELECT id FROM players WHERE id = (SELECT id FROM passes WHERE tok = ?)', tok).toArray()[0] : undefined;
export const give = (sql, tok, id) => { sql.exec('DELETE FROM passes WHERE at < ?', Date.now() - 30 * 864e5); sql.exec('INSERT INTO passes VALUES (?, ?, ?)', tok, id, Date.now()); };
export const CAR = 'triche';      // the cheat car (berlines.js)
export const list = (sql, on) => sql.exec('SELECT id, name, data, seen FROM players ORDER BY seen DESC').toArray().map(r => {
  const d = JSON.parse(r.data); return { id: r.id, n: r.name, who: d.who, look: d.look, cash: d.inv?.jetons ?? 0, banque: d.inv?.banque ?? 0, autos: d.inv?.autos?.length ?? 0, seen: r.seen, on: on(r.id) };
});
