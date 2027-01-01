# Prix et équilibrage

Copie du tableau « Brisbane 3D, prix et équilibrage » du 30 décembre 2026, prise le 1er janvier 2027. Le fichier avec les calculs est `prix-et-equilibrage.xlsx`, à côté.

**« À discuter » veut dire pas encore validé à deux.** Seules les lignes « OK » sont décidées. Les heures, les niveaux et les pertes dues à la police sont des estimations. Le tableau compte 30 h de jeu par an, la catégorie 1 en compte 35 (voir D1 dans `questions-ouvertes.md`). Les écarts sont en proportion : -0,93 veut dire 93 % de moins.

## Ce qui a changé depuis cette copie

Le 1er janvier 2027, Gaspard a validé des montants qui **remplacent** ceux du tableau « Légendaires » et des lignes « La double vie » et « Le baron ». Les calculs et le fichier Excel n'ont pas été refaits.

| Élément | Dans la grille | Maintenant |
| --- | --- | --- |
| Le Grossiste, entrée | 25 000 $ | **Gratuit.** Investissement unique de 25 000 $ à part, 50 000 $ de bénéfice possible |
| Amar | Cote 2,5, deux conseils sur trois | Cote 15, 3 000 $ au maximum. Puis 50 %, cote 2, 1 000 $ au maximum |
| Le Recruteur | Pas de grosse somme | Directeur à 600 $ par journée travaillée |
| Penthouse | À voir plus tard | 35 000 $ ou 50 000 $, 500 $ nets par journée, revente à 80 % du prix payé |

Le détail est en [catégorie 11](categorie-11-economie.md).

## Prix

