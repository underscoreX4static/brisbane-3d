# Fortitude Valley: the streets north of the first map, drawn from the shop fronts of places.json (position, direction and width of every front).
# usage: python pipeline/valley.py   ->  public/valley.json, joined to city.json when the game loads (main.js)
# Known: where the fronts stand, so the width and line of each street. Invented: depth, height and colour of the buildings, and the slope of the ground (valley.js).
import json,math,random
import cv2,numpy as np
A=.844; C,S=math.cos(A),math.sin(A)                 # u runs along Wickham Street to the north-east, v across it towards the river
xz=lambda u,v:(u*C+v*S,-u*S+v*C); uv=lambda x,z:(x*C-z*S,x*S+z*C)
PL=json.load(open('public/places.json')); P=PL['places']
# Bars checked against their published street address (December 2026). Numbers are turned into metres between neighbours that the council's licences place for sure.
# name, kind, address, u, v, side of the street, width of the front
SIDE={'SE':A,'NW':A-math.pi,'SW':A-math.pi/2,'NE':A+math.pi/2}
BARS=[('Honky Tonks','bar','204 Wickham Street',1228.5,-705,'SE',8),('La La Land Brisbane','club','230 Wickham Street',1287.5,-705,'SE',7),
 ('Cloudland','club','641 Ann Street',1294.5,-511,'NW',11),('Birdees','bar','608 Ann Street',1152,-540,'SE',8),('Su Casa Nightclub & Rooftop','club','648 Ann Street',1265.7,-531.5,'SE',11.2),
 ("Pig 'N' Whistle",'pub','312-318 Brunswick Street',1327.7,-581,'SW',7),('Black Bear Lodge','bar','322 Brunswick Street, upstairs',1327.7,-562,'SW',5),("Ric's Bar",'bar','321 Brunswick Street',1308.2,-585.5,'NE',5.7),("Retro's",'club','321 Brunswick Street',1308.2,-579.5,'NE',5.7),
 ('Greaser','bar','259A Brunswick Street',1308.2,-729,'NE',8),
 ('Jolly Roger Bar','bar','187 Wickham Street',1273.4,-685,'NW',8.7),('El Ritmo Gin Bar','bar','153 Wickham Street',1173.2,-685,'NW',6.8),('Hey Chica','bar','Brunswick Street Mall',1308.2,-602,'NE',5.7),
 ("O'Skulligans",'pub','38 Warner Street',1405,-659,'NE',9),('Sky and Lotus Brisbane','club','corner of Wickham and Brunswick streets',1303.5,-705,'SE',7)]
# Shops, the same way: McDonald's is the first door of the mall, on the corner of Wickham Street, with the EzyMart round the corner; Hungry Jack's holds the corner opposite, under McWhirters
BARS+=[("McDonald's",'fastfood','275 Brunswick Street',1308.2,-678,'NE',11),('EzyMart','convenience','shop 4, 201 Wickham Street',1300,-685,'NW',8),('Lin and Co Thai Supermarket','supermarket','Wickham Street',1290.5,-685,'NW',7),
 ('Zambrero','fastfood','Brunswick Street Mall',1308.2,-669,'NE',6),('Oporto','fastfood','281 Brunswick Street, about',1308.2,-662.5,'NE',6.5),("Hungry Jack's",'fastfood','unit 215, 247 Wickham Street',1327.7,-678.5,'SW',10),('8848 Momo House','restaurant','Brunswick Street Mall',1327.7,-667,'SW',9),
 ('NightOwl','convenience','301 Brunswick Street',1308.2,-638.5,'NE',7),('Shah Kebabs','fastfood','Brunswick Street Mall',1308.2,-631.5,'NE',6),('The Causeway','bar','Brunswick Street Mall',1308.2,-625,'NE',6)]
CHAIN={'EzyMart'}
GONE={'Proud Henry','Sabotage Social'}      # the first is the former name of El Ritmo, the second has closed
P[:]=[q for q in P if q['n'] not in GONE or q['z']>-1000]
for n,k,ad,u,v,sd,w in BARS:
    o=next((q for q in P if q['n']==n and q['z']<-1000),None)
    if o is None: o={'n':n,**({'b':n} if n in CHAIN else {})}; P.append(o)
    x,z=xz(u,v); new=dict(k=k,x=round(x,1),z=round(z,1),r=3,src='adresse',a=round(SIDE[sd],3),w=w); o.pop('in',None); o.update(new)
