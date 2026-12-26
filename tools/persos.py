# The comic-book people of the game: heads, hair, beards, the whole wardrobe and the passers-by, sculpted as distance fields,
# turned into light meshes on the skeleton of hero.js, and written to public/persos-bd.bin (read by public/bd.js).
# pip install numpy scikit-image fast-simplification ; python3 tools/persos.py
import numpy as np, sys, json, struct, os
from skimage.measure import marching_cubes
import fast_simplification as fs
F=np.float32
def V(*a): return np.array(a,F)
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],F)
ln=lambda q: np.sqrt((q*q).sum(-1)+1e-12)
def sph(p,c,r): return ln(p-V(*c))-r
def ell(p,c,r,rx=0):
    q=p-V(*c)
    if rx: a,b=np.cos(rx),np.sin(rx); q=np.stack([q[...,0],q[...,1]*a+q[...,2]*b,-q[...,1]*b+q[...,2]*a],-1)
    r=V(*r); k0=ln(q/r); k1=ln(q/(r*r)); return k0*(k0-1)/k1
def cap(p,a,b,r1,r2=None,sq=1):
    r2=r1 if r2 is None else r2; a,b=V(*a),V(*b); d=b-a; q=p-a
    t=np.clip((q@d)/(d@d),0,1); w=q-t[...,None]*d
    if sq!=1: w=w*V(1,1,1/sq)
    return ln(w)-(r1+(r2-r1)*t)
def box(p,c,h,r,rx=0):
    q=p-V(*c)
    if rx: a,b=np.cos(rx),np.sin(rx); q=np.stack([q[...,0],q[...,1]*a+q[...,2]*b,-q[...,1]*b+q[...,2]*a],-1)
    q=np.abs(q)-V(*h)+r; return ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def tor(p,c,R,r,rx=0,sz=1):
    q=p-V(*c)
    if rx: a,b=np.cos(rx),np.sin(rx); q=np.stack([q[...,0],q[...,1]*a+q[...,2]*b,-q[...,1]*b+q[...,2]*a],-1)
    l=np.sqrt(q[...,0]**2+(q[...,2]/sz)**2)-R; return np.sqrt(l*l+q[...,1]**2)-r
def U(k,*d):
    o=d[0]
    for b in d[1:]:
        h=np.maximum(k-np.abs(o-b),0)/k; o=np.minimum(o,b)-h*h*k*.25
    return o
def S(k,a,b): return -U(k,-a,b)          # a minus b
def I(k,a,b): return -U(k,-a,-b)
def mx(p): return np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))

def eyeball(c,r,cols,R):
    rad=[0,R*.24,R*.48,R*.50,R*.70,R*.88,R*.91,R,R*1.04]; th=[np.arcsin(a) for a in rad]+list(np.linspace(np.arcsin(R*1.04),1.75,8)[1:]); ink,ec,wh=cols
    cc=[ink,ink,ink,ec*.75,ec*1.15,ec*.8,ink*2,ink*2,wh]+[wh]*7; n=36; v=[];k=[];f=[]
    for i,(t,q) in enumerate(zip(th,cc)):
        for j in range(n): a=2*np.pi*j/n; v.append([np.sin(t)*np.cos(a),np.sin(t)*np.sin(a),np.cos(t)]); k.append(q*(1+.25*(np.sin(a)<-.2)*(3<=i<=5)))
        if i:
            for j in range(n): a,b=(i-1)*n+j,(i-1)*n+(j+1)%n; f+=[[a,a+n,b],[b,a+n,b+n]]
    v=np.array(v,F); return v*r+np.asarray(c,F),v,np.array(k,F),np.array(f,np.uint32)
def normals(v,f):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); o=np.zeros_like(v)
    for i in range(3): np.add.at(o,f[:,i],n)
    return o/(ln(o)[:,None]+1e-9)
BONES=['hips','spine','chest','head','shL','elL','shR','elR','hpL','knL','anL','hpR','knR','anR']; BI={k:i for i,k in enumerate(BONES)}      # as in corps.js: L is +x
# what colours a point: skin, hair, top, top2, bottoms, bottoms2, shoe, shoe2, fixed, iris, lips, shaved, cap, tie
SK,HR,T1,T2,B1,B2,S1,S2,FX,IR,LP,SV,CP,TI=range(14)
ANG=np.radians(35); SH=V(.195,1.405,0)                       # sculpted with the arms held away, then folded down
AX=V(np.sin(ANG),-np.cos(ANG),0); IN=V(-np.cos(ANG),-np.sin(ANG),0)
def seg(x,y,a,b,r1,r2):
    a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1])/(d@d),0,1); return np.hypot(x-a[0]-t*d[0],y-a[1]-t*d[1])-(r1+(r2-r1)*t)
def armw(p):                                                 # how much a point belongs to the arm, and how far down it is
    q=mx(p)-SH; s=q@AX; return ss(-.045,.050,s)*ss(.108,.066,q@IN)*(p[...,1]>.7),s