| Élément | Actuel ($) | Proposé ($) | Écart | Décision | Notre prix ($) | Pourquoi | Famille | Fichier |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Course Tour du Botanique, victoire | 1500 | 100 | -0.93 | À discuter |  | Rejouable sans limite aujourd’hui. Une seule course payée par jour. | Courses | epreuves.js |
| Course Le Grand Centre, victoire | 4000 | 150 | -0.96 | À discuter |  | Idem. | Courses | epreuves.js |
| Course La Boucle de la Gare, victoire | 8000 | 200 | -0.97 | À discuter |  | Idem. | Courses | epreuves.js |
| Course La Traversée, victoire | 15000 | 300 | -0.98 | À discuter |  | Idem. | Courses | epreuves.js |
| Course Brisbane Express, victoire | 30000 | 450 | -0.98 | À discuter |  | Idem. Reste sous la journée d’un chef d’équipe. | Courses | epreuves.js |
| Course Tour du Botanique, 1re victoire | 3000 | 300 | -0.9 | À discuter |  | Reste le gros moment, sans payer toute la suite du jeu. | Courses | epreuves.js |
| Course Le Grand Centre, 1re victoire | 8000 | 600 | -0.93 | À discuter |  | Reste le gros moment, sans payer toute la suite du jeu. | Courses | epreuves.js |
| Course La Boucle de la Gare, 1re victoire | 16000 | 1200 | -0.93 | À discuter |  | Reste le gros moment, sans payer toute la suite du jeu. | Courses | epreuves.js |
| Course La Traversée, 1re victoire | 30000 | 2000 | -0.93 | À discuter |  | Reste le gros moment, sans payer toute la suite du jeu. | Courses | epreuves.js |
| Course Brisbane Express, 1re victoire | 60000 | 3500 | -0.94 | À discuter |  | Reste le gros moment, sans payer toute la suite du jeu. | Courses | epreuves.js |
| Course Le Grand Centre, inscription | 100 | 20 | -0.8 | À discuter |  | Suit la baisse des primes. | Courses | epreuves.js |
| Course La Boucle de la Gare, inscription | 250 | 40 | -0.84 | À discuter |  | Suit la baisse des primes. | Courses | epreuves.js |
| Course La Traversée, inscription | 500 | 60 | -0.88 | À discuter |  | Suit la baisse des primes. | Courses | epreuves.js |
| Course Brisbane Express, inscription | 1000 | 100 | -0.9 | À discuter |  | Suit la baisse des primes. | Courses | epreuves.js |
| Plonge, un service | 120 | 120 | 0 | À discuter |  | 2 services par jour de jeu au maximum. | Travail légal | vie.js |
| Chantier, une journée | 180 | 300 | 0.67 | À discuter |  | 1 journée par jour de jeu. Une journée doit battre 2 services de plonge. | Travail légal | vie.js |
| Livraison de repas, minimum | 15 | 15 | 0 | À discuter |  | Reste un complément, sans limite par jour. | Travail légal | vie.js |
| Livraison de repas, maximum | 30 | 30 | 0 | À discuter |  | Reste un complément, sans limite par jour. | Travail légal | vie.js |
| Uber, course maximum hors pourboire | 65 | 40 | -0.38 | À discuter |  | Reste un complément : à 65 $, rouler rapportait plus qu’être chef d’équipe. | Travail légal | travail.js |
| Ferme, contrat 2 jours | 320 | 240 | -0.25 | À discuter |  | Une récolte compte comme la journée de travail. | Travail légal | vie.js |
| Ferme, contrat 7 jours | 560 | 420 | -0.25 | À discuter |  | Une récolte compte comme la journée de travail. | Travail légal | vie.js |
| Ferme, contrat 14 jours | 1540 | 980 | -0.36 | À discuter |  | 2 récoltes, donc 2 journées de travail. | Travail légal | vie.js |
| Ferme, contrat 30 jours | 1800 | 1200 | -0.33 | À discuter |  | 3 récoltes, donc 3 journées de travail. | Travail légal | vie.js |
| Ferme, contrat 88 jours | 3960 | 2640 | -0.33 | À discuter |  | 6 récoltes, donc 6 journées de travail. | Travail légal | vie.js |
| Chantier, prime à 4 missions | 500 | 150 | -0.7 | À discuter |  | Récompense de progression, pas un salaire. | Carrières | carriere.js |
| Chantier, prime à 10 missions | 2500 | 600 | -0.76 | À discuter |  | Idem. | Carrières | carriere.js |
| Chantier, équipe, net tous les 3 jours | 1500 | 150 | -0.9 | À discuter |  | Un complément, plus un salaire à ne rien faire. 3 équipes au maximum. | Carrières | carriere.js |
| Uber, prime à 4 missions | 400 | 125 | -0.69 | À discuter |  | Récompense de progression, pas un salaire. | Carrières | carriere.js |
| Uber, prime à 10 missions | 2000 | 500 | -0.75 | À discuter |  | Idem. | Carrières | carriere.js |
| Uber, équipe, net tous les 3 jours | 1200 | 125 | -0.9 | À discuter |  | Un complément, plus un salaire à ne rien faire. 3 équipes au maximum. | Carrières | carriere.js |
| Livraison, prime à 4 missions | 250 | 75 | -0.7 | À discuter |  | Récompense de progression, pas un salaire. | Carrières | carriere.js |
| Livraison, prime à 10 missions | 1200 | 300 | -0.75 | À discuter |  | Idem. | Carrières | carriere.js |
| Livraison, équipe, net tous les 3 jours | 800 | 90 | -0.89 | À discuter |  | Un complément, plus un salaire à ne rien faire. 3 équipes au maximum. | Carrières | carriere.js |
| Restauration, prime à 4 missions | 300 | 100 | -0.67 | À discuter |  | Récompense de progression, pas un salaire. | Carrières | carriere.js |
| Restauration, prime à 10 missions | 1500 | 400 | -0.73 | À discuter |  | Idem. | Carrières | carriere.js |
| Restauration, équipe, net tous les 3 jours | 900 | 100 | -0.89 | À discuter |  | Un complément, plus un salaire à ne rien faire. 3 équipes au maximum. | Carrières | carriere.js |
| Ferme, prime à 4 missions | 400 | 125 | -0.69 | À discuter |  | Récompense de progression, pas un salaire. | Carrières | carriere.js |
| Ferme, prime à 10 missions | 2000 | 500 | -0.75 | À discuter |  | Idem. | Carrières | carriere.js |
| Ferme, équipe, net tous les 3 jours | 1300 | 135 | -0.9 | À discuter |  | Un complément, plus un salaire à ne rien faire. 3 équipes au maximum. | Carrières | carriere.js |
| Colis, prime à 4 missions | 400 | 125 | -0.69 | À discuter |  | Récompense de progression, pas un salaire. | Carrières | carriere.js |
| Colis, prime à 10 missions | 2000 | 500 | -0.75 | À discuter |  | Idem. | Carrières | carriere.js |
| Colis, équipe, net tous les 3 jours | 1400 | 130 | -0.91 | À discuter |  | Un complément, plus un salaire à ne rien faire. 3 équipes au maximum. | Carrières | carriere.js |
| Mickey et Mo, prime à 4 missions | 600 | 150 | -0.75 | À discuter |  | Récompense de progression, pas un salaire. | Carrières | carriere.js |
| Mickey et Mo, prime à 10 missions | 3000 | 750 | -0.75 | À discuter |  | Idem. | Carrières | carriere.js |
| Mickey et Mo, équipe, net tous les 3 jours | 1600 | 150 | -0.91 | À discuter |  | Un complément, plus un salaire à ne rien faire. 3 équipes au maximum. | Carrières | carriere.js |
| Embaucher une équipe | 0 | 900 | nouveau | À discuter |  | Gratuit aujourd’hui. Remboursé en 6 à 10 versements. | Carrières | carriere.js |
| Mission Le paquet | 600 | 80 | -0.87 | À discuter |  | 2 missions payées par jour de jeu. La 1re fois paie ×3. | Missions Mickey et Mo | travail.js |
| Mission L’ardoise | 1200 | 120 | -0.9 | À discuter |  | Idem. | Missions Mickey et Mo | travail.js |
| Mission La tournée | 1800 | 160 | -0.91 | À discuter |  | Idem. | Missions Mickey et Mo | travail.js |
| Mission Rupture de stock | 900 | 80 | -0.91 | À discuter |  | Idem. | Missions Mickey et Mo | travail.js |
| Mission Les gars d’en face | 1500 | 120 | -0.92 | À discuter |  | Idem. | Missions Mickey et Mo | travail.js |
| Mission Le gros coup | 4000 | 240 | -0.94 | À discuter |  | Idem. La mieux payée. | Missions Mickey et Mo | travail.js |
| Filon Restauration (Jack), minimum | 170 | 130 | -0.24 | À discuter |  | Compte comme un service. | Filons | filons.js |
| Filon Restauration (Jack), maximum | 230 | 170 | -0.26 | À discuter |  | Compte comme un service. | Filons | filons.js |
| Filon Chantier (Jack), minimum | 240 | 320 | 0.33 | À discuter |  | Un peu mieux qu’un chantier normal. Compte comme la journée de travail. | Filons | filons.js |
| Filon Chantier (Jack), maximum | 310 | 380 | 0.23 | À discuter |  | Idem. | Filons | filons.js |
| Filon Ferme 4 jours (Jack), minimum | 640 | 400 | -0.38 | À discuter |  | Aligné sur les nouveaux contrats de ferme. | Filons | filons.js |
| Filon Ferme 4 jours (Jack), maximum | 760 | 480 | -0.37 | À discuter |  | Aligné sur les nouveaux contrats de ferme. | Filons | filons.js |
| Filon Déménagement (Maya), minimum | 280 | 150 | -0.46 | À discuter |  | Un coup de main payé en cash. | Filons | filons.js |
| Filon Déménagement (Maya), maximum | 400 | 200 | -0.5 | À discuter |  | Idem. | Filons | filons.js |
| Filon Épave (Ghost), minimum | 900 | 180 | -0.8 | À discuter |  | Trop payé pour un trajet. | Filons | filons.js |
| Filon Épave (Ghost), maximum | 1500 | 280 | -0.81 | À discuter |  | Trop payé pour un trajet. | Filons | filons.js |
| Filon Livraison chronométrée (Vince), minimum | 420 | 150 | -0.64 | À discuter |  | Mieux payé qu’un repas, sans casser les métiers. | Filons | filons.js |
| Filon Livraison chronométrée (Vince), maximum | 650 | 220 | -0.66 | À discuter |  | Mieux payé qu’un repas, sans casser les métiers. | Filons | filons.js |
| Filon Pari sur une course (Vince), minimum | 900 | 200 | -0.78 | À discuter |  | S’ajoute à la prime de la course. | Filons | filons.js |
| Filon Pari sur une course (Vince), maximum | 1600 | 300 | -0.81 | À discuter |  | S’ajoute à la prime de la course. | Filons | filons.js |
| Filon Caisse à reprendre (Vince), minimum | 1200 | 200 | -0.83 | À discuter |  | Risqué, donc encore bien payé. | Filons | filons.js |
| Filon Caisse à reprendre (Vince), maximum | 1800 | 300 | -0.83 | À discuter |  | Risqué, donc encore bien payé. | Filons | filons.js |
| Filon Visite privée (Marcus), minimum | 350 | 120 | -0.66 | À discuter |  | Le vrai gain est l’appartement débloqué. | Filons | filons.js |
| Filon Visite privée (Marcus), maximum | 600 | 180 | -0.7 | À discuter |  | Le vrai gain est l’appartement débloqué. | Filons | filons.js |
| Filon Chauffeur privé (Marcus), minimum | 300 | 180 | -0.4 | À discuter |  | Mieux payé qu’Uber. | Filons | filons.js |
| Filon Chauffeur privé (Marcus), maximum | 480 | 240 | -0.5 | À discuter |  | Idem. | Filons | filons.js |
| Filon Palace (Dylan), minimum | 360 | 200 | -0.44 | À discuter |  | Mieux payé qu’un service normal. Compte comme un service. | Filons | filons.js |
| Filon Palace (Dylan), maximum | 480 | 280 | -0.42 | À discuter |  | Idem. | Filons | filons.js |
| Filon Mission privée (Dylan), minimum | 1900 | 250 | -0.87 | À discuter |  | Reste le filon le mieux payé. | Filons | filons.js |
| Filon Mission privée (Dylan), maximum | 2800 | 350 | -0.88 | À discuter |  | Reste le filon le mieux payé. | Filons | filons.js |
| Atelier niveau 1, achat | 15000 | 3000 | -0.8 | À discuter |  | Prix baissé, car il rapporte moins. | Clandestin | ombre.js |
| Atelier niveau 2, achat | 40000 | 7000 | -0.82 | À discuter |  | Idem. | Clandestin | ombre.js |
| Atelier niveau 3, achat | 100000 | 15000 | -0.85 | À discuter |  | Idem. | Clandestin | ombre.js |
| Atelier, gain par client et par jour | 110 | 8 | -0.93 | À discuter |  | 45 clients rapportaient 4 950 $ par jour. Ce serait 360 $. | Clandestin | ombre.js |
| Four, ouverture | 2500 | 8000 | 2.2 | À discuter |  | Débloqué au niveau 18, donc un vrai investissement. | Clandestin | four.js |
| Cocaïne, prix d’achat | 110 | 140 | 0.27 | À discuter |  | Marge trop forte avec un four. | Clandestin | drogue.js |
| Meth, prix d’achat | 42 | 52 | 0.24 | À discuter |  | Idem. | Clandestin | drogue.js |
| Four, salaire d’un guetteur ou rabatteur par jour | 120 | 110 | -0.08 | À discuter |  | Le four vendra deux fois moins vite. | Clandestin | four.js |
| Voiture volée à la casse, tous modèles | 767 | 200 | -0.74 | À discuter |  | Un seul prix. Actuel : moyenne des 3 modèles (550 à 950 $). Une par jour de jeu. | Clandestin | roues.js |
| Prêteur, 1er emprunt | 1000 | 1000 | 0 | À discuter |  | Un prêt ne doit pas suffire à payer un légendaire. | Clandestin | ombre.js |
| Prêteur, 2e emprunt | 3000 | 2500 | -0.17 | À discuter |  | Un prêt ne doit pas suffire à payer un légendaire. | Clandestin | ombre.js |
| Prêteur, 3e emprunt | 8000 | 5000 | -0.38 | À discuter |  | Un prêt ne doit pas suffire à payer un légendaire. | Clandestin | ombre.js |
| Prêteur, 4e emprunt | 20000 | 10000 | -0.5 | À discuter |  | Un prêt ne doit pas suffire à payer un légendaire. | Clandestin | ombre.js |
| Lingot d’or, revente | 9000 | 1500 | -0.83 | À discuter |  | Belle trouvaille, mais plus un mois de travail. | Objets | trade.js |
| Montre de luxe, revente | 3500 | 600 | -0.83 | À discuter |  | Belle trouvaille, mais plus un mois de travail. | Objets | trade.js |
| Bague ancienne, revente | 2300 | 600 | -0.74 | À discuter |  | Belle trouvaille, mais plus un mois de travail. | Objets | trade.js |
| Statuette ancienne, revente | 1700 | 450 | -0.74 | À discuter |  | Belle trouvaille, mais plus un mois de travail. | Objets | trade.js |
| Carte de collection, revente | 1300 | 350 | -0.73 | À discuter |  | Belle trouvaille, mais plus un mois de travail. | Objets | trade.js |
| MacBook, revente | 950 | 250 | -0.74 | À discuter |  | Les colis de Ghost rapportaient environ 1 500 $. Ce serait environ 500 $. | Objets | trade.js |
| Sac de créateur, revente | 850 | 250 | -0.71 | À discuter |  | Idem. | Objets | trade.js |
| Drone, revente | 700 | 200 | -0.71 | À discuter |  | Idem. | Objets | trade.js |
| Chaîne en or, revente | 600 | 180 | -0.7 | À discuter |  | Idem. | Objets | trade.js |
| Téléphone dernier cri, revente | 450 | 130 | -0.71 | À discuter |  | Idem. | Objets | trade.js |
| Console de jeux, revente | 420 | 120 | -0.71 | À discuter |  | Idem. | Objets | trade.js |
| Tablette, revente | 300 | 90 | -0.7 | À discuter |  | Idem. | Objets | trade.js |
| Guitare, revente | 210 | 100 | -0.52 | À discuter |  | Idem. | Objets | trade.js |
| Téléphone, revente | 120 | 60 | -0.5 | À discuter |  | Idem. | Objets | trade.js |
| Logement niveau 1 : lit en hostel, une nuit | 40 | 40 | 0 | À discuter |  | Même prix dans tous les hostels, soit 280 $ par semaine. Maya peut avoir une remise. | Logement et visa | vie.js |
| Logement niveau 2 : planque standard, par semaine | 1 200 à 3 000 | 800 | regroupé | À discuter |  | Petites et moyennes planques au même prix : Felix Street, Mary Street, Spring Hill, South Bank, Suite des Jardins. Vers le niveau 8. | Logement et visa | vie.js |
| Logement niveau 3 : planque haut niveau, par semaine | 8000 | 2500 | -0.69 | À discuter |  | Skytower et Villa sur le toit. Vers le niveau 20. Le penthouse sera vu plus tard. | Logement et visa | vie.js |
| Électricité et internet, par planque et par semaine | 80 | 80 | 0 | À discuter |  | Correct. | Logement et visa | vie.js |
| Téléphone, par semaine | 30 | 30 | 0 | À discuter |  | Correct. | Logement et visa | vie.js |
| Renouvellement du visa | 650 | 650 | 0 | À discuter |  | Correct. | Logement et visa | vie.js |
| Motos, achat | 6500 | 3500 | -0.46 | À discuter |  | Le premier véhicule à soi. | Voitures | mode.js |
| Voitures de base, achat | 9 000 à 34 000 | 12000 | regroupé | À discuter |  | Même prix pour toutes : MX-5, A 45, GR Corolla, Série 4, X3. | Voitures | mode.js |
| Supercars, achat | 62 000 à 320 000 | 60000 | regroupé | À discuter |  | Même prix pour toutes : M4, AMG, R8, SLS, F458, Huracán, R8 évolution. | Voitures | mode.js |
| Moto, location par jour | 120 | 70 | -0.42 | À discuter |  | Suit la baisse des revenus. | Voitures | roues.js |
| Voiture de base, location par jour | 220 à 480 | 150 | regroupé | À discuter |  | Même prix pour toutes. | Voitures | roues.js |
| Supercar, location par jour | 1 800 à 3 500 | 700 | regroupé | À discuter |  | Même prix pour toutes. | Voitures | roues.js |

