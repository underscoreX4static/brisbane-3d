# Adds to public/places.json the EzyMarts that only OpenStreetMap knows (positions from Nominatim, © OpenStreetMap contributors).
# Run after places.py: python3 pipeline/ezymart.py
import json, math
from shapely.geometry import LineString, Point, Polygon

MISSING = [(-403, -29), (-233, 256), (-304, 89), (-44, -148), (-527, -34), (-582, 107), (-668, 1148)]  # 140 Elizabeth, 42 and 117 Albert, 10 Eagle, Queen St Mall, 181 George, 15 Tribune
STREETS = {'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian'}
flat = lambda p: list(zip(p[::2], p[1::2]))
city, data = json.load(open('public/city.json')), json.load(open('public/places.json'))
blocks = [Polygon(flat(o['p'])).buffer(0) for o in city if o['t'] == 'b' and not o.get('m') and o.get('c') != 'roof']
roads = [LineString(flat(o['p'])) for o in city if o['t'] == 'r' and o['c'] in STREETS]


def front(p):
    """The piece of wall closest to p that faces a street: x, z, normal, length."""
    best = None
    for b in blocks:
        if b.distance(p) > 25: continue
        ring = list(b.exterior.coords)
        for (ax, az), (bx, bz) in zip(ring, ring[1:]):
            wall = LineString([(ax, az), (bx, bz)]); n = wall.length
            if n < 4: continue
            w = wall.interpolate(min(max(wall.project(p), min(4, n / 2)), n - min(4, n / 2))); nx, nz = (bz - az) / n, -(bx - ax) / n
            if b.contains(Point(w.x + nx * .3, w.y + nz * .3)): nx, nz = -nx, -nz
            if any(k.contains(Point(w.x + nx * 1.5, w.y + nz * 1.5)) for k in blocks): continue
            ahead = LineString([(w.x + nx, w.y + nz), (w.x + nx * 22, w.y + nz * 22)])
            if not any(r.intersects(ahead) for r in roads): continue
            if best is None or w.distance(p) < best[0]: best = (w.distance(p), w.x, w.y, nx, nz, n)
    return best


for x, z in MISSING:
    f = front(Point(x, z))
    if not f: print('no street front near', x, z); continue
    gap, wx, wz, nx, nz, n = f
    if any(q.get('b') == 'EzyMart' and math.hypot(q['x'] - wx, q['z'] - wz) < 20 for q in data['places']): print('already there', x, z); continue
    data['places'].append(dict(n='EzyMart', k='convenience', x=round(wx, 1), z=round(wz, 1), r=2, src='osm', b='EzyMart', a=round(math.atan2(nx, nz), 3), w=round(min(12, n), 1)))
    print('added', round(wx, 1), round(wz, 1), f'{gap:.1f} m from the point')
json.dump(data, open('public/places.json', 'w'), ensure_ascii=False, separators=(',', ':'))