class Body:
    def __init__(g,fem=0,low=0):
        g.fem=fem; g.low=low; g.P=[]; g.H=1.795 if not fem else 1.782; g.hh=.258 if not fem else .246; g.hc=V(0,g.H-g.hh*.5,.012)
        g.ch,g.wa,g.ar,g.lr,g.nk=(.150,.124,.048,.076,.0565) if not fem else (.124,.100,.037,.070,.045); g.hw=.90 if not fem else .94; g.J=1.14 if not fem else .84; g.N=.92 if not fem else .60
        g.er=.070 if not fem else .094; g.ex=.145*g.hw; g.ey=-.02; g.ez=.305 if not fem else .295; g.ax=0 if not fem else -.022      # women: arms a little closer
    def hu(g,p): return (p-g.hc)/g.hh
    def add(g,name,f,slot,bx,v,tri,w,mul=None,ink=1): g.P.append((name,f,slot,bx,v,tri,w,mul,ink))
    # ---- head
    def skull(g,q):
        m=mx(q); hw,J=g.hw,g.J; return U(.14,ell(q,(0,.13,-.05),(.355*hw,.365,.42)),ell(q,(0,-.08,.06),(.285*hw,.37,.325)),box(q,(0,-.30,.10),(.205*J*hw,.13,.20),.12),ell(q,(0,-.405,.235),(.085*J,.07,.075)),ell(m,(.185*hw,-.10,.235),(.085,.085,.08)))
    def ears(g,q): m=mx(q); x=.352*g.hw; k=1-.14*g.fem; return S(.03,ell(m,(x,-.05,-.03),(.045,.115*k,.072*k),.2),ell(m,(x+.035,-.045,-.005),(.03,.075*k,.042*k),.2))
    def nose(g,q): m=mx(q); N=g.N; return U(.045,cap(q,(0,.03,.355),(0,-.115,.425+.03*N),.026*N,.046*N),ell(m,(.043*N,-.128,.395),(.034*N,.03*N,.04)))
    def lids(g,q):
        m=mx(q); er,ex,ey=g.er,g.ex,g.ey; sh=np.abs(sph(m,(ex,ey,g.ez),er*1.10))-er*.075; y=m[...,1]-ey; x=(m[...,0]-ex)/er; return np.minimum(I(.012,sh,er*g.UP-y-er*.30*x*x+er*.10*x),I(.012,sh,y+er*.70-er*.28*x*x))
    UP=.50
    def face(g,q,bare=False):
        m=mx(q); er,ex,ey=g.er,g.ex,g.ey; d=U(.05,g.skull(q),g.ears(q)); d=S(.09,d,ell(m,(ex,ey,.44),(er*1.15,er*.85,.085))); d=U(.07,d,cap(m,(.05,ey+er*1.28,.352),(ex+.07,ey+er*1.30,.30),.030-.010*g.fem)); d=U(.05,d,ell(q,(0,-.245,.345),(.09,.055,.055))); d=U(.05,d,g.nose(q)); return d if g.low else U(.022,d,g.lids(q))
    def neck(g,p,o=0): return cap(p,(0,1.43,-.014),(0,1.60,-.004),g.nk*1.10+o,g.nk+o)
    def skin(g,p): return U(.03,g.face(g.hu(p))*g.hh,I(.004,g.neck(p),1.435-p[...,1]))
    def lips(g,q):
        x=q[...,0]; W=.085 if not g.fem else .080; k=1 if not g.fem else 1.32; sm=.8*x*x; t=np.clip(1-(x/W)**2,.02,1); y=q[...,1]+.235-sm; zf=.392-1.3*x*x
        u=np.sqrt(((y-.012*k)/.55)**2+(q[...,2]-zf)**2)-.030*k*np.sqrt(t); l=np.sqrt(((y+.016*k)/.62)**2+(q[...,2]-zf+.002)**2)-.034*k*np.sqrt(t); return np.maximum(np.minimum(u,l)*.6,np.abs(x)-W)
    def brow(g,q):
        m=mx(q); x,y=m[...,0],q[...,1]; k=1.45-.55*g.fem; Y=g.ey+g.er*(1.75 if not g.fem else 1.72); ex=g.ex; an=.004-.008*g.fem
        f=np.minimum(seg(x,y,(ex-.080,Y-an),(ex+.025,Y+.022),.0165*k,.0155*k),seg(x,y,(ex+.025,Y+.022),(ex+.098,Y-.010),.0155*k,.007*k)); return I(.010,g.face(q)-.016*(1+g.low),np.maximum(f,.05-q[...,2]))
    def lash(g,q):
        m=mx(q); er=g.er; x=(m[...,0]-g.ex)/er; y=m[...,1]-g.ey; e=er*g.UP-er*.30*x*x+er*.10*x; d=sph(m,(g.ex,g.ey,g.ez),er*(1.115+.03*g.fem)); return I(.004,I(.004,np.abs(d)-er*.07,np.abs(y-e)-er*(.085+.05*g.fem)),-(m[...,2]-g.ez-er*.30))
    def line(g,q,drop=0): m=mx(q); z=q[...,2]; return .285-.035*g.fem+.05*np.cos(np.clip(m[...,0]*9,0,3))-1.35*np.clip(.20-z,0,.255)-2.2*np.clip(-.10-z,0,.12)-drop
    def hair(g,q,k):
        m=mx(q); hw=g.hw; x,y,z=m[...,0],q[...,1],q[...,2]; s0=g.skull(q); hl=g.line(q)
        if k=='rase': return I(.006,s0-.014,hl-y)
        if k=='sous': return I(.02,s0-.018,hl-y)             # what shows below a cap
        t={'court':.016+.040*ss(.10,.36,y),'degrade':.030+.020*ss(.2,.42,y),'meche':.016+.030*ss(.10,.36,y),'boucle':.040,'long':.045+.02*ss(.1,.4,y),'chignon':.030,'carre':.045,'cotes':.012}[k]
        if k=='cotes': return I(.006,I(.006,s0-t,hl-y),y-.24+.10*np.clip(-z,0,.3))
        if k=='degrade': return I(.03,s0-t,.19-.10*np.clip(-z,0,.3)-y+np.where(z>.12,np.clip(hl-.19,0,.2),0))
        o=I(.03,s0-t,hl-y); C=[]
        if k=='court':
            for cx,cz,l,a in [(-.17,.24,.15,-.5),(-.07,.28,.18,-.2),(.04,.29,.19,.25),(.15,.25,.16,.6),(-.20,.10,.14,-.5),(-.08,.13,.16,-.1),(.05,.13,.17,.2),(.18,.10,.14,.5),(-.14,-.05,.13,-.3),(.0,-.04,.14,.1),(.14,-.06,.13,.4),(-.1,-.2,.11,-.2),(.08,-.2,.11,.3)]:
                y0=.40 if cz>.2 else .465 if cz>-.1 else .42; C.append(cap(q,(cx*hw,y0-.03,cz-.02),(cx*hw+a*.12,y0+l*.40,cz+.08),.074,.040))
        if k=='meche':
            for i in range(-3,4):
                X=i*.066*hw; e=1-(i/4.2)**2; C.append(U(.03,cap(q,(X,.35,.30-.02*abs(i)),(X*1.05+.02,.385+.155*e,.20),.050,.066),cap(q,(X*1.05+.02,.385+.155*e,.20),(X*1.1,.38+.10*e,-.16),.066,.055),cap(q,(X*1.1,.38+.10*e,-.16),(X*.9,.20,-.38),.055,.030)))
        if k=='boucle':
            rs=np.random.RandomState(4); n=0
            while n<46:
                d=rs.normal(size=3); d/=np.linalg.norm(d); c=np.array([d[0]*.35*hw,.13+d[1]*.36,-.05+d[2]*.40]); h=float(g.line(np.array([c],F))[0])
                if c[1]<h+.05: continue
                C.append(sph(q,c*1.06+[0,.01,0],.075+.02*rs.rand())); n+=1
        if k in('long','carre'):                              # falls behind the ears, down to the shoulders or the jaw
            lo=-.98 if k=='long' else -.52; w=.36*hw
            C+=[U(.10,ell(q,(0,-.02,-.20),(w+.06,.46,.27)),cap(q,(-.17,-.2,-.24),(-.19,lo+.12,-.235),.17,.10),cap(q,(.17,-.2,-.24),(.19,lo+.12,-.235),.17,.10),cap(q,(0,-.2,-.28),(0,lo+.10,-.27),.17,.11)),U(.05,cap(m,(.08,.40,.27),(.27*hw+.05,.20,.24),.055,.050),cap(m,(.27*hw+.05,.20,.24),(.355*hw+.03,-.18,.06),.050,.055))]
            o=U(.05,o,*C); C=[]; o=S(.03,o,np.maximum(np.maximum(np.maximum(s0+.004,-g.neck(q*g.hh+g.hc)/g.hh*0-9),-1),-9)); front=ell(q,(0,-.12,.30),(.255*hw,.40,.26)); o=S(.05,o,front)
        if k=='chignon': C+=[ell(q,(0,.40,-.40),(.17,.165,.16))]
        for c in C: o=U(.040 if k in('court','chignon') else .022,o,c)
        return o
    def beard(g,q,k):
        m=mx(q); x,y,z=m[...,0],q[...,1],q[...,2]; base=U(.05,g.skull(q),ell(q,(0,-.245,.345),(.09,.055,.055))); rr=x/(.33*g.hw); my=-.243
        line=-.300+.075*ss(.20,.45,rr)+.29*ss(.62,1.02,rr); full=k=='pleine'; t=(.050 if full else .022)*ss(.02,-.30,y)+.006 if k!='trois' else .015
        jaw=I(.016,base-t,y-line) if k not in('bouc','boucmou') else I(.012,I(.016,base-t-.004,y-line),rr-.42); mo=seg(x,y,(.0,my+.066),(.105,my+.018),.020,.021); sid=seg(x,y,(.105,my+.018),(.120,my-.075),.021,.030); lip=I(.012 if k!='trois' else .004,base-(.015 if k=='trois' else .020+.012*full),mo if k=='moustache' else np.minimum(mo,sid))
        if k=='boucmou':                                      # apart from each other: a drooping moustache, a tuft under the lip, a band along the chin
            return I(.010,base-.022,np.minimum(np.minimum(seg(x,y,(.014,my+.066),(.118,my+.004),.017,.010),seg(x,y,(.0,my-.066),(.0,my-.090),.019,.010)),np.maximum(y+.392-.9*x*x,x-.150)))
        if k=='moustache': return I(.012,base-.030,np.minimum(mo,seg(x,y,(.09,my+.022),(.135,my-.004),.020,.010))-.004)
        o=np.minimum(jaw,lip) if k!='bouc' else jaw
        if full: o=U(.07,o,ell(q,(0,-.44,.19),(.15*g.J,.11,.13)))
        return I(.02 if k!='trois' else .006,o,-(z+.02))
    # ---- trunk and limbs, arms held away
    def torso(g,p,o=0):
        ch,wa,f=g.ch,g.wa,g.fem; hip=.92; d=U(.10,ell(p,(0,1.265,-.006),(ch*1.12+o,.205+o,ch*.74+o)),ell(p,(0,1.07,.003),(wa*1.06+o,.19+o,wa*.80+o)),ell(p,(0,.925,-.002),((wa*1.08 if not f else .136)+o,.10+o,(wa*.82 if not f else .104)+o)))
        if f: d=U(.05,d,ell(mx(p),(.056,1.262,.070),(.054+o,.056+o,.050+o)))
        m=mx(p); return U(.07,d,cap(m,(.03,1.446,-.014),(.170+g.ax,1.388,-.010),.040+o-.006*f,g.ar*1.02+o))
    def arm(g,p,o,a=0,b=.51,taper=.80):                       # a: where it starts, b: where it ends, metres from the shoulder
        m=mx(p); s0=SH+V(g.ax,0,-.006); e=.28; r=g.ar
        d=U(.03,cap(m,s0+AX*a,s0+AX*min(e,b),r*1.06+o,r*(.96 if b>=e else 1.02)+o)); 
        if b>e: d=U(.03,d,cap(m,s0+AX*e,s0+AX*b,r*.96+o,r*taper+o))
        return d
    def along(g,p): return (mx(p)-SH-V(g.ax,0,-.006))@AX
    def fold(g,p,y0,amp,f): return 0 if g.low else amp*np.exp(-((p[...,1]-y0)/.05)**2)*np.sin((p[...,1]-y0)*f+p[...,0]*22+p[...,2]*14)
    def afold(g,p,s0,amp,f,w=.05): s=g.along(p); return 0 if g.low else amp*np.exp(-((s-s0)/w)**2)*np.sin((s-s0)*f+p[...,2]*30)
    def leg(g,p,o,lo=.075,k1=1.14,k2=.98,k3=.80):
        r=g.lr; m=mx(p); d=ell(p,(0,.925,-.004),((g.wa*1.08 if not g.fem else .138)+o,.10+o,(g.wa*.84 if not g.fem else .107)+o)); L=U(.05,cap(m,(.086,.885,-.004),(.088,.48,.008),r*k1+o,r*k2*.90+o),cap(m,(.088,.48,.008),(.088,min(lo,.2),-.006),r*k2*.90+o,r*k3*.86+o)) ; return I(.006,U(.03,d,L),lo-p[...,1])
    def hands(g,p):
        k=1.08-.16*g.fem; ax=AX; f=V(0,0,1); c0=SH+V(g.ax,0,-.006)+AX*.515; m=mx(p); inn=IN*V(1,1,1); c=c0+ax*.032*k
        d=U(.02,cap(m,c0-ax*.05,c0+ax*.012,.0255*k,.027*k),cap(m,c-f*.018*k,c+f*.018*k+ax*.004,.024*k),cap(m,c+ax*.02*k-f*.02*k,c+ax*.02*k+f*.020*k,.018*k))
        for u,l in ((-.027,.050),(-.009,.060),(.009,.064),(.027,.058)):
            a=c+ax*.030*k+f*u*k; b=a+(ax*.93+inn*.25)*l*.55*k; n=b+(ax*.80+inn*.60)*l*.50*k; d=U(.008,d,cap(m,a,b,.0112*k,.0105*k),cap(m,b,n,.0105*k,.0088*k))
        a=c-ax*.012*k+f*.022*k; b=a+(f*.8+ax*.6+inn*.3)*.034*k; n=b+(ax*.95+f*.2+inn*.3)*.030*k; return U(.010,d,cap(m,a,b,.0145*k,.0125*k),cap(m,b,n,.0125*k,.0100*k))
    # ---- shoes, right under the ankle
    def foot(g,p): m=mx(p); return (m-V(.090,0,-.004))/(1.06 if not g.fem else .90)
    def sole(g,q,h=.021,w=0): z=q[...,2]-.045; wd=.043+w+.006*np.sin((z+.05)*17); a=(np.abs(q[...,0]/wd)**2.6+np.abs(z/(.136+w))**2.6)**(1/2.6)-1; return I(.008,a*.043,np.abs(q[...,1]-h)-h)
    def upper(g,q,dress=0,high=0,lift=0):
        q=q-V(0,lift,0); u=U(.045,ell(q,(0,.040,.115),(.040,.036 if not dress else .031,.062)),ell(q,(0,.050,-.030),(.038,.050,.055)),cap(q,(0,.075,-.02),(0,.045,.10),.034,.030)); u=U(.02,u,cap(q,(0,.07,-.022),(0,.150 if high else .100,-.024),.040,.042)); return I(.006,u,.014-q[...,1])

