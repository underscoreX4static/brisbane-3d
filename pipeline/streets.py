# Streets Beach, the Boat Pool and Aquativity (South Bank) -> public/streets.json, and room made for them in public/city.json
# usage: python3 pipeline/streets.py   (pip install numpy scipy shapely; can be run again on its own output)
# Outlines: OpenStreetMap (pipeline/streets_osm.py), redrawn by eye over the 10 cm aerial photo of the State of Queensland (CC BY 4.0).
# Heights: public/relief.json (laser). Depths: 1.8 m in the middle, 1.1 m at both ends and in the Boat Pool (Surf Life Saving Queensland manual).
import json, math
import numpy as np
from scipy import ndimage
from scipy.spatial import Delaunay
from shapely.geometry import Polygon, LineString, MultiPolygon, Point, box
from shapely.ops import unary_union
from shapely.prepared import prep
from shapely import contains_xy
CITY, OUT = 'public/city.json', 'public/streets.json'; PAVE = .15
A = lambda *p: [(-745 + x / 10, 770 + y / 10) for x, y in p]          # pixels of three 120 x 95 m crops of the aerial photo -> metres of the game
B = lambda *p: [(-690 + x / 10, 850 + y / 10) for x, y in p]
C = lambda *p: [(-690 + x / 10, 920 + y / 10) for x, y in p]
P = lambda *r: Polygon([q for s in r for q in s]).buffer(0)
smooth = lambda g, r=.6: g.buffer(r).buffer(-2 * r).buffer(r)
WM, WB = -.85, .02                                                     # water of the beach, water of the Boat Pool (which is higher)

