// Money given by hand, at the owner's request: each line is paid once, on the bank account of one single player, when the world starts.
import { openAccount } from '../public/trade.js';
const GIFTS = [{ id: '2026-12-27-drice', who: 'chauffeur', name: /^dri/i, n: 12000 }];
// among those who play this character: the one who goes by the name, else the one who has played the longest
export function find(sql, g) { const L = sql.exec('SELECT id, name, data FROM players').toArray().map(r => ({ id: r.id, name: r.name, d: JSON.parse(r.data) })).filter(r => r.d.who === g.who && r.d.inv), rank = r => (g.name.test(r.name) ? 1e15 : 0) + (r.d.inv.vie?.t ?? 0); return L.sort((a, b) => rank(b) - rank(a))[0]; }
export function give(sql, gifts = GIFTS) {
  sql.exec('CREATE TABLE IF NOT EXISTS dons (id TEXT PRIMARY KEY, joueur TEXT, n INTEGER)');
  for (const g of gifts) {
    if (sql.exec('SELECT id FROM dons WHERE id = ?', g.id).toArray().length) continue;
    const o = find(sql, g); if (!o) continue; openAccount(o.d.inv); o.d.inv.banque += g.n; sql.exec('INSERT INTO dons VALUES (?, ?, ?)', g.id, o.id, g.n); sql.exec('UPDATE players SET data = ? WHERE id = ?', JSON.stringify(o.d), o.id);
  }
}
