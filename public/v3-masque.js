// Brisbane / V3.1. No GPU queries, no history, no change to scene visibility.
// World-space solid vertical rectangles, from actual triangles in the main pass.
// rows = [ax, az, bx, bz, bottom, top, frontNormalX, frontNormalZ, ...].
const WSTRIDE=8;
const EPS=.1;                  // half a pixel at 1280x720 with a 256x144 mask
const DEPTH_MARGIN=.003;
const finite=Number.isFinite;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const enabledFromURL=search=>new URLSearchParams(search).getAll('cache').join(',')==='1';

export function validCamera(cam) {
  if(!cam?.isPerspectiveCamera || cam.isArrayCamera || cam.view?.enabled || cam.filmOffset ||
     !finite(cam.near) || cam.near<=0 || !finite(cam.far) || cam.far<=cam.near) return false;
  const p=cam.projectionMatrix?.elements, v=cam.matrixWorldInverse?.elements, m=cam.matrixWorld?.elements;
  if(![p,v,m].every(a=>a?.length===16 && a.every(finite))) return false;
  const a=cam.near,b=cam.far;
  return p[0]>0 && p[5]>0 && p[11]===-1 && [1,2,3,4,6,7,8,9,12,13,15].every(k=>p[k]===0)
    && Math.abs(p[10]+(b+a)/(b-a))<1e-8 && Math.abs(p[14]+2*a*b/(b-a))<1e-8
    // Matrix4.invert can return 1 + one ULP for an affine car camera.
    // No perspective terms allowed. The original matrix must be exactly affine.
    && m[3]===0 && m[7]===0 && m[11]===0 && m[15]===1
    && v[3]===0 && v[7]===0 && v[11]===0 && Math.abs(v[15]-1)<=2*Number.EPSILON;
}

