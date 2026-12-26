# MakeHuman base (CC0) -> the skeleton of the game, arms down, in metres
import numpy as np,re
from mh import pack
M,A=pack('base.pack');P0=A['positions'].reshape(-1,3).astype(float);TM,TA=pack('targets.pack');J=M['joints'];B=[b['name'] for b in M['bones']];NB=len(B)
wo,wb,wv=A['wOff'],A['wBone'],A['wVal'];W=np.zeros((len(P0),NB))
for i in range(len(P0)):W[i,wb[wo[i]:wo[i+1]]]=wv[wo[i]:wo[i+1]]
none=W.sum(1)<1e-6;W[none,B.index('spine03')]=1;W/=W.sum(1,keepdims=True)
def target(n):
    o,c,s=TM['targets'][n];d=np.zeros_like(P0);q=lambda a:(np.cumsum(TA[a+'lo'][o:o+c].astype(int)+(TA[a+'hi'][o:o+c].astype(int)<<8))+32768)%65536-32768      # each value is the difference with the one before
    d[np.cumsum(TA['idx'][o:o+c].astype(int))]=np.stack([q(a) for a in 'xyz'],1)*s;return d
target.z={}
def shape(mix):
    p=P0.copy()
    for n,k in mix.items():p+=k*target(n)
    return p
BONES=['hips','spine','chest','head','shL','elL','shR','elR','hpL','knL','anL','hpR','knR','anR']
def owner(n):
    s='L' if n.endswith('.L') else 'R'
    if re.match('upperarm',n):return 'sh'+s
    if re.match('lowerarm|wrist|finger|metacarpal',n):return 'el'+s
    if re.match('upperleg',n):return 'hp'+s
    if re.match('lowerleg',n):return 'kn'+s
    if re.match('foot|toe',n):return 'an'+s
    if n in('root','spine05') or n.startswith('pelvis'):return 'hips'
    if n in('spine04','spine03'):return 'spine'
    if re.match('spine|clavicle|shoulder|breast|neck01',n):return 'chest'
    return 'head'
OWN=[BONES.index(owner(n)) for n in B];G=np.zeros((len(P0),14))
for i,o in enumerate(OWN):G[:,o]+=W[:,i]
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def ax(t,a):
    c,s=np.cos(a),np.sin(a);return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[t])
