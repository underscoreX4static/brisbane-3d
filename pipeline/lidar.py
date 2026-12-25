# contours and building outlines of the State of Queensland LiDAR (CC BY 4.0) -> 5 m height grid and outlines
# usage: python pipeline/lidar.py <out dir>; BBOX as in ov.py
import json,math,os,sys,urllib.request,urllib.parse
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.interpolate import LinearNDInterpolator,NearestNDInterpolator
B='https://spatial-gis.information.qld.gov.au/arcgis/rest/services/'; W,S,E,N=map(float,os.environ['BBOX'].split(',')); out=sys.argv[1]
def page(u,off,n):
    p=dict(f='geojson',where='1=1',geometry=f'{W-.001},{S-.001},{E+.001},{N+.001}',geometryType='esriGeometryEnvelope',inSR=4326,outSR=4326,spatialRel='esriSpatialRelIntersects',outFields='*',resultOffset=off,resultRecordCount=n,orderByFields='objectid')
    for k in range(4):
        try: return json.load(urllib.request.urlopen(B+u+'/query?'+urllib.parse.urlencode(p),timeout=120))['features']
        except Exception as e: err=e
    raise err
def all_(u,n,total):
    with ThreadPoolExecutor(4) as ex: return [f for r in ex.map(lambda o:page(u,o,n),range(0,total,n)) for f in r]
bl=all_('Structure/BuildingsAndSettlements/MapServer/11',500,9000); json.dump({'type':'FeatureCollection','features':bl},open(out+'/batiments.geojson','w'))
ct=all_('Elevation/Contours/MapServer/30',200,1600); print(len(bl),'outlines',len(ct),'contours')
LON,LAT=153.0301,-27.4705; KX=111320*math.cos(math.radians(LAT)); KY=110850; P=[];H=[]
for f in ct:
    g=f['geometry']; h=f['properties']['elevation_m']
    for l in (g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]):
        q=[((x-LON)*KX,-(y-LAT)*KY) for x,y in l]
        for (a,b),(c,d) in zip(q,q[1:]):
            n=max(1,int(math.hypot(c-a,d-b)//4))
            for i in range(n): P.append((round(a+(c-a)*i/n,1),round(b+(d-b)*i/n,1))); H.append(h)
P,k=np.unique(np.array(P),axis=0,return_index=True); H=np.array(H)[k]; x0,z0,st,c,r=-1500,-1030,5,461,477
xx,zz=np.meshgrid(x0+st*np.arange(c),z0+st*np.arange(r)); v=LinearNDInterpolator(P,H)(xx,zz); m=np.isnan(v); v[m]=NearestNDInterpolator(P,H)(xx[m],zz[m])
json.dump(dict(source='© State of Queensland, CC BY 4.0, from 1 m LiDAR contours, May 2025',x0=x0,z0=z0,step=st,cols=c,rows=r,heights=[round(float(q),1) for q in v.ravel()]),open(out+'/grille.json','w'))
o=json.load(open('/home/user/data/realisme/relief_grille_5m.json')) if os.path.exists('/home/user/data/realisme/relief_grille_5m.json') else None
if o:
    a=np.array(o['heights']).reshape(o['rows'],o['cols']); k=int((o['x0']-x0)/5); b=v[:o['rows'],k:k+o['cols']]; d=np.abs(a-b); print('vs old grid: median',np.median(d),'p95',np.percentile(d,95),'max',d.max())