## Règles

| Règle | Aujourd’hui | Proposé | Décision | Pourquoi | Fichier |
| --- | --- | --- | --- | --- | --- |
| Course gagnée | Payée à chaque fois | 1 seule course payée par jour de jeu | À discuter | C’est la plus grosse fuite d’argent du jeu. | epreuves.js |
| Dormir | Énergie remplie à volonté | 1 nuit complète par jour de jeu | À discuter | Sans ça, l’énergie ne limite aucun métier. | vie.js |
| Missions Mickey et Mo | Rejouables toutes les 8 min | 2 missions payées par jour de jeu | À discuter | Empêche de refaire le gros coup en boucle. | travail.js |
| Hausse de salaire des carrières légales | ×1,3 puis ×1,6 | Pas de changement | À discuter | Le travail légal doit rester la voie solide. | carriere.js |
| Hausse pour colis et missions | ×1,3 puis ×1,6 | ×1,15 puis ×1,3 | À discuter | Le clandestin garde son avantage par la prime, pas par la hausse. | carriere.js |
| Déléguer un métier | Après 10 missions, gratuit | Niveau 12 et 25 missions, payant, 3 équipes maximum | À discuter | Sans niveau minimum, 25 courses Uber ou livraisons suffiraient en 2 ou 3 jours de jeu. | carriere.js |
| Revenus passifs | Versés tout seuls | S’arrêtent si on ne passe pas récolter pendant 3 jours | À discuter | Garde une raison de jouer. L’atelier fonctionne déjà comme ça. | carriere.js |
| Filons payés | Pas de limite par jour | 1 par jour de jeu | À discuter | Ils restent un bon plan, pas un métier. | filons.js |
| Bonus de confiance des filons | 1 / 1,1 / 1,25 / 1,4 / 1,6 | 1 / 1,05 / 1,1 / 1,2 / 1,3 | À discuter | La confiance ouvre surtout des portes. | filons.js |
| Bonus or, urgent, surveillé, soirée | ×1,8 / ×1,4 / ×1,25 / ×1,25 | ×1,4 / ×1,2 / ×1,15 / ×1,1 | À discuter | Cumulés, ils montent à ×5 aujourd’hui. | filons.js |
| Cumul maximum des bonus de filon | Aucun plafond | ×2 | À discuter | Une mission privée peut payer 14 112 $ aujourd’hui, 700 $ au maximum ensuite. | filons.js |
| Voitures à la casse | 1 toutes les 3 min | 1 par jour de jeu | À discuter | Rapportait environ 6 100 $ par jour. | roues.js |
| Vitesse de vente du four | 45 s par vendeur | 180 s par vendeur | À discuter | Garde le four rentable sans écraser le reste. | four.js |
| Mises aux jeux | Limitées par ton argent | 500 $ par partie, 20 $ au keno | À discuter | Évite de doubler sa mise à l’infini. | rules.js |
| Année de visa | 146 h de jeu | 30 h de jeu, donc 1 mois de visa = 2 h 30 de jeu | À discuter | Idée déjà notée sur la page « Tes vies à Brisbane ». La ferme continue de compter en jours de visa. | vie.js |
| Le Baron et le quota de 15 g | 15 g par semaine jusqu’au niveau 9 | Autoriser les petits boulots avant le niveau 10 | À discuter | 15 g rapportent environ 180 $ par semaine, alors que le dortoir en coûte 280. | à créer |
| Nom du légendaire Grossiste | Zack est déjà « le grossiste » | Choisir un autre titre | À discuter | Sinon les joueurs vont confondre les deux. | contacts.js |
| Filon de Maya sur le logement | 7 nuits en chambre privée, à moitié prix environ | 7 nuits en lit d’hostel pour environ 125 à 170 $ au lieu de 280 $ | OK | Valable dans tous les hostels. La chambre privée disparaît, les 3 filons de Maya restent. | filons.js |
| Travail par jour de jeu | Pas de limite | 1 journée de chantier, ou 2 services, ou 1 récolte | À discuter | C’est le rythme de la page « Tes vies à Brisbane ». Livraisons et Uber restent libres. | vie.js |
| Le Grossiste | N’existe pas encore | À partir de la 2e année et du niveau 14 | OK | Décision prise : pas de Grossiste pendant la 1re année. | à créer |
| Niveau 20 | N’existe pas encore | À partir de la 2e année | OK | Décision prise : la planque haut niveau et le quota de 100 g arrivent ensuite. | à créer |
| Filon « objet de collection » de Marcus | Gain sans plafond | 500 $ de gain au maximum | À discuter | Avec la confiance, il dépassait tous les autres filons. | filons.js |
| Extras cumulés dans la même journée | Pas de limite | 2 extras payés par jour de jeu, en comptant ensemble courses, missions, filons et casse | À discuter | Sans ça, un joueur qui enchaîne tout gagnerait environ 1 570 $ par jour en plus de son travail. | à créer |
| Ouvrir une entreprise | N’existe pas encore | Niveau 12, à partir du 11e mois de la 1re année, et 20 000 $ | À discuter | Seul un joueur qui a bien mis de côté y arrive avant la 2e année. La 2e entreprise reste au niveau 25, en 3e année. | à créer |
| Atelier clandestin | Dès 4 fausses fiches et 15 000 $ | Niveau 14 et 2e année au minimum | À discuter | Son prix baisse à 3 000 $, donc il lui faut un niveau minimum. | ombre.js |