boat = smooth(P(A((113,250),(125,205),(150,165),(190,125),(240,97),(290,85),(350,84),(410,92),(455,118),(462,135),(480,160),(502,190),(512,215),(505,300),(478,300),(440,298),(400,310),(365,345),(338,395),(335,420),(345,455),(352,500),(378,550),(400,568),(395,605),(385,620),(330,592),(280,568),(230,520),(190,470),(155,415),(135,370),(125,320),(122,285))))
ledge = P(A((90,262),(125,205),(150,165),(190,125),(240,97),(290,80),(300,128),(240,150),(200,175),(165,215),(153,262)))
island = smooth(P(A((478,297),(540,310),(560,345),(566,375),(556,400),(545,420),(548,460),(540,520),(530,545),(500,570),(460,580),(440,575),(400,565),(378,550),(352,500),(345,455),(335,420),(338,395),(365,345),(400,310),(440,298))))
shoreW = A((445,664),(520,672),(585,688),(650,712),(715,740),(770,775),(830,825),(880,880),(920,940)) + B((410,205),(435,270),(455,330),(462,380),(462,440),(455,500),(435,550),(405,600),(390,645),(388,690))
south = B((400,712),(440,715),(430,660),(455,630),(500,625),(540,612),(590,600),(640,590),(690,610),(712,640),(690,680),(680,700),(690,715),(725,724),(735,690),(740,665),(760,640),(785,625))
east = B((770,590),(740,545),(700,520),(690,470),(664,450))
rimE = B((662,425),(672,375),(680,320),(688,250),(686,190),(675,130),(660,70),(640,20)) + A((1178,800),(1130,725),(1080,680),(1020,640),(960,605),(900,578),(850,558),(805,548))
shoreE = A((803,520),(790,490),(740,480),(700,460),(675,430),(668,400),(660,365),(640,345),(600,335))
north = A((575,330),(552,318),(560,345),(566,375),(556,400),(545,420),(548,460),(540,520),(530,545),(500,570),(460,580),(442,576),(436,640))
main = smooth(P(shoreW, south, east, rimE, shoreE, north).difference(island), .3)
bridgeN = P(A((508,195),(552,212),(540,316),(515,312),(470,300),(452,262),(500,236)))
bridgeS = P(A((398,560),(442,570),(434,645),(366,628),(388,600)))
bridgeW = P(A((80,253),(153,256),(152,292),(80,292)))
walk = P(A((478,297),(515,305),(505,375),(503,432),(480,452),(472,486),(438,480),(442,572),(400,562),(405,500),(420,440),(455,440),(470,360)))
beach = P(shoreW, B((400,712),(340,702),(305,650),(300,600),(295,500),(285,400),(275,360),(262,310),(258,270),(250,220),(215,180),(160,172),(90,147),(40,102)), A((570,900),(545,850),(520,800),(455,747),(432,655)))
beach2 = P(shoreE[::-1], A((806,548),(850,556),(900,576),(928,580),(945,545),(900,500),(840,440),(800,410),(735,405),(700,368),(660,332),(600,322)))
isleS = P(south[1:13], B((650,662),(555,700),(555,755),(545,790),(515,803),(480,785),(468,765),(465,722))).union(P(B((600,755),(660,752),(655,768),(620,775))))
isleE = P(B((735,690),(740,665),(760,636),(800,630),(803,725),(745,732)))
deckS = P(B((386,708),(440,715),(465,722),(468,772),(394,754))).union(P(B((555,700),(650,662),(684,702),(692,716),(735,735),(745,748),(725,769),(660,752),(600,760),(552,757))))
deckE = P([(-636.5,839.4),(-634,836.5),(-629,842),(-625,846.5),(-620,850),(-617.5,857),(-615.5,863.5),(-621.6,863.5),(-624,856),(-626.8,850),(-631,843.4)])
splash = smooth(P(C((388,50),(470,75),(500,95),(540,95),(560,62),(600,60),(660,55),(725,68),(750,95),(700,120),(690,150),(740,230),(760,290),(725,320),(640,370),(645,330),(610,250),(620,200),(600,150),(545,125),(490,145),(480,180),(455,200),(410,185),(395,120))))
rim = LineString(rimE).buffer(1.0)
rimB = boat.buffer(.55)
# the paving around: river promenade, its boardwalk, the plaza of the Boat Pool, the walk under the Grand Arbour
prom = P(A((640,-60),(660,20),(715,130),(800,190),(840,262),(885,305),(970,390),(1062,490),(1112,600),(1210,720)), B((735,60),(765,135),(835,272),(850,305),(882,350),(885,400),(918,500),(930,600),(975,690),(1062,700),(1056,590),(1045,490),(995,400),(970,280),(910,130),(842,-5)), A((1200,520),(1100,390),(980,270),(915,170),(800,95),(700,-20)))
edge = P(A((965,285),(1080,400),(1190,535)), B((815,-15),(880,130),(938,280),(962,380),(1000,390),(975,280),(915,130),(850,-5)), A((1210,520),(1100,385),(985,270)))
plaza = P(A((85,-20),(210,20),(330,30),(420,60),(470,110),(530,190),(520,240),(440,640),(300,640),(90,615),(50,560),(95,480),(98,400),(60,340),(80,250),(110,130)))
way = unary_union([LineString(list(zip(o['p'][::2], o['p'][1::2]))) for o in json.load(open(CITY)) if o['t'] == 'r' and o.get('n') == 'Grand Arbour' and o.get('c') == 'footway' and all(815 < z < 992 for z in o['p'][1::2]) and all(-745 < x < -650 for x in o['p'][::2])]).buffer(2.7)
apron = P(B((300,640),(340,702),(400,712),(392,760),(400,900),(410,960),(300,960),(312,800)))
# who wins where two overlap, first to last
order = [('deck', unary_union([bridgeN, bridgeS, bridgeW, walk, deckS])), ('rock', unary_union([island, isleS, isleE])), ('main', main), ('boat', boat), ('rim', rim.union(rimB)), ('timber', deckE), ('sand', beach.union(beach2)), ('splash', splash)]
taken, kinds = Polygon(), {}
for k, g in order:
    kinds[k] = g.difference(taken).buffer(-.02).buffer(.02); taken = taken.union(g)
