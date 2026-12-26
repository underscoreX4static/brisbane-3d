// Spare keys: when a player has lost the key of a character, the owner of the game can give a new one. Only its SHA-256 is written here; the key itself is in the link sent to that player. The old keys go on working.
import { find } from './dons.js';
const SPARE = [{ tok: '5a5f196fcfc43d1240e7da13e64303efdacb41e3cd8d1e64400be1933328c14a', who: 'chauffeur', name: /^dri/i, gift: '2026-12-27-drice' }];
export function spare(sql, list = SPARE) {
  sql.exec('CREATE TABLE IF NOT EXISTS cles (tok TEXT PRIMARY KEY, id TEXT)');
  for (const k of list) {
    if (sql.exec('SELECT id FROM cles WHERE tok = ?', k.tok).toArray().length) continue;
    // the same player as the gift, else chosen the same way
    const g = sql.exec('SELECT joueur FROM dons WHERE id = ?', k.gift ?? '').toArray()[0]?.joueur, id = g && sql.exec('SELECT id FROM players WHERE id = ?', g).toArray()[0]?.id || find(sql, k)?.id;
    if (id) sql.exec('INSERT INTO cles VALUES (?, ?)', k.tok, id);
  }
}
export const holds = (sql, tok) => sql.exec('SELECT id FROM players WHERE tok = ?', tok).toArray()[0] ?? sql.exec('SELECT id FROM players WHERE id = (SELECT id FROM cles WHERE tok = ?)', tok).toArray()[0];
