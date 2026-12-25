# Overture/OSM -> city.json (local metres, x east, z south, origin = Felix Street, Brisbane)
# usage: python pipeline/build.py [earlier city.json], from a folder with the Overture files in data/
import json,math,heapq,random,sys,os,collections as C
from shapely.geometry import shape,Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union,transform,substring
from shapely.strtree import STRtree
from shapely.prepared import prep
D='data/'; OUT=os.environ.get('OUT','public/city.json')
L=lambda n:json.load(open(D+n+'.json'))
LON,LAT=153.0301,-27.4705; KX=111320*math.cos(math.radians(LAT)); KY=110850
loc=lambda g:transform(lambda x,y,z=None:((x-LON)*KX,-(y-LAT)*KY),shape(g))
R=800; OLD=box(-R,-1030,R,R); AREA=box(-1560,-1030,R,1330);      # OLD: the first area, whose buildings, trees and street furniture stay exactly as they were
CORE=Point(0,0).buffer(560)
rnd=random.Random(4); recs=[]; stats=C.Counter()
r1=lambda v:round(v,1); r2=lambda v:round(v,2)
def flat(cs,f=r1): return [f(v) for p in cs for v in p[:2]]
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def put(t,p,f=r1,**k): recs.append({'t':t,**k,'p':flat(p.exterior.coords[:-1],f),**({'h':[flat(i.coords[:-1],f) for i in p.interiors]} if p.interiors else {})})
name=lambda x:(x.get('names') or {}).get('primary')
# ---- roads
W={'motorway':11,'trunk':12,'primary':13,'secondary':12,'tertiary':10.5,'residential':8.5,'unclassified':8,'unknown':5,'service':4.2,'living_street':6,'pedestrian':7,'cycleway':2.6,'footway':2,'path':1.6,'steps':2.4,'track':3}
CAR={'motorway','trunk','primary','secondary','tertiary','residential','unclassified','service','living_street','unknown'}
nodes={}; edges=[]
for s in L('segment'):
    if s['subtype']!='road': continue
    g=loc(s['geometry'])
    if not g.intersects(AREA): continue
    n=g.length
    def at(rules,key,f,d=None):
        for r in rules or []:
            b=r.get('between') or [0,1]
            if b[0]<=f<=b[1]: 
                v=r.get(key)
                if v: return v
        return d
    cuts=sorted((c['at'],c['connector_id']) for c in s['connectors'])
    oneway=any(a.get('access_type')=='denied' and (a.get('when') or {}).get('heading')=='backward' and not (a.get('when') or {}).get('mode') for a in s['access_restrictions'] or [])
    for (a,ia),(b,ib) in zip(cuts,cuts[1:]):
        if (b-a)*n<.3: 
            continue
        m=(a+b)/2; fl=at(s['road_flags'],'values',m,[]) or []; lv=at(s['level_rules'],'value',m,0)
        if 'is_tunnel' in fl or lv<0: stats['tunnel']+=1; continue
        p=substring(g,a,b,normalized=True).simplify(.12)
        sub=at(s['subclass_rules'],'value',m,s.get('subclass'))
        A,B=[nodes.setdefault(i,len(nodes)) for i in (ia,ib)]
        edges.append(dict(c=s['class'],n=name(s),a=A,b=B,g=p,s=sub,o=oneway,br=('is_bridge' in fl or lv>0),lv=lv))
# bridge heights: climb 6% away from any node that touches the ground
ground={v for e in edges if not e['br'] for v in(e['a'],e['b'])}
adj=C.defaultdict(list)
for e in edges:
    if e['br']: adj[e['a']].append((e['b'],e['g'].length)); adj[e['b']].append((e['a'],e['g'].length))
dist={v:0 for v in adj if v in ground}; q=[(0,v) for v in dist]; heapq.heapify(q)
while q:
    d,v=heapq.heappop(q)
    if d>dist.get(v,1e9): continue
    for w,l in adj[v]:
        if d+l<dist.get(w,1e9): dist[w]=d+l; heapq.heappush(q,(d+l,w))