json.dump(PL,open('public/places.json','w'),separators=(',',':'),ensure_ascii=False)
OLD=json.load(open('public/city.json'))
X0,Z0,X1,Z1=-60,-1560,660,-1030; K=4; WW,HH=(X1-X0)*K,(Z1-Z0)*K; rnd=random.Random(7); recs=[]; r1=lambda n:round(n,1); r2=lambda n:round(n,2)
inR=lambda x,z,m=0:X0+m<x<X1-m and Z0+m<z<Z1-m
px=lambda x,z:(int(round((x-X0)*K*16)),int(round((z-Z0)*K*16)))      # 1/16 pixel
flat=lambda cs,f=r1:[f(n) for c in cs for n in c[:2]]
def fill(M,pts,c=255): cv2.fillPoly(M,[np.array([px(*q) for q in pts],np.int32)],c,cv2.LINE_8,4); return M
def line(M,pts,w): 
    for a,b in zip(pts,pts[1:]):
        l=math.hypot(b[0]-a[0],b[1]-a[1]) or 1; n=((b[1]-a[1])/l*w/2,-(b[0]-a[0])/l*w/2); fill(M,[(a[0]+n[0],a[1]+n[1]),(b[0]+n[0],b[1]+n[1]),(b[0]-n[0],b[1]-n[1]),(a[0]-n[0],a[1]-n[1])])
    for q in pts: cv2.circle(M,px(*q),int(w/2*K*16),255,-1,cv2.LINE_8,4)
new=lambda:np.zeros((HH,WW),np.uint8); grow=lambda M,m:cv2.dilate(M,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(m*K)*2+1,)*2))
def rings(M,eps=.18):
    B=cv2.copyMakeBorder(M,1,1,1,1,cv2.BORDER_CONSTANT,value=0); cs,h=cv2.findContours(B,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); out={}
    if h is None: return []
    for i,c in enumerate(cs):
        if cv2.contourArea(c)<40: continue
        q=cv2.approxPolyDP(c,eps*K,True)[:,0,:]
        if len(q)<3: continue
        pts=[]
        for x,y in q:
            X,Z=(x-1)/K+X0,(y-1)/K+Z0      # what touches the border of the grid goes exactly on it
            X=X0 if x<=2 else X1 if x>=WW-1 else X; Z=Z0 if y<=2 else Z1 if y>=HH-1 else Z; pts.append((X,Z))
        par=h[0][i][3]; (out.setdefault(i,[pts,[]]) if par<0 else out.setdefault(par,[None,[]])[1].append(pts))
    return [o for o in out.values() if o[0]]
def put(t,M,**k):
    for o,H in rings(M): recs.append({'t':t,**k,'p':flat(o,r2),**({'h':[flat(q,r2) for q in H]} if H else {})})
# ---------- streets: nodes in u, v; the four numbers are ends of roads of the first map
N={}; W={'primary':13,'secondary':12,'tertiary':10.5,'unclassified':8,'service':5,'pedestrian':12,'footway':3,'residential':8.5}
def node(k,u=None,v=None,x=None):
    N[k]=(x if isinstance(x,int) else 900000+len(N),(u,v) if u is not None else None); return k
ends={}
for o in OLD:
    if o['t']=='r': ends.setdefault(o['a'],o['p'][:2]); ends.setdefault(o['b'],o['p'][-2:])
for k,i in (('turbot',5290),('ann0',5325),('mcl',5519),('kemp',5517),('kempin',5521)): u,v=uv(*ends[i]); node(k,u,v,i)
WK,AN,SP=-695,-521,-860; GO,GI,DU,BR,WA=1006,1136,1221.2,1317.8,1414.8
for n,u in (('go',GO),('gi',GI),('du',DU),('br',BR),('wa',WA)):
    node('w'+n,u,WK); node('a'+n,u,AN)
for n,u in (('go',GO),('br',BR)): node('s'+n,u,SP)
node('ak',1165,AN); node('lane0',GI,-776); node('lane1',1284,-776); node('wend',1452,WK); node('aend',1540,AN); node('mb',BR,-427); node('bend',BR,-335)
roads=[]
def road(c,n,*ks,o=0,mid=(),w=None):
    ps=[N[ks[0]][1],*mid,N[ks[1]][1]]; g=[xz(*q) for q in ps]; W_=w or W[c]; roads.append((c,n,W_,g))
    recs.append({'t':'r','c':c,'a':N[ks[0]][0],'b':N[ks[1]][0],'w':W_,**({'n':n} if n else {}),**({'o':1} if o else {}),'p':flat([xz(*q) for q in ps])})