def trunkw(p,W):
    y=p[:,1]; lo=ss(.96,1.07,y); hi=ss(1.10,1.24,y); W[:,0]+=1-lo; W[:,1]+=lo*(1-hi); W[:,2]+=lo*hi
def weights(kind,p):
    n=len(p); W=np.zeros((n,14),F); y=p[:,1]; L=p[:,0]>=0
    if kind=='head': W[:,3]=1
    elif kind=='neck': k=ss(1.49,1.565,y); W[:,3]=k; W[:,2]=1-k
    elif kind=='hair': k=ss(1.45,1.60,y); W[:,3]=k; W[:,2]=1-k
    elif kind=='trunk': trunkw(p,W)
    elif kind=='top':
        trunkw(p,W); A,s=armw(p); W*=1-A[:,None]; e=ss(.235,.325,s)
        for side,a,b in((L,4,5),(~L,6,7)): W[side,a]+=(A*(1-e))[side]; W[side,b]+=(A*e)[side]
    elif kind=='hand':
        for side,b in((L,5),(~L,7)): W[side,b]=1
    elif kind=='legs':
        a=ss(.945,.835,y)*(ss(.0,.03,np.abs(p[:,0]))*.5+.5); e=ss(.545,.42,y); t=.7*ss(.10,.055,y); W[:,0]=1-a
        for side,h,k,f in((L,8,9,10),(~L,11,12,13)): W[side,h]=(a*(1-e))[side]; W[side,k]=(a*e*(1-t))[side]; W[side,f]=(a*e*t)[side]
    elif kind=='skirt':
        a=.62*ss(1.0,.62,y)*ss(-.03,.09,np.abs(p[:,0])); W[:,0]=1-a; W[L,8]=a[L]; W[~L,11]=a[~L]
    elif kind=='foot':
        for side,b in((L,10),(~L,13)): W[side,b]=1
    return W

def grid(f,bx,v):
    lo,hi=[np.asarray(b,F) for b in bx]; n=np.ceil((hi-lo)/v).astype(int)+1; ax=[lo[i]+np.arange(n[i])*v for i in range(3)]; out=np.empty(n,F)
    for i in range(0,n[0],24): P=np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1).astype(F); out[i:i+24]=f(P)
    return out,lo