export class Occlusion {
  constructor({width=256,height=144,radius=700,maxWalls=512}={}) {
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<4||height<4||width>256||height>144||
       !finite(radius)||radius<=0||!Number.isInteger(maxWalls)||maxWalls<1||maxWalls>512)
      throw Error('Invalid occlusion options');
    this.width=width;this.height=height;this.radius=radius;this.maxWalls=maxWalls;
    this.depth=new Float64Array(width*height);
    this.quad=new Float64Array(12);
    this.projected=Array.from({length:maxWalls},()=>new Float64Array(21));
    this.bytes=this.depth.byteLength+this.quad.byteLength+maxWalls*21*8;
    this.used=new Set(); this.stats={walls:0}; this.cam=null;
  }

  begin(cam,sources,{enabled=false}={}) {
    this.used.clear();this.stats.walls=0;this.cam=null;
    if(!enabled || !validCamera(cam)) return;
    this.cam=cam;
    const s=this.stats,p=cam.projectionMatrix.elements,v=cam.matrixWorldInverse.elements,m=cam.matrixWorld.elements;
    const hw=this.width/2,hh=this.height/2,px=p[0],py=p[5],ox=p[8],oy=p[9],near=cam.near+.04,
          X=m[12],Y=m[13],Z=m[14],rad2=this.radius**2,Q=this.quad,
          P=this.projected,d=this.depth;
    d.fill(0);
    // Project every qualifying real wall. Keep maxWalls largest (bounded work).
    let n=0,smallest=0,minScore=Infinity;
    for (const source of sources) {
      // Only faces in the actual opaque draw list for THIS frame.
      const ws = source.rows;
      for(let i=0;i<ws.length;i+=WSTRIDE) {
        const a=ws[i],b=ws[i+1],c=ws[i+2],e=ws[i+3],lo=ws[i+4],hi=ws[i+5];
        if((X-a)*ws[i+6]+(Z-b)*ws[i+7]<.08)continue; // actual front face
        // Nearest point on wall segment must be within radius (never extends its geometry).
        const dx=c-a,dz=e-b,t=clamp(((X-a)*dx+(Z-b)*dz)/(dx*dx+dz*dz),0,1);
        if((X-a-t*dx)**2+(Z-b-t*dz)**2>rad2)continue;
        let minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity,good=true;
        for(let j=0;j<4;j++) {
          const x=(j===0||j===3)?a:c,z=(j===0||j===3)?b:e,y=j<2?lo:hi;
          const w=-(v[2]*x+v[6]*y+v[10]*z+v[14]); // no stale depth, no GPU readback
          if(w<=near||w>=cam.far-.1){good=false;break;} // no near/far crossing proxy
          const u=(px*(v[0]*x+v[4]*y+v[8]*z+v[12])/w-ox+1)*hw;
          const k=(py*(v[1]*x+v[5]*y+v[9]*z+v[13])/w-oy+1)*hh;
          Q[j*3]=u;Q[j*3+1]=k;Q[j*3+2]=1/w;
          minx=Math.min(minx,u);maxx=Math.max(maxx,u);miny=Math.min(miny,k);maxy=Math.max(maxy,k);
        }
        if(!good||minx>=this.width||maxx<=0||miny>=this.height||maxy<=0)continue;
        // Affine inverse linear depth across a projected plane.
        const ax=Q[3]-Q[0],ay=Q[4]-Q[1],bx=Q[6]-Q[0],by=Q[7]-Q[1],det=ax*by-ay*bx;
        if(Math.abs(det)<.01)continue;
        const da=Q[5]-Q[2],db=Q[8]-Q[2],A=(da*by-db*ay)/det,B=(ax*db-bx*da)/det,C=Q[2]-A*Q[0]-B*Q[1];
        if(!finite(A)||!finite(B)||!finite(C)||Math.abs(A*Q[9]+B*Q[10]+C-Q[11])>1e-7)continue;
        const score=(Math.min(maxx,this.width)-Math.max(minx,0))*(Math.min(maxy,this.height)-Math.max(miny,0));
        if(score<1||(n===this.maxWalls&&score<=minScore))continue;
        const q=P[n<this.maxWalls?n:smallest],sign=Math.sign(det);
        q[0]=minx;q[1]=miny;q[2]=maxx;q[3]=maxy;q[4]=A;q[5]=B;q[6]=C;q[7]=score;q[20]=source.index;
        for(let j=0;j<4;j++) {
          const k=j*3,l=((j+1)%4)*3,x=Q[k],y=Q[k+1],dx=Q[l]-x,dy=Q[l+1]-y,len=Math.hypot(dx,dy);
          if(len<1e-7){good=false;break;}
          const E=-dy*sign/len,F=dx*sign/len;q[8+j*3]=E;q[9+j*3]=F;q[10+j*3]=-E*x-F*y;
        }
        if(!good){q[7]=0;continue;}
        if(n<this.maxWalls)n++;
        if(n===this.maxWalls){minScore=Infinity;for(let j=0;j<n;j++)if(P[j][7]<minScore){minScore=P[j][7];smallest=j;}}
      }
    }
    s.walls=n;
    if(!n)return;
    // Tiles: each cell must be fully covered by ONE actual face, with a conservative
    // farthest depth bound. Different cells may be covered by different walls.
    {
      const w=this.width,H=this.height;
      for(let i=0;i<n;i++) {
        const q=P[i];if(!q[7])continue;
        const x0=clamp(Math.floor(q[0]),0,w),x1=clamp(Math.ceil(q[2]),0,w),
              y0=clamp(Math.floor(q[1]),0,H),y1=clamp(Math.ceil(q[3]),0,H);
        const A=q[4],B=q[5],C=q[6]+Math.min(0,A)+Math.min(0,B);
        let used=false;
        for(let y=y0;y<y1;y++) {
          // Intersection of all four halfspaces at all corners of a tile.
          let lo=x0,hi=x1-1;
          for(let j=8;j<20;j+=3) {
            const a=q[j],b=q[j+1],z=q[j+2]+b*y+Math.min(0,a)+Math.min(0,b)-EPS;
            if(a>1e-10)lo=Math.max(lo,Math.ceil(-z/a));
            else if(a< -1e-10)hi=Math.min(hi,Math.floor(-z/a));
            else if(z<0){lo=1;hi=0;break;}
          }
          for(let x=lo;x<=hi;x++) {
            const inv=A*x+B*y+C;
            if(inv>0&&inv>d[y*w+x]){d[y*w+x]=inv;used=true;}
          }
        }
        if(used) this.used.add(q[20]);
      }
    }

  }

  // 1 = entirely behind walls, -1 = strictly outside, 0 = draw.
  // One world AABB covers every vertex of every group and active instance.
  classify(box) {
    const cam=this.cam;
    if(!cam||!box)return 0;
    const {min:a,max:b}=box;
    if(!(a.x<=b.x&&a.y<=b.y&&a.z<=b.z) ||
       !(a.x>=-6000&&a.y>=-6000&&a.z>=-6000&&b.x<=6000&&b.y<=6000&&b.z<=6000))return 0;
    const p=cam.projectionMatrix.elements,v=cam.matrixWorldInverse.elements,w=this.width,H=this.height;
    const hw=w/2,hh=H/2,px=p[0],py=p[5],d=this.depth;
    let xl=Infinity,yl=Infinity,xh=-Infinity,yh=-Infinity,minW=Infinity,maxW=-Infinity;
    for(let j=0;j<8;j++){
      const x=j&1?b.x:a.x,y=j&2?b.y:a.y,z=j&4?b.z:a.z;
      const W=-(v[2]*x+v[6]*y+v[10]*z+v[14]);
      minW=Math.min(W,minW);maxW=Math.max(W,maxW);
      if(W<=cam.near+.04)continue;
      const u=(px*(v[0]*x+v[4]*y+v[8]*z+v[12])/W+1)*hw;
      const t=(py*(v[1]*x+v[5]*y+v[9]*z+v[13])/W+1)*hh;
      xl=Math.min(xl,u);xh=Math.max(xh,u);yl=Math.min(yl,t);yh=Math.max(yh,t);
    }
    if(maxW<cam.near-.1 || minW>cam.far+.1)return -1;
    if(minW<=cam.near+.04)return 0;
    if(xl>w+1||xh< -1||yl>H+1||yh< -1)return -1;
    // Keep a full border cell. An object crossing an edge is NEVER hidden.
    if(!this.stats.walls||xl<1||yl<1||xh>w-1||yh>H-1||maxW>=cam.far-.1)return 0;
    const inv=(1+DEPTH_MARGIN)/(minW-.02);
    const x0=Math.floor(xl-EPS),x1=Math.floor(xh+EPS),y0=Math.floor(yl-EPS),y1=Math.floor(yh+EPS);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(!(d[y*w+x]>inv))return 0;
    return 1;
  }
}