road('primary','Wickham Street','turbot','wgo',o=1,mid=((912,-622),(945,-655),(975,-682),(990,-692)))
for a,b in (('wgo','wgi'),('wgi','wdu'),('wdu','wbr'),('wbr','wwa'),('wwa','wend')): road('primary','Wickham Street',a,b,o=b!='wend')
for a,b in (('aend','awa'),('awa','abr'),('abr','adu'),('adu','ak'),('ak','agi'),('agi','ago'),('ago','ann0')): road('primary','Ann Street',a,b,o=a!='aend')
road('residential','Gotha Street','sgo','wgo'); road('residential','Gotha Street','wgo','ago'); road('tertiary','Gipps Street','wgi','agi'); road('unclassified','Gipps Street','lane0','wgi')
road('secondary','Warner Street','wwa','awa',w=10.5); road('secondary','Brunswick Street','sbr','wbr'); road('secondary','Brunswick Street','abr','mb'); road('secondary','Brunswick Street','mb','bend')
road('tertiary','St Pauls Terrace','sgo','sbr'); road('secondary','McLachlan Street','mcl','mb',o=1,w=10.5)
road('secondary','Kemp Place','ak','kemp',o=1,w=9); road('secondary','Kemp Place','kempin','agi',o=1,w=9); road('service','','lane0','lane1')
road('pedestrian','Chinatown Mall','wdu','adu'); road('pedestrian','Brunswick Street Mall','wbr','abr')
for u,v0,v1 in ((1213.5,WK,AN),(1229,WK,AN),(1311,WK,AN),(1324.5,WK,AN)):
    a=node(f'f{u}a',u,v0); b=node(f'f{u}b',u,v1); m=node(f'f{u}c',u,-600); road('footway','',a,m); road('footway','',m,b)
# pavements to walk on, both sides of the two main streets
for c,fr in ((WK,8.6),(AN,8.2)):
    for e in (-1,1):
        cuts=[1018,1070,1122,1150,1207,1236,1304,1332,1400]; prev=None
        for i,u in enumerate(cuts):
            k=node(f'p{c}{e}{i}',u,c+e*fr); prev and road('footway','',prev,k); prev=k
for c in (WK,AN):      # crossings, joined to the street at its ends so the network holds together
    for i,(u,n) in enumerate(((1122,'gi'),(1207,'du'),(1332,'br'),(1400,'wa'))):
        j=[1018,1070,1122,1150,1207,1236,1304,1332,1400].index(u); road('footway','',f'p{c}-1{j}',f'p{c}1{j}'); recs[-1]['x']=1; road('footway','',f'p{c}1{j}',('w' if c==WK else 'a')+n)
# ---------- ground
cars={'primary','secondary','tertiary','unclassified','residential','service'}; tar=new()
for c,n,w,g in roads:
    if c in cars: line(tar,g,w)
for o in OLD:
    if o['t']=='r' and o['c'] in cars|{'trunk'} and min(o['p'][1::2])<-1025: q=o['p']; line(tar,list(zip(q[::2],q[1::2])),o['w'])
k_=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)); tar=cv2.morphologyEx(tar,cv2.MORPH_CLOSE,k_)
put('a',tar); put('g',255-tar)
for o,H in rings(tar):
    for r in (o,*H):
        r=r+r[:1]; L=[r[0]]
        for a,b in zip(r,r[1:]):
            if any(a[i]==b[i]==e for i,e in ((0,X0),(0,X1),(1,Z0),(1,Z1))):
                if len(L)>1: recs.append({'t':'k','p':flat(L,r2)})
                L=[b]
            else: L.append(b)
        if len(L)>1: recs.append({'t':'k','p':flat(L,r2)})
old=new()
for o in OLD:
    if o['t']=='b' and min(o['p'][1::2])<-1000: fill(old,list(zip(o['p'][::2],o['p'][1::2])))