water=unary_union([loc(w['geometry']) for w in L('water') if w['class'] in('river','water','ocean','pond') and 'Poly' in w['geometry']['type']]).intersection(AREA).buffer(0)
road=[];cross=[]
sig=STRtree([loc(i['geometry']) for i in L('infrastructure') if i['class']=='traffic_signals'])
for e in edges:
    if e['n']=='Felix Street' and e['g'].length>60:
        from shapely.ops import nearest_points
        o=min((e['g'].offset_curve(q) for q in(1.5,-1.5)),key=lambda c:c.distance(Point(6,-14))); cs=list(o.coords)
        if Point(cs[0]).distance(Point(e['g'].coords[0]))>Point(cs[-1]).distance(Point(e['g'].coords[0])): cs=cs[::-1]
        o=LineString(cs); e['g']=LineString([e['g'].coords[0],*substring(o,5,o.length-5).coords,e['g'].coords[-1]])
    g=e['g'];w=7.8 if e['n']=='Felix Street' else W.get(e['c'],2);k=dict(c=e['c'],a=e['a'],b=e['b'],w=w)
    if e['n']: k['n']=e['n']
    if e['o']: k['o']=1
    if e['br']:
        cap=28 if 'Bradfield' in (e['n'] or '') else 12 if e['c'] in('motorway','trunk') else 14 if g.intersects(water) else 6
        m=max(1,round(g.length/10)); pts=[]
        for i in range(m+1):
            s=g.length*i/m; pt=g.interpolate(s); y=min(cap,.06*min(dist.get(e['a'],1e3)+s,dist.get(e['b'],1e3)+g.length-s))
            pts+=[r1(pt.x),r1(pt.y),r1(y+.2)]
        recs.append({'t':'d',**k,'p':pts}); stats['deck']+=1; continue
    if e['c'] in CAR: road.append(g.buffer(w/2,quad_segs=5))
    if e['s'] in('crosswalk','crossing'): 
        k['x']=2 if len(sig.query(g.buffer(14),predicate='intersects')) else 1; stats['crosswalk']+=1
    recs.append({'t':'r',**k,'p':flat(g.coords)})
road=unary_union(road).buffer(1.2).buffer(-1.2).intersection(AREA).difference(water).simplify(.12)
land=AREA.difference(water).difference(road)
T=160
for ix in range(-10,5):
    for iz in range(-7,9):
        t=box(ix*T,iz*T,ix*T+T,iz*T+T)
        for p in polys(road.intersection(t)):
            if p.area>.2: put('a',p)
        for p in polys(land.intersection(t)):
            if p.area>.2: put('g',p)
for p in polys(water.simplify(.4)):
    if p.area>20: put('w',p)
# kerbs
for p in polys(road):
    for ring in [p.exterior,*p.interiors]:
        for ln in polys(ring) or [ring]: recs.append({'t':'k','p':flat(ln.coords)})
# ---- buildings
B=L('building'); P=C.defaultdict(list)
for p in L('building_part'): P[p['building_id']].append(p)
def height(x):
    h,f=x.get('height'),x.get('num_floors')
    if h and not (f and f*2.6>h): return h,1
    if f: return f*3.5+1,1
    return None,0
foot=[]
def emit(x,g,h,base,src,nm=None):
    for p in polys(g.simplify(.15).buffer(0)):
        if p.area<4: continue
        k=dict(y=r1(h),s=rnd.randrange(1000))
        if base: k['m']=r1(base)
        if x.get('class'): k['c']=x['class']
        if nm: k['n']=nm
        if x.get('facade_color'): k['fc']=x['facade_color']
        if x.get('facade_material'): k['fm']=x['facade_material']
        if x.get('roof_shape') in('gabled','hipped','pyramidal'): k['rs']=x['roof_shape']
        put('b',p,**k)
        if base<2.5: foot.append(p)
