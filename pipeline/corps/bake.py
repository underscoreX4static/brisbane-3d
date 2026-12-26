# makes public/corps.bin (gzip) and the pictures of public/corps/ from the CC0 MakeHuman data packaged by ara3d-data
import json,gzip,sys,os
from PIL import Image
from fit import *
from mh import A as SRC
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/');T=SRC+'textures/';0
MORPH={'poids':{U_+'averagemuscle-averageweight':-.6,U_+'averagemuscle-maxweight':.6,U_+'maxmuscle-averageweight':-.4,U_+'maxmuscle-maxweight':.4},
 'carrure':{U_+'averagemuscle-averageweight':-.6,U_+'maxmuscle-averageweight':.6,'torso/torso-vshape-incr':.35},
 'visage':{'head/head-scale-horiz-incr':.45,'head/head-fat-incr':.35},'machoire':{'chin/chin-width-incr':.6,'chin/chin-bones-incr':.6,'head/head-square':.35},'nez':{'nose/nose-scale-horiz-incr':.35,'nose/nose-scale-depth-incr':.45,'nose/nose-volume-incr':.35},
 't1':{'head/head-oval':.45,'nose/nose-hump-incr':.35,'nose/nose-scale-vert-incr':.25,'chin/chin-height-incr':.25},
 't2':{'head/head-rectangular':.45,'nose/nose-point-down':.35,'nose/nose-width2-decr':.3,'chin/chin-cleft-incr':.4,'head/head-scale-vert-incr':.2,'eyebrows/eyebrows-angle-up':.35},
 't3':{'head/head-round':.4,'head/head-square':.3,'nose/nose-width3-incr':.5,'nose/nose-flaring-incr':.4,'eyebrows/eyebrows-angle-down':.3,'head/head-fat-incr':.25}}
P=shape(BASE);X=fit(P,True);SH=[]
for k,m in MORPH.items():
    q=dict(BASE)
    for n,v in m.items():q[n]=q.get(n,0)+v
    p=shape(q);SH.append((p,fit(p)))
blob=bytearray();META=[]
def put(a):
    while len(blob)%4:blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return o
