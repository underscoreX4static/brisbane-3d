// The three characters as bodies: the look of persos.js, with whatever the player changed at the mirror on top.
import { makeHero } from './hero.js';
import { PERSOS } from './persos.js';
export const character = ({ who, ...look } = {}, detail) => makeHero(PERSOS[who] ? { ...PERSOS[who].look, ...look } : { peau: '#c98f6c', ...look }, detail);
