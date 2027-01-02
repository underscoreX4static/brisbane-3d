// node tester.js : essaie tous les choix possibles et vérifie les règles de la bible.
const M = require('./moteur.js'), fs = require('fs');
const R = {
  fins: ['Les 13 fins sont possibles', null],
  sansIssue: ['Aucune situation sans issue', null],
  papiers: ['Sans papiers : jamais « Chez soi », « Le patron » ni la fin boss', (e, c, r) => r.e.sp && r.pretes.some(f => ['chezsoi', 'patron', 'boss', 'sponsorise', 'amour'].includes(f))],
  veteran: ['« Le vétéran » : trois PVT, sans patron ni visa de couple', (e, c, r) => r.veteran && (r.e.pvtFaits !== 3 || r.e.contrat || r.e.visa || r.e.an < 3)],
  resident: ['Résident : jamais avant la 3e année', (e, c, r) => r.e.resident && r.e.an < 3],
  niveau: ['Résident : jamais avant le niveau 20', (e, c, r) => r.e.resident && M.PROFILS[e.profil].n20 > r.e.an],
  patron: ['« Le patron » et la fin boss : seulement si résident, avec une entreprise', (e, c, r) => r.pretes.some(f => f === 'patron' || f === 'boss') && !(r.e.resident && r.e.boite)],
  boss: ['Fin boss : rien en cours avec la police, et l’ombre cette année-là', (e, c, r) => r.boss && (c.ombre === 'non' || r.e.reseau !== 2 || c.police === 'casier')],
  fantome: ['« Le fantôme » : une année entière sans papiers, et un vrai non', (e, c, r) => r.pretes.includes('fantome') && !(e.sp && r.e.sp && c.sortie === 'refuse')],
  baron: ['« Le baron » : jamais avec un travail classique', (e, c, r) => r.pretes.includes('baron') && c.travail !== 'non'],
  revenant: ['« Le revenant » : poste perdu, puis papiers retrouvés', (e, c, r) => r.pretes.includes('revenant') && !(r.e.perdu && r.e.aEteSP && !r.e.sp)],
  attrape: ['« Attrapé » : seulement sans papiers. « Grillé » : seulement en règle', (e, c, r) => (r.fin === 'attrape' && !e.sp) || (r.fin === 'grille' && e.sp)],
  sponsor: ['« Le sponsorisé » : un patron encore actif, et la dernière mission', (e, c, r) => r.pretes.includes('sponsorise') && !(r.e.contrat && r.e.finale)],
  amour: ['« Par amour » : le visa accordé, et toujours ensemble', (e, c, r) => r.pretes.includes('amour') && !(r.e.visa && r.e.couple)],
  une: ['On ne rejoue jamais la fin boss ni « Le fantôme »', (e, c, r) => (r.boss && e.bossVu) || (r.immediate && e.fantomeVu)]
};
const fautes = {}, seul = new Set(), casier = new Set(), issues = new Map();
let fort = 99;
const g = M.explorer((e, c, r, s) => {
  for (const k in R) if (R[k][1] && R[k][1](e, c, r)) fautes[k] = (fautes[k] || 0) + 1;
  let v = issues.get(s); if (v === undefined) issues.set(s, v = false);
  if (!v && r.pretes && r.pretes.some(f => f !== 'fantome')) issues.set(s, true);
});
const t = Date.now(); let s; while (!(s = g.next()).done);
const res = s.value, FINS = ['retour', 'veteran', 'sponsorise', 'chezsoi', 'amour', 'patron', 'double', 'baron', 'fantome', 'revenant', 'grille', 'attrape', 'boss'];
const manque = FINS.filter(f => !res.fins[f]); if (manque.length) fautes.fins = manque.length;
const bloquees = [...issues.values()].filter(v => !v).length; if (bloquees) fautes.sansIssue = bloquees;
const out = {
  situations: res.situations, annees: res.annees,
  verifs: Object.entries(R).map(([k, v]) => ({ nom: v[0], fautes: fautes[k] || 0 })),
  fins: Object.fromEntries(FINS.filter(f => res.fins[f]).map(f => [f, { an: res.fins[f].tot, profil: res.fins[f].chemin.profil, choix: M.deplier(res.fins[f].chemin) }])),
  stations: Object.fromEntries(Object.entries(res.stations).map(([k, ch]) => [k, { profil: ch.profil, choix: M.deplier(ch) }])),
  liens: Object.keys(res.liens), ensemble: Object.keys(res.ensemble)
};
fs.writeFileSync(__dirname + '/resultats.json', JSON.stringify(out));
console.log(`${out.annees.toLocaleString('fr')} années jouées, ${out.situations.toLocaleString('fr')} situations, ${Math.round((Date.now() - t) / 1000)} s`);
for (const v of out.verifs) console.log(v.fautes ? 'RATÉ ' + v.fautes : 'OK', '·', v.nom);
console.log('Fins :', FINS.map(f => f + ' ' + (out.fins[f] ? 'année ' + out.fins[f].an : 'IMPOSSIBLE')).join(', '));
console.log(out.ensemble.length, 'mélanges de fins prêtes ensemble');
process.exit(Object.keys(fautes).length ? 1 : 0);