UV=lambda *q:[xz(*p) for p in q]; rect=lambda a,b,c,d:UV((a,b),(c,b),(c,d),(a,d))
block=fill(new(),rect(860,-900,1475,-420))|fill(new(),rect(1200,-560,1560,-320)); far_=grow(tar,2.5)|grow(old,1); green=255-(block|far_); put('v',green,c='grass')
put('v',fill(new(),UV((905,-600),(990,-672),(990,-535),(905,-535)))&~grow(tar,4)&~grow(old,1),c='park')
tar2=grow(tar,1.2)
# ---------- buildings: one lot per front, joined side by side like the real terraces
CREAM=['#e6dcc6','#d9cbb0','#cbb89a','#efe7d8','#b9a58c','#a8604a','#8f5341','#c9c2b4','#d7b9a0','#9aa39b','#e3d3c0','#7e8a8c']; done=[]
def lot(q,h,seed,**k):
    a,b,c,d=q
    for D in done:      # lots are upright rectangles in u, v: where two meet, the newer one gives way
        ou,ov=min(c,D[2])-max(a,D[0]),min(d,D[3])-max(b,D[1])
        if ou<=.05 or ov<=.05: continue
        if ou*(d-b)<=ov*(c-a): a,c=(D[2],c) if D[0]<=a else (a,D[0])
        else: b,d=(D[3],d) if D[1]<=b else (b,D[1])
        if c-a<3 or d-b<3: return
    M=fill(new(),rect(a,b,c,d))
    if (M&tar2).any() and np.count_nonzero(M&tar2)>40 or np.count_nonzero(M&old)>40: return
    done.append((a,b,c,d)); recs.append({'t':'b','y':r1(h),'s':seed,'c':'commercial','fc':CREAM[seed%len(CREAM)],**k,'p':flat(rect(a,b,c,d),r2)})
F=[(*uv(o['x'],o['z']),o) for o in P if 'a' in o and inR(o['x'],o['z'])]; diff=lambda a,b:abs(math.atan2(math.sin(a-b),math.cos(a-b)))
CLUB=(1241,1264,-741,-705); YARD=(1238,1270,-771,-741)
def side(axis,at,a,b,ang,deep,lo,hi):
    # axis 0: the front runs along u at v=at; 1: along v at u=at. deep is signed, away from the street
    L=sorted((q[axis],q[2]['w']) for q in F if abs(q[1-axis]-at)<4 and a-2<q[axis]<b+2 and diff(q[2]['a'],ang)<.3); cut=[a]
    for (s,w),nx in zip(L,L[1:]+[None]):
        if s-w/2-cut[-1]>5: cut.append(s-w/2)
        e=(s+nx[0])/2 if nx and nx[0]-s<15 else s+w/2
        if e-cut[-1]>3.5 and b-e>3.5: cut.append(e)
    cut.append(b); full=[a]
    for e in cut[1:]:
        n=max(1,round((e-full[-1])/13)); st=full[-1]; full+=[st+(e-st)*(i+1)/n for i in range(n)]
    for s,e in zip(full,full[1:]):
        seed=rnd.randrange(1,9000); h=rnd.uniform(lo,hi)
        if axis==0 and at==-705 and s<CLUB[1] and e>CLUB[0]:
            for q,w in ((s,CLUB[0]),(CLUB[1],e)):
                if w-q>2.5: lot((q,at+deep,w,at),h,seed)
            continue
        lot((s,min(at,at+deep),e,max(at,at+deep)) if axis==0 else (min(at,at+deep),s,max(at,at+deep),e),h,seed)
