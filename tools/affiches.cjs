// The pictures of the loading screen, taken in the game itself: node tools/affiches.cjs [folder]   (default: public/)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve, local } = require('../tests/serve.cjs'), out = process.argv[2] ?? path.join(__dirname, '../public');
(async () => {
  const { url, close } = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', e => console.log(e.message)); await p.addInitScript(() => { window.__still = true; }); await local(p); await p.goto(url); await p.waitForFunction(() => window.city?.online && window.city.police && window.city.race, null, { timeout: 200000 }); await p.evaluate(() => document.querySelector('[data-who=chauffeur]').click()); await p.waitForTimeout(4000);
  await p.evaluate(() => {
    const c = city; c.set.heure = 0; const up = c.cam.updateMatrixWorld; let eye = null; c.cam.updateMatrixWorld = function (...a) { if (eye) { this.position.set(...eye[0]); this.fov = eye[2] ?? 45; this.lookAt(...eye[1]); this.updateProjectionMatrix(); } return up.apply(this, a); };
    window.see = (a, b, f) => { eye = a && [a, b, f]; }; window.run = s => { for (let i = 0; i < s * 30; i++) c.update(1 / 30); }; window.go = (x, z, h = 0) => { const m = c.me; if (m.car) c.leaveCar(true); m.x = x; m.z = z; m.y = m.ty = c.height(x, z, 9); m.yaw = m.face = h; m.vx = m.vz = 0; }; window.snap = () => { run(.1); c.avatar.parent.traverse(o => { if (o.geometry?.type === 'RingGeometry') o.visible = false; }); c.render(); const v = document.querySelector('canvas'), k = document.createElement('canvas'); k.width = 1200; k.height = 750; k.getContext('2d').drawImage(v, 0, 0, 1200, 750); return k.toDataURL('image/jpeg', .74); };
    // a camera placed around somebody: distance ahead, to the side, height
    window.round = (o, h, f, s, y, t = 1.2, fov = 40) => see([o.x + Math.sin(h) * f + Math.cos(h) * s, (o.y ?? c.me.y) + y, o.z + Math.cos(h) * f - Math.sin(h) * s], [o.x, (o.y ?? c.me.y) + t, o.z], fov);
  });
  const S = {
    ville: () => { city.setLook('soir'); go(120, 20); run(1); see([300, 70, 60], [-160, 66, -110], 52); },
    perso: () => { city.setLook('soir'); go(-6.5, -2.2, .75 + Math.PI); run(1); city.me.face = .75 + Math.PI; round(city.me, .75, 2.5, .9, 1.45, 1.32, 42); },
    course: async () => { city.setLook('jour'); see(null); await city.race.launch('centre', 'gr'); const D = city.drive, u = D.update.bind(D); D.update = d => { const R = city.race.now; if (R?.C && R.t > 0) { const q = R.C.at(R.s + 14), e = Math.atan2(Math.sin(Math.atan2(q.x - D.x, q.z - D.z) - D.h), Math.cos(Math.atan2(q.x - D.x, q.z - D.z) - D.h)); D.input.steer = Math.max(-1, Math.min(1, -e * 3)); D.input.gas = 1; } u(d); }; run(6.4); round({ x: D.x, z: D.z, y: D.y }, D.h, 6.2, 2.6, 1.0, .9, 50); },
    armes: () => { city.race.stop(); city.setLook('soir'); go(6, -26, 2.4); city.play.set('gun'); city.play.take('assaut'); run(.6); for (const c of city.cars.a) if (c.x != null && Math.hypot(c.x - city.me.x, c.z - city.me.z) < 60) city.flow.gone(c); round(city.me, 2.4 + Math.PI, 2.1, -1.2, 1.25, 1.3, 42); },
    police: () => { city.setLook('nuit'); city.play.set(null); go(-150, 60); see(null); city.police.heat = 70; for (let i = 0; i < 90 && !city.police.units.some(u => u.crew.length); i++) { run(.5); city.police.heat = 70; } const u = city.police.units.find(u => u.crew.length) ?? city.police.units[0]; round({ x: u.x, z: u.z, y: u.y }, u.h, 6.4, -2.6, 1.3, .9, 46); },
    hostel: () => { city.police.forget(); city.setLook('soir'); go(-958, -318); run(1.5); see([-944, 3.4 + city.groundY(-944, -330), -334], [-984, 6 + city.groundY(-984, -302), -300], 38); },
    fleuve: () => { city.setLook('nuit'); go(60, 60); run(1); see([420, 16, 40], [-60, 48, -40], 48); },
    // seen from a drone
    prohib: () => { city.setLook('nuit'); go(318, -1395); run(2); const g = city.groundY(318, -1395); see([332, g + 19, -1391], [299.6, g + 5, -1409.4], 54); },
    lina: () => { city.setLook('nuit'); go(-885, 1240); run(2); const g = city.groundY(-885, 1240); see([-850, g + 58, 1258], [-903, g + 30, 1238], 52); },
    lagon: () => { city.setLook('jour'); go(-664, 878); run(2); see([-600, 58, 836], [-652, 0, 882], 56); },
    star: () => { city.setLook('nuit'); go(-500, 420); run(2); see([-690, 120, 560], [-485, 62, 385], 46); },
  };
  for (const [k, f] of Object.entries(S)) { if (process.argv[3] && !process.argv[3].split(',').includes(k)) continue; await p.evaluate(`(${f})()`); const u = await p.evaluate(() => snap()); fs.writeFileSync(path.join(out, `affiche-${k}.jpg`), Buffer.from(u.split(',')[1], 'base64')); console.log(k, fs.statSync(path.join(out, `affiche-${k}.jpg`)).size >> 10, 'KB'); }
  await b.close(); close();
})().catch(e => { console.error(e); process.exit(1); });