zone = unary_union([unary_union([g for _, g in order]).buffer(2.6), prom, edge, plaza, way, apron, box(-664, 850, -655, 920).intersection(beach.buffer(9))]).buffer(3).buffer(-3)
zone = Polygon(zone.exterior) if zone.geom_type == 'Polygon' else unary_union([Polygon(q.exterior) for q in zone.geoms])

LINES = open(CITY).read(400).count('\n') > 0; raw = json.load(open(CITY)); raw = [o for o in raw if not o.get('sb') and not (o['t'] == 'b' and o.get('c') == 'shelter' and abs(o['p'][0] + 703) < 6 and abs(o['p'][1] - 815) < 6)]      # that shelter is one of the sails
solid = unary_union([Polygon(list(zip(o['p'][::2], o['p'][1::2]))).buffer(0) for o in raw if o['t'] == 'b' and o.get('c') != 'roof' and abs(o['p'][0] + 670) < 90 and abs(o['p'][1] - 860) < 120])
river = [Polygon(list(zip(o['p'][::2], o['p'][1::2]))).buffer(0) for o in raw if o['t'] == 'w' and len(o['p']) > 600][0]
zone = zone.difference(solid.buffer(.4)).difference(river.buffer(.5)); zone = max(zone.geoms, key=lambda g: g.area) if zone.geom_type != 'Polygon' else zone
for k in kinds: kinds[k] = kinds[k].intersection(zone)
kinds['wood'] = edge.intersection(zone).difference(unary_union(list(kinds.values()))); kinds['prom'] = unary_union([prom, way]).intersection(zone).difference(unary_union(list(kinds.values()))).difference(plaza.difference(way))
kinds['pave'] = zone.difference(unary_union(list(kinds.values())))

# ---- the lie of the land, on a half metre grid
R = json.load(open('public/relief.json')); dm = np.array(R['dm'], float).reshape(-1, R['cols']) / 10
X0, Z0, W, H, S = -752, 756, 176, 244, 2
xs = X0 + np.arange(W * S + 1) / S; zs = Z0 + np.arange(H * S + 1) / S; XX, ZZ = np.meshgrid(xs, zs)
land = ndimage.map_coordinates(dm, [(ZZ - R['z0']) / R['step'], (XX - R['x0']) / R['step']], order=1) + PAVE
inn = lambda g: contains_xy(g, XX, ZZ) if not g.is_empty else np.zeros(XX.shape, bool)
line = lambda pts: LineString(pts)
def dist(g):                                                          # metres to a line, everywhere on the grid
    m = inn(g.buffer(.36)); return ndimage.distance_transform_edt(~m) / S
soft = np.minimum(dist(line(shoreW)), np.minimum(dist(line(shoreE)) * .9, dist(line(east)) * 1.6))
laneN, laneS = (A((800,550),(715,745))), (B((462,405),(664,425)))
side = lambda l: (XX - l[0][0]) * (l[1][1] - l[0][1]) - (ZZ - l[0][1]) * (l[1][0] - l[0][0])
mid = lambda v: 1 / (1 + np.exp(-v))
dn = -side(laneN) / math.dist(*laneN); ds = side(laneS) / math.dist(*laneS)
if dn[int((860 - Z0) * S), int((-640 - X0) * S)] < 0: dn = -dn
if ds[int((860 - Z0) * S), int((-640 - X0) * S)] < 0: ds = -ds
most = 1.1 + .7 * mid((np.minimum(dn, ds) - 3) / 1.6)
depthM = np.clip(.02 + soft * .088, 0, most)
depthB = np.where(inn(ledge), .16, 1.1); depthB = ndimage.gaussian_filter(depthB, 1.2)
level = np.full(XX.shape, np.nan); far = ~inn(zone.buffer(5)); level[far] = land[far]
near = dist(line(shoreW)) < .6; level[near & inn(kinds['sand'])] = WM + .03
for k, v in [('rim', None), ('timber', WM + .13), ('deck', None), ('rock', None), ('splash', .06)]:
    m = inn(kinds[k])
    if k == 'rim': level[m] = np.where(inn(rimB), WB + .13, WM + .10)[m]
    elif k == 'deck': level[m] = np.where(inn(deckS.buffer(.3)), .10, WB + .26)[m]
    elif k == 'rock': level[m] = np.where(inn(island.buffer(.3)), WB + .30, .12)[m]
    else: level[m] = v