recs.append({'t':'b','y':8.4,'s':11,'c':'commercial','fait':1,'n':'Prohibition','p':flat([xz(*q) for q in ((CLUB[0],CLUB[2]),(CLUB[1],CLUB[2]),(CLUB[1],CLUB[3]),(CLUB[0],CLUB[3]))],r2)})
done+=[(CLUB[0],CLUB[2],CLUB[1],CLUB[3]),(YARD[0],YARD[2],YARD[1],YARD[3])]
SE,NW,NE,SW=A,A-math.pi,A+math.pi/2,A-math.pi/2
X=[(1014,1126),(1147,1210),(1232.6,1308),(1327.6,1405),(1424.5,1452)]
for a,b in ((1014,1126),(1147,1308),(1327.6,1405),(1424.5,1452)): side(0,-705,a,b,SE,-26,7.5,11)       # north side of Wickham Street
for a,b in X: side(0,-684.8,a,b,NW,24,7,11); side(0,-540 if b<1212 else -531.5,a,b,SE,-24,7.5,12)            # between Wickham and Ann
for a,b in ((1184,1308),(1327.6,1405),(1424.5,1452)): side(0,-511,a,b,NW,26,8,14)
for at,ang,d in ((1308.2,NE,-22),(1327.7,SW,22)): side(1,at,-660,-556,ang,d,7.5,11); side(1,at,-846,-731,ang,d,8,14)
for at,ang,d in ((1210,NE,-20),(1232.7,SW,20)): side(1,at,-660,-556,ang,d,7,11)
for at,ang,d in ((1405,NE,-20),(1424.5,SW,20),(1126,NE,-20),(1147,SW,18)): side(1,at,-660,-564,ang,d,8,14)
side(1,1147,-762,-733,SW,20,7,9)      # Soapbox, on Gipps Street
side(0,-437,1207,1308,SE,-23,8,13); side(0,-416,1332,1395,NW,20,8,12)      # McLachlan Street
side(1,1308.2,-484,-438,NE,-20,8,12); side(1,1327.7,-484,-398,SW,20,7.5,11)      # Brunswick Street below Ann Street
side(0,-534,1470,1534,SE,-22,8,12); side(0,-508,1462,1534,NW,20,8,12)      # Ann Street towards the GPO
side(0,-852,1014,1308,NW,24,8,15); side(1,1014,-828,-731,SW,24,8,16)
# the MET, drawn by met.js, in the place of the plain shops that stood there
MET=(1377.7,-747.5,1419.7,-705)
for r in [r for r in recs if r['t']=='b' and 'fait' not in r]:
    q=[uv(*r['p'][i:i+2]) for i in range(0,8,2)]; mu,mv=sum(p[0] for p in q)/4,sum(p[1] for p in q)/4
    if MET[0]-1<mu<MET[2]+1 and MET[1]<mv<MET[3]: recs.remove(r)
done=[d for d in done if not(MET[0]-1<(d[0]+d[2])/2<MET[2]+1 and MET[1]<(d[1]+d[3])/2<MET[3])]+[MET]
recs.append({'t':'b','y':10.6,'s':12,'c':'nightclub','fait':1,'n':'The MET','p':flat([xz(*q) for q in ((MET[0],MET[1]),(MET[2],MET[1]),(MET[2],MET[3]),(MET[0],MET[3]))],r2)})
# ---------- trees, lamps, benches
def thing(t,u,v,**k):
    x,z=xz(u,v)
    if inR(x,z) and not any(d[0]<u<d[2] and d[1]<v<d[3] for d in done): recs.append({'t':t,**k,'p':[r1(x),r1(z)]})
for v in range(-655,-545,18): thing('t',1218.5,v,k=0,y=6.5); thing('t',1314.5,v+6,k=0,y=7.5); thing('f',1224.5,v+8,k='bench'); thing('f',1321,v+3,k='bench'); thing('f',1224.6,v+11,k='bin')
for u in range(1035,1400,24):
    for v in (-702.2,-687.6):
        if min(abs(u-g) for g in (GI,DU,BR,WA))>14 and not(v<-700 and (1238<u<1268 or 1378<u<1420)): thing('t',u,v,k=0,y=6)
clear=green&~grow(tar,5)&~grow(old,3)
for i in range(190):
    x,z=rnd.uniform(-50,650),rnd.uniform(-1550,-1035); X,Y=int((x-X0)*K),int((z-Z0)*K)
    if clear[Y,X]: recs.append({'t':'t','k':rnd.choice((0,0,1)),'y':r1(rnd.uniform(6,12)),'p':[r1(x),r1(z)]})
json.dump(recs,open('public/valley.json','w'),separators=(',',':'),ensure_ascii=False)
import collections; print(collections.Counter(r['t'] for r in recs)); dist=lambda u,v,d:max(abs(u-(d[0]+d[2])/2)-(d[2]-d[0])/2,abs(v-(d[1]+d[3])/2)-(d[3]-d[1])/2)
fr=[(q[2]['n'],r1(q[0]),r1(q[1])) for q in F if 1010<q[0]<1450 and -850<q[1]<-505 and min(abs(dist(q[0],q[1],d)) for d in done)>3]; print('fronts without a wall',len(fr),fr)
print('door',[r2(n) for n in xz(1241+12.7,-705)])
