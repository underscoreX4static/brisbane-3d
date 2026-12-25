# Open data -> public/places.json: real shops, services and landmarks, each put on the street front it belongs to.
# Same origin and axes as city.json (metres, x east, z south, origin = Felix Street). See places_fetch.sh for the inputs.
import json, math, re, collections as C, difflib, unicodedata
from shapely.geometry import shape, Point, LineString
from shapely.ops import unary_union, nearest_points
from shapely.strtree import STRtree
from shapely import transform
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from places_kinds import KINDS, TAX, BRANDS
LON, LAT = 153.0301, -27.4705; KX = 111320 * math.cos(math.radians(LAT)); KY = 110850
load = lambda n: json.load(open(f'data/{n}.json'))
def loc(g):
    import numpy as np
    return transform(shape(g), lambda c: np.c_[(c[:, 0] - LON) * KX, -(c[:, 1] - LAT) * KY])
at = lambda lon, lat: Point((lon - LON) * KX, -(lat - LAT) * KY)
plain = lambda s: re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower().replace("'", '')).strip()
stats = C.Counter()

# ---- streets and buildings
SHORT = {'st': 'street', 'rd': 'road', 'tce': 'terrace', 'ter': 'terrace', 'ln': 'lane', 'ave': 'avenue', 'av': 'avenue', 'pde': 'parade', 'pl': 'place', 'sq': 'square', 'dr': 'drive', 'hwy': 'highway', 'cres': 'crescent'}
TYPES = 'street|road|terrace|lane|avenue|parade|place|square|drive|mall|quay|highway|crescent|way'
def street_key(s):
    w = [SHORT.get(x, x) for x in plain(s).split()]
    if w and w[-1] == 'mall' and len(w) > 2: w = w[:-1]
    return ' '.join(w)
streets = C.defaultdict(list); lines = []
WALK = {'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian', 'trunk'}
for s in load('segment'):
    if s['subtype'] != 'road' or s.get('class') not in WALK: continue
    if any('is_tunnel' in (f.get('values') or []) or 'is_bridge' in (f.get('values') or []) for f in s.get('road_flags') or []): continue
    g = loc(s['geometry']); lines.append(g); n = (s.get('names') or {}).get('primary')
    if n: streets[street_key(n)].append(g)
streets = {k: unary_union(v) for k, v in streets.items()}; line_tree = STRtree(lines)
B = [b for b in (loc(x['geometry']).buffer(0) for x in load('building') if not x.get('is_underground')) if b.area > 25]
B = [p for b in B for p in getattr(b, 'geoms', [b])]; tree = STRtree(B)
def address(s):
    """'Shop 1, 161 Grey Street' -> (161, 'grey street'); None when there is no street number."""
    w = ' '.join(SHORT.get(x, x) for x in plain(re.sub(r'\([^)]*\)', ' ', re.sub(r'(\d)\s*[-–]\s*\d+[a-zA-Z]?', r'\1', s or ''))).split())
    m = re.findall(rf'(\d+)[a-z]? ((?:[a-z]+ ){{1,3}}?(?:{TYPES}))\b', w)
    return (int(m[-1][0]), m[-1][1]) if m else None
def upstairs(s): 
    m = re.search(r'\b(?:level|lvl|floor)\s*(\w+)', s or '', re.I)
    return bool(m and re.fullmatch(r'[1-9]\d*', m[1])) or bool(re.search(r'\bL[1-9]\d?\b|\bsuite\b|\b[1-9]\d{2,}/\d|\b(?:first|second|third) floor|\b\d+(?:st|nd|rd|th) (?:floor|level)', s or '', re.I))