## Arbre des choix

- Dépenses par jour, lit en hostel ($) : 69.29
- Dépenses par jour, planque standard ($) : 155
- Dépenses par jour, planque haut niveau ($) : 397.86
- Journées de 24 min dans une année de visa de 30 h : 75
- Part des gains de la rue qui reste après la police (estimation) : 0.8

| Fin | Argent fin année 1 ($) | Argent fin année 2 ($) | Argent fin année 3 ($) | Gains par jour, année 1 | Gains par jour, année 2 | Gains par jour, année 3 | Dépenses par jour, année 1 | Dépenses par jour, année 2 | Dépenses par jour, année 3 | Gros achats, année 1 | Gros achats, année 2 | Gros achats, année 3 | Ce qui est compté |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Le retour | 21228.57 |  |  | 399 |  |  | 129.29 |  |  | 0 |  |  | Travail légal, puis l’avion. |
| Le vétéran | 21228.57 | 44953.57 | 68678.57 | 399 | 480 | 480 | 129.29 | 155 | 155 | 0 | 650 | 650 | Chef d’équipe, 2 renouvellements de visa. La ferme rapporte presque autant qu’une journée de chantier. |
| Le sponsorisé | 21228.57 | 43603.57 | 67978.57 | 399 | 480 | 480 | 129.29 | 155 | 155 | 0 | 2000 | 0 | Chef d’équipe, dossier de sponsor. |
| Chez toi | 21228.57 | 43603.57 | 62978.57 | 399 | 480 | 480 | 129.29 | 155 | 155 | 0 | 2000 | 5000 | Sponsor, puis PR. |
| Par amour | 21228.57 | 40603.57 | 59978.57 | 399 | 480 | 480 | 129.29 | 155 | 155 | 0 | 5000 | 5000 | Dossier de couple, puis PR. |
| Le patron | 1228.57 | 42353.57 | 50014.29 | 399 | 730 | 1100 | 129.29 | 155 | 397.86 | 20000 | 2000 | 45000 | 1re entreprise à la fin de la 1re année, puis sponsor, puis PR et 2e entreprise. |
| La double vie | 24142.86 | 55464.14 | 119550.57 | 437.86 | 1039.28 | 1252.34 | 129.29 | 155 | 397.86 | 0 | 35000 | 0 | Chef d’équipe, weed, une mission par jour, puis Grossiste (25 000 $) et four (8 000 $). |
| Le baron | 18537.86 | 30809.14 | 73845.57 | 363.12 | 767.28 | 980.34 | 129.29 | 155 | 397.86 | 0 | 33650 | 650 | Petits boulots jusqu’au niveau 10, puis la rue seulement. |
| Grillé | 24142.86 | 0 |  | 437.86 |  |  | 129.29 |  |  | 0 |  |  | Exemple d’une arrestation en 2e année : tout est saisi. |
| Le fantôme | 21228.57 | 31203.57 | 41178.57 | 399 | 288 | 288 | 129.29 | 155 | 155 | 0 | 0 | 0 | Travail au noir, 40 % de moins. |
| L’ombre | 21228.57 | 44917.86 | 68607.14 | 399 | 470.86 | 470.86 | 129.29 | 155 | 155 | 0 | 0 | 0 | Sans papiers : weed et missions, cash seulement. |
| Le revenant | 21228.57 | 31203.57 | 28178.57 | 399 | 288 | 288 | 129.29 | 155 | 155 | 0 | 0 | 13000 | Travail au noir, puis Priya (8 000 $) et PR (5 000 $). |
| Attrapé | 21228.57 | 0 |  | 399 |  |  | 129.29 |  |  | 0 |  |  | Exemple d’un contrôle raté en 2e année : fin du jeu. |