m2 = inn(beach2); level[m2 & (dist(line(shoreE)) < .6)] = WM + .03; level[m2 & (dist(line(shoreE)) > 6)] = WM + .30
water = inn(kinds['main']) | inn(kinds['boat']); hold = ~np.isnan(level); idx = ndimage.distance_transform_edt(~hold, return_distances=False, return_indices=True); fill = level[tuple(idx)]
free = ~hold & ~water
for _ in range(2500):                                                 # everything not decided above is a smooth sheet between what is
    a = np.pad(fill, 1, mode='edge'); w = np.pad((~water).astype(float), 1, mode='edge'); s = w[:-2,1:-1] + w[2:,1:-1] + w[1:-1,:-2] + w[1:-1,2:]
    q = (a[:-2,1:-1] * w[:-2,1:-1] + a[2:,1:-1] * w[2:,1:-1] + a[1:-1,:-2] * w[1:-1,:-2] + a[1:-1,2:] * w[1:-1,2:]) / np.maximum(s, 1); fill = np.where(free & (s > 0), q, fill)
top = fill.copy(); floor = np.where(inn(kinds['boat']), WB - depthB, WM - depthM)
field = np.where(inn(kinds['boat']) | inn(kinds['main']), floor, top)
grid = np.round((field - PAVE)[::S, ::S] * 100).astype(int); keep = inn(zone.buffer(6))[::S, ::S]
at = lambda g, x, z: ndimage.map_coordinates(g, [(np.asarray(z) - Z0) * S, (np.asarray(x) - X0) * S], order=1, mode='nearest')
own = {}
def heights(k, x, z):                                                 # read inside one's own kind only, so that edges stay sharp
    if k not in own:
        g = floor if k in ('main', 'boat') else top; m = inn(kinds[k]); own[k] = g if not m.any() else g[tuple(ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True))]
    return at(own[k], x, z)

# ---- triangles
KIND = {'sand': 0, 'main': 1, 'boat': 2, 'pave': 3, 'rim': 4, 'timber': 5, 'deck': 5, 'wood': 5, 'prom': 4, 'rock': 6, 'splash': 7}
V, K, I = [], [], []; pools = {'main': ([], [], []), 'boat': ([], [], [])}; wet = unary_union([kinds['main'], kinds['boat']]).buffer(.12)
def mesh(k, g, step, inner):
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type != 'Polygon' or q.area < .3: continue
        q = q.simplify(.05); rings = [q.exterior, *q.interiors]; pts, edge = [], []
        for r in rings:
            r = r.segmentize(step); c = list(r.coords)[:-1]; edge.append([len(pts), len(c)]); pts += c
        lo, hi = q.bounds[:2], q.bounds[2:]; body = q.buffer(-inner * .45); gx = np.arange(lo[0], hi[0], inner); gz = np.arange(lo[1], hi[1], inner * .87)
        for j, z in enumerate(gz):
            for x in gx + (j % 2) * inner / 2:
                if contains_xy(body, x, z): pts.append((x, z))
        pts = np.array(pts); T = Delaunay(pts).simplices; m = pts[T].mean(1); T = T[contains_xy(q, m[:, 0], m[:, 1])]; y = heights(k, pts[:, 0], pts[:, 1]); o = len(V)
        u, w = pts[T[:, 1]] - pts[T[:, 0]], pts[T[:, 2]] - pts[T[:, 0]]; a = u[:, 0] * w[:, 1] - u[:, 1] * w[:, 0]; T[a > 0] = T[a > 0][:, [0, 2, 1]]
        V.extend(zip(pts[:, 0], y, pts[:, 1])); K.extend([KIND[k]] * len(pts)); I.extend((T + o).ravel().tolist())
        if k in pools:
            p, d, i = pools[k]; n = len(p); p.extend(map(tuple, pts)); d.extend((WB if k == 'boat' else WM) - y); i.extend((T + n).ravel().tolist())
        else:                                                          # what is under the edge
            for s, n in edge:
                b = len(V); c = pts[s:s + n]; down = [(-2.8 if contains_xy(kinds['main'].buffer(.25), x, z) else WB - 1.2) if contains_xy(wet, x, z) else h - .5 for (x, z), h in zip(c, y[s:s + n])]
                for (x, z), h, l in zip(c, y[s:s + n], down): V.extend([(x, h, z), (x, min(h - .05, l), z)]); K.extend([(KIND[k] if k != 'rock' else 6) + 10] * 2)
                for i in range(n): j = (i + 1) % n; I.extend([b + 2 * i, b + 2 * i + 1, b + 2 * j, b + 2 * j, b + 2 * i + 1, b + 2 * j + 1])