def emit(name,V,DV,Gw,F,U,uv,faces=None):
    tri=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]];tu=np.r_[U[:,[0,1,2]],U[:,[0,2,3]]];ok=(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2]);tri,tu=tri[ok],tu[ok]
    n=np.zeros_like(V);c=np.cross(V[tri[:,1]]-V[tri[:,0]],V[tri[:,2]]-V[tri[:,0]])
    for k in range(3):np.add.at(n,tri[:,k],c)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    key,inv=np.unique(np.stack([tri.ravel(),tu.ravel()],1),axis=0,return_inverse=True);inv=inv.ravel();vi,ui=key[:,0],key[:,1];g=Gw[vi];o=np.argsort(-g,1)[:,:4];w=np.take_along_axis(g,o,1);w/=w.sum(1,keepdims=True)
    M_=[];
    for D in DV:
        d=D[vi]-V[vi];s=max(1e-6,abs(d).max())/127
        M_.append(None if s*127<4e-4 else [put(np.round(d/s).astype('i1')),float(s)])
    META.append(dict(n=name,v=len(vi),i=len(inv),p=put(np.round(V[vi]*15000).astype('<i2')),no=put(np.round(n[vi]*127).astype('i1')),uv=put(np.round(np.clip(uv[ui],0,1)*65535).astype('<u2')),b=put(o.astype('u1')),w=put(np.round(w*255).astype('u1')),ix=put(inv.astype('<u2' if len(vi)<65536 else '<u4')),m=M_));print(name,len(vi),len(inv)//3)
def piece(name,f,sel=None,fun=None,uvf=None):
    m,a=pack('proxies/'+f+'.pack');v,g,w=proxy(m,a,P);V=pose(v,w,X);DV=[pose(proxy(m,a,p)[0],w,x) for p,x in SH];(c,l),F,U=comps(a,len(v));uv=a['uvs'].reshape(-1,2)
    if sel is not None:k=np.isin(l[F[:,0]],sel);F,U=F[k],U[k]
    if fun is not None:F,U,V,DV,g=fun(F,U,V,DV,g)
    if uvf:uv=uvf(uv)
    emit(name,V,DV,g,F,U,uv)
V=pose(P,W,X);DV=[pose(p,W,x) for p,x in SH];F=A['faceVerts'].reshape(-1,4);U=A['faceUVs'].reshape(-1,4);k=(A['regions'][F]!=255).all(1);F,U=F[k],U[k];uv=A['uvs'].reshape(-1,2)
c=V[F].mean(1);o=np.argmax(G[F].sum(1),1);uc=uv[U].mean(1);head=(c[:,1]>1.40)&(np.abs(c[:,0])<np.where(c[:,1]<1.455,.078,.115))&((o==3)|(o==2))
HB=(.625,.17,1.0,.83)                                                     # the face, neck excluded, in the picture of the skin
face=head&(uv[U][:,:,0].min(1)>HB[0])&(uv[U][:,:,1].min(1)>HB[1])&(uv[U][:,:,1].max(1)<HB[3]);print('face',face.sum(),'neck',(head&~face).sum())
u2=(uv-np.array(HB[:2]))/np.array([HB[2]-HB[0],HB[3]-HB[1]]);emit('tete',V,DV,G,F[face],U[face],u2);emit('cou',V,DV,G,F[head&~face],U[head&~face],uv)
arm=np.isin(o,[4,5,6,7]);leg=np.isin(o,[8,9,10,11,12,13]);emit('mains',V,DV,G,F[arm&(c[:,1]<.95)],U[arm&(c[:,1]<.95)],uv);emit('bras',V,DV,G,F[arm&(c[:,1]>=.95)&(c[:,1]<1.33)],U[arm&(c[:,1]>=.95)&(c[:,1]<1.33)],uv);emit('jambes',V,DV,G,F[leg&(c[:,1]<.66)&(c[:,1]>.10)],U[leg&(c[:,1]<.66)&(c[:,1]>.10)],uv)
piece('yeux','eyes_low-poly');piece('cils','eyelashes_eyelashes01');piece('sourcils','eyebrows_eyebrow002');piece('sourcils2','eyebrows_eyebrow005')
for n,f in [('coupe1','short04'),('coupe2','short01'),('coupe3','short02'),('coupe4','afro01'),('coupe5','long01')]:piece(n,'hair_'+f)
def order(n):
    m,a=pack('proxies/outfit_male_'+n+'.pack');v,g,_=proxy(m,a,P);(q,l),F,U=comps(a,len(v));return [k for k in range(q) if v[l==k][:,1].max()>3.6],[k for k in range(q) if v[l==k][:,1].max()<=3.6]
t,b=order('casualsuit05');piece('haut0','outfit_male_casualsuit05',t);t,_=order('casualsuit06');piece('haut1','outfit_male_casualsuit06',t);t,_=order('casualsuit02');piece('haut2','outfit_male_casualsuit02',t);t,b=order('casualsuit03');piece('haut3','outfit_male_casualsuit03',t);piece('bas0','outfit_male_casualsuit03',b)
def cut(F,U,V,DV,g):
    k=V[F].mean(1)[:,1]>.50;V=V.copy();lo=(V[:,1]<.53);f=1+.10*np.clip((.75-V[:,1])/.25,0,1)
    V[:,0]=np.sign(V[:,0])*.088+(V[:,0]-np.sign(V[:,0])*.088)*np.where(V[:,1]<.75,f,1) if 1 else V[:,0];return F[k],U[k],V,DV,g
piece('bas2','outfit_male_casualsuit03',b,cut);t,b=order('elegantsuit01');piece('haut4','outfit_male_elegantsuit01',t);piece('bas3','outfit_male_elegantsuit01',b)
piece('pieds0','shoes_shoes05');piece('pieds1','shoes_shoes02');piece('pieds2','shoes_shoes01')
h=json.dumps(dict(morphs=list(MORPH),pieces=META)).encode();h+=b' '*(-len(h)%4);raw=np.array([len(h)],'<u4').tobytes()+h+bytes(blob);open(OUT+'corps.bin','wb').write(gzip.compress(raw,9,mtime=0));print('corps.bin',len(raw),os.path.getsize(OUT+'corps.bin'))
# pictures: rgb = colour of the cloth, alpha = how much of the chosen colour it takes (rgb is then only the folds, as greys)
op=lambda n,m='RGB':np.asarray(Image.open(T+n).convert(m)).astype(float)
def save(n,a,s,q=82):
    im=Image.fromarray(np.clip(a,0,255).astype('uint8'));im=im.resize(s,Image.LANCZOS) if im.size!=s else im;im.save(OUT+f'corps-{n}.webp',quality=q,method=6,exact=True);print(n,im.size,os.path.getsize(OUT+f'corps-{n}.webp'))
sk=op('skin_young_caucasian_male2_bare.jpg');S=sk.shape[0];fc=sk.copy();rd=np.clip((fc[:,:,0]-fc[:,:,1]-62)/40,0,1)[:,:,None];fc=fc*(1-rd*.6)+rd*.6*np.array([188,128,110]);save('tete',fc[int((1-HB[3])*S):int((1-HB[1])*S),int(HB[0]*S):],(768,1344),84);save('peau',sk,(768,768),78);print('skin mean',sk[int(.45*S):int(.55*S),int(.75*S):int(.85*S)].mean((0,1)))
def lum(a):return a@np.array([.3,.59,.11])
def tint(a,mask,white):
    l=lum(a);g=np.repeat((l/white*200)[:,:,None],3,2);r=np.where(mask[:,:,None],g,a);return np.dstack([r,np.where(mask,255,128)])
a=op('outfit_male_casualsuit05.jpg');sat=a.max(2)-a.min(2);from scipy import ndimage as nd
red=nd.gaussian_filter((sat>45).astype(float),14)>.18;g=lum(a);from PIL import ImageDraw
mm,aa=pack('proxies/outfit_male_casualsuit05.pack');(_,ll),FF,UU=comps(aa,mm['vertexCount']);im=Image.new('L',(S,S));dr=ImageDraw.Draw(im);uu=aa['uvs'].reshape(-1,2)
for q in UU[ll[FF[:,0]]==2]:dr.polygon([(x*S,(1-y)*S) for x,y in uu[q]],fill=255)
for q in UU[ll[FF[:,0]]==0]:dr.polygon([(x*S,(1-y)*S) for x,y in uu[q]],fill=0)
m=~nd.binary_dilation(np.asarray(im)>0,iterations=5);rib=nd.binary_dilation(sat>45,iterations=5)&m;w=np.percentile(g[m&(g>25)&~rib],70);a[~m]=[214,211,203];g[rib]=w*.75;a[rib]=np.repeat(g[rib][:,None],3,1);save('haut0',tint(a,m,w),(1024,1024))
a=op('outfit_male_casualsuit06.jpg');s=a.max(2)-a.min(2);logo=nd.binary_dilation((s>14),iterations=16);b=a.copy();gg=np.median(lum(a)[:900][~logo[:900]]);gr=lum(a);bl=nd.gaussian_filter(np.where(logo,gg,gr),3);gr=np.where(logo,gg,gr);save('haut1',np.dstack([np.repeat((gr/gg*205)[:,:,None],3,2),np.full(gr.shape,255)]),(1024,1024))
a=op('outfit_male_casualsuit02.jpg');l=lum(a);l0=np.median(l);bad=nd.binary_dilation((np.abs(l-l0)>26)|((a[:,:,0]>110)),iterations=10);l=np.where(bad,l0,l);l=l0+(l-l0)*1.0;save('haut2',np.dstack([np.repeat((l/l0*190)[:,:,None],3,2),np.full(l.shape,255)]),(1024,1024))
a=op('outfit_male_casualsuit03.jpg');l=lum(a);col_=a.max(2)-a.min(2);str_=nd.gaussian_filter(l,2);l2=178+22*np.clip((str_-str_.mean())/str_.std(),-1,1);
save('haut3',np.dstack([np.repeat(l2[:,:,None],3,2),np.full(l.shape,255)]),(1024,1024),60)
l=lum(a);j=(a[:,:,2]>a[:,:,0]+8)|(col_<40);w=np.percentile(l[(a[:,:,2]>a[:,:,0]+20)],60);save('bas0',np.dstack([np.repeat((l/w*175)[:,:,None],3,2),np.where(a[:,:,0]>a[:,:,2]+22,150,245)]),(1024,1024),62)
a=op('outfit_male_elegantsuit01.jpg');l=lum(a);m=l<62;m=nd.binary_opening(m,iterations=2);S=a.shape[0];tie=np.zeros_like(m);tie[0:int(.36*S),int(.34*S):int(.55*S)]=1;hi=nd.binary_dilation(l>70,iterations=8);m&=~(tie&hi);sh=np.zeros_like(m);w=np.median(l[m]);save('haut4',tint(a,m,w*1.05),(1024,1024));l=np.where(l>62,w,l);save('bas3',np.dstack([np.repeat((np.clip(l/w,.6,1.4)*190)[:,:,None],3,2),np.full(l.shape,255)]),(512,512))
for n,f in [('pieds0','shoes05'),('pieds1','shoes02'),('pieds2','shoes01')]:
    a=op(f'outfit_{f}.jpg');l=lum(a);w=np.percentile(l[l>12],60);save(n,np.dstack([np.repeat((l/w*185)[:,:,None],3,2),np.full(l.shape,238)]),(512,512))
for n,f in [('coupe1','short04'),('coupe2','short01'),('coupe3','short02'),('coupe4','afro01'),('coupe5','long01')]:
    a=op(f'hair_{f}.png','RGBA');l=lum(a[:,:,:3]);w=np.percentile(l[a[:,:,3]>128],75);save(n,np.dstack([np.repeat((np.clip(l/w,0,1.6)**1.5*170)[:,:,None],3,2),a[:,:,3]]),(512,512),80)
for n,f in [('sourcils','eyebrow002'),('sourcils2','eyebrow005')]:
    a=op(f'eyebrows_{f}.png','RGBA');save(n,np.dstack([np.full(a.shape[:2]+(3,),150.),np.clip(a[:,:,3]*1.6,0,255)]),(256,256))
a=op('eyelashes_eyelashes01.png','RGBA');save('cils',np.dstack([np.full(a.shape[:2]+(3,),20.),a[:,:,3]]),(256,256));a=op('eyes_grey.png');save('yeux',a,(256,256))
for n in ['05','06','02','03']:
    a=op(f'outfit_male_casualsuit{n}_normal.jpg');save({'05':'haut0n','06':'haut1n','02':'haut2n','03':'haut3n'}[n],a,(1024,1024),70)