for x in B:
    if x.get('is_underground'): continue
    g=loc(x['geometry'])
    if not g.intersects(AREA) or g.area<6: continue
    h,known=height(x)
    core=g.centroid.within(Point(0,0).buffer(400))
    if not known: h=4.5 if x['class']=='roof' else 7 if g.area<120 else 10.5
    stats['b400' if core else 'bfar']+=1; stats[('b400' if core else 'bfar')+'_h']+=known
    ps=P.get(x['id'],[]) if x['has_parts'] else []
    if ps:
        gs=[(q,loc(q['geometry'])) for q in ps]
        cov=unary_union([a for q,a in gs]).intersection(g).area/g.area
        if cov<.75: emit(x,g,min(h,12),0,0,name(x))
        for i,(q,a) in enumerate(gs):
            if q.get('is_underground'): continue
            hh,kn=height(q); base=q.get('min_height') or (q.get('min_floor') or 0)*3.5
            hh=hh or h
            if hh<=base: hh=base+3
            q={**q,'class':x['class'],'facade_color':q.get('facade_color') or x.get('facade_color')}
            emit(q,a,hh,base,kn,name(x) if i==0 else None)
    elif x['class']=='roof': emit(x,g,h,max(0,h-.5),known,None)
    else: emit(x,g,h,x.get('min_height') or 0,known,name(x))
ft=STRtree(foot)
# ---- green areas, trees, street furniture
free=lambda p:not len(ft.query(p,predicate='intersects'))
GREEN={'garden','grass','park','flowerbed','dog_park','playground','wood','scrub','pitch'}
greens=[];woods=[]
for x in L('land_use')+L('land'):
    if x['class'] in GREEN and 'Poly' in x['geometry']['type']:
        g=loc(x['geometry']).buffer(0).intersection(AREA)
        if g.is_empty: continue
        (woods if x['class']=='wood' else greens).append((x['class'],g))
for c,g in greens+woods:
    for p in polys(g.difference(road).difference(water).simplify(.2)):
        if p.area>6: put('v',p,c=c)
trees=[]
for x in L('land'):
    if x['subtype']!='tree': continue
    g=loc(x['geometry']);tg=x.get('source_tags') or {}; tg=dict(tg) if not isinstance(tg,dict) else tg
    s=str(tg).lower(); k=2 if 'palm' in s or 'arec' in s else 3 if 'jacaranda' in s else 1 if 'ficus' in s else 0
    pts=[g] if g.geom_type=='Point' else [g.interpolate(d) for d in range(0,int(g.length),9)]
    for p in pts:
        if AREA.contains(p): trees.append((p,k,rnd.uniform(6,10)));stats['tree_osm']+=1
dry=prep(water.union(road).buffer(1.5)); near=STRtree([t[0] for t in trees])
def fill(g,n,lo,hi):
    pg=prep(g);x0,y0,x1,y1=g.bounds;m=0
    for _ in range(n*6):
        if m>=n: break
        p=Point(rnd.uniform(x0,x1),rnd.uniform(y0,y1))
        if pg.contains(p) and not dry.contains(p) and free(p.buffer(2)): trees.append((p,rnd.choice([0,0,0,1,2]),rnd.uniform(lo,hi)));m+=1;stats['tree_fill']+=1
for c,g in woods: fill(g,int(min(90,g.area/70)),7,13)
for c,g in greens:
    if c=='park' and g.area>800: fill(g,int(min(170,g.area/420)),7,14)
