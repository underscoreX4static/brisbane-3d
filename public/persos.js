// The characters (the first three each belong to one person): what each of them owns, and how they look the first time. Shared by the game and the server.
// People choose their own name in the game; n is only what is written in the box to begin with. No street number, no surname, ever.
export const PERSOS = {
  chauffeur: { n: 'Drice', titre: 'Le chauffeur', sub: 'Toute la collection de voitures, sa place au parking et le garage Hertz', cars: '*', planques: ['felix'], look: { jacket: '#2f5d8c', jean: '#3d4d63', hair: '#4a3021', peau: '#d39a72', coupe: 1, barbe: 1, haut: 0, bas: 0, pieds: 0, carrure: .6 } },
  serveur: { n: 'Gas', titre: 'Le joueur', sub: 'Serveur à The Star, membre des trois cercles de jeu, deux planques, sa Gaspish GT et sa GT3 de course', cars: ['griffe', 'gasp'], planques: ['sky', 'mary'], look: { jacket: '#1c2026', jean: '#16191e', hair: '#15110f', peau: '#c98f6c', coupe: 7, barbe: 6, haut: 4, bas: 3, pieds: 2, shoe: '#17181a', carrure: .5 } },
  epicier: { n: 'Mo', titre: 'L’épicier', sub: 'Trois EzyMart à faire tourner, où il se sert gratis, et trois voitures à lui', cars: ['a45', 's4', 'x3'], planques: ['felix'], bientot: ['Entrepôt de West End', 'Deuxième planque'], look: { jacket: '#2f9a5b', jean: '#24344d', hair: '#15110f', peau: '#b97f58', coupe: 2, barbe: 3, haut: 2, bas: 1, pieds: 1, carrure: .7, poids: .45 } },
  // everybody else who has the link: as many as they like at the same time, each with their own name and face. libre: not kept for one person
  invite: { n: 'Invité', titre: 'Le backpacker', sub: 'Tu débarques à Brisbane avec ton sac, 1 000 $ et tout à construire', cars: [], planques: [], libre: 1, look: { jacket: '#2f5d8c', jean: '#3d4d63', hair: '#4a3021', peau: '#c98f6c', coupe: 1, barbe: 0, haut: 0, bas: 0, pieds: 0, carrure: .5 } },
};
const LISTED = Object.values(PERSOS).flatMap(p => Array.isArray(p.cars) ? p.cars : []).concat('or1', 'triche');
// does this character own this car? '*' is everything nobody else has
export const owns = (who, car, inv) => { const c = PERSOS[who]?.cars; return !!inv?.autos?.includes(car) || (c === '*' ? !LISTED.includes(car) && !/^[vl][a-z0-9]+c\d$/.test(car) : !!c?.includes(car)); };
// Gas has long hair in a bun, a goatee and a moustache: those who played him before get it once, then change it as they like
export function restyle(d) { if (d.who !== 'serveur' || d.chignon) return false; const { coupe, barbe } = PERSOS.serveur.look; d.look = { ...d.look, coupe, barbe }; d.chignon = 1; return true; }
// d: { who, keys } of a player; place: one of world.json
export const has = (d, place) => place.for === '*' || [].concat(place.for).includes(d.who) && !d.inv?.vie?.rendu?.includes(place.id) || !!d.inv?.vie?.loue?.includes(place.id) || d.keys.includes(place.id);
// the till of a shop: what it gives and how long it takes to fill again
export const TILL = 120, TILLWAIT = 8 * 60e3;
export function till(d, place, now) { if (place?.k !== 'ezymart' || !has(d, place)) return null; d.till ??= {}; const left = (d.till[place.id] ?? 0) - now; if (left > 0) return { t: 'caisse', ms: left }; d.till[place.id] = now + TILLWAIT; return { t: 'caisse', n: TILL }; }