## Gains par jour

- Référence : une journée de chef d’équipe ($) : 480
- Épargne d’un chef d’équipe par heure de jeu, en planque standard ($) : 812.5
- Nourriture par jour, estimation ($) : 25

| Activité | Aujourd’hui ($) | Proposé ($) | Proposé / référence | Fois par jour, avant | Fois par jour, après | Hypothèse |
| --- | --- | --- | --- | --- | --- | --- |
| Plonge, débutant | 480 | 240 | 0.5 | 4 | 2 | 2 services par jour après la nouvelle règle. |
| Chantier, ouvrier qualifié | 585 | 390 | 0.81 | 2.5 | 1 | 1 journée par jour après la nouvelle règle. |
| Chantier, chef d’équipe | 720 | 480 | 1 | 2.5 | 1 | Idem. |
| Livraison de repas, débutant | 270 | 270 | 0.56 | 12 | 12 | Toute la journée à livrer, environ 2 min par repas. |
| Courses déjà gagnées une fois | 56650 | 350 | 0.73 | 1 | 1 | Avant : les 5 courses une fois chacune. Après : Brisbane Express seulement. |
| Missions Mickey et Mo, rang maximum | 16000 | 520 | 1.08 | 1 | 1 | Avant : les 6 une fois chacune. Après : les 2 mieux payées. |
| Filons, confiance maximum | 9960.62 | 500.51 | 1.04 | 1 | 1 | Avant : mission privée et caisse. Après : mission privée seule. Moyenne avec les bonus. |
| Voitures volées à la casse | 6136 | 200 | 0.42 | 8 | 1 | Un seul prix pour tous les modèles. |
| Four, cocaïne, équipe complète | 6824 | 346 | 0.72 | 128 | 32 | Avant les descentes de police, qui prennent la caisse et le stock. |
| Atelier clandestin complet | 4950 | 360 | 0.75 | 1 | 1 | 45 clients. Une récolte sur huit environ fait perdre 30 % des clients. |
| Équipes, revenu passif | 2900 | 145 | 0.3 | 1 | 1 | Avant : les 7 métiers. Après : les 3 meilleurs. |
| Le même four avec le Grossiste |  | 794 | 1.65 |  | 32 | Le Grossiste vend 10 % moins cher. À partir de la 2e année. |
| Vente de weed, quota de 15 g par semaine |  | 25.71 | 0.05 |  | 15 | Grammes par semaine. Niveaux 1 à 9. |
| Vente de weed, quota de 40 g par semaine |  | 68.57 | 0.14 |  | 40 | Grammes par semaine. Niveau 10. |
| Vente de weed, quota de 100 g par semaine |  | 171.43 | 0.36 |  | 100 | Grammes par semaine. Niveau 20. |
| 1re entreprise, bénéfice net |  | 250 | 0.52 |  | 1 | Achat 20 000 $. Niveau 12, à partir du 11e mois. Remboursée en 32 h de jeu. |
| 2e entreprise, bénéfice net |  | 450 | 0.94 |  | 1 | Achat 40 000 $. Niveau 25. |

