// What a character can look like. Shared by the game and the server: no imports here.
// Colours are free hex values, the rest are positions in these lists or sliders from 0 to 1.
export const LISTS = {
  coupe: ['Rasé', 'Court', 'Dégradé', 'Mèche', 'Bouclé', 'Long', 'Chauve', 'Chignon'],
  barbe: ['Aucune', 'De trois jours', 'Courte', 'Pleine', 'Bouc', 'Moustache', 'Bouc et moustache'],
  haut: ['Veste', 'T-shirt', 'Sweat à capuche', 'Chemise', 'Costume', 'Veste de survêt', 'Doudoune', 'Blouson de fac', 'Maillot', 'Sweat bicolore'],
  bas: ['Jean', 'Jogging', 'Short', 'Pantalon habillé', 'Bas de survêt', 'Cargo'],
  pieds: ['Baskets', 'Montantes', 'Chaussures de ville', 'Runners', 'Hautes bicolores'],
  acc: ['Rien', 'Lunettes', 'Lunettes de soleil', 'Casquette', 'Casquette et lunettes de soleil', 'Chaîne en or'],
};
// how many of them are free; the ones after that are bought in the shops (mode.js)
export const BASIC = { haut: 5, bas: 4, pieds: 3, acc: 5 };
export const SLIDES = { taille: .5, poids: .35, carrure: .5, visage: .5, machoire: .5, nez: .5, sourcils: .5 };
export const COLOURS = { jacket: '#2b3440', jean: '#3d4d63', hair: '#2a1f18', peau: '#c98f6c', yeux: '#5a3d26', shoe: '#ece9e2', top2: '#ece9e2', bas2: '#ece9e2', shoe2: '#17181a' };
export const PALETTE = {
  peau: ['#f1cdb3', '#e3b08e', '#d09a74', '#b97f58', '#96603f', '#744a30', '#4f3223'],
  hair: ['#15110f', '#2a1f18', '#4a3222', '#7a5230', '#b98a4c', '#d9c08a', '#8a8784', '#7c2f1c'],
  yeux: ['#3a2717', '#5a3d26', '#7a6a35', '#4c6b4a', '#4a7391', '#7e8c96'],
  jacket: ['#1c2026', '#2b3440', '#b3261e', '#1f5fa8', '#2f7d4f', '#e3a81c', '#7a3f8f', '#e9e4d8', '#d9578a', '#7b7f83', '#6b4a33', '#c8a57a'],
  jean: ['#16191e', '#24344d', '#3d4d63', '#6d86a3', '#4a4d50', '#8a7f6c', '#c9bda4', '#3f4a38'],
  shoe: ['#ece9e2', '#17181a', '#b3261e', '#1f5fa8', '#5b3a24', '#d8b13a'],
};
const HEX = /^#[0-9a-f]{6}$/i;
// keeps only what is valid; anything missing falls back to the default when the body is made
export function cleanLook(l) {
  const o = {}; if (!l || typeof l !== 'object') return o;
  for (const k in COLOURS) if (HEX.test(l[k])) o[k] = l[k];
  for (const k in LISTS) if (Number.isInteger(l[k]) && l[k] >= 0 && l[k] < LISTS[k].length) o[k] = l[k];
  for (const k in SLIDES) if (typeof l[k] === 'number' && l[k] >= 0 && l[k] <= 1) o[k] = Math.round(l[k] * 100) / 100;
  return o;
}
export const fullLook = l => ({ ...COLOURS, ...SLIDES, coupe: 1, barbe: 0, haut: 0, bas: 0, pieds: 0, acc: 0, ...cleanLook(l) });
