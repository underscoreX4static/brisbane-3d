# Queensland LiDAR (May 2025, CC BY 4.0) -> public/relief.json, and measured heights into public/city.json
# usage: python pipeline/relief.py <relief_grille_5m.json> <batiments_lidar_2025.geojson> [earlier city.json]
import json,math,sys,collections as C
from shapely.geometry import Polygon,shape,Point
from shapely.ops import transform
from shapely.strtree import STRtree
import numpy as np
CITY='public/city.json'; LON,LAT=153.0301,-27.4705; KX=111320*math.cos(math.radians(LAT)); KY=110850
g=json.load(open(sys.argv[1])); h=np.array(g['heights'],float).reshape(g['rows'],g['cols'])
for _ in range(2):                       # contours come in 1 m steps: soften them into slopes
    p=np.pad(h,1,mode='edge'); h=(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:]+4*p[1:-1,1:-1])/8
X=g['x0']+g['step']*np.arange(g['cols']); Z=g['z0']+g['step']*np.arange(g['rows'])
xx,zz=np.meshgrid(X,Z)
d=np.hypot(np.maximum(0,np.maximum(-60-xx,xx-95)),np.maximum(0,np.maximum(-285-zz,zz-80)))   # the hand-made part around Felix Street stays level
w=np.clip(d/50,0,1); w=w*w*(3-2*w)
rel=np.maximum(-1.6,h-5)*w
json.dump({'x0':g['x0'],'z0':g['z0'],'step':g['step'],'cols':g['cols'],'dm':np.rint(rel*10).astype(int).ravel().tolist()},open('public/relief.json','w'),separators=(',',':'))
print('relief',rel.min().round(1),rel.max().round(1))
KEPT={json.dumps(r['p']):r['y'] for r in (json.loads(l.rstrip(',\n')) for l in open(sys.argv[3]) if l.startswith('{')) if r['t']=='b'} if len(sys.argv)>3 else {}      # buildings of an earlier city.json keep their height
R=[json.loads(l.rstrip(',\n')) for l in open(CITY) if l.startswith('{')]
KEEP=[(25,-253),(-25,0),(-33,-22),(10,40),(0,-48),(6,-20)]
loc=lambda s:transform(lambda x,y,z=None:((x-LON)*KX,-(y-LAT)*KY),shape(s)).buffer(0)
L=[(loc(f['geometry']),f['properties']) for f in json.load(open(sys.argv[2]))['features']]; T=STRtree([a for a,_ in L]); n=C.Counter(); diff=[]
B=[(r,Polygon(list(zip(r['p'][::2],r['p'][1::2]))).buffer(0)) for r in R if r['t']=='b']
parts=STRtree([p for r,p in B])
for r,p in B:
    if json.dumps(r['p']) in KEPT: r['y']=KEPT[json.dumps(r['p'])]; n['as before']+=1; continue
    if r.get('m') or r.get('c')=='roof' or any(p.contains(Point(k)) for k in KEEP): n['kept']+=1; continue
    if any(B[i][0].get('m') and B[i][1].intersection(p).area>.2*p.area for i in parts.query(p)): n['has parts']+=1; continue
    best=max(((L[i][0].intersection(p).area,i) for i in T.query(p)),default=(0,0)); a,q=L[best[1]]
    if best[0]<.6*p.area or best[0]<.55*a.area: n['no clear match']+=1; continue
    top=q['bsm_max']-q['dtm_centre']; edge=max(2.5,q['bsm_edge']-q['dtm_centre']); 
    if r.get('n')=='School of Arts': n['kept']+=1; continue        # the outline also covers the tower next door
    if top<2.5: n['gone or too low']+=1; continue
    y=round(min(max(r['y'],min(edge,top)),top),1)
    if r['y']>40 and y<.55*r['y']: n['kept, outline is another building']+=1; continue
    if abs(y-r['y'])>1: diff.append((round(r['y']),round(y),r.get('n'))); r['y']=y; n['corrected']+=1
    else: n['already right']+=1
open(CITY,'w').write('[\n'+',\n'.join(json.dumps(r,separators=(',',':'),ensure_ascii=False) for r in R)+'\n]\n')
print(n); print(sorted(diff,key=lambda d:-abs(d[0]-d[1]))[:25])