## Légendaires

| Personnage | Niveau | Prix d’entrée ($) | Heures d’épargne, chef d’équipe | Heures d’épargne, chef et 1 filon par jour | Ce qu’il apporte | Limite à garder | Décision |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Le Grossiste (autre nom à trouver) | 14 | 25000 | 30.77 | 12.11 | Marchandise 10 % moins chère : le four rapporte plus du double. Le contact est gratuit, l’accès est payant. | Seulement à partir de la 2e année. Jamais de contact perdu si le joueur ne peut pas payer. | À discuter |
| Amar, Pompette | 15 | 3000 | 3.69 | 1.45 | Un seul pari : 3 conseils, 2 vrais. Gagné : ×2,5, soit 4 500 $ net. | Mise maximum de 3 000 $, une fois par partie, résultat sauvegardé. | À discuter |
| Le Recruteur | 16 | 0 | 0 | 0 | Emplois payés 20 % de plus et un sponsor. Prime unique de 500 $. | Pas de grosse somme : son vrai cadeau est le visa. | À discuter |
| Fantôme immobilier, studio | 18 | 10000 | 12.31 | 4.85 | 100 $ net par jour. Remboursé en 40 h de jeu. | Revente à 80 % du prix, après 7 jours au moins. | À discuter |
| Fantôme immobilier, appartement | 18 | 20000 | 24.62 | 9.69 | 190 $ net par jour. Remboursé en 42 h de jeu. | Idem, avec parfois une semaine sans locataire. | À discuter |
| Fantôme immobilier, penthouse | 18 |  |  |  | À voir plus tard. |  | À discuter |

