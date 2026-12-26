# William Street under The Star: the road goes on between Stephens Lane and Margaret Street, under the podium. The first map left it out, because it is tagged as a tunnel.
# usage: python pipeline/wharf.py -> public/wharf.json { drop: first points of the pavements to replace, add: records like those of city.json }
import json,math,cv2,numpy as np
c=json.load(open('public/city.json')); O=(-520.3,336.4); W=lambda s,r:(O[0]+.66117*s-.75023*r,O[1]+.75023*s+.66117*r); K=10; R=5.25; drop=[]; add=[]; r2=lambda v:round(float(v),2)
road=[W(-3,-R),W(143.2,-R),W(143.2,R),W(-3,R)]
for g in c:
    if g['t']!='g': continue
    q=[(g['p'][i],g['p'][i+1]) for i in range(0,len(g['p']),2)]; x0,x1=min(p[0] for p in q),max(p[0] for p in q); z0,z1=min(p[1] for p in q),max(p[1] for p in q)
    if x1<-530 or x0>-420 or z1<325 or z0>452: continue
    w,h=int((x1-x0)*K)+5,int((z1-z0)*K)+5; px=lambda P:np.array([[round((a-x0)*K*16)+32,round((b-z0)*K*16)+32] for a,b in P],np.int32); M=np.zeros((h,w),np.uint8); cv2.fillPoly(M,[px(q),*[px([(k[i],k[i+1]) for i in range(0,len(k),2)]) for k in g.get('h',[])]],255,cv2.LINE_8,4); n0=(M>0).sum()
    cv2.fillPoly(M,[px(road)],0,cv2.LINE_8,4)
    if n0-(M>0).sum()<300: continue
    drop.append(g['p'][:4]); C,H=cv2.findContours(cv2.copyMakeBorder(M,1,1,1,1,cv2.BORDER_CONSTANT),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    def out(k):
        o=[]
        for (a,b) in cv2.approxPolyDP(k,1.6,True)[:,0]:
            x,z=(a-3+.5)/K+x0,(b-3+.5)/K+z0; x=x0 if x<x0+.16 else x1 if x>x1-.16 else x; z=z0 if z<z0+.16 else z1 if z>z1-.16 else z; o+=[r2(x),r2(z)]
        return o
    for i,k in enumerate(C):
        if H[0][i][3]>=0 or cv2.contourArea(k)<60: continue
        ho=[]; j=H[0][i][2]
        while j>=0:
            if cv2.contourArea(C[j])>60: ho.append(out(C[j]))
            j=H[0][j][0]
        add.append({'t':'g','p':out(k),**({'h':ho} if ho else {})})
f=lambda *P:[r2(v) for p in P for v in p]
add.append({'t':'a','p':f(*road)})
for e in(-R,R): add.append({'t':'k','p':f(W(-1,e),W(138.5,e))})
mid=[W(s,0) for s in(35,71,105)]
add.append({'t':'r','c':'tertiary','a':3968,'b':1756,'w':10.5,'n':'William Street','p':f((-520.3,336.4),*mid,(-427.5,441.7))})
json.dump({'drop':drop,'add':add},open('public/wharf.json','w'),separators=(',',':')); print(len(drop),'pavements cut,',len(add),'records')