def bake(job):
    who,low,name=job; g=make(*who,low) ; part=[p for p in g.P if p[0]==name]; out=[]
    base=lambda p:np.minimum(np.minimum(g.torso(p,.012),g.leg(p,.006)),g.skin(p))
    for n,f,slot,bx,v,tri,kind,mul,ink in part:
        if isinstance(f,list):
            V_,N_,C_,F_,S_=[],[],[],[],[]; k=0
            for e in f: a,b,c,t=eyeball(*e,g.low); V_.append(a);N_.append(b);C_.append(c[:,1:]);S_.append(c[:,0]);F_.append(t+k);k+=len(a)
            v_,no,co,ff,sl=map(np.concatenate,(V_,N_,C_,F_,S_))
        else:
            d,lo=grid(f,bx,v); 
            for ax in range(3): d=np.swapaxes(d,0,ax); d[0]=d[-1]=1; d=np.swapaxes(d,0,ax)
            half=low==2
            if d.min()>=0: print('VIDE',job); continue
            v_,ff,_,_=marching_cubes(d,0,spacing=(v,)*3); v_=(v_+lo).astype(F); ff=ff[:,::-1].astype(np.uint32)
            if len(ff)>tri:
                full=(d<0).sum()*v**3; best=9e9                 # keep the version that has few triangles and still fills the same room
                for ag in(1,2,3,4,5,7):
                    a_,b_=fs.simplify(v_,ff,target_reduction=1-tri/len(ff),agg=ag); q=a_.astype(np.float64); vol=abs(np.einsum('ij,ij->i',q[b_[:,0]],np.cross(q[b_[:,1]],q[b_[:,2]])).sum()/6)/full; cost=4*abs(1-vol)+max(0,len(b_)/tri-1.1)
                    if cost<best: best=cost; keep=(a_,b_)
                a_,b_=keep
                v_,ff=a_.astype(F),b_
            a,b,c=v_[ff[:,0]],v_[ff[:,1]],v_[ff[:,2]]
            if np.einsum('ij,ij->i',a,np.cross(b,c)).sum()<0: ff=ff[:,::-1]
            nn=normals(v_,ff); e=.0012 if kind in('head','hand','foot') else .003; G=np.stack([f(v_+V(*(e*(np.arange(3)==i))))-f(v_-V(*(e*(np.arange(3)==i)))) for i in range(3)],-1); G/=ln(G)[:,None]; no=np.where(((G*nn).sum(-1)>.3)[:,None],G,nn).astype(F)
            if n=='tete' or n=='foule' and slot==0 and kind=='neck':       # light falls on a face as on a simple ball: clean shadows
                c=g.hc+V(0,.02*g.hh,-.06); e=(v_-c)*V(1/.80,1/1.25,1/1.05)**2; e/=ln(e)[:,None]; k=(.72*ss(1.545,1.60,v_[:,1]))[:,None]; line=no; no=no*(1-k)+e*k; no/=ln(no)[:,None]
            ao=np.ones(len(v_),F)
            for h,w in((.012,.35),(.035,.35),(.08,.30)): q=v_+no*h; ao-=w*np.clip(1-np.minimum(f(q),base(q))/h,0,1)
            if n.split('.')[0] in('cils','sourcil','bouche','deco','lunettes','soleil','chaine','lacet') : ao[:]=1
            co=(mul(v_) if callable(mul) else np.tile(V(*(mul if mul is not None else (1,1,1))),(len(v_),1)))*(.55+.45*np.clip(ao,0,1))[:,None]; sl=np.full(len(v_),slot)
        W=weights(kind,v_)
        if kind in('top','hand'):                            # fold the arms down along the body
            A=W[:,4:8].sum(1)[:,None]; s=np.where(v_[:,0]>=0,1,-1)[:,None]
            def turn(q): x,y=q[:,0]*s[:,0],q[:,1]; c,z=np.cos(-ANG),np.sin(-ANG); return np.stack([(x*c-y*z)*s[:,0],x*z+y*c,q[:,2]],-1)
            piv=np.concatenate([s*SH[0],np.full_like(s,SH[1],dtype=F),s*0.],1); v_=v_*(1-A)+(turn(v_-piv)+piv)*A; no=no*(1-A)+turn(no)*A; no/=ln(no)[:,None]
        top=np.argsort(-W,1)[:,:3]; w=np.take_along_axis(W,top,1); w/=w.sum(1,keepdims=True)+1e-9
        out.append((v_.astype(F),no,co,ff,sl,top,w,ink))
    return job,out
def eyeball(c,r,cols,R,low=0):                               # slot in the first column: white, iris, ink
    rad=[0,R*.48,R*.50,R*.88,R*.91,R,R*1.04]; th=[np.arcsin(a) for a in rad]+list(np.linspace(np.arcsin(R*1.04),1.75,4)[1:]); ink=(FX,.035,.03,.035); ir=(IR,1.15,1.15,1.15); wh=(FX,.95,.94,.92)
    cc=[ink,ink,ir,ir,ink,ink,wh]+[wh]*3; n=20; v=[];k=[];f=[]
    for i,(t,q) in enumerate(zip(th,cc)):
        for j in range(n): a=2*np.pi*j/n; v.append([np.sin(t)*np.cos(a),np.sin(t)*np.sin(a),np.cos(t)]); k.append(q)
        if i:
            for j in range(n): a,b=(i-1)*n+j,(i-1)*n+(j+1)%n; f+=[[a,a+n,b],[b,a+n,b+n]]
    v=np.array(v,F); return v*r+np.asarray(c,F),v,np.array(k,F),np.array(f,np.uint32)

def cut(g,name,f,r,s1,s2,bx,v,tri,w,m1=None,m2=None,share=.5):   # two colours: the shape is really cut, so the edge is clean
    g.add(name,lambda p:I(.002,f(p),r(p)),s1,bx,v,int(tri*(1-share)),w,m1); g.add(name,lambda p:I(.002,f(p),-r(p)),s2,bx,v,int(tri*share),w,m2)

