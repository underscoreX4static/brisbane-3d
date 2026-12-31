# Sorts what Material Maker wrote (see matieres.sh): one picture for each thing, the same names everywhere, and checks. python3 tools/pre-unity/matieres.py <folder of Material Maker>
import sys, json, hashlib, pathlib, numpy as np
from PIL import Image
raw, out = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parents[2] / 'assets-portables/matieres'; L = json.loads((out / 'matieres.json').read_text())
for k, q in L.items():
    if not (raw / f'{k}_albedo.png').exists(): continue
    pic = lambda n, m: np.asarray(Image.open(raw / f'{k}_{n}.png').convert(m)); base, orm, nor, hi = pic('albedo', 'RGB'), pic('orm', 'RGB'), pic('normal', 'RGB'), pic('heightmap', 'L'); d = out / k; d.mkdir(exist_ok=True)
    files = {'baseColor': base, 'normal': nor, 'occlusion': orm[..., 0], 'roughness': orm[..., 1], 'metallic': orm[..., 2]}      # the height stays in the .ptex: nothing uses it yet
    # no seam: the step from the last line to the first is no bigger than the biggest step inside (a joint). Green towards the top: it follows the height
    f = hi.astype(float); step = lambda a: np.abs(np.roll(a, -1, 0) - a).mean(1); seam = max(step(a)[-1] / max(.05, step(a)[:-1].max()) for a in (f, f.T)); corr = lambda a, b: 0. if a.std() < .02 or b.std() < .02 else float(np.corrcoef(a.ravel(), b.ravel())[0, 1])
    up, side = corr(np.roll(f, -1, 0) - np.roll(f, 1, 0), nor[..., 1].astype(float)), corr(np.roll(f, 1, 1) - np.roll(f, -1, 1), nor[..., 0].astype(float)); assert nor[..., 2].mean() > 200 and seam < 1.3 and up > .5 and (side > .5 or side == 0), (k, seam, up, side)
    q['couture'], q['normaleVertHaut'], q['normaleRougeDroite'], q['pixels'] = round(float(seam), 2), round(float(up), 2), round(float(side), 2), base.shape[0]; q['fichiers'] = {}
    for n, a in files.items():
        if a.min() == a.max() and n in ('metallic', 'occlusion'): a = a[:4, :4]      # one value all over: four pixels are enough
        elif n not in ('baseColor', 'normal') or k in ('asphalte', 'beton'): a = np.asarray(Image.fromarray(a).resize((512, 512), Image.BOX))      # soft pictures, and asphalt and concrete whose grain is noise: half the size is enough
        Image.fromarray(a).save(d / f'{k}_{n}.png', optimize=True); b = (d / f'{k}_{n}.png').read_bytes(); q['fichiers'][n] = {'octets': len(b), 'sha256': hashlib.sha256(b).hexdigest()[:16], 'pixels': a.shape[0], 'espace': 'sRGB' if n == 'baseColor' else 'lineaire'}
    print(k, base.shape, 'couture', q['couture'], 'vert', q['normaleVertHaut'], 'rouge', q['normaleRougeDroite'], sum(v['octets'] for v in q['fichiers'].values()) // 1024, 'Ko', 'moyennes', [int(files[n].mean()) for n in ('baseColor', 'roughness', 'occlusion', 'metallic')])
(out / 'matieres.json').write_text(json.dumps(L, indent=1, ensure_ascii=False))
