// Runs by itself before every deploy (see wrangler.jsonc). Puts the site in its own folder, dist/v/<version>/, so that
// a page only ever loads files of one version, even when an update goes online while it loads.
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const src = new URL('../public/', import.meta.url), out = new URL('../dist/', import.meta.url), files = readdirSync(src).filter(f => f !== '_headers').sort(), h = createHash('sha256');
for (const f of files) h.update(f).update(readFileSync(new URL(f, src))); h.update(readFileSync(new URL(import.meta.url))); const v = h.digest('hex').slice(0, 10), dir = new URL(`v/${v}/`, out);
rmSync(out, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); for (const f of files) if (f !== 'index.html') cpSync(new URL(f, src), new URL(f, dir));
// three.js is served with the game: some VPNs and blockers cut the other site it comes from, and then nothing starts
const CDN = /https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/build\/(three\.module\.min\.js)/g, lib = new URL('../node_modules/three/build/three.module.min.js', import.meta.url);
if (existsSync(lib)) { cpSync(lib, new URL('three.module.min.js', dir)); for (const f of files.filter(f => f.endsWith('.js'))) { const at = new URL(f, dir), s = readFileSync(at, 'utf8'); if (CDN.test(s)) writeFileSync(at, s.replace(CDN, './$1')); CDN.lastIndex = 0; } files.push('three.module.min.js'); } else console.warn('three.js not installed: left on its own site');
// 125 small files, and one lost on the way stops everything: they are put together in a single one.
// Without esbuild (it comes with wrangler) the files are served as they are
let first = files.filter(f => f.endsWith('.js'));
try {
  const { build } = await import('esbuild'), to = fileURLToPath(new URL('jeu.js', dir));
  await build({ entryPoints: [fileURLToPath(new URL('main.js', dir))], bundle: true, format: 'esm', outfile: to, target: 'es2022', minifyWhitespace: true, logLevel: 'error' });
  const n = first.length; for (const f of first) rmSync(new URL(f, dir)); cpSync(to, new URL('main.js', dir)); rmSync(to); first = ['main.js']; console.log(`1 script instead of ${n}`);
} catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; console.warn('esbuild not installed: files served one by one'); }
// the look of the page is in the page: it can no longer be missing
const styled = html => html.replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g, (_, f) => `<style>${readFileSync(new URL(f, src), 'utf8')}</style>`);
const page = styled(readFileSync(new URL('index.html', src), 'utf8')), mark = '<meta charset="utf-8">'; if (!page.includes(mark)) throw Error('index.html: ' + mark + ' not found');
// everything is fetched up front, so nothing is left to load after the start
const early = first.map(f => `<link rel="modulepreload" href="${f}">`).join('');
writeFileSync(new URL('index.html', out), page.replace(mark, () => `${mark}\n<base href="/v/${v}/" data-version="${v}">${early}`));
writeFileSync(new URL('version.json', out), JSON.stringify({ v }));
writeFileSync(new URL('_headers', out), readFileSync(new URL('_headers', src), 'utf8').trimEnd() + '\n/v/*\n  Cache-Control: public, max-age=31536000, immutable\n');
console.log(`version ${v}, ${files.length} files`);
