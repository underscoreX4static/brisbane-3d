// Runs by itself before every deploy (see wrangler.jsonc). Puts the site in its own folder, dist/v/<version>/, so that
// a page only ever loads files of one version, even when an update goes online while it loads.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const src = new URL('../public/', import.meta.url), out = new URL('../dist/', import.meta.url), files = readdirSync(src).filter(f => f !== '_headers').sort(), h = createHash('sha256');
for (const f of files) h.update(f).update(readFileSync(new URL(f, src))); const v = h.digest('hex').slice(0, 10), dir = new URL(`v/${v}/`, out);
rmSync(out, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); for (const f of files) if (f !== 'index.html') cpSync(new URL(f, src), new URL(f, dir));
const page = readFileSync(new URL('index.html', src), 'utf8'), mark = '<meta charset="utf-8">'; if (!page.includes(mark)) throw Error('index.html: ' + mark + ' not found');
// everything is fetched up front, so nothing is left to load after the start
const early = files.filter(f => f.endsWith('.js')).map(f => `<link rel="modulepreload" href="${f}">`).join('');
writeFileSync(new URL('index.html', out), page.replace(mark, `${mark}\n<base href="/v/${v}/" data-version="${v}">${early}`));
writeFileSync(new URL('version.json', out), JSON.stringify({ v }));
writeFileSync(new URL('_headers', out), readFileSync(new URL('_headers', src), 'utf8').trimEnd() + '\n/v/*\n  Cache-Control: public, max-age=31536000, immutable\n');
console.log(`version ${v}, ${files.length} files`);
