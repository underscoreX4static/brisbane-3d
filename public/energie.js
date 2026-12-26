// Energy: one bar for the whole day. Working, running and fighting use it, food and drinks give a little back, only a bed gives it all. The amounts are kept by the server (vie.js).
import { bag, panel, pay } from './inside.js';
import { FULL, energy, meal } from './vie.js';
import { isShop } from './telephone.js';
const { max, min, hypot, round } = Math, usd = n => `${n.toLocaleString('fr')} $`;
// what one can order at the door of a real place, by what kind of place it is: name, price, energy, drink, colour
const F = (n, p, en, c = '#b9803a') => ({ n, p, en, c, t: 'eat' }), D = (n, p, en, c = '#6b4630') => ({ n, p, en, c, t: 'drink' }), SODA = D('Soda bien frais', 4, 8, '#b3202a'), WATER = D('Eau fraîche', 3, 6, '#8fc4e8'), COFFEE = D('Flat white', 6, 14);
export const MENU = {
  cafe: [COFFEE, D('Jus d’orange pressé', 8, 12, '#f08a24'), F('Banana bread grillé', 8, 16), F('Toast à l’avocat', 19, 30, '#7da33f')], bakery: [COFFEE, F('Croissant', 5, 12, '#d9a441'), F('Tourte à la viande', 7, 20), F('Lamington', 5, 12, '#5b3420')], dessert: [D('Bubble tea', 9, 14, '#b58ad0'), F('Glace deux boules', 8, 12, '#f2c6d0'), F('Gaufre au chocolat', 14, 22, '#5b3420')],
  burger: [SODA, F('Frites', 6, 14, '#e8b64c'), F('Burger', 11, 24), F('Menu burger, frites, boisson', 17, 36, '#c8102e')], poulet: [SODA, F('Wrap au poulet', 9, 20), F('Poulet et frites', 15, 34, '#c8102e')], sandwich: [SODA, F('Cookie', 3, 8, '#5b3420'), F('Grand sandwich', 13, 30, '#008938')], pizza: [SODA, F('Pain à l’ail', 6, 14), F('Pizza entière', 15, 38, '#c9502c')], mexicain: [SODA, F('Deux tacos', 12, 24, '#e0a83c'), F('Burrito', 16, 36, '#5a8a48')], sushi: [D('Thé vert', 4, 8, '#7da33f'), F('Deux rouleaux', 8, 18, '#22302a'), F('Plateau de sushis', 18, 34, '#e98a6a')],
  restaurant: [WATER, F('Entrée du jour', 14, 20, '#7da33f'), F('Bol de nouilles', 18, 32, '#d9a441'), F('Plat du chef', 27, 42, '#8d2f22')], pub: [SODA, F('Bol de frites', 10, 18, '#e8b64c'), F('Escalope panée et salade', 26, 42)], shop: [WATER, D('Boisson énergisante', 6, 16, '#0f5c3a'), F('Barre de céréales', 3, 8, '#7da33f'), F('Sandwich triangle', 8, 18, '#e9e0cc')],
};
const KIND = { cafe: 'cafe', bakery: 'bakery', dessert: 'dessert', restaurant: 'restaurant', fastfood: 'burger', pub: 'pub', bar: 'pub', convenience: 'shop', supermarket: 'shop' };
export const menuOf = p => { const k = KIND[p.c]; if (!k) return null; return k !== 'burger' && k !== 'restaurant' ? k : /sushi|sashimi/i.test(p.n) ? 'sushi' : /pizza|domino/i.test(p.n) ? 'pizza' : /guzman|zambrero|taco|burrito|mexic/i.test(p.n) ? 'mexicain' : /kfc|nando|oporto|rooster|chicken|poulet/i.test(p.n) ? 'poulet' : /subway|sandwich|roll'd/i.test(p.n) ? 'sandwich' : k; };

export function start(city, online) {
  const { me, tip } = city, V = () => online.me?.inv?.vie, pill = document.getElementById('cash'); let spent = 0, sending = false, told = 100, jumped = 0, act = null, shown = -1, low = false;
  const now = () => V() ? max(0, energy(V()) - spent) : FULL, full = () => V() ? now() > FULL - 3 ? 'Tu es en pleine forme, garde ça pour plus tard' : meal(V()) < 1 ? 'Tu es calé. Maintenant, il te faut dormir.' : null : null;
  async function sync() { if (sending || !online.id || !V()) return; sending = true; const u = +spent.toFixed(2), r = await online.call({ t: 'vie', do: 'tick', u }); if (r?.ok) spent = max(0, spent - u); sending = false; }
  setInterval(() => { if (!document.hidden) sync(); }, 20e3);
  // something eaten or drunk: the server says how much of it counts
  async function eat(q) { if (!V()) return false; const r = await online.call({ t: 'vie', do: 'manger', e: q.en ?? round((q.e ?? 30) * .4) }); if (!r?.ok) return tip('Pas de connexion, réessaie', 2500); told = 100; tip(`${q.n} : ${r.n ? `+${round(r.n)} d’énergie` : 'plus de place'}.${r.reste < 1 ? ' Tu es calé pour aujourd’hui, seul un lit te remettra d’aplomb.' : ''}`, 3500); paint(); return true; }
  function order(p) { const k = menuOf(p); panel(p.n, `Énergie : ${round(now())} sur ${FULL}. Manger en rend un peu, dormir remet tout.`, [...(isShop(p.n) ? city.lignes?.rows() ?? [] : []), ...MENU[k].map(q => ({ n: q.n, s: `+${q.en} d’énergie`, price: q.p, pic: q.c, act: async () => { const no = full(); if (no && bag.a.length >= 12) { tip('Ton sac est plein', 2500); return false; } if (!await pay(q.p, q.n)) return false; const o = { n: q.n, t: q.t, c: q.c, e: round(q.en * 1.2), en: q.en }; if (no) { bag.put(o); tip(`${q.n} : dans ton sac, pour plus tard`, 3000); } else bag.take(o); return true; } }))]); }
  let shop = null, k = 0; city.fleet.near.push(() => shop && !me.car && !me.ride ? [`${isShop(shop.n) ? 'Acheter' : 'Commander'} : ${shop.n}`.slice(0, 34), () => order(shop), 'achat'] : null);
  function paint() { const e = round(now()); if (e === shown) return; shown = e; pill.style.setProperty('--en', `${e}%`); pill.style.setProperty('--enc', e < 9 ? '#ff5a43' : e < 26 ? '#ff9f2e' : '#ffd23f'); pill.setAttribute('aria-label', `Ton argent. Énergie : ${e} sur ${FULL}`); }
  city.hooks.push(dt => {
    dt = min(dt, .1); if (!V()) return; const f = city.play.fight; let u = dt * .028; if (!me.car && !me.ride && !city.room && me.sp > 5.2) u += dt * .3; if (me.jy > 0 && !jumped && !me.car) u += .3; jumped = me.jy > 0; if (f.act && f.act !== act) u += .5; act = f.act; spent += u; const e = now(); if (spent > energy(V())) spent = energy(V());
    low = e < (low ? 12 : 6); if (e < 25 && told > 25) { told = 25; tip('Tu fatigues. Mange ou bois un truc, ou va dormir.', 4500); } if (low && told > 6) { told = 6; tip('Tu es à plat : tu ne peux plus courir. Mange un peu, ou trouve un lit.', 6000); } if (e > 35) told = 100;
    if (k++ % 12) return; paint(); shop = null; if (!me.car && !city.view.sky && !city.room) { let m = 1.7; for (const p of city.places) if (p.shop && KIND[p.c]) { const d = hypot(p.x - me.x, p.z - me.z); if (d < m) { m = d; shop = p; } } }
  });
  return city.energy = { eat, order, full, sync, paint, get now() { return now(); }, get low() { return low; }, use(n) { spent += n; }, get shop() { return shop; } };
}