for k, st, inner in [('sand', 1.5, 3.2), ('main', 1.2, 2.6), ('boat', 1.2, 3.5), ('pave', 1.5, 5), ('rim', 1.5, 4), ('timber', 2, 5), ('deck', 2, 5), ('wood', 2.5, 5), ('prom', 2.5, 6), ('rock', 1.2, 2.4), ('splash', 1.5, 4)]: mesh(k, kinds[k], st, inner)

# ---- room in the city: grounds, lawns and kerbs stop at the edge, trees and lamps standing in the water go
ring = lambda r: [round(v, 1) for c in list(r.coords)[:-1] for v in c]
hole = zone.buffer(-.15); old = 0; out = []
for o in raw:
    if o['t'] in 'agvf' or o['t'] == 't' or o['t'] == 'k':
        p = o['p']
        if o['t'] in 'tf':
            q = Point(p[0], p[1])
            if o['t'] == 't' and -750 < p[0] < -596 and 772 < p[1] < 956 and p[0] > -742 + max(0, (p[1] - 840) * .9): old += 1; continue
            if o['t'] == 'f' and zone.contains(q): old += 1; continue
        elif o['t'] in 'agv':
            g = Polygon(list(zip(p[::2], p[1::2])), [list(zip(h[::2], h[1::2])) for h in o.get('h') or []])
            if g.envelope.intersects(hole):
                g = g.buffer(0).difference(hole)
                for q in getattr(g, 'geoms', [g]):
                    if q.geom_type == 'Polygon' and q.area > .2: n = {**o, 'p': ring(q.exterior)}; n.pop('h', None); hs = [ring(i) for i in q.interiors]; n.update({'h': hs} if hs else {}); out.append(n)
                continue
    out.append(o)
tree = lambda k, h, pts: [out.append({'t': 't', 'k': k, 'y': h + (i % 3) * .6, 'p': [round(x, 1), round(z, 1)], 'sb': 1}) for i, (x, z) in enumerate(pts)]
tree(1, 10, A((720,270)) + B((757,245)) + C((520,215),(1010,95),(1075,175)))
tree(0, 9, A((585,70),(650,130),(560,130)) + C((590,290),(545,370),(900,70)))
tree(4, 5.5, A((455,322),(905,335),(945,388),(838,372),(882,412),(918,447),(1012,478),(990,525),(1046,562),(1078,615),(60,560)) + B((737,170),(822,418),(806,350),(852,345),(706,408),(905,575)) + C((712,405),(792,342),(852,378),(795,460)))
tree(2, 7, A((408,372),(466,522),(402,470),(98,52),(150,62),(86,122),(70,182),(215,18),(300,14),(808,335)) + B((500,648),(520,738),(600,622),(642,598),(686,632),(756,790),(790,492),(762,470),(838,740)))
for k, n in [('main', 'Streets Beach'), ('boat', 'Boat Pool'), ('splash', 'Aquativity')]:
    for q in getattr(kinds[k], 'geoms', [kinds[k]]):
        if q.area > 20: q = q.simplify(.3); out.append({'t': 'y', 'n': n, 'p': ring(q.exterior), 'sb': 1})
