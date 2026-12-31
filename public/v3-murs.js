// Extract only exact pairs of triangles after Details and share, before upload.
// Input is the draw prefix guaranteed even at the last LOD. No proxy from a
// footprint or collision volume. The winding comes from the actual vertices.
export const sites = new Set([
  'felix26-podium','felix26-tour','felix10','naldham',
  'm169','m138','mooneys','youngs1','youngs2','youngs3','youngs4','spencer1','spencer2',
  'prohibition','met'
]);

export function rectangles(g, guaranteed, ordinary) {
  const pos=g.attributes.position, style=g.attributes.aS, index=g.index;
  const rows=[];
  if(!pos || pos.normalized || pos.itemSize!==3 || !(pos.array instanceof Float32Array) ||
     pos.isInterleavedBufferAttribute || (index && !index.array) || (ordinary && !style?.array)) return rows;
  const P=pos.array, I=index?.array, at=i=>I?I[i]:i;
  const n=Math.min(guaranteed, index?.count ?? pos.count);
  // A corner index uses bit 0 for endpoint, bit 1 for height. Triangles must
  // share exactly one diagonal (0-3 or 1-2), with the same winding.
  for(let i=0;i+5<n;i+=3) {
    const ia=at(i)*3,ib=at(i+1)*3,ic=at(i+2)*3;
    if(ordinary && !(style.getX(ia/3)>=0)) continue; // no roof, base strip or plant
    const x=P[ia],z=P[ia+2], j=P[ib]!==x || P[ib+2]!==z ? ib:ic;
    const X=P[j],Z=P[j+2],dx=X-x,dz=Z-z;
    if(dx*dx+dz*dz<25)continue;
    const lo=Math.min(P[ia+1],P[ib+1],P[ic+1]), hi=Math.max(P[ia+1],P[ib+1],P[ic+1]);
    if(!(hi-lo>=5 && lo>=-800 && hi<=800) || !(Math.max(Math.abs(x),Math.abs(z),Math.abs(X),Math.abs(Z))<6000))continue;
    let mask0=0,mask1=0,s0=0,s1=0,ok=true;
    for(let k=0;k<6;k++){
      const v=at(i+k),a=v*3;
      if(ordinary && !(style.getX(v)>=0)){ok=false;break;}
      const u=P[a]===x && P[a+2]===z ? 0 : P[a]===X && P[a+2]===Z ? 1 : -1;
      const t=P[a+1]===lo ? 0 : P[a+1]===hi ? 1 : -1;
      if(u<0 || t<0){ok=false;break;}
      const bit=1<<(u+2*t);
      if(k<3) mask0|=bit; else mask1|=bit;
      const q=at(i+(k<3?0:3)+(k+1)%3)*3;
      const f=u*(P[q+1]-lo); // signed area in (u,y)
      if(k<3)s0+=f-t*(P[q]===X && P[q+2]===Z ? hi-lo:0);
      else s1+=f-t*(P[q]===X && P[q+2]===Z ? hi-lo:0);
    }
    const common=mask0&mask1;
    if(!ok || (mask0|mask1)!==15 || (common!==9&&common!==6) || !(s0*s1>0))continue;
    const l=Math.hypot(dx,dz),sign=Math.sign(s0);
    rows.push(x,z,X,Z,lo,hi,-dz*sign/l,dx*sign/l);
    i+=3;
  }
  return rows;
}

export function eligible(m,T,wall=false) {
  if(!m || !m.visible || m.transparent || m.opacity!==1 || !m.depthTest || !m.depthWrite ||
      !m.colorWrite || m.isShaderMaterial || m.wireframe || m.polygonOffset || m.stencilWrite ||
      m.displacementMap || m.transmission || m.clippingPlanes?.length || m.alphaHash ||
      (m.depthFunc!==T.LessEqualDepth && m.depthFunc!==T.LessDepth) ||
      (m.blending!==T.NormalBlending && m.blending!==T.NoBlending))return false;
  return !wall || (m.side===T.FrontSide && !m.map && !m.alphaMap && !m.alphaTest && !m.alphaToCoverage);
}

export class Inventory {
  constructor(T,kit,M) {
    this.T=T;this.kit=kit;this.M=M;
    this.sources=new WeakMap();this.bounds=new WeakMap();
    this.scanned=new WeakSet();this.identity=new T.Matrix4();
    this.audit={counts:{},prefixes:0,boxes:0,wallBytes:0,ms:0};
  }
  local(g) {
    const a=g.attributes.position;
    if(!a || a.itemSize!==3 || a.normalized || a.isInterleavedBufferAttribute ||
       a.usage!==this.T.StaticDrawUsage || g.morphAttributes.position || g.isInstancedBufferGeometry)return null;
    let b=this.bounds.get(g);
    if(b && b.a===a && b.version===a.version)return b.box;
    if(!(a.array instanceof Float32Array) || a.array.length!==3*a.count)return null;
    // Use ALL vertices, independently of groups, draw range and index order.
    const box=new this.T.Box3().setFromBufferAttribute(a);
    if(box.isEmpty() || box.max.y>800)return null;
    this.bounds.set(g,{box,a,version:a.version});this.audit.boxes++;
    return box;
  }
  capture(scene,details) {
    const t=performance.now(), T=this.T;
    const limit=new Map(details.L.map(q=>[q.g,q.steps.at(-1)]));
    scene.traverse(o=>{
      const g=o.geometry, m=o.material;
      if(!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || !g?.attributes.position ||
         this.scanned.has(g) || o.matrixAutoUpdate)return;
      if(!this.local(g))return;
      this.scanned.add(g);
      const ordinary=m===this.kit.facade;
      const site=ordinary?'facade':o.userData.mur;
      if(!site || (!ordinary && !sites.has(site)) || (!ordinary && m!==this.M.stone && m!==this.M.brick) ||
          !eligible(m,T,true) || g.groups.length || o.onBeforeRender!==T.Object3D.prototype.onBeforeRender)return;
      const prefix=limit.get(g)??(g.index?.count??g.attributes.position.count);
      const rows=rectangles(g,prefix,ordinary);
      if(rows.length===0)return;
      const src={site,index:this.audit.prefixes++,rows:Float64Array.from(rows),o,g,m,prefix,
        indexAttr:g.index,indexVersion:g.index?.version,pos:g.attributes.position,version:g.attributes.position.version,
        program:m.onBeforeCompile};
      this.sources.set(o,src);
      this.audit.counts[site]=(this.audit.counts[site]||0)+rows.length/8;
      this.audit.wallBytes+=src.rows.byteLength;
    });
    this.audit.ms+=performance.now()-t;
  }
  // An owner must actually be scheduled now and its guaranteed range intact.
  source(entry) {
    const {object:o,geometry:g,material:m,group}=entry, src=this.sources.get(o);
    if(!src || src.g!==g || src.m!==m || group || o.geometry!==g || o.material!==m ||
       g.groups.length || !o.visible || o.matrixAutoUpdate || !o.matrixWorld.equals(this.identity) ||
       o.onBeforeRender!==this.T.Object3D.prototype.onBeforeRender || !eligible(m,this.T,true) ||
       m.onBeforeCompile!==src.program || src.pos!==g.attributes.position || src.pos.version!==src.version ||
       g.index!==src.indexAttr || g.index?.version!==src.indexVersion || g.drawRange.start!==0 ||
       !(g.drawRange.count>=src.prefix) || !((g.index?.count??src.pos.count)>=src.prefix))return null;
    return src;
  }
}