for p,k,h in trees: recs.append({'t':'t','k':k,'y':r1(h),'p':[r1(p.x),r1(p.y)]})
K={'bench':'bench','street_lamp':'lamp','traffic_signals':'signal','bus_stop':'bus','waste_basket':'bin','bicycle_parking':'bike','post_box':'post','artwork':'art','bollard':'bollard'}
for i in L('infrastructure'):
    if i['class'] in K and i['geometry']['type']=='Point':
        p=loc(i['geometry'])
        if not CORE.buffer(150).contains(p) and OLD.contains(p): continue
        if not AREA.contains(p): continue
        if i['class']=='traffic_signals':   # OSM puts signals on the carriageway: move to the kerb
            from shapely.ops import nearest_points
            if road.contains(p): p=nearest_points(road.boundary,p)[0]
        o={'t':'f','k':K[i['class']],'p':[r1(p.x),r1(p.y)]}
        if name(i) and i['class'] in('bus_stop','artwork'): o['n']=name(i)
        recs.append(o)
for i in L('infrastructure'):
    if i['class']=='pier' and 'Poly' in i['geometry']['type']:
        for p in polys(loc(i['geometry']).intersection(AREA)): put('p',p)
# ---- places people look for (public businesses only, name + position)
pl=L('place'); cats=C.Counter(); seen=set(); keep=[]
want=set('restaurant cafe coffee_shop bar pub hotel bakery supermarket pharmacy museum art_gallery theatre park casual_eatery fast_food_restaurant convenience_store bank_or_credit_union library train_station bus_station ferry_terminal place_of_worship clothing_store gym shopping_mall food_court bookstore attraction historic_site performing_arts_venue garden dessert_shop accommodation grocery_store'.split())
for x in pl:
    p=loc(x['geometry']);d=math.hypot(p.x,p.y)
    if d>620 and (OLD.contains(p) or not AREA.contains(p)): continue
    cats[x['basic_category']]+=1
    n=name(x); 
    if not n or x['basic_category'] not in want or (x['confidence'] or 0)<.9 or len(n)>34 or x.get('operating_status') not in(None,'open'): continue
    kk=n.lower().split(' - ')[0][:14]
    if kk in seen: continue
    seen.add(kk); keep.append((d,n,x['basic_category'],p))
keep.sort(key=lambda a:a[0]); print(cats.most_common(45)); print(len(keep))
for d,n,c,p in [k for k in keep if k[0]<=620][:260]+[k for k in keep if k[0]>620][:120]: recs.append({'t':'l','n':n,'c':c,'p':[r1(p.x),r1(p.y)]})
if len(sys.argv)>1:                                                     # an earlier city.json: keep its records inside OLD
    was=[json.loads(l.rstrip(',\n')) for l in open(sys.argv[1]) if l.startswith('{')]; inold=lambda r:OLD.contains(Point(r['p'][0],r['p'][1])); K2={'t','f','l'}
    same={(tuple(r['p'][:6]),r.get('m')):r for r in was if r['t']=='b'}; n=C.Counter()
    def pick(r):
        o=same.get((tuple(r['p'][:6]),r.get('m'))) if r['t']=='b' else None; n['same building' if o else 'new building']+=r['t']=='b'; return o or r
    recs=[pick(r) for r in recs if not (r['t'] in K2 and inold(r))]+[r for r in was if r['t'] in K2]; print(n)
open(OUT,'w').write('[\n'+',\n'.join(json.dumps(r,separators=(',',':'),ensure_ascii=False) for r in recs)+'\n]\n')
print(stats);print(C.Counter(r['t'] for r in recs));print(os.path.getsize(OUT))
print([ (r['c'],r['a'],r['b'],r['p'],r.get('o')) for r in recs if r['t']=='r' and r.get('n')=='Felix Street'])
print(sorted({r['n'] for r in recs if r['t']=='d' and r.get('n')}))
print([k[1] for k in keep[:40]])
for e in edges:
    if e['n']=='Bradfield Highway' and e['br']:
        i=e['g'].intersection(water); print('SB',round(i.length),[tuple(map(round,c)) for q in (getattr(i,'geoms',[i])) for c in q.coords][:6])
