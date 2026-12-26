// Dancing, on the joints of hero.js: the same steps for one body or for a whole floor of them. b counts the beats, k is who dances.
const { sin, abs, floor, PI } = Math;
export function crouch(S, a) { S.hips.position.y -= .82 * (1 - Math.cos(a)); for (const s of [-1, 1]) { S.J[s].hp.rotation.x = -a; S.J[s].kn.rotation.x = 2 * a; S.J[s].an.rotation.x = -a; } }
// 0 hands up, 1 elbows, 2 one arm in the air, 3 arms along the body, 4 fists to the ceiling and a deep bounce, 5 latin: hips and small steps, 6 latin turned the other way
export const STEPS = 7;
export function groove(S, b, v, k = 0) {
  const p = b * PI + k * .4, dn = abs(sin(p)), sw = sin(p / 2 + k), J = S.J; if (v > 4) {
    const e = v === 5 ? 1 : -1, h = sin(p) * e; crouch(S, .16 + .06 * dn); S.hips.position.x += .055 * h; S.hips.rotation.set(0, .30 * h, -.17 * h); S.spine.rotation.set(.03, -.16 * h, .13 * h); S.chest.rotation.set(-.02, -.20 * h, .08 * h); S.head.rotation.set(.02, .10 * h, -.05 * h);
    for (const s of [-1, 1]) { const q = Math.max(0, sin(p) * s * e); J[s].hp.rotation.x -= .34 * q; J[s].kn.rotation.x += .52 * q; J[s].hp.rotation.z = -.17 * h; J[s].sh.rotation.set(-.62 - .22 * sin(p + s), 0, s * (.38 + .08 * dn)); J[s].el.rotation.set(-1.25 - .2 * dn, 0, -s * .25); } return;
  }
  crouch(S, (v === 4 ? .22 : .16) + (v === 4 ? .38 : .26) * dn); S.hips.position.x += .05 * sw; S.hips.rotation.set(0, .22 * sw, -.07 * sw); S.spine.rotation.set(.05 + .06 * dn, -.12 * sw, .06 * sw); S.chest.rotation.set(.03, -.22 * sw, .06 * sw); S.head.rotation.set((v === 4 ? .22 : .10) * dn - .04, .20 * sin(p / 4 + k), -.08 * sw);
  for (const s of [-1, 1]) { const j = J[s], q = sin(p + (s > 0 ? 0 : PI) * (v % 2));
    if (v === 0) { j.sh.rotation.set(-2.55 + .25 * q, 0, s * (.30 + .12 * sw * s)); j.el.rotation.set(-.55 - .30 * dn, 0, 0); } else if (v === 1) { j.sh.rotation.set(-.75 + .35 * q, 0, s * .25); j.el.rotation.set(-1.55 - .25 * q, 0, -s * .35); } else if (v === 2) { j.sh.rotation.set(s > 0 ? -2.75 + .2 * q : -.25 + .2 * q, 0, s * .22); j.el.rotation.set(s > 0 ? -.35 - .4 * dn : -.7, 0, 0); }
    else if (v === 3) { j.sh.rotation.set(-.15 + .45 * q, 0, s * .22); j.el.rotation.set(-1.0 - .3 * dn, 0, -s * .1); } else { j.sh.rotation.set(-2.80 + .55 * dn, 0, s * .16); j.el.rotation.set(-.25 - 1.0 * dn, 0, 0); } }
}
void floor;