## Niveaux

| Niveau | Atteint vers (h de jeu) | Épargne par jour, légal ($) | Argent en poche, légal ($) | Travail retenu | Logement retenu | Ce qui s’ouvre | Gros achat déduit ($) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 0 | 170.71 | 1000 | Plonge | Lit en hostel | Plonge, livraison, ferme, chantier. 15 g par semaine | 0 |
| 4 | 3 | 320.71 | 2280.36 | Chantier, qualifié | Lit en hostel | Uber | 0 |
| 8 | 9 | 235 | 7091.07 | Chantier, qualifié | Planque standard | Planque standard | 0 |
| 10 | 14 | 235 | 10028.57 | Chantier, qualifié | Planque standard | 40 g par semaine | 0 |
| 12 | 22 | 325 | 14728.57 | Chef d’équipe | Planque standard | Chef d’équipe, premières équipes à envoyer, sponsor possible. 1re entreprise à partir du 11e mois (27 h 30) | 0 |
| 14 | 32 | 575 | 2203.57 | Chef d’équipe, 1 entreprise | Planque standard | 2e année. Le Grossiste, l’atelier clandestin. Achats déduits : 1re entreprise et visa | 20650 |
| 15 | 35 | 575 | 6516.07 | Chef d’équipe, 1 entreprise | Planque standard | Amar. Prescription | 0 |
| 16 | 39 | 575 | 12266.07 | Chef d’équipe, 1 entreprise | Planque standard | Le Recruteur. Chef de chantier | 0 |
| 18 | 46 | 575 | 22328.57 | Chef d’équipe, 1 entreprise | Planque standard | Fantôme immobilier. Le four | 0 |
| 20 | 52 | 477.14 | 30953.57 | Chef d’équipe, 1 entreprise, 3 équipes | Planque haut niveau | 2e année. Planque haut niveau. 100 g par semaine | 0 |
| 25 | 75 | 927.14 | 18389.29 | Idem, 2 entreprises | Planque haut niveau | 3e année. 2e entreprise. Tous les produits | 40000 |
| 30 | 100 | 927.14 | 76335.71 | Idem, 2 entreprises | Planque haut niveau | Figure de Brisbane | 0 |

