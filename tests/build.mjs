// The published site must hold together: one version per folder, every file it names is there, and old and new never mix.
// node tests/build.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), run = () => { execFileSync('node', ['tools/build.mjs'], { cwd: root }); return JSON.parse(readFileSync(new URL('dist/version.json', root))).v; }, v = run(), at = new URL(`dist/v/${v}/`, root), page = readFileSync(new URL('dist/index.html', root), 'utf8');
assert.equal(run(), v, 'same files, same version'); assert.deepEqual(readdirSync(new URL('dist/v/', root)), [v]);
assert.ok(page.indexOf('<base') < page.search(/(href|src)="(?!https?:|\/v\/)/), 'the base comes before any relative address');
for (const [, f] of page.matchAll(/(?:href|src)="(?!https?:|\/v\/)([^"]+)"/g)) assert.ok(existsSync(new URL(f, at)), f);
for (const f of readdirSync(at).filter(f => f.endsWith('.js'))) for (const [, g] of readFileSync(new URL(f, at), 'utf8').matchAll(/(?:from |import\(|fetch\()'(\.\/|(?=[a-z]+\.json))([\w.-]+)'/g).map(m => [0, m[2]])) assert.ok(existsSync(new URL(g, at)), `${f} asks for ${g}`);
if (existsSync(new URL('node_modules/three/', root))) for (const f of readdirSync(at).filter(f => /\.js$/.test(f) && !/^three/.test(f))) assert.ok(!/cdn\.jsdelivr/.test(readFileSync(new URL(f, at), 'utf8')), `${f} still asks another site for three.js`);
for (const f of readdirSync(new URL('public/', root)).filter(f => f.endsWith('.js'))) assert.ok(!/\bimport\((?!')/.test(readFileSync(new URL('public/' + f, root), 'utf8')), `${f}: import() needs a name written in full, the files are joined when published`);
assert.ok(!/rel="stylesheet" href="(?!https)/.test(page), 'the look is in the page');
console.log('ok version', v);
