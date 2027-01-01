import {Occlusion, enabledFromURL, validCamera} from './v3-masque.js';
import {eligible} from './v3-murs.js';

// Only audited shaders of the pinned checkout. Crowd skinning, animated
// uniforms, grass, outlines, unknown vertex programs etc. stay untouched.
const rigid=new Set(['facade','plain','ground','lamps','river','pbrst','pbrbr','pbrme',
  'pbrgl','room','light','sign','flat','doorlight','pbr','pbrtrafic','pbrbardage',
  'pbrtole','pbrkiosque','pbrvitre','sable','head','tail']);
const affine=e=>e[3]===0 && e[7]===0 && e[11]===0 && e[15]===1 && e.every(Number.isFinite);
export function allowed(city,U) {
  const R=city.renderer, cam=city.cam, target=city.finish.t?.full;
  return !!target && R.getRenderTarget()===target && !city.room && !city.view.sky &&
    city.view.k===0 && U.uCut.value.w===0 && U.uSightY.value.z===0 &&
    !city.carres?.on && !city.scene.overrideMaterial && !R.xr?.isPresenting &&
    !R.localClippingEnabled && !R.clippingPlanes?.length && !target.scissorTest &&
    target.viewport.x===0 && target.viewport.y===0 && target.viewport.z===target.width &&
    target.viewport.w===target.height && validCamera(cam);
}

// Axis-aligned extent of a transformed box = abs(linear part) * half size.
// Bounds for the WHOLE batch. Never classifies, moves or drops an instance.
export function unionBatch(out,b,A,N) {
  const x=(b.min.x+b.max.x)/2,y=(b.min.y+b.max.y)/2,z=(b.min.z+b.max.z)/2;
  const dx=(b.max.x-b.min.x)/2,dy=(b.max.y-b.min.y)/2,dz=(b.max.z-b.min.z)/2;
  if(!Number.isInteger(N)||N<1||!(A instanceof Float32Array)||A.length<N*16)return false;
  out.makeEmpty();
  const lo=out.min,hi=out.max;
  for(let i=0;i<16*N;i+=16){
    if(A[i+3]!==0||A[i+7]!==0||A[i+11]!==0||A[i+15]!==1)return false;
    const px=x*A[i]+y*A[i+4]+z*A[i+8]+A[i+12],rx=dx*Math.abs(A[i])+dy*Math.abs(A[i+4])+dz*Math.abs(A[i+8]);
    const py=x*A[i+1]+y*A[i+5]+z*A[i+9]+A[i+13],ry=dx*Math.abs(A[i+1])+dy*Math.abs(A[i+5])+dz*Math.abs(A[i+9]);
    const pz=x*A[i+2]+y*A[i+6]+z*A[i+10]+A[i+14],rz=dx*Math.abs(A[i+2])+dy*Math.abs(A[i+6])+dz*Math.abs(A[i+10]);
    lo.x=Math.min(lo.x,px-rx);lo.y=Math.min(lo.y,py-ry);lo.z=Math.min(lo.z,pz-rz);
    hi.x=Math.max(hi.x,px+rx);hi.y=Math.max(hi.y,py+ry);hi.z=Math.max(hi.z,pz+rz);
  }
  return Number.isFinite(lo.x+lo.y+lo.z+hi.x+hi.y+hi.z);
}