## Fins

| Fin | Niveau mini | Heures de jeu mini | Coût proposé ($) | Argent en poche à la fin, achats payés ($) | Payable ? | Ce qu’il faut | Point à surveiller |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Le retour | 1 | 30 | 0 | 21228.57 | Oui | Fin de la 1re année, tu rentres. | Doit rester possible même fauché. |
| Le vétéran | 1 | 90 | 1300 | 68678.57 | Oui | 3 ans de PVT et la ferme deux fois. 2 renouvellements à 650 $. | La ferme doit rester payée assez pour vivre. |
| Le sponsorisé | 12 | 30 | 2000 | 43603.57 | Oui | Chef d’équipe et dossier de sponsor. | Niveau 12 vers 22 h, avant la fin de la 1re année : ça passe. |
| Chez toi | 12 | 60 | 7000 | 62978.57 | Oui | Sponsor, puis PR après 2 ans (5 000 $). | L’audit économique l’appelle « Chez soi ». |
| Par amour | 1 | 60 | 10000 | 59978.57 | Oui | Dossier de couple (5 000 $), puis PR (5 000 $). | La confiance doit compter plus que l’argent. |
| Le patron | 12 | 60 | 27000 | 50014.29 | Oui | 1re entreprise (20 000 $) dès la fin de la 1re année, puis sponsor et PR. | L’argent en poche est bas, car il est dans les entreprises. La 2e entreprise (40 000 $) est déjà déduite. |
| La double vie | 12 | 60 | 35000 | 119550.57 | Oui | Sponsor, Grossiste (25 000 $), four (8 000 $), casier propre. | La plus rentable, donc elle doit être la plus stressante. |
| Le baron | 25 | 75 | 34300 | 73845.57 | Oui | Grossiste (25 000 $), four (8 000 $), 2 visas, tous les produits. | Vendre doit donner une réputation de rue, sinon le niveau 25 est hors de portée. |
| Grillé | 1 | 0 | 0 | 0 | Saisi | Une arrestation de trop, avec des papiers. | Prévenir avant la dernière arrestation. |
| Le fantôme | 1 | 31 | 0 | 41178.57 | Oui | Visa fini, travail au noir, jamais contrôlé. | Au noir, −40 % : 288 $ par jour en plonge, ça couvre le dortoir. |
| L’ombre | 10 | 31 | 0 | 68607.14 | Oui | Sans papiers, trafic, cash seulement. | Absente de l’audit économique, à rajouter. |
| Le revenant | 1 | 75 | 13000 | 28178.57 | Oui | Priya (8 000 $), puis PR (5 000 $). | Priya refuse l’argent sale : prévoir comment le jeu le compte. |
| Attrapé | 1 | 30 | 0 | 0 | Saisi | Sans papiers, un contrôle raté. | Le risque doit être affiché avant. |