open(CITY, 'w').write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in out) + '\n]' if LINES else json.dumps(out, ensure_ascii=False, separators=(',', ':')))

cm = lambda a: [int(round(float(v) * 100)) for v in a]; r1 = lambda pts: [[round(x, 1), round(z, 1)] for x, z in pts]
walls = [ring(q.exterior) for g in [kinds['main'], kinds['boat']] for q in getattr(g, 'geoms', [g]) if q.area > 20]
data = {'x0': X0, 'z0': Z0, 'w': W + 1, 'h': H + 1, 'g': [int(v) if k else None for v, k in zip(grid.ravel(), keep.ravel())], 'wm': WM, 'wb': WB, 'box': [round(v, 1) for v in zone.buffer(6).bounds],
  'v': [int(round(v * 100)) for p in V for v in (p[0] - X0, p[1], p[2] - Z0)], 'k': K, 'i': I,
  'pools': [{'y': y, 'p': [int(round(v * 100)) for x, z in pools[k][0] for v in (x - X0, z - Z0)], 'd': cm(pools[k][1]), 'i': pools[k][2]} for k, y in [('main', WM), ('boat', WB)]],
  'wet': [{'y': WM, 'p': walls[0]}] + [{'y': WB, 'p': w} for w in walls[1:]],
  'date': r1(A((445,700),(400,702),(485,775),(577,817),(655,868),(602,872),(720,930)) + B((107,68),(172,137),(313,400),(325,500),(327,600),(360,672))),
  'pandan': r1(A((822,492),(612,288),(560,325)) + B((720,455),(745,575),(700,742))),
  'sails': r1(A((523,378),(424,438),(395,508),(573,256)) + B((697,147),(707,215),(532,670),(468,698),(612,722),(785,658),(770,700))),
  'ropes': [r1(A((803,546),(714,746))), r1(B((464,408),(662,425)))], 'raft': r1(A((801,620)))[0], 'dark': r1(B((450,70),(480,30),(530,25),(570,70),(600,170),(610,240),(530,255),(500,170))),
  'posts': r1(B((322,133)) + A((908,556)) + B((702,330))), 'signs': r1(A((432,600),(530,430),(700,395),(870,560),(1150,745)) + B((692,185),(672,395),(405,690),(700,690))),
  'lamps': r1(A((572,226),(890,575),(1108,650)) + B((740,140),(700,360)) + A((160,452))), 'pads': r1(C((446,106))) , 'arc': r1(C((645,175),(690,185),(725,235))), 'dome': r1(C((565,172)))[0],
  'rocks': {'boat': r1(A((160,175),(180,140),(215,112),(255,92),(300,78),(350,74),(400,80),(440,97),(465,120),(488,158))), 'main': r1(A((568,360),(560,395),(550,425),(552,465),(545,520),(532,550),(500,574),(460,584),(440,600)) ), 'south': r1(B((432,680),(445,640),(500,622),(545,610),(600,597),(650,588),(700,612),(712,645),(686,690))), 'isle': r1(B((478,785),(515,805),(548,785),(600,762),(625,775),(655,768))), 'eastS': r1(B((735,690),(742,662),(765,636)))}}
json.dump(data, open(OUT, 'w'), separators=(',', ':'))
print('triangles', len(I) // 3, 'water', [len(p[2]) // 3 for p in pools.values()], 'trees and lamps moved', old, 'area', {k: round(g.area) for k, g in kinds.items()}); print('deepest', round(float((WM - floor[inn(kinds['main'])]).max()), 2), 'top of beach', round(float(top[inn(kinds['sand'])].max()), 2))
np.save('/tmp/w/field.npy', field)