def front(p, street=None):
    """Walk from the street towards the place; the first wall met is its front. Returns point, facing angle, wall length, wall id."""
    near = [i for i in tree.query(p.buffer(35)) if B[i].distance(p) < 35]
    if not near: return None
    i = min(near, key=lambda i: B[i].distance(p)); b = B[i]
    road = streets.get(street) if street else None
    if road is None or road.distance(p) > 90: road = lines[line_tree.nearest(p)]
    if road.distance(b) > 45: return None
    inside = p if b.contains(p) else nearest_points(b, p)[0]
    q = nearest_points(road, inside)[0]
    hit = LineString([q, inside]).intersection(b.exterior)
    w = nearest_points(hit, q)[0] if not hit.is_empty else nearest_points(b.exterior, q)[0]
    c = list(b.exterior.coords); best = min(range(len(c) - 1), key=lambda k: LineString(c[k:k + 2]).distance(w))
    (ax, ay), (bx, by) = c[best][:2], c[best + 1][:2]; L = math.hypot(bx - ax, by - ay)
    if L < .5: return None
    nx, nz = (by - ay) / L, -(bx - ax) / L
    if b.contains(Point((ax + bx) / 2 + nx * .3, (ay + by) / 2 + nz * .3)): nx, nz = -nx, -nz
    return dict(w=w, n=(nx, nz), L=L, a=(ax, ay), u=((bx - ax) / L, (by - ay) / L), id=(int(i), best))

# ---- candidates
def brand(n):
    for r, name, kind, *_ in BRANDS:
        if re.search(r, n, re.I): return name, kind
    return None, None
out = []
W, S, E, N = -1790, 1496, 1475, -2050     # the area downloaded by places_fetch.sh, in local metres
def add(n, kind, p, src, conf=1, street=None, num=None, rank=None, br=None, up=False):
    if W < p.x < E and N < p.y < S: out.append(dict(n=n.strip(), k=kind, p=p, src=src, conf=conf, street=street, num=num, rank=rank or KINDS[kind]['rank'], b=br, up=up))
GONE = r'\b(closed|former|formerly|coming soon|pop.?up)\b|treasury (casino|hotel|brisbane)|myer\b|^target\b'   # the Treasury casino shut in August 2024, Myer left Queen Street in 2023
NOT_A_SHOP = r'catering|wholesale|pty|consult|distribut|head office|function|\bonline\b|delivery|mobile |workshop|photograph|entertainment hire|\bdj\b|bitcoin|\batm\b|poker room|dispense bar|crew lounge|gaming floor|staff |entertainment group|goldclass|film festival|personal train|hair by|community care|porte cochere|\bbetween\b|goget'
# directories tag many offices with these kinds; the name has to say it too
MUST = {'hospital': r'hospital', 'library': r'state library|square library|public library', 'university': r'\b(qut|university|tafe)\b', 'parking': r'park', 'cinema': r'cinema|theatre|imax', 'casino': r'\bstar\b'}
seen_at = C.defaultdict(list)          # (number, street) -> positions, to place council permits that have no coordinates
raw = load('place')
for x in raw:
    a = ((x.get('addresses') or [{}])[0] or {}).get('freeform'); ad = address(a)
    if ad and x['confidence'] >= .6: seen_at[ad].append(loc(x['geometry']))
