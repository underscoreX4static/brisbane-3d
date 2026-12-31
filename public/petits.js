// What is smaller than a pixel from where one stands (a sign, a door, a bench, one kilometre away) is not sent to the graphics card.
// There were hundreds of them in each picture, each one a separate order. The wear of the roads, a faint tint painted on the ground, goes the same way far off.
// Nothing is made, kept or changed: only skipped, for this picture and this camera.
// Off without ?loin3d=1 (or window.__loin3d).
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const { max, sqrt, tan, PI } = Math;
export const ON = !!window.__loin3d || /[?&]loin3d=1\b/.test(location.search);
const SMALL = 40, WORN = 600;      // metres: a wider thing is never looked at here; from how far away the wear of a road is left out

export class Tiny {
  // px: how many pixels wide a thing may be, at most, and still be skipped
  constructor(scene, cam, sun, { on = true, px = 2, worn = WORN } = {}) {
    this.on = on; this.sun = sun; this.px = px; this.worn = worn; this.L = []; this.W = []; this.off = []; this.count = this.lists = 0; this.scene = scene; this.cam = cam; scene.updateMatrixWorld(); this.list();
    const before = scene.onBeforeRender, after = scene.onAfterRender, me = this;
    // three.js calls the first one before it chooses what to draw, the second one at the very end
    scene.onBeforeRender = function (r, s, c, ...q) { before.call(this, r, s, c, ...q); if (c === cam) { me.back(); me.look(r); } };
    scene.onAfterRender = function (r, s, c, ...q) { if (c === cam) me.back(); after.call(this, r, s, c, ...q); };
  }
  // a thing that carries others is left alone: hiding it would hide them too.
  // things that stay still are placed once for all; the others (matrixAutoUpdate) are looked up each time
  // the town goes on arriving after the first picture, and people come and go: the list is made again now and then, if their number changed
  list() {
    this.L.length = this.W.length = 0; this.had = this.scene.children.length; this.wait = this.lists++ < 4 ? 300 : 3600; const see = (o, moves) => {
      moves ||= o.matrixAutoUpdate && o !== this.scene; const g = o.geometry;
      if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && !o.children.length && o.frustumCulled && g?.attributes.position && (g.boundingSphere || g.attributes.position.array)) {
        if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, e = o.matrixWorld.elements, k = sqrt(max(e[0] ** 2 + e[1] ** 2 + e[2] ** 2, e[4] ** 2 + e[5] ** 2 + e[6] ** 2, e[8] ** 2 + e[9] ** 2 + e[10] ** 2));
        const c = s.center.clone().applyMatrix4(o.matrixWorld), road = !moves && o.material.customProgramCacheKey?.().startsWith('wear');
        if (road || (s.radius > 0 && s.radius * k < SMALL)) { (road ? this.W : this.L).push({ o, g, moves, x: c.x, y: c.y, z: c.z, r: s.radius * k }); }
      }
      for (const c of o.children) see(c, moves);
    }; see(this.scene, false);
  }
  look(r) {
    this.count = 0; const { cam } = this; if (!this.on || !cam.isPerspectiveCamera) return; if (--this.wait <= 0) { if (this.lists < 4 || this.scene.children.length !== this.had) this.list(); else this.wait = 300; } const t = r.getRenderTarget(), high = t ? t.height : r.domElement.height, m = cam.matrixWorld.elements, X = m[12], Y = m[13], Z = m[14];
    const far = 2 / (this.px * 2 * tan(cam.fov * PI / 360) / cam.zoom / high);      // times its radius: from how far away it is that small
    const near = 2.2 * this.sun.shadow.camera.right;      // what may throw a shadow in the lit square is always kept
    for (const q of this.L) {
      const { o } = q; if (!o.visible || o.geometry !== q.g) continue; let { x, y, z, r: R } = q;
      if (q.moves) { const e = o.matrixWorld.elements, s = q.g.boundingSphere, c = s.center; x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12]; y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13]; z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]; R = s.radius * sqrt(max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])); }
      const d = R + max(R * far, near); if ((x - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2 > d * d) { o.visible = false; this.off.push(o); }
    }
    // seen from high up it does show: farther then
    const w = this.worn + 12 * max(0, Y - 12); for (const { o, x, y, z, r: R } of this.W) if (o.visible && (x - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2 > (w + R) ** 2) { o.visible = false; this.off.push(o); }
    this.count = this.off.length;
  }
  back() { for (const o of this.off) o.visible = true; this.off.length = 0; }
}

export function start(city) { if (!ON || city.petits) return; const sun = city.scene.children.find(o => o.isDirectionalLight && o.castShadow); if (sun) city.petits = new Tiny(city.scene, city.cam, sun); }