def make(fem=0,low=0):
    g=Body(fem,low); hh=g.hh; hu=g.hu; hb=(V(-.56*hh,1.40,-.62*hh),V(.56*hh,g.H+.09,.60*hh)); vh=hh/100; TB=(V(-.60,.80,-.21),V(.60,1.56,.22)); hv=.0062; y_=lambda p:p[...,1]; x_=lambda p:np.abs(p[...,0]); z_=lambda p:p[...,2]
    def rosy(p):
        q=hu(p); m=mx(q); f=(.55*(.26*np.exp(-(ln((m-V(.20*g.hw,-.11,.30))/.10)**2))+.22*np.exp(-(ln((q-V(0,-.12,.45))/.075)**2))+.2*np.exp(-(ln((m-V(.38*g.hw,-.04,-.03))/.10)**2))))[:,None]; return 1-f*V(.0,.55,.60)
    # ==== head
    g.add('tete',g.skin,SK,hb,vh,1700,'neck',rosy)
    g.add('oeil',[(g.hc+hh*V(k*g.ex,g.ey,g.ez),g.er*hh,None,.56+.08*fem) for k in(-1,1)],0,None,0,0,'head',ink=0)
    g.add('oeil',lambda p:np.minimum(*[ell(hu(p),(k*g.ex-g.er*.24,g.ey+g.er*.26,g.ez+g.er*.94),(g.er*.17,g.er*.17,g.er*.08)) for k in(-1,1)])*hh,FX,hb,hh/330,48,'head',(1.4,1.4,1.4),ink=0)
    g.add('cils',lambda p:g.lash(hu(p))*hh,FX,hb,hh/210,260,'head',(.05,.04,.045),ink=0); g.add('bouche',lambda p:g.lips(hu(p))*hh,LP,hb,hh/170,150,'head',ink=0); g.add('sourcil',lambda p:g.brow(hu(p))*hh,HR,hb,hh/150,180,'head',(.85,.85,.85),ink=0)
    HB=(hb[0]-V(.02,.13*fem,.05),hb[1]+V(.02,.02,.02)); shade=lambda p:(lambda q:np.tile((.80+.35*ss(.0,.55,q[:,1]))[:,None],(1,3)))(hu(p))
    for k in(('court','rase','sous','meche','boucle','long','degrade','chignon') if not fem else('long','chignon','carre','boucle')):
        g.add('c.'+k,(lambda k:lambda p:g.hair(hu(p),k)*hh)(k),SV if k=='rase' else HR,HB if k!='long' else (HB[0]-V(.03,.10,.03),HB[1]),vh*1.05,{'rase':700,'sous':380,'boucle':1500,'long':950}.get(k,820),'hair' if k in('long',) else 'head',shade)
    if not fem: g.add('c.degrade',lambda p:g.hair(hu(p),'cotes')*hh,SV,hb,vh,420,'head')
    if not fem: g.add('c.chignon',lambda p:tor(hu(p),(0,.335,-.325),.115,.026,-.80)*hh,FX,HB,vh*.8,160,'head',(.55,.12,.15),ink=0)
    if not fem:
        for k in('trois','courte','pleine','bouc','moustache','boucmou'): g.add('b.'+k,(lambda k:lambda p:g.beard(hu(p),k)*hh)(k),SV if k=='trois' else HR,(hb[0]-V(0,.03,0),hb[1]),vh*.95,(750 if k=='trois' else 480) if k!='moustache' else 200,'head',ink=k!='trois')
    if not fem: g.add('b.boucmou',lambda p:g.beard(hu(p),'trois')*hh,SV,(hb[0]-V(0,.03,0),hb[1]),vh*.95,750,'head',(1.22,1.22,1.22),ink=0)
    # ==== things worn on the head
    def capd(p):
        q=hu(p); d=I(.02,g.skull(q)-.062,.185-.28*np.clip(-q[...,2],0,.5)*.6-q[...,1]); a=ell(q,(0,.175,.42),(.30*g.hw,.040,.30),.10); v=I(.01,a-.004,np.abs(q[...,1]-.185+.55*q[...,0]**2+.16*np.clip(q[...,2]-.3,0,1))-.014); return U(.02,d,np.maximum(v,-(q[...,2]-.20)),ell(q,(0,.555,-.04),(.03,.016,.03)))*hh
    g.add('casquette',capd,CP,(hb[0],hb[1]+V(0,0,.12)),vh,620,'head')
    def rim(p,sun):
        q=hu(p); m=mx(q); x,y=m[...,0],q[...,1]; ex=g.ex+.004; Z=.415-.55*np.clip(x-.05,0,1)**1.6; r=(np.abs((x-ex)/.098)**3+np.abs((y-g.ey)/.075)**3)**(1/3)-1; s=np.abs(q[...,2]-Z)-(.010 if not sun else .008); ring=np.maximum(np.abs(r)*.08-.011,s); br=np.maximum(np.maximum(np.abs(y-g.ey-.025)-.010,x-.05),s); arm=cap(m,(ex+.095,g.ey+.02,.345),(.375*g.hw,g.ey+.02,-.05),.011); return (np.minimum(np.minimum(ring,br),arm),np.maximum(r*.08,s))
    g.add('lunettes',lambda p:rim(p,0)[0]*hh,FX,hb,hh/190,520,'head',(.05,.05,.055),ink=0); g.add('soleil',lambda p:np.minimum(*rim(p,1))*hh,FX,hb,hh/190,420,'head',(.045,.05,.06),ink=0)
    def bob(p): q=p-V(0,g.hc[1]+.165*hh,-.008); r=np.hypot(q[...,0],q[...,2]*.92); b=np.maximum(np.abs(q[...,1]+.25*np.clip(r-.12,0,1)**1.3)-.0055,r-.178); c=I(.02,I(.03,r-.098+.10*np.clip(q[...,1],0,1),q[...,1]-.092),-q[...,1]); return U(.01,b,c)*.9
    g.add('chapeau',bob,FX,(V(-.21,1.62,-.22),V(.21,1.86,.22)),.0055,460,'head',lambda p:np.where((np.abs(p[:,1]-g.hc[1]-.165*hh-.022)<.013)[:,None],V(.12,.07,.045),V(.46,.34,.20)))
    # ==== chest
    NK=lambda p,r=1.02:I(.004,cap(p,(0,1.42,-.008),(0,1.62,.006),g.nk*r+.003,g.nk*r+.014),1.486-.20*p[...,2]-p[...,1])
    hem=.885
    def ribbed(p,o,sh,hm=hem,a=.0055,rib=1,end=.50,short=0,tp=.86):
        d=g.torso(p,o)+g.fold(p,1.03,a,70); 
        if rib: d=U(.02,d,tor(p,(0,hm+.030,-.002),(g.wa*1.06 if not fem else .128),.022,0,.80))
        else: d=U(.05,d,ell(p,(0,hm+.05,-.002),((g.wa*1.10 if not fem else .132)+o,.10,(g.wa*.86 if not fem else .102)+o)))
        d=I(.010,d,hm-p[...,1]); s=g.arm(p,sh,0,short or end,tp)+(0 if short else g.afold(p,.28,a,95)+g.afold(p,end-.05,a*1.2,120,.03))
        if short: s=s-.006*ss(.05,short,g.along(p)); s=I(.006,s,g.along(p)-short)
        else:
            s=I(.008,s,g.along(p)-end)
            if rib: s=U(.014,s,I(.006,g.arm(p,-.001,end-.05,end+.012,.80),g.along(p)-end-.010))
        return S(.01,U(.04,d,s),NK(p))
    ribm=lambda k=.55,hm=hem,end=.50:lambda p:np.where((np.maximum(hm+.052-p[:,1],np.where(np.abs(p[:,0])>.3,g.along(p)-end+.038,-1))>0)[:,None],k,1.)*V(1,1,1)
    inner=lambda o=.005,yc=1.464:lambda p:I(.008,U(.02,g.torso(p,o),tor(p,(0,yc,-.004),g.nk*1.12,.010,-.25,1.08)),np.maximum(np.maximum(.90-p[...,1],-p[...,2]-.02),x_(p)-.125))
    if not low and not fem:
        H=2200
        def jacket(p): d=ribbed(p,.020,.013); d=U(.012,d,tor(p,(0,1.482,-.012),g.nk*1.32,.020,-.32,1.1)); return S(.012,d,np.maximum(np.maximum(x_(p)-.024-.052*ss(1.02,1.45,y_(p)),-(z_(p)-.02)),-1))
        g.add('h.0',jacket,T1,TB,hv,H,'top',ribm()); g.add('h.0',inner(),FX,TB,hv,360,'trunk',(.86,.85,.82))
        def tee(p): d=ribbed(p,.013,.014,.875,rib=0,short=.165); return U(.008,d,tor(p,(0,1.474,-.006),g.nk*1.24,.0105,-.24,1.08))
        g.add('h.1',tee,T1,TB,hv,1500,'top')
        def hood(p): d=ribbed(p,.022,.014,a=.0065); d=U(.03,d,tor(p,(0,1.486,-.022),g.nk*1.55,.027,-.40,1.12),ell(p,(0,1.425,-.118),(.100,.092,.046))); return S(.01,U(.008,d,box(p,(0,1.015,g.wa*.82+.036),(.095,.058,.026),.02,-.08)),NK(p,.98))
        def cords(p): return I(.004,I(.004,g.torso(p,.030),np.abs(x_(p)-.030-.010*np.sin((y_(p)-1.4)*14))-.0062),np.maximum(-z_(p),np.maximum(y_(p)-1.445,1.300-y_(p))))
        g.add('h.2',hood,T1,TB,hv,H,'top',ribm(.78)); g.add('h.2',cords,FX,TB,hv*.6,220,'trunk',(.88,.86,.82),ink=0)
        yoke=lambda y0:lambda p:y0-y_(p)-.0*x_(p)
        half=lambda p:np.where((g.along(p)>.05)&(x_(p)>.19),g.along(p)-.12,1.275-y_(p))
        cut(g,'h.9',hood,lambda p:-half(p),T1,T2,TB,hv,H,'top',ribm(.78),None,.45); g.add('h.9',cords,FX,TB,hv*.6,220,'trunk',(.88,.86,.82),ink=0)
        def collar(p,o=.018): 
            d=tor(p,(0,1.487,-.004),g.nk*1.14,.015,-.25,1.08); t=I(.006,I(.006,g.torso(p,o+.014),seg(x_(p),y_(p),(.020,1.466),(.040,1.418),.017,.004)-.003),-z_(p)); return U(.010,d,t)
        def shirt(p): d=ribbed(p,.013,.007,.872,a=.0045,rib=0,end=.505,tp=.84); d=U(.006,d,I(.004,g.torso(p,.0175),np.maximum(np.maximum(x_(p)-.0125,-z_(p)),.88-y_(p)))); d=U(.006,d,I(.006,g.arm(p,.007,.45,.512,.86),.468-g.along(p))); return U(.008,d,collar(p))
        g.add('h.3',shirt,T1,TB,hv,H,'top')
        g.add('h.3',lambda p:np.min([sph(p*V(1,1,.6),(0,y,(zf)*.6),.0058) for y,zf in BUT],0),FX,TB,.0036,170,'trunk',(.85,.83,.78),ink=0)
        def suit(p): d=ribbed(p,.017,.009,.835,a=.004,rib=0,end=.495,tp=.92); return S(.010,d,np.maximum(np.maximum(x_(p)-.084*ss(1.08,1.44,y_(p))+.001-.05*ss(.89,.83,y_(p)),-(z_(p)-.02)),-1))
        def lap(p): d=g.torso(p,.024); y=y_(p); a=.084*ss(1.08,1.44,y); wd=.048*ss(1.08,1.33,y)*(1-.45*ss(1.355,1.370,y)); return I(.004,I(.004,d,np.maximum(a-.001-x_(p),x_(p)-a-wd)),np.maximum(-(z_(p)-.015),np.maximum(1.08-y,y-1.445)))
        def tie(p): y=y_(p); W=.012+.016*ss(1.44,1.10,y); return U(.012,I(.006,I(.006,g.torso(p,.013),x_(p)-W),np.maximum(-z_(p),np.maximum(y-1.445,1.06-y))),ell(p,(0,1.447,g.nk*1.12+.026),(.020,.018,.014)))
        g.add('h.4',suit,T1,(TB[0]-V(0,.03,0),TB[1]),hv,H,'top'); g.add('h.4',lambda p:U(.008,inner(.006,1.485)(p),I(.004,collar(p,.004),-z_(p)-.03)),FX,TB,hv,420,'trunk',(.93,.92,.90)); g.add('h.4',tie,TI,TB,hv*.75,200,'trunk',ink=0); g.add('h.4',lap,T1,TB,hv*.75,360,'trunk',(1.5,1.5,1.5),ink=0)
        g.add('h.4',lambda p:I(.003,g.arm(p,.004,.44,.512,.86),.49-g.along(p)),FX,TB,hv*.8,140,'top',(.93,.92,.90),ink=0); g.add('h.4',lambda p:I(.004,I(.004,g.torso(p,.025),np.maximum(np.abs(p[...,0]-.092)-.022,np.abs(y_(p)-1.285-.12*(p[...,0]-.092))-.008)),-z_(p)),FX,TB,hv*.7,60,'trunk',(.93,.92,.90),ink=0)
        def track(p): d=ribbed(p,.017,.011); d=U(.010,d,tor(p,(0,1.486,-.008),g.nk*1.24,.019,-.15,1.06)); return S(.004,d,np.maximum(np.maximum(x_(p)-.0035,np.abs(d+.0)-.004),-z_(p)))
        band=lambda p:np.where(g.along(p)*(x_(p)>.19)>.06,np.maximum(np.abs(z_(p)+.006)-.011,g.along(p)-.45),np.abs(y_(p)-1.325)-.026)
        cut(g,'h.5',track,lambda p:-band(p),T1,T2,TB,hv,H,'top',ribm(.62),None,.35); g.add('h.5',lambda p:I(.003,g.torso(p,.0185),np.maximum(np.maximum(x_(p)-.005,-z_(p)),np.maximum(.89-y_(p),y_(p)-1.47))),FX,TB,.0042,120,'trunk',(.66,.68,.70),ink=0)
        def puff(p): s=np.where((x_(p)>.19)&(g.along(p)>.03),g.along(p),1.46-y_(p)); d=ribbed(p,.036,.026,.89,a=0,rib=0,end=.495,tp=1.0)-.012*np.abs(np.sin(s*46))**.7+.006; return U(.012,d,tor(p,(0,1.490,-.010),g.nk*1.42,.026,-.12,1.06))
        TP=(TB[0]-V(.04,0,.03),TB[1]+V(.04,.02,.03)); g.add('h.6',lambda p:S(.004,puff(p),NK(p,.95)),T1,TP,hv,2700,'top'); g.add('h.6',lambda p:I(.003,g.torso(p,.0445),np.maximum(np.maximum(x_(p)-.006,-z_(p)),np.maximum(.90-y_(p),y_(p)-1.46))),FX,TP,.0045,120,'trunk',(.60,.62,.64),ink=0)
        arms=lambda p:np.where(x_(p)>.12,g.along(p)-.005,-1.)
        def varsity(p): d=ribbed(p,.021,.013); return U(.012,d,tor(p,(0,1.478,-.010),g.nk*1.28,.017,-.28,1.08))
        cut(g,'h.7',varsity,arms,T1,T2,TB,hv,H+200,'top',lambda p:ribm(1.0)(p),ribm(.9),.5); g.add('h.7',lambda p:np.min([sph(p*V(1,1,.6),(0,y,(zf+.008)*.6),.0075) for y,zf in BUT],0),FX,TB,.004,190,'trunk',(.88,.87,.84),ink=0)
        g.add('h.7',lambda p:I(.003,g.torso(p,.0245),np.maximum(np.maximum(np.abs(np.hypot(p[...,0]-.075,y_(p)-1.325)-.019)-.007,-(p[...,0]-.070)),-z_(p))),T2,TB,.0042,170,'trunk',ink=0)
        def jersey(p): d=ribbed(p,.015,.012,.860,rib=0,short=.10); v=np.maximum(x_(p)-.052*ss(1.375,1.46,y_(p)),-(z_(p)-.01)); return S(.010,d,np.maximum(v,1.375-y_(p)))
        side=lambda p:np.where((x_(p)>.19)&(g.along(p)>0),.085-g.along(p),np.maximum(np.abs(z_(p)+.004)-.020,y_(p)-1.30))
        cut(g,'h.8',jersey,lambda p:-side(p),T1,T2,TB,hv,1600,'top',None,None,.35)
        g.add('h.8',lambda p:I(.003,g.torso(p,.0185),np.maximum(seg(x_(p),y_(p),(.027,1.285),(.027,1.205),.0095,.0095),-z_(p))),T2,TB,.0042,260,'trunk',ink=0); g.add('h.8',lambda p:I(.006,g.torso(p,0),np.maximum(1.30-y_(p),-z_(p)-.02)),SK,TB,hv,260,'trunk')
        def chain(p): x=x_(p); y=y_(p); c=1.448-.115*(1-np.clip(1-(x/.075)**2,0,1)**.5)*0-.105*np.clip(1-(x/.080)**2,0,1)**.55; l=I(.004,I(.004,np.abs(g.torso(p,.030))-.006,np.abs(y-c)*.75-.0055-.0012*np.sin(x*500)),np.maximum(-z_(p),x-.079)); return np.minimum(l,I(.003,np.abs(g.torso(p,.030))-.007,np.maximum(np.hypot(p[...,0],y-1.325)-.018,-z_(p))))
        g.add('chaine',chain,FX,TB,.0040,520,'trunk',(1.05,.72,.16),ink=0)
        # ==== legs
        LB=(V(-.24,.03,-.20),V(.24,1.045,.22))
        def jean(p): return g.leg(p,.004,.062,1.18,1.02,.92)+g.fold(p,.48,.004,75)+g.fold(p,.125,.008,105)
        fade=lambda p:1+(.45*np.exp(-((p[:,1]-.68)/.12)**2)*ss(0,.06,p[:,2]))[:,None]*V(1,1,1)
        g.add('p.0',jean,B1,LB,hv,1300,'legs',fade)
        def jog(p): d=g.leg(p,.011,.095,1.16,1.02,.86)+g.fold(p,.48,.005,70)+g.fold(p,.17,.006,90); return U(.012,d,I(.006,np.maximum(cap(mx(p),(.088,.14,-.004),(.088,.07,-.004),g.lr*.66),y_(p)-.135),.075-y_(p)))
        g.add('p.1',jog,B1,LB,hv,1300,'legs',lambda p:np.where((p[:,1]<.13)[:,None],.72,1.)*V(1,1,1))
        def short(p): m=mx(p); d=U(.03,ell(p,(0,.925,-.004),(g.wa*1.08+.006,.10,g.wa*.84+.006)),cap(m,(.088,.885,-.002),(.096,.54,.004),g.lr*1.20+.006,g.lr*1.14+.010)); return I(.006,d+g.fold(p,.70,.004,60),.535-y_(p))
        g.add('p.2',short,B1,LB,hv,900,'legs'); g.add('p.3',lambda p:g.leg(p,.005,.058,1.12,.98,.86)+g.fold(p,.115,.005,95),B1,LB,hv,1150,'legs')
        cut(g,'p.4',jog,lambda p:-np.maximum(np.maximum(np.abs(z_(p)+.002)-.012,-(x_(p)-.105)),.14-y_(p)),B1,B2,LB,hv,2100,'legs',lambda p:np.where((p[:,1]<.13)[:,None],.72,1.)*V(1,1,1),None,.28)
        cargo=lambda p:g.leg(p,.014,.075,1.18,1.06,.90)+g.fold(p,.48,.006,70)+g.fold(p,.14,.008,95)
        g.add('p.5',lambda p:U(.006,cargo(p),box(mx(p),(.088+g.lr*1.09+.016,.655,.002),(.017,.075,.054),.010),box(mx(p),(.088+g.lr*.86+.018,.345,.0),(.013,.050,.040),.009)),B1,LB,hv,1500,'legs'); g.add('p.5',lambda p:np.minimum(box(mx(p),(.088+g.lr*1.09+.019,.722,.002),(.018,.017,.057),.007),box(mx(p),(.088+g.lr*.86+.020,.388,.0),(.014,.013,.043),.006)),B2,LB,.005,220,'legs')
        g.add('ceinture',lambda p:I(.004,np.abs(g.leg(p,.007))-.006,np.abs(y_(p)-.962)-.014),FX,LB,.0055,240,'legs',(.13,.09,.06),ink=0)
        # ==== shoes
        FB=(V(-.17,-.01,-.13),V(.17,.20,.23)); ft=1.06; fo=g.foot
        lace=lambda lift,n=3:lambda p:np.min([cap(fo(p),(-.020,y-.004+lift,z),(.020,y-.004+lift,z),.0048) for z,y in((.040,.0955),(.062,.087),(.084,.0775))[:n]],0)*ft
        white=(.93,.92,.90)
        g.add('s.0',lambda p:g.sole(fo(p))*ft,FX,FB,.0045,300,'foot',white); g.add('s.0',lambda p:g.upper(fo(p))*ft,S1,FB,.0045,560,'foot'); g.add('s.0',lace(0),S1,FB,.0036,160,'foot',(.72,.72,.72),ink=0)
        g.add('s.1',lambda p:g.sole(fo(p),.017)*ft,FX,FB,.0045,300,'foot',white); g.add('s.1',lambda p:g.upper(fo(p),0,1)*ft,S1,FB,.0045,640,'foot'); g.add('s.1',lace(0),FX,FB,.0036,160,'foot',white,ink=0)
        g.add('s.2',lambda p:g.sole(fo(p),.012)*ft,FX,FB,.0045,260,'foot',(.09,.07,.06)); g.add('s.2',lambda p:g.upper(fo(p),1)*ft,S1,FB,.0045,560,'foot')
        wave=lambda p:(lambda q:np.maximum(np.abs(q[...,1]-.052-.35*np.clip(q[...,2]-.02,-.1,.1))-.011,np.abs(q[...,2]-.01)-.062)*ft)(fo(p))
        g.add('s.3',lambda p:g.sole(fo(p),.027,.004)*ft,FX,FB,.0045,320,'foot',white); cut(g,'s.3',lambda p:g.upper(fo(p),0,0,.012)*ft,lambda p:-wave(p),S1,S2,FB,.0042,760,'foot',None,None,.35); g.add('s.3',lace(.012),S2,FB,.0036,160,'foot',ink=0)
        pan=lambda p:(lambda q:np.minimum(np.minimum(.103-q[...,2]+.25*(q[...,1]-.04),np.abs(q[...,2]+.055)*0+(q[...,2]+.042)),np.minimum(np.abs(q[...,1]-.135)*-1+.020,9))*ft)(fo(p))
        g.add('s.4',lambda p:g.sole(fo(p),.019,.002)*ft,FX,FB,.0045,300,'foot',white); cut(g,'s.4',lambda p:g.upper(fo(p),0,1)*ft,lambda p:-pan(p) if False else pan(p)*-1,S2,S1,FB,.0042,860,'foot',None,None,.5); g.add('s.4',lace(0),FX,FB,.0036,160,'foot',white,ink=0)
        g.add('jambes',lambda p:U(.03,cap(mx(p),(.088,.62,.004),(.088,.46,.006),g.lr*.84,g.lr*.70),cap(mx(p),(.088,.46,.006),(.088,.30,-.012),g.lr*.68,g.lr*.72),cap(mx(p),(.088,.30,-.012),(.088,.07,-.012),g.lr*.70,g.lr*.46)),SK,LB,hv,620,'legs')
    if not low:
        AB=(V(-.64,.84,-.12),V(.64,1.48,.13)); g.add('mains',g.hands,SK,AB,.0040,1300 if not fem else 1100,'hand'); g.add('bras',lambda p:I(.006,U(.02,g.arm(p,-.004,.02,.27,.8),g.arm(p,-.005,.25,.50,.66)),g.along(p)-.50),SK,AB,hv,560,'top')
        def bag(p): return U(.02,box(p,(0,1.205,-.175 if not fem else -.158),(.125,.175,.055),.05),box(p,(0,1.115,-.225 if not fem else -.208),(.090,.065,.028),.024))
        strap=lambda p:I(.004,np.abs(g.torso(p,.030))-.006,np.maximum(np.abs(x_(p)-.098)-.014,np.maximum(1.06-y_(p),-.0-1)))
        BG=(V(-.17,.98,-.28),V(.17,1.48,.18)); g.add('sac',lambda p:np.minimum(bag(p),strap(p)),FX,BG,.0065,620,'trunk',(.14,.16,.20))
    if fem and not low:
        H=1900
        g.add('h.pull',lambda p:U(.010,ribbed(p,.012,.009,.895,a=.0045,rib=0,end=.505,tp=.84),tor(p,(0,1.474,-.006),g.nk*1.28,.0105,-.24,1.08)),T1,TB,hv,H,'top')
        g.add('h.tee',lambda p:U(.008,ribbed(p,.008,.010,.895,a=.0035,rib=0,short=.115),tor(p,(0,1.468,-.002),g.nk*1.36,.0095,-.28,1.10)),T1,TB,hv,1300,'top')
        LB=(V(-.25,.03,-.21),V(.25,1.045,.21)); g.add('p.pant',lambda p:g.leg(p,.003,.075,1.12,.92,.78)+g.fold(p,.48,.003,75)+g.fold(p,.12,.004,105),B1,LB,hv,1200,'legs')
        g.add('p.short',lambda p:I(.006,g.leg(p,.008,.05,1.16,1.10,1.0),.66-y_(p)),B1,LB,hv,620,'legs')
        def skirt(p): y=y_(p); k=ss(.98,.56,y); a=np.arctan2(p[...,2],p[...,0]); r=np.hypot(p[...,0]/1.22,p[...,2]); return I(.006,I(.006,(r-.085-.022*ss(1.02,.92,y)-.068*k-.007*k*np.sin(a*9))*.8,.555-y),y-1.02)
        g.add('p.jupe',skirt,B1,(V(-.29,.53,-.26),V(.29,1.05,.26)),.0066,900,'skirt'); g.add('jambes',lambda p:U(.03,cap(mx(p),(.086,.80,.0),(.088,.46,.006),g.lr*1.02,g.lr*.66),cap(mx(p),(.088,.46,.006),(.088,.30,-.012),g.lr*.64,g.lr*.68),cap(mx(p),(.088,.30,-.012),(.088,.06,-.012),g.lr*.66,g.lr*.40)),SK,LB,hv,720,'legs')
        FB=(V(-.17,-.01,-.13),V(.17,.16,.20)); g.add('s.f',lambda p:g.sole(g.foot(p))*.9,FX,FB,.0042,260,'foot',(.93,.92,.90)); g.add('s.f',lambda p:g.upper(g.foot(p))*.9,S1,FB,.0042,460,'foot')
    if low:                                                   # passers-by: the same people, drawn with few triangles. slot: what the crowd shader calls it (people.js)
        n=low==2; A=lambda name,f,mat,opt,bx,v,tri,w,mul=None:g.add('foule',f,mat+16*opt,bx,v,max(8,int(tri*(.24 if n else 1))),w,mul); M=dict(skin=0,hair=1,top=2,bottom=3,shoe=4,fixed=5,sleeve=6,shin=7)
        O=dict(none=0,long=1,bag=2,skirt=3,hat=4,bun=5,curls=6,beard=7); vv=1.6 if not n else 2.4; ink=(.04,.035,.04)
        A('t',g.skin,0,0,hb,vh*vv,330,'neck'); A('h',lambda p:g.hair(hu(p),'court' if not fem else 'chignon')*hh if not fem else np.maximum(g.hair(hu(p),'carre')*hh,-9) if False else I(.03,g.skull(hu(p))-.045,g.line(hu(p))-hu(p)[...,1])*hh,1,0,HB,vh*vv,190,'head',shade)
        if not n:
            A('e',lambda p:ell(mx(hu(p)),(g.ex,g.ey,.345),(g.er*.95,g.er*.72,.035))*hh,5,0,hb,hh/150,64,'head',(.95,.94,.92)); A('e',lambda p:ell(mx(hu(p)),(g.ex,g.ey,.365),(g.er*.44,g.er*.62,.030))*hh,5,0,hb,hh/170,56,'head',ink)
            A('b',lambda p:g.brow(hu(p))*hh,1,0,hb,hh/130,40,'head',(.8,.8,.8)); A('l',lambda p:g.lips(hu(p))*hh,0,0,hb,hh/200,90,'head',(.86,.52,.50))
        body=lambda p:S(.01,I(.008,U(.05,g.torso(p,.014),ell(p,(0,.94,-.002),((g.wa*1.10 if not fem else .132)+.014,.10,(g.wa*.86 if not fem else .102)+.014))),.885-y_(p)),NK(p))
        A('T',body,2,0,TB,hv*vv,340,'top'); A('s',lambda p:I(.006,g.arm(p,.007,0,.50,.86),g.along(p)-.505),6,0,TB,hv*vv,260,'top')
        A('H',g.hands,0,0,(V(-.64,.84,-.12),V(.64,1.10,.13)),.006 if not n else .010,200 if not n else 100,'hand')
        A('L',lambda p:I(.01,g.leg(p,.005,.07,1.14,.98,.86),y_(p)-1.0),7,0,(V(-.24,.03,-.20),V(.24,1.045,.22)),hv*vv,360,'legs'); A('S',lambda p:np.minimum(g.sole(g.foot(p)),g.upper(g.foot(p))),4,0,(V(-.17,-.01,-.13),V(.17,.16,.23)),.007 if not n else .010,170 if not n else 130,'foot',lambda p:np.where((p[:,1]<.036)[:,None],1.4,1.)*V(1,1,1))
        A('l',lambda p:g.hair(hu(p),'long')*hh,1,1,(HB[0]-V(.03,.23,.03),HB[1]),vh*vv,300,'hair',shade); A('c',lambda p:g.hair(hu(p),'boucle')*hh,1,6,HB,vh*vv,380,'head',shade); A('u',lambda p:ell(hu(p),(0,.40,-.40),(.18,.175,.17))*hh,1,5,HB,vh*vv,70,'head')
        if not fem: A('B',lambda p:g.beard(hu(p),'pleine')*hh,1,7,(hb[0]-V(0,.03,0),hb[1]),vh*vv*.8,120,'head')
        A('C',bob,5,4,(V(-.21,1.62,-.22),V(.21,1.86,.22)),.0062*vv*.8,150,'head',lambda p:np.where((np.abs(p[:,1]-g.hc[1]-.165*hh-.022)<.014)[:,None],V(.12,.07,.045),V(.46,.34,.20)))
        A('G',lambda p:U(.02,box(p,(0,1.205,-.175 if not fem else -.158),(.125,.175,.055),.05),box(p,(0,1.115,-.225 if not fem else -.208),(.090,.065,.028),.024)),5,2,(V(-.17,.98,-.28),V(.17,1.45,-.08)),.010,150,'trunk',(.14,.16,.20))
        def sk(p): y=y_(p); k=ss(.98,.56,y); r=np.hypot(p[...,0]/1.22,p[...,2]); return I(.006,I(.006,(r-.090-.022*ss(1.02,.92,y)-.070*k)*.8,.555-y),y-1.0)
        A('K',sk,3,3,(V(-.29,.53,-.26),V(.29,1.05,.26)),.010,300,"skirt")
    if low: g.P=[p for p in g.P if p[0]=='foule']
    return g