def fit(p,info=False):
    j=lambda n,e='head':p[J[f'{n}____{e}']].mean(0);floor=p[A['regions']!=255][:,1].min();hip=j('upperleg01.L');s=.90/(hip[1]-floor);T=[None]*NB;down=np.array([0,-1.,0])
    sho=j('upperarm01.L');SY=1.360;SX=.183;ky=(SY-.90)/(sho[1]-hip[1]);kx=SX/sho[0];hd=j('head')
    if info:print('scale',s,'torso',kx,ky,'elbow',np.linalg.norm(j('lowerarm01.L')-sho)*s,'knee',np.linalg.norm(j('lowerleg01.L')-hip)*s,'shin',np.linalg.norm(j('foot.L')-j('lowerleg01.L'))*s,'hipx',hip[0]*s,'z',sho[2],hip[2],hd)
    z0=(sho[2]+hip[2])/2
    for i,n in enumerate(B):
        o=BONES[OWN[i]];S=1 if n.endswith('.L') else -1;c=n[-1]
        if o in('hips','spine','chest') :
            k=np.diag([min(kx,s*1.04) if o!='hips' else s,ky,s]);T[i]=(k,np.array([0,.90,-.004])-k@np.array([0,hip[1],z0]))
            if re.match('shoulder|clavicle',n):
                a,b=j('upperarm01.'+c),j('lowerarm01.'+c);R=rot(b-a,down);an=np.arccos((np.trace(R)-1)/2);ax_=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]]);ax_/=np.linalg.norm(ax_);f=an*(.72 if n[0]=='s' else .36);K=np.array([[0,-ax_[2],ax_[1]],[ax_[2],0,-ax_[0]],[-ax_[1],ax_[0],0]]);R=np.eye(3)+np.sin(f)*K+(1-np.cos(f))*K@K;m,t=T[i];q=m@a+t;T[i]=(R@m,R@(t-q)+q)
        elif o=='head':
            q=np.eye(3)*s;T[i]=(q,np.array([0,1.553,.004])-q@hd)
        elif o[:2] in('sh','el'):
            a,b,w=j('upperarm01.'+c),j('lowerarm01.'+c),j('wrist.'+c);R1=rot(b-a,down);D=lambda k:np.diag([s,k,s]);R2=rot(R1@(w-b),down)@R1;a1=np.array([S*SX,SY,0]);b1=np.array([S*.195,1.125,.0])
            if o[:2]=='sh':m=D((SY-1.125)/np.linalg.norm(b-a))@R1;T[i]=(m,a1-m@a)
            else:
                m=D(s)@R2;t=b1-m@b;f=re.match(r'(finger\d-|metacarpal)(\d)',n)
                if n.startswith('finger'):
                    F,g=map(int,re.match(r'finger(\d)-(\d)',n).groups());ang=(.10+.05*F if F>1 else .10)
                    for h in range(1,g+1):
                        q=j(f'finger{F}-{h}.{c}');q=m@q+t;R=ax('z',-S*ang*(1 if h>1 else .9));m=R@m;t=R@(t-q)+q
                T[i]=(m,t)
        else:
            a,b,w=j('upperleg01.'+c),j('lowerleg01.'+c),j('foot.'+c);R1=rot(b-a,down);R2=rot(w-b,down);x=S*.088
            if o[:2]=='hp':m=np.diag([s,.42/np.linalg.norm(b-a),s])@R1;T[i]=(m,np.array([x,.90,-.004])-m@a)
            elif o[:2]=='kn':m=np.diag([s,.40/np.linalg.norm(w-b),s])@R2;T[i]=(m,np.array([x,.48,-.004])-m@b)
            else:
                e=j('foot.'+c,'tail')-w;yaw=np.arctan2(e[0],e[2]);R=ax('y',-yaw+S*.12);m=np.diag([s,(.08-.016)/(w[1]-floor),s])@R;T[i]=(m,np.array([x,.08,-.012])-m@w)
    return np.stack([t[0] for t in T]),np.stack([t[1] for t in T])
def pose(v,w,X):return np.einsum('vb,bij,vj->vi',w,X[0],v)+w@X[1]
U_='macrodetails/universal-male-young-'
BASE={'macrodetails/caucasian-male-young':.58,'macrodetails/african-male-young':.18,'macrodetails/asian-male-young':.08,'macrodetails/caucasian-male-old':.16,U_+'averagemuscle-averageweight':.6,U_+'maxmuscle-averageweight':.4,'chin/chin-prominent-incr':.25,'chin/chin-bones-incr':.3,'eyebrows/eyebrows-trans-backward':.25,'eyes/l-eye-height2-incr':.45,'eyes/r-eye-height2-incr':.45,'eyes/l-eye-bag-decr':.4,'eyes/r-eye-bag-decr':.4,'mouth/mouth-upperlip-volume-decr':.55,'mouth/mouth-lowerlip-volume-decr':.55,'mouth/mouth-upperlip-height-decr':.45,'mouth/mouth-lowerlip-height-decr':.45,'mouth/mouth-scale-horiz-incr':.15,'chin/chin-width-incr':.25,'neck/neck-scale-horiz-incr':.35,'r-eye':0}
BASE={k:v for k,v in BASE.items() if k in TM['targets']}
def proxy(m,a,p):
    r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3);k=[abs(p[v1][i]-p[v2][i])/d for i,(v1,v2,d) in enumerate(m['scale'])]
    return np.einsum('vk,vki->vi',w,p[r])+o*k,np.einsum('vk,vkb->vb',w,G[r]),np.einsum('vk,vkb->vb',w,W[r])
def comps(a,nv):
    import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components
    fs=a['faceSizes'];o=np.r_[0,np.cumsum(fs)];fv=a['faceVerts'];I=[];Q=[]
    st=int(len(fv)/len(fs));F=fv.reshape(-1,st)
    for k in range(st):I+=list(F[:,k]);Q+=list(F[:,(k+1)%st])
    return connected_components(sp.coo_matrix((np.ones(len(I)),(I,Q)),(nv,nv)),False),F,a['faceUVs'].reshape(-1,st)
