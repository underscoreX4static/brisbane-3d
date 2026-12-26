// How work is found: nothing is in the phone at first. Somebody met in town, or a notice on a wall, opens each kind of job. Shared by the game, the server and solo.js.
// Kept in inv.vie.pistes { key: 1 }. Going to ask on the spot (the café, the building site, Mickey) opens it as well. Invented people.
// at: where one is told about it, [x, z]; near: kinds of places (world.json) where asking is enough; hote: inside that hostel
export const PISTES = {
  papiers: { n: 'Mes papiers : TFN, ABN, RSA, White Card', hote: 'tequila' },
  annonces: { n: 'Plonge et livraisons', hote: 'tequila', near: ['cafe'] },
  chantier: { n: 'Chantier', at: [[-889.9, -348.9], [-480.0, -377.0], [-221.8, -8.7]], near: ['chantier'] },
  ferme: { n: 'Fermes, tes 88 jours', at: [[-1035.7, -359.7], [-515.6, -700.7], [-882.4, -340.8]], near: ['bus'] },
  uber: { n: 'Chauffeur Uber', at: [[-291.3, -123.6], [-617.4, -295.2], [-51.9, -148.8]] },
  courses: { n: 'Courses de rue', at: [[316.9, -1412.3], [-419.1, 328.5]] },
  mickey: { n: 'Missions de Mickey', at: [[-971.9, -310.1]], near: ['mickey'] },
  mo: { n: 'Missions de Mo', at: [[-24, -20]], near: ['ezymart'] },
  grossiste: { n: 'Le grossiste', at: [[343.5, -1322.4]] },
  combines: { n: 'Colis et casse', at: [[-628.7, -282.3]], near: ['casse'] },
};
export const TRAVAIL = Object.keys(PISTES).filter(k => k !== 'papiers'), NIGHT = new Set(['grossiste']);
// people who were in town before this existed keep what they have already used
const before = inv => { const v = inv.vie, m = inv.missions ?? {}, p = v?.papiers ?? {}; return { papiers: v?.tfn !== null, annonces: !!v?.jours || p.rsa !== undefined, chantier: p.white !== undefined, ferme: !!v?.jours, uber: p.abn !== undefined, courses: Object.keys(inv.courses ?? {}).length > 0, mickey: !!m.paquet?.n, mo: !!m.stock?.n, grossiste: !!inv.deal?.n }; };
export const ouvert = (inv, k) => !!inv?.vie && !!(inv.vie.pistes ?? before(inv))[k];
// near: the places within reach; at: where the player stands
export function piste(inv, k, near, at) {
  const P = Object.hasOwn(PISTES, k) && PISTES[k]; if (!P) return { why: 'none' }; if (ouvert(inv, k)) return { ok: true, deja: 1 };
  if (!near.some(p => p.id === P.hote || P.near?.includes(p.k)) && !(at && P.at?.some(([x, z]) => Math.hypot(x - at[0], z - at[1]) < 24))) return { why: 'far' };
  const v = inv.vie; if (!v.pistes) v.pistes = Object.fromEntries(Object.entries(before(inv)).filter(q => q[1]).map(([k]) => [k, 1])); v.pistes[k] = 1; return { ok: true, first: 1 };
}