BUT=[]
def buttons():
    g=Body(); out=[]
    for y in(1.40,1.32,1.24,1.16,1.08,1.00,.93):
        z=np.linspace(.03,.20,400); d=g.torso(np.stack([z*0,z*0+y,z],-1).astype(F),.0185); out.append((y,float(z[np.argmin(np.abs(d))])))
    return out
BUT=buttons()
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    here=os.path.dirname(os.path.abspath(__file__)); jobs=[]
    for who,low in(((0,),0),((1,),0),((0,),1),((1,),1),((0,),2),((1,),2)):
        for n in dict.fromkeys(p[0] for p in make(*who,low).P): jobs.append((who,low,n))
    only=sys.argv[1:]; head={}; V0,F0=[],[]; nv=ni=0
    with ProcessPoolExecutor(2) as ex:
        for (who,low,name),L in ex.map(bake,jobs):
            key=('f:' if who[0] else 'h:')+(name if not low else f'foule{low}'); a=nv; b=ni; ink=[]
            for v,n,c,f,s,bo,w,k in L:
                m=len(v); r=np.zeros(m,dtype=[('p','<i2',3),('n','i1',3),('s','u1'),('b','u1',3),('c','u1',3),('w','u1',2)]); r['p']=np.round(v/2*32767); r['n']=np.round(np.clip(n,-1,1)*127); r['s']=s; r['b']=bo; r['c']=np.round(np.clip(c,0,1.5)*170); r['w']=np.round(w[:,:2]*255)
                V0.append(r.tobytes()); F0.append((f+nv-a).astype('<u2').tobytes()); nv+=m; ink.append([len(f)*3,int(k)]); ni+=len(f)*3
            head[key]=[a,nv-a,b,ni-b,ink]; print(key,nv-a,(ni-b)//3,flush=True)
    vb,ib=b''.join(V0),b''.join(F0); j=json.dumps({'n':nv,'i':ni,'p':head},separators=(',',':')).encode(); j+=b' '*(-len(j)%4); vb+=b'\0'*(-len(vb)%4)
    open(os.path.join(here,'../public/persos-bd.bin'),'wb').write(struct.pack('<I',len(j))+j+vb+ib); print(nv,ni//3,(len(j)+len(vb)+len(ib))//1024,'Ko')
