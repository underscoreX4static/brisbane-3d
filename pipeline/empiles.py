# Two buildings of the map data in the same place: their fronts fight for the screen (stripes). A tower drawn from the ground inside its own podium now stands on it
# ("po": 1, "m": where it starts), a small building hidden in a taller one goes, and so does a copy. Only pairs whose fronts lie on each other; what is drawn by hand is left alone.
# usage: python pipeline/empiles.py [--dry]   (after build.py, relief.py and streets.py; pip install shapely) -> public/city.json, in place. Safe to run twice.
import json, math, re, sys
from collections import Counter
from shapely.geometry import Polygon, Point
from shapely.geometry.polygon import orient
from shapely.strtree import STRtree
F = 'public/city.json'; lines = open(F).read().split('\n'); D = {i: json.loads(l.rstrip(',')) for i, l in enumerate(lines) if l.startswith('{')}
# places by which the game finds a building it draws or measures itself (felix.js, mary.js, ville.js)
src = lambda f: open('public/' + f).read(); num = r'\[(-?[\d.]+), (-?[\d.]+)'
part = lambda f, a: next(l for l in src(f).split('\n') if a in l)
HAND = [Point(float(x), float(z)) for t in (part('felix.js', 'const HAND ='), part('mary.js', 'const MARY ='), part('mary.js', 'const QW ='), part('ville.js', 'const GRAND ='), src('ville.js').split('HOSTELS = [')[1].split('];')[0]) for x, z in re.findall(num, t)]
P = lambda a: list(zip(a[::2], a[1::2]))
B = [dict(k=k, r=r, g=Polygon(P(r['p']), [P(h) for h in r.get('h', [])]).buffer(0), lo=r.get('m', 0), hi=r['y']) for k, r in D.items() if r['t'] == 'b' and r.get('c') != 'roof']
def segs(g):
    for q in getattr(g, 'geoms', [g]):
        for ring in [orient(q).exterior, *orient(q).interiors]:
            c = list(ring.coords); yield from ((c[i], c[i + 1]) for i in range(len(c) - 1))
def common(a, b):      # metres of front lying on each other and facing the same way
    s = 0
    for p, q in segs(a):
        L = math.dist(p, q)
        if L < .3: continue
        ux, uz = (q[0] - p[0]) / L, (q[1] - p[1]) / L
        for u, v in segs(b):
            M = math.dist(u, v)
            if M < .3 or ((v[0] - u[0]) * ux + (v[1] - u[1]) * uz) / M < .9995 or max(abs((w[0] - p[0]) * uz - (w[1] - p[1]) * ux) for w in (u, v)) > .12: continue
            t = [(w[0] - p[0]) * ux + (w[1] - p[1]) * uz for w in (u, v)]; s += max(0, min(L, max(t)) - max(0, min(t)))
    return s
T, drop, base, n, left = STRtree([b['g'] for b in B]), {}, {}, Counter(), []
for i, a in enumerate(B):
    for j in sorted(T.query(a['g'])):
        if j <= i: continue
        b = B[j]; x = a['g'].intersection(b['g']).area
        if min(a['hi'], b['hi']) - max(a['lo'], b['lo']) < .3 or x < 2 or common(a['g'], b['g']) <= 1: continue
        c = a['g'].intersection(b['g']).representative_point(); lo, hi = (a, b) if a['hi'] <= b['hi'] else (b, a); il, ih = x / lo['g'].area, x / hi['g'].area
        if any(q['g'].contains(h) for q in (a, b) for h in HAND): n['hand'] += 1; left.append(('fait main', c, a, b)); continue
        if il > .97 and lo['lo'] >= hi['lo'] - .1: drop[lo['k']] = hi['k']; n['hidden or copy'] += 1
        elif ih > .97 and hi['hi'] - lo['hi'] >= .6: base.setdefault(hi['k'], []).append(lo); n['tower on podium'] += 1
        elif ih > .97: drop[hi['k']] = lo['k']; n['same height'] += 1
        else: n['left'] += 1; left.append(('à moitié', c, a, b))
for k, to in drop.items():      # a name is never lost
    while to in drop: to = drop[to]
    if D[k].get('n') and not D[to].get('n'): D[to]['n'] = D[k]['n']; n['name kept'] += 1
for k, L in base.items():
    L = [q for q in L if q['k'] not in drop]
    if k in drop or not L: continue
    D[k]['m'] = max(q['hi'] for q in L); D[k]['po'] = 1; n['raised'] += 1
for t, c, a, b in left: print(t, round(c.x), round(c.y), a['r'].get('n'), a['hi'], '/', b['r'].get('n'), b['hi'])
print(dict(n), len(drop), 'taken away')
if '--dry' not in sys.argv:
    out = [l if i not in D else json.dumps(D[i], separators=(',', ':'), ensure_ascii=False) + ',' for i, l in enumerate(lines) if i not in drop]
    k = max(i for i, l in enumerate(out) if l.startswith('{')); out[k] = out[k].rstrip(','); open(F, 'w').write('\n'.join(out))