export class Filter {
  constructor(inventory,options) {
    this.inv=inventory;this.oc=new Occlusion(options);
    const T=inventory.T;
    this.world=new T.Box3();this.localBox=new T.Box3();
    this.hidden=new Map();this.sources=[];this.seen=new Set();
    this.signs=new WeakSet();this.stats=null;
  }
  // The door groups (lieux.js), fuel stations and fixed street lettering
  // have matrixAutoUpdate switched on. Keep world transformations live.
  registerFixed(scene) {
    scene.traverse(o=>{
      if(!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.matrixAutoUpdate)return;
      const m=o.material;
      if(!m || Array.isArray(m))return;
      const k=m.customProgramCacheKey();
      if(o.geometry.type==='PlaneGeometry') {
        if(m.map && (m.isMeshBasicMaterial || m.isMeshLambertMaterial) &&
            (k==='flat'||k==='sign'||m.onBeforeCompile===this.inv.T.Material.prototype.onBeforeCompile))
          this.signs.add(o);
      }
      if(o.parent?.isGroup && o.parent.parent===scene &&
         o.parent.children.some(t=>t.material?.customProgramCacheKey?.()==='doorlight') &&
         (k==='doorlight'||k==='pbr'))this.signs.add(o);
    });
  }
  safe(m) {
    const {T,kit}=this.inv;
    if(!eligible(m,T)) return false;
    return m===kit.leaves || rigid.has(m.customProgramCacheKey()) ||
      (m.onBeforeCompile===T.Material.prototype.onBeforeCompile &&
       (m.isMeshBasicMaterial||m.isMeshLambertMaterial||m.isMeshStandardMaterial));
  }
  bounds(o,scene) {
    const {T,kit}=this.inv, g=o.geometry, m=o.material;
    if(!o.isMesh||o.isSkinnedMesh||o.isBatchedMesh||o.userData.dynamic||o.morphTexture||
       o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||!affine(o.matrixWorld.elements))return null;
    if(Array.isArray(m)) {
      if(!m.length || !m.every(q=>q && this.safe(q) && q!==kit.leaves) ||
          !g.groups.length || g.groups.some(q=>!m[q.materialIndex]))return null;
    }else if(!this.safe(m))return null;
    const b=this.inv.local(g);if(!b)return null;
    if(o.isInstancedMesh) {
      // Read the current draw batch only after the normal scene callbacks.
      // No pruning, writes, sorting or replacement of individual copies.
      const I=o.instanceMatrix,N=o.count;
      if(!Number.isInteger(N)||N<1||N>I?.count||!(I?.array instanceof Float32Array)||
          I.itemSize!==16||I.array.length<16*N)return null;
      this.localBox.copy(b);
      if(m===kit.leaves){ // kit.js: x += sin(...) * .006 * y
        const reach=.0061*Math.max(Math.abs(b.min.y),Math.abs(b.max.y));
        this.localBox.min.x-=reach;this.localBox.max.x+=reach;
      }
      if(!unionBatch(this.world,this.localBox,I.array,N))return null;
    } else {
      if(!this.signs.has(o)){
        for(let q=o;q && q!==scene;q=q.parent)if(q.matrixAutoUpdate)return null;
      }
      this.world.copy(b);
    }
    return this.world.applyMatrix4(o.matrixWorld).expandByScalar(.04);
  }
  plan(city,list,{enabled=enabledFromURL(globalThis.location?.search??'')}={}) {
    const start=performance.now(),I=this.inv,oc=this.oc;
    this.sources.length=0;this.hidden.clear();this.seen.clear();
    const st=this.stats={active:false,ms:0,walls:0,owners:0,sites:[],tested:0,hidden:0,outside:0,
      batches:0,fixed:0,isolated:0};
    if(!enabled || !list || !allowed(city,I.kit.U))return this.hidden;
    for(const entry of list){
      const src=I.source(entry);if(src)this.sources.push(src);
    }
    oc.begin(city.cam,this.sources,{enabled:true});
    st.active=true;st.walls=oc.stats.walls;st.owners=oc.used.size;
    for(const src of this.sources)if(oc.used.has(src.index)&&src.site!=='facade'&&!st.sites.includes(src.site))st.sites.push(src.site);
    for(const entry of list){
      const {object:o,geometry:g}=entry;
      if(this.seen.has(o)||o.geometry!==g||g.drawRange.count<3||
         (g.index?.count??g.attributes.position?.count??0)<3)continue;
      this.seen.add(o);
      const src=I.sources.get(o);
      if(src && oc.used.has(src.index))continue; // a wall used as proof is always drawn
      const box=this.bounds(o,city.scene);
      if(!box)continue;
      st.tested++;
      const verdict=oc.classify(box);
      if(!verdict)continue;
      this.hidden.set(o,verdict);
      st[verdict===1?'hidden':'outside']++;
      st[o.isInstancedMesh?'batches':this.signs.has(o)?'isolated':'fixed']++;
    }
    st.ms=performance.now()-start;
    return this.hidden;
  }
}
