// npm test: everything that needs neither a browser nor a running server, one after the other. One that fails does not hide the next.
import { spawnSync } from 'node:child_process';
const L = ['tools/build.mjs', 'tests/build.mjs', 'tests/rules.mjs', 'tests/table21.mjs', 'tests/telephone.mjs', 'tests/filons.mjs', 'tests/filons-serveur.mjs', 'tests/dons.mjs', 'tests/pace.mjs'], bad = [];
for (const f of L) { const r = spawnSync(process.execPath, ['--no-warnings', f], { encoding: 'utf8', timeout: 120e3 }); console.log(r.status ? 'NON' : 'ok ', f); if (r.status) { bad.push(f); console.log((r.stdout + r.stderr).split('\n').slice(-25).join('\n')); } }
if (bad.length) { console.error(`${bad.length} sur ${L.length} : ${bad.join(', ')}`); process.exit(1); }