def spot(ad):
    v = seen_at.get(ad)
    if not v: return None
    m = Point(sorted(q.x for q in v)[len(v) // 2], sorted(q.y for q in v)[len(v) // 2])
    return m if ad[1] in streets and streets[ad[1]].distance(m) < 80 else None
permits = []
for f in load('food-safety-permits'):
    if f['business_address_suburb'] not in ('Brisbane City', 'Brisbane', 'Fortitude Valley', 'South Brisbane', 'Spring Hill', 'Petrie Terrace', 'Kangaroo Point'): continue
    ty = set(f['permit_name'] or []) & {'Cafe/Restaurant', 'Takeaway Food', 'Bakery/Patisserie', 'Delicatessen', 'Food Shop'}
    if ty: permits.append(dict(n=f['business_name'] or '', key=plain(f['business_name']), ad=address(f['business_address']), used=False))
by_street = C.defaultdict(list)
for f in permits:
    if f['ad']: by_street[f['ad'][1]].append(f)
FOOD = {'cafe', 'bakery', 'dessert', 'restaurant', 'fastfood', 'bar', 'pub', 'club'}
STOP = {'the', 'cafe', 'restaurant', 'bar', 'brisbane', 'city', 'cbd', 'and', 'co', 'coffee', 'grill', 'kitchen', 'street', 'st', 'pty', 'ltd', 'by', 'at', 'on', 'of', 'express', 'house', 'food', 'foods'}
def same(a, b):
    if a == b or (min(len(a), len(b)) > 4 and (a in b or b in a)): return True
    ta, tb = set(a.split()) - STOP, set(b.split()) - STOP
    return bool(ta and tb and (ta <= tb or tb <= ta)) or difflib.SequenceMatcher(None, a, b).ratio() > .82
def permit(n, ad):
    k = plain(n); hits = [f for f in (by_street.get(ad[1], []) if ad else []) if abs(f['ad'][0] - ad[0]) <= 12 and same(k, f['key'])]
    for f in hits: f['used'] = True
    return bool(hits)
for x in raw:
    n = ((x.get('names') or {}).get('primary') or '').strip(); s = x['sources'][0]; tax = (x.get('taxonomy') or {}).get('primary') or ''
    br, bk = brand(n); a = ((x.get('addresses') or [{}])[0] or {}).get('freeform') or ''; ad = address(a); up = upstairs(a)
    if not br:                          # some chains list a shop under its street name and give the chain apart
        bn = ((x.get('brand') or {}).get('names') or {}).get('primary') or ''; br, bk = brand(bn) if s['dataset'] == 'AllThePlaces' else (None, None)
    kind = TAX.get(tax) or ('restaurant' if tax.endswith('_restaurant') else None)
    if re.search(r'ez+y ?-?mart', n, re.I): kind, br, bk = 'convenience', 'EzyMart', 'convenience'      # often listed only through the ATM inside
    elif br and (kind or tax == '' or bk in ('post', 'bank', 'parking')): 
        if re.search(NOT_A_SHOP, n, re.I) or tax in ('atm', 'package_locker'): stats['atm or not a shop'] += 1; continue
        kind = bk
    else: br = None
    if not n or not kind: stats['not a public place'] += 1; continue
    if x.get('operating_status') not in (None, 'open') or re.search(GONE, n, re.I): stats['closed'] += 1; continue
    if not br and re.search(NOT_A_SHOP, n, re.I): stats['atm or not a shop'] += 1; continue
    old = (s.get('update_time') or '') < '2024-07'; conf = x['confidence']; ok = permit(n, ad) if kind in FOOD else False
    need = .2 if br == 'EzyMart' else .6 if ok else .75 if br or s['dataset'] in ('AllThePlaces', 'Uberall') else .8 if kind == 'casino' else .95 if kind in FOOD | {'hair', 'gym', 'gallery', 'theatre', 'jewelry', 'shop', 'clothing', 'university', 'library', 'hospital', 'park', 'museum'} else .9
    if conf < need or (old and not ok): stats['unsure or old'] += 1; continue
    if kind == 'hair' and re.search(r'/', a): stats['private address?'] += 1; continue
    if kind in ('hospital', 'university', 'park', 'museum', 'library') and len(n.split()) > 6: continue
    if kind == 'gym' and re.search('tafe', n, re.I): continue
    if kind in MUST and not br and not re.search(MUST[kind], n, re.I): stats['not a public place'] += 1; continue
    p = loc(x['geometry']); m = spot(ad) if ad else None
    if m and m.distance(p) > 120: p = m
    add(n, kind, p, 'permis' if ok else 'overture', conf + ok, ad and ad[1], ad and ad[0], br=br, up=up and not br)
PEOPLE = r'\b(pty|p/l|ltd|trustee|trust|holdings|group|enterprises|investments|australia|services|catering)\b'
for f in permits:                       # licensed food places that no directory lists; the name must read as a trading name
    if f['used'] or not f['ad'] or re.search(PEOPLE, f['n'], re.I): continue
    if not re.search(r'cafe|coffee|espresso|sushi|pizza|burger|kebab|grill|kitchen|bar\b|bistro|restaurant|bakery|noodle|ramen|thai|indian|korean|bbq|chicken|tea|juice|sandwich|deli|eatery|dumpling|hotel|tavern|taco|roll|pho|bagel|donut|gelato|bakehouse|canteen|dining', f['n'], re.I): continue
    p = spot(f['ad'])
    if p: 
        n = f['n'].title() if f['n'].isupper() else f['n']; k = plain(n)
        kind = 'cafe' if re.search('cafe|coffee|espresso|tea', k) else 'bakery' if 'bak' in k else 'bar' if re.search(r'\bbar\b', k) else 'pub' if re.search('hotel|tavern', k) else 'restaurant'
        add(n, kind, p, 'permis', 1.2, f['ad'][1], f['ad'][0], br=brand(n)[0])

# ---- official and landmark layers (they win over the directories)
STATE = {'Police Station': 'police', 'Police Beat Shopfront': 'police', 'Fire Station Metro': 'fire', 'Ambulance Station': 'ambulance', 'Place of Worship': 'church', 'Performing Arts Centre': 'theatre', 'Art Gallery': 'museum', 'Museum': 'museum',
         'Court House': 'court', 'Library': 'library', 'Post Office': 'post', 'Convention Centre': 'attraction', 'Local Government Chambers': 'heritage', 'Parliament House': 'heritage', 'Historic Building': 'heritage', 'Historic Site': 'monument', 'Tourist Attraction': 'attraction'}
for l in ('qld_30', 'qld_20', 'qld_60'):
    for f in load(l)['features']:
        q = f['properties']; k = STATE.get(q['feature_type']); n = q.get('name')
        if not k or not n or q.get('operational_status') not in (None, 'Operational') or re.search('soiree|scavenger|(police|naval) .*former', n, re.I): continue
        if k == 'church' and re.search('temple|mosque|synagogue|spiritual', n, re.I): k = 'worship'
        g = f['geometry']['coordinates']; g = g[0] if isinstance(g[0], list) else g
        n = {'Queensland Library': 'State Library of Queensland'}.get(n, n)
        add(re.sub(r' \(former\)', '', n), k, at(*g[:2]), 'qld', 3, br='Australia Post' if k == 'post' else None)
for f in load('public-art'):
    if f['latitude'] and f['longitude']: add(f['item_title'], 'art', at(f['longitude'], f['latitude']), 'council', 2)
for i in load('infrastructure'):
    k = {'railway_station': 'station', 'bus_station': 'busway', 'ferry_terminal': 'ferry'}.get(i['class']); n = (i.get('names') or {}).get('primary')
    if k and n: add(n, k, loc(i['geometry']).centroid, 'osm', 3)

# large places the directories get wrong: checked by hand in December 2026, placed by their street address
for n, k, ad in (('Uptown', 'mall', (91, 'queen street')), ('Wintergarden', 'mall', (171, 'queen street')), ('David Jones', 'department_store', (194, 'queen street'))):
    p = spot(ad)
    if p: add(n, k, p, 'overture', 4, ad[1], ad[0])
add('QUT Gardens Point', 'university', at(153.0293, -27.4778), 'overture', 4, rank=1)

# ---- one record per real place
out.sort(key=lambda o: (-(o['src'] in ('qld', 'council', 'osm')), -bool(o['b']), o['up'], -o['conf'])); keep = []
SAME = [{'cafe', 'restaurant', 'fastfood', 'bakery', 'bar', 'pub', 'dessert', 'club'}, {'church', 'worship', 'heritage', 'attraction', 'monument', 'museum', 'theatre', 'art', 'gallery', 'library'}, {'hotel', 'pub', 'bar'}, {'police'}, {'casino', 'hotel', 'attraction'}, {'mall', 'cinema', 'department_store'}]
grid = C.defaultdict(list)
for o in out:
    c = (int(o['p'].x // 120), int(o['p'].y // 120)); k = plain(o['n']); dup = False
    for q in (q for i in (-1, 0, 1) for j in (-1, 0, 1) for q in grid[c[0] + i, c[1] + j]):
        d = q['p'].distance(o['p'])
        if o['b'] and q['b'] == o['b'] and (d < 45 or (d < 110 and o['num'] and o['num'] == q['num'])): dup = True
        elif d < 110 and (o['k'] == q['k'] or any({o['k'], q['k']} <= s for s in SAME)) and same(k, q['key']): dup = True
        elif d < 60 and k == q['key']: dup = True
        if dup: break
    if dup: stats['duplicate'] += 1; continue
    o['key'] = k; grid[c].append(o); keep.append(o)

# ---- put each one on its wall, side by side when several share it
OPEN = {'art', 'monument', 'park', 'ferry', 'station', 'attraction'}; walls = C.defaultdict(list); rec = []
for o in keep:
    if o['k'] in OPEN: continue
    f = front(o['p'], o['street'])
    if f and not o['up']: o['f'] = f; walls[f['id']].append(o)
for v in walls.values():
    f = v[0]['f']; L = f['L']; room = max(1, int(L // 5)); v.sort(key=lambda o: (o['rank'], -bool(o['b']), -o['conf']))
    for o in v[room:]: o['f'] = None; o['in'] = 1; stats['inside'] += 1
    v = v[:room]; s = lambda o: (o['f']['w'].x - f['a'][0]) * f['u'][0] + (o['f']['w'].y - f['a'][1]) * f['u'][1]
    v.sort(key=lambda o: (s(o), o['num'] or 0)); w = min(12, L / len(v)); pos = []
    for i, o in enumerate(v): pos.append(max(s(o), pos[-1] + w if pos else w / 2))
    lim = L - w / 2
    for i in range(len(v) - 1, -1, -1): pos[i] = min(pos[i], lim); lim = pos[i] - w
    for o, t in zip(v, pos): o['q'] = (f['a'][0] + f['u'][0] * t, f['a'][1] + f['u'][1] * t); o['w'] = w; o['a'] = math.atan2(*o['f']['n'])
r = lambda v, k=1: round(v, k)
for o in keep:
    d = dict(n=o['n'], k=o['k'], x=r(o['p'].x), z=r(o['p'].y), r=o['rank'], src=o['src'])
    if o['b']: d['b'] = o['b']; d['n'] = o['b'] if o['b'] != 'Australia Post' or o['src'] != 'qld' else o['n']
    if o.get('q'): d.update(x=r(o['q'][0]), z=r(o['q'][1]), a=r(o['a'], 3), w=r(o['w']))
    elif o.get('in') or o['up']: d['in'] = 1
    if o['src'] in ('permis', 'qld', 'council'): d['v'] = 1
    rec.append(d)
rec.sort(key=lambda d: (d['r'], math.hypot(d['x'], d['z'])))
stops = [dict(n=re.sub(r'\s*\(Stop.*|, stop.*', '', s['description'], flags=re.I), no=s['hastus'], x=r(p.x), z=r(p.y)) for s in load('brisbane-bus-stops') if s['latitude'] for p in [at(s['longitude'], s['latitude'])] if W < p.x < E and N < p.y < S]
used = {d['b'] for d in rec if d.get('b')}
json.dump(dict(
    version=1, origin=[LON, LAT],
    attribution=['Places: Overture Maps Foundation (Meta, Microsoft, AllThePlaces and others, CDLA-Permissive-2.0 / CC0), Foursquare (Apache-2.0)', 'Food permits, public art, bus stops: © Brisbane City Council, CC BY 4.0', 'Emergency services, landmarks: © State of Queensland (Department of Natural Resources and Mines, Manufacturing and Regional and Rural Development)', 'Stations and ferry terminals: © OpenStreetMap contributors, ODbL'],
    kinds=KINDS, brands={n: dict(k=k, bg=bg, fg=fg) for _, n, k, bg, fg in BRANDS if n in used}, places=rec, stops=stops), open('public/places.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(rec), 'places,', sum('a' in d for d in rec), 'storefronts,', len(stops), 'bus stops,', os.path.getsize('public/places.json') // 1024, 'KB'); print(stats); print(C.Counter(d['k'] for d in rec).most_common())
