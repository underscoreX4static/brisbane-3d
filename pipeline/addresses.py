# Queensland state addresses, completed with the alternative ones of Brisbane City Council (both CC BY 4.0) -> public/addresses.json: number, street, and the point on the footpath in front of it
# usage: python pipeline/addresses.py     (downloads both; flats are merged into their building, names are never read)
import json,math,re,urllib.request,urllib.parse,collections as C
LON,LAT=153.0301,-27.4705; KX=111320*math.cos(math.radians(LAT)); KY=110850; X,N,S,Wx=800,1030,1330,1560
URL='https://data.brisbane.qld.gov.au/api/explore/v2.1/catalog/datasets/property-address-locations/exports/json'
q=dict(select='house_number,street_name,street_type,street_suffix,suburb,latitude,longitude',where=f'in_bbox(geo_point_2d,{LAT-S/KY},{LON-Wx/KX},{LAT+N/KY},{LON+X/KX})',limit=-1)
rows=json.load(urllib.request.urlopen(URL+'?'+urllib.parse.urlencode(q),timeout=120))
for a in rows: a['street']=' '.join(w for w in (a['street_name'],a['street_type'],a['street_suffix']) if w).title().replace("'S","'s"); a['street']=re.sub(r'\bMc([a-z])',lambda m:'Mc'+m[1].upper(),a['street']); a['sub']=(a['suburb'] or '').title()
city=json.load(open('public/city.json')); roads=C.defaultdict(list)
plain=lambda s:re.sub(r'[^a-z0-9]','',s.lower())
for o in city:
    if o['t']=='r' and o.get('n'):
        p=o['p']; roads[plain(o['n'])]+=[(p[i:i+4],o['w']) for i in range(0,len(p)-3,2)]
blocks=[(min(p[::2]),max(p[::2]),min(p[1::2]),max(p[1::2]),p) for p in (o['p'] for o in city if o['t']=='b' and not o.get('m') and o.get('c')!='roof')]
def built(x,z):
    for a,b,c,d,p in blocks:
        if a<=x<=b and c<=z<=d:
            r=False; j=len(p)-2
            for i in range(0,len(p),2):
                if (p[i+1]>z)!=(p[j+1]>z) and x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i]: r=not r
                j=i
            if r: return True
    return False
def near(x,z,segs):
    best=(1e9,)
    for (a,b,c,d),w in segs:
        dx,dz=c-a,d-b; l=dx*dx+dz*dz; t=max(0,min(1,((x-a)*dx+(z-b)*dz)/l)) if l else 0; px,pz=a+dx*t,b+dz*t; e=math.hypot(x-px,z-pz)
        if e<best[0]: best=(e,px,pz,w)
    return best
STATE='https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/LandParcelPropertyFramework/MapServer/0/query'
state=[]
while True:
    q=dict(where='1=1',geometry=f'{LON-Wx/KX},{LAT-S/KY},{LON+X/KX},{LAT+N/KY}',geometryType='esriGeometryEnvelope',inSR=4326,spatialRel='esriSpatialRelIntersects',returnGeometry='false',outFields='street_number,street_full,locality,latitude,longitude',orderByFields='objectid',resultOffset=len(state),resultRecordCount=2000,f='json')
    r=json.load(urllib.request.urlopen(STATE+'?'+urllib.parse.urlencode(q),timeout=90)); f=[x['attributes'] for x in r['features']]; state+=f
    if not f or not r.get('exceededTransferLimit'): break
seen={}; have=set()
def add(num,street,sub,lon,lat):
    seen.setdefault((street,sub),{}).setdefault(num,[]).append(((float(lon)-LON)*KX,-(float(lat)-LAT)*KY))
tidy=lambda v:re.sub(r'\s+','',v).upper()
for a in state:
    if a['street_number'] and a['street_full']: add(tidy(a['street_number']),a['street_full'].strip(),a['locality'],a['longitude'],a['latitude']); have.add((plain(a['street_full']),tidy(a['street_number'])))
for a in rows:
    if a['house_number'] and a['street'] and a['latitude'] and (plain(a['street']),tidy(a['house_number'])) not in have: add(tidy(a['house_number']),a['street'],a['sub'],a['longitude'],a['latitude'])
subs=sorted({k[1] for k in seen}); out=[]; n=C.Counter()
key=lambda s:(int(re.match(r'\d+',s)[0]) if re.match(r'\d+',s) else 0,s)
for (street,sub),nums in sorted(seen.items()):
    A=[]
    for num in sorted(nums,key=key):
        P=nums[num]; x=sum(p[0] for p in P)/len(P); z=sum(p[1] for p in P)/len(P); s=near(x,z,roads[plain(street)]) if plain(street) in roads else (1e9,)
        if s[0]<120:
            e,px,pz,w=s; k=min(1,(w/2+1.5)/e) if e else 0; ux,uz=x-px,z-pz
            while k>0 and built(px+ux*k,pz+uz*k): k=max(0,k-1/e)      # never inside a building: step back towards the road
            x,z=px+ux*k,pz+uz*k; n['on its street']+=1
        else: n['centre of the lot']+=1
        if x>X-20 or x<20-Wx or z>S-20 or z<30-N: continue      # outside the playable map
        A+=[num,round(x),round(z)]
    if A: out.append({'n':street,'s':subs.index(sub),'a':A})
json.dump({'version':1,'origin':[LON,LAT],'attribution':'Addresses: © State of Queensland (Department of Natural Resources and Mines, Manufacturing and Regional and Rural Development) and © Brisbane City Council, CC BY 4.0','suburbs':subs,'streets':out},open('public/addresses.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(state),'state rows,',len(rows),'council rows,',sum(len(s['a'])//3 for s in out),'addresses,',len(out),'streets',dict(n))
