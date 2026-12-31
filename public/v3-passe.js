import {Filter} from './v3-filtre.js';
import {enabledFromURL} from './v3-masque.js';

// Local adapter for the pinned Three r170 renderer. Attach after boot.
// No change to layers, visible, drawRanges, copy data, or camera callbacks.
// The main render list is built by Three before its first draw. At that
// time the regular scene callback AND the shadow pass are already finished.
export function attach(city,inventory,{observe=false,filter=new Filter(inventory)}={}) {
  const {scene,cam,renderer:R,finish}=city;
  filter.registerFixed(scene);
  let pending=false,active=null;
  const before=scene.onBeforeRender,after=scene.onAfterRender,raw=R.renderBufferDirect;
  const ctl={enabled:enabledFromURL(globalThis.location?.search??''),filter,stats:null,counts:null,errors:[]};
  const main=(r,s,c)=>s===scene && r===R && c===cam && !!finish.t?.full && r.getRenderTarget()===finish.t.full;
  scene.onBeforeRender=function(r,s,c,...rest) {
    before.call(this,r,s,c,...rest);
    if(!main(r,s,c))return;
    active=null; pending=ctl.enabled;ctl.stats=null;
    if(observe)ctl.counts={calls:0,triangles:0,opaque:0,opaqueTriangles:0,allOpaque:0,
      hidden:0,outside:0,isolated:0,batches:0,fixed:0,aux:0};
  };
  scene.onAfterRender=function(r,s,c,...rest) {
    if(main(r,s,c)){active=null;pending=false;}
    after.call(this,r,s,c,...rest);
  };
  R.renderBufferDirect=function(c,s,g,m,o,group) {
    const n=ctl.counts;
    if(!main(this,s,c)){
      if(observe && n)n.aux++;
      return raw.call(this,c,s,g,m,o,group);
    }
    if(pending){
      pending=false;
      try{
        const list=R.renderLists.get(scene,0);
        active=filter.plan(city,list.opaque,{enabled:true});ctl.stats=filter.stats;
      }catch(e){active=null;ctl.errors.push(e.message);ctl.enabled=false;}
    }
    const reason=active?.get(o);
    if(reason){
      if(observe){
        n[reason===1?'hidden':'outside']++;
        n[o.isInstancedMesh?'batches':filter.signs.has(o)?'isolated':'fixed']++;
      }
      return;
    }
    if(!observe)return raw.call(this,c,s,g,m,o,group);
    const info=R.info.render,a=info.calls,b=info.triangles;
    raw.call(this,c,s,g,m,o,group);
    const draws=info.calls-a,tri=info.triangles-b;
    n.calls+=draws;n.triangles+=tri;
    if(!m.transparent && !m.transmission){
      n.allOpaque+=draws;
      if(!m.isShaderMaterial && tri>0){n.opaque+=draws;n.opaqueTriangles+=tri;}
    }
  };
  ctl.detach=()=>{R.renderBufferDirect=raw;scene.onBeforeRender=before;scene.onAfterRender=after;active=null;pending=false;};
  return ctl;
}
