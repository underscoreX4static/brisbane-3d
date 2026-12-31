# Working Holiday Maker: Brisbane Edition

Une ville 3D navigable autour de Felix Street, dans le centre de Brisbane : à pied, vue du ciel, ou au volant d'une Mazda MX-5 ou d'une Toyota GR Corolla. Pensée d'abord pour l'iPad mini en paysage.

Jouer en ligne : https://brisbane-3d.drice-mkd.workers.dev

## Jouer à plusieurs en local

```
npm install
npm run dev      # le jeu et le monde partagé sur http://localhost:8787
npm test         # les règles et le site construit, sans serveur
npm run test:monde   # dans un autre terminal, serveur allumé et monde neuf : deux joueurs simulés
```

Le site et le serveur partagé forment un seul Worker Cloudflare (`wrangler.jsonc`), mis en ligne par `npm run deploy` ou par la liaison GitHub de Cloudflare. Les parties tiennent dans l'offre gratuite. Pour n'accepter que des invités, ajoute un secret `INVITE` au Worker et partage `https://…/#invite=le-code`.

Chaque joueur a un perso, retrouvé grâce à une clé gardée dans son navigateur. Une planque n'est envoyée qu'à son propriétaire et aux potes qu'il y a amenés.

## Lancer en local, seul

```
npx serve public
```

En local, `public/` est le site tel quel, three.js vient de jsDelivr. À la mise en ligne, `tools/build.mjs` réunit tous les scripts en un seul fichier, three.js compris, et met les styles dans la page : un fichier perdu en route bloquait tout. Un `import()` doit donc nommer son fichier en toutes lettres.

## Les persos et leurs lieux

Au premier lancement, on choisit qui on joue. Chaque perso garde sa propre progression, en ligne comme en solo (sans serveur, `public/solo.js` tient le monde dans le navigateur). Noms, tenue de départ, voitures et planques : `public/persos.js`.

| Perso | À lui |
| --- | --- |
| Drice | Toute la collection, le garage Hertz de Charlotte Street, ses trois voitures de location, sept Alfa Romeo, une Beta 300 et une Porsche Cayman GT4 RS (`public/alfa.js`, `public/beta.js`, `public/porsche.js`), planque Felix Street |
| Gas | Serveur à The Star, membre des trois cercles (la grande table), planques Skytower et Mary Street |
| Mo | Trois EzyMart où il se sert gratis et relève la caisse, A 45, Série 4 Gran Coupé et X3, planque Felix Street |

En ligne, un perso est joué par une seule personne à la fois ; quand personne ne le joue, il vit sa vie en ville. Le parking et les cercles sont ouverts à tout le monde, la grande table du cercle est pour les membres. L'argent est fictif et ne s'achète pas. Aucune adresse n'est écrite dans le jeu : garde-la ainsi si les persos ressemblent à de vraies personnes.

Fortitude Valley est au nord de la première carte : `pipeline/valley.py` trace rues et immeubles dans `public/valley.json` à partir des façades de `places.json`, `public/valley.js` dessine le Prohibition, Chinatown Mall et les voies ferrées. Les noms sont écrits en lettres simples, aucun logo n’est copié. La pente du sol et la hauteur des immeubles y sont approximatives.

Déplacer une porte ou en ajouter une : la liste `WISH` de `tools/lieux.cjs`, puis `node tools/lieux.cjs`.

## Le standard, à suivre pour la suite

- **Une information, une place, et seulement si elle sert maintenant.** Haut gauche : téléphone et objectif. Haut droite : carte, vie, énergie, argent sur soi et en banque, toujours visibles (demande de l'utilisateur), et le sac (`#sacoche`), ouvert d'un seul toucher et jamais dans le téléphone. Bas milieu : ce qu'on peut faire ici (`#ctx`, et `#ctx2` s'il y a deux choix). Coins du bas : les pouces. Tout le reste est dans le téléphone. Logique dans `public/ath.js`, style dans `public/ath.css`, chargé en dernier.
- **Ajouter une action proche** : `city.fleet.near.push(() => [texte, action, genre])`. Genre `'achat'` pour manger ou boire (jamais en danger, toujours après une porte), `'bavard'` pour parler (jamais en danger), rien sinon.
- **On entre vraiment.** Un nouvel intérieur est une `Room` (`public/interieur.js`) : mêmes pouces, même corps, mêmes murs qu'ailleurs.
- **Un seul corps, en bande dessinée.** Aplats, trois tons, trait noir. Toutes les pièces (têtes, coupes, barbes, 10 hauts, 6 bas, 5 chaussures, passants) sont sculptées par `tools/persos.py` dans `public/persos-bd.bin`, puis assemblées par `public/bd.js` selon `public/look.js`. Une nouvelle coupe ou un nouveau vêtement s'ajoute dans `tools/persos.py`, jamais à la main dans le jeu. La foule (`public/people.js`) et les salles utilisent la version légère, sur le même squelette.
- **Le poids ne monte pas.** Ce qui est loin n'est pas dessiné, et la vie suit le joueur.
- **Rien de décisif côté page.** Les règles sont dans `public/rules.js`, exécutées par le serveur. Une seule bourse, en dollars du jeu (`public/money.js`).
- **Une table se joue assis.** Un nouveau jeu est une fonction de `public/rules.js` et une vue ouverte par `city.tables.open`, la même partout en ville.

Tests : `node tests/spawn.cjs` (on apparaît là où on était, une seule fois), `node tests/lancement.cjs` (démarrage sur téléphone : vieux iOS, peu de mémoire, message clair), `node tests/pace.mjs` (qualité automatique), `node tests/loin.cjs` (objets répétés : même image avant et après), `node tests/perf-a-details.cjs` (bâtiments de loin et ombres : même image, moins de triangles), `node tests/ath.cjs` (écran : rien ne se chevauche sur cinq tailles, clavier, manette), `node tests/lieux.cjs` (solo, de la porte au tapis vert), `node tests/inside.cjs` et `node tests/fuel.cjs` (intérieurs, essence), `node tests/drive.cjs` (adhérence), `node tests/race.cjs` (courses), `node tests/circulation.cjs` (circulation, voitures garées, rues fermées pendant une course), `node tests/four.cjs` (deuxième téléphone et four), `node tests/police.cjs` (police), `node tests/memoire.cjs` (places et salles quittées : la mémoire est rendue), `node tests/cle.cjs` (la clé d’un perso ne se perd jamais), `node tests/prudence.cjs` (image allégée seulement après un vrai plantage), `node tests/reprise.cjs` (mission reprise après un rechargement), `node tests/flics.cjs http://localhost:8790` (police commune, tir au volant), `node tests/talal.cjs` (Talal), `node tests/boulots.cjs` (Uber, missions, halls), `node tests/boutique.cjs` (boutiques, voitures), `node tests/ombre.cjs` (prêteur, atelier), `node tests/energie.cjs` (énergie), `node tests/vie.cjs` et `node tests/loyer.mjs` (loyers, boulots, visa), `node tests/roues.cjs` (location et vol), `node tests/drogue.cjs` (marché noir), `node tests/clope.cjs` (la clope qu’on te réclame), `node tests/valley.cjs` (les commerces de la Valley, EzyMart et 7-Eleven où l’on entre), `node tests/nuit.cjs` (la Valley la nuit : videurs, hôtesses, file), `node tests/prohibition.cjs` (le Prohibition : machines, panier, piste), `node tests/lina.cjs` (le rooftop), `node tests/streets.cjs` (Streets Beach, la nage, la longue-vue du Lina), `node tests/shots.cjs` (balles), `node tests/trade.cjs` (armurerie, revente, colis), `node tests/table21.mjs` (blackjack partagé), `node tests/fight.cjs` (bagarre), `node tests/silence.mjs` (connexions mortes), `npm test` (à plusieurs), `node tests/build.mjs`.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `public/main.js` | Monde, avatar, caméra, trafic, itinéraires, interface |
| `public/garage.js`, `public/parking.js`, `public/collection.js` | Voitures, parking souterrain, trottinettes |
| `public/car-griffe.bin` | La Gaspish GT3, dessinée par `tools/griffe.mjs` (`THREE_DIR=<dossier de three> node tools/griffe.mjs`) |
| `public/car-*.bin` | Modèles allégés par `tools/cars.mjs`, auteurs dans `public/credits.html` |
| `public/maille.js`, `public/maille-*.bin`, `public/meshopt.js` | Les mêmes voitures et les mêmes personnages, compressés avec meshoptimizer par `tools/pre-unity/meshopt.mjs`, avec moins de triangles de loin. En cas de souci, les fichiers `car-*.bin` et `persos-bd.bin` sont lus à la place. `?maille=0` pour s’en passer. **À relancer après `tools/cars.mjs`, `tools/griffe.mjs` ou `tools/persos.py`.** Test : `node tests/perf-a-maille.cjs` |
| `public/fin.js` | Matières plus fines, avec du relief, autour du joueur dans toute la ville. Calculées au démarrage. `?textures=0` pour s’en passer |
| `assets-portables/`, `tools/pre-unity/` | Matières et modèles réutilisables dans Unity, et leurs outils. Rien n’y est chargé par le jeu. Rapport : `docs/performance/PRE_UNITY_REPORT.md` |
| `public/felix.js` | Felix Street refaite à la main |
| `public/met.js`, `public/danse.js` | The MET, 256 Wickham Street : façade, salle française, grande salle techno, salle latino, dernier bar, toilettes et balcon fumeur, une musique par salle (façade et grande salle d’après des photos, sans logo copié ; le reste du plan est inventé). `danse.js` : les pas de danse. Test : `node tests/met.cjs` |
| `public/lina.js` | Lina Rooftop : l’immeuble, l’ascenseur, le restaurant, la piscine, la musique |
| `public/streets.js`, `public/streets.json` | Streets Beach, Boat Pool et Aquativity à South Bank : terrain creusé, eau, plage, baigneurs, nage. `waterAt(x, z)` donne la hauteur de l’eau. Le fichier de données est fabriqué par `python3 pipeline/streets.py`, qui fait aussi la place dans `city.json` : à relancer après `build.py` et `relief.py` |
| `public/landmarks.js` | Riparian Plaza, ponts, chantier du Waterfront |
| `public/bd.js`, `public/look.js`, `public/hero.js` | Corps en BD et ses matières, apparence, animation et caméras cinéma |
| `tools/persos.py` | Sculpte tous les persos (`pip install numpy scikit-image fast-simplification`) |
| `public/berlines.js` | A 45, Série 4, X3 et les voitures de la circulation |
| `public/alfa.js` | Les sept Alfa Romeo de Drice, garées chez Hertz : mesures, calandre, phares, feux, jantes |
| `public/porsche.js` | La Porsche Cayman GT4 RS, chez Hertz aussi |
| `public/beta.js` | La Beta RR 300 2 temps en supermotard, chez Hertz aussi |
| `public/interieur.js`, `public/cercle.js`, `public/planque.js` | Marcher à l'intérieur, cercles de jeu, planques et miroir |
| `public/lieux.js`, `tools/lieux.cjs` | Les portes en ville |
| `public/vie.js`, `public/quotidien.js` | Vie quotidienne : loyers, factures, lits, boulots, ferme, visa, coffre, places de voiture. Règles (partagées avec le serveur) et écrans. Une ferme = une ligne dans `FARMS` (durée, récoltes, paie) ; ses jours sont pris sur le visa, les factures attendent |
| `public/mode.js`, `public/boutique.js` | Boutiques et concessionnaires : prix et règles (partagés avec le serveur), intérieurs, essayage |
| `public/ombre.js`, `public/combines.js` | Prêteur et fausses fiches de paie : règles (partagées avec le serveur) et écrans |
| `public/energie.js` | Énergie : ce qui fatigue, la jauge, commander à manger devant les vrais restos et cafés (montants dans `vie.js`) |
| `public/raccourci.js` | Le bouton sous le sac : véhicules à pied, GPS au volant (dormir, planques, derniers trajets, le plus proche, recherche). Une nouvelle destination utile s'ajoute dans `where()`. Test : `node tests/raccourci.cjs` |
| `public/filmer.html`, `public/filmer.js`, `public/filmer-guide.js` | « Filmer la rue » (téléphone) : page à part, caméra, position et boussole, guide qui passe les façades du rouge au vert. Le trajet est ajouté à la fin du fichier vidéo, rien n’est envoyé au serveur. Hors de la carte, le quartier est chargé d’OpenStreetMap (Overpass) par carrés de 500 m, seulement sur le téléphone. `?essai` : marche jouée sur Felix Street. Lecture : `python3 -I pipeline/film.py film.mp4 dossier`. Tests : `node tests/filmer.mjs`, `node tests/filmer.cjs` |
| `public/minimap.js` | La carte : minicarte et grande carte du téléphone, icônes des lieux |
| `public/suite.js` | Après un rechargement, on retrouve la livraison, Uber, la voiture, l’arme et la destination (la mission : `reprise.js`). Tablettes et reprise : `node tests/ipad.cjs` |
| `public/boite.js` | Boîte noire : une erreur ne fige plus le jeu, le dernier plantage se lit dans Téléphone > Réglages, et ce que demandent les premiers tirs est préparé au chargement. Test : `node tests/tir.cjs` |
| `public/telephone.js`, `public/lignes.js` | Téléphones et numéros : jusqu’à quatre par joueur, cartes SIM dans les EzyMart, 7-Eleven, hostels et chez Mickey, contacts, messages entre joueurs. Règles (partagées avec le serveur) et écrans. Tests : `node tests/telephone.mjs [adresse]`, `node tests/telephone.cjs` |
| `public/four.js`, `public/reseau.js` | Deuxième téléphone, clients réguliers, four avec vendeurs, guetteurs et rabatteurs. Règles et écrans. Test : `node tests/four.cjs` |
| `public/drogue.js`, `public/marche.js` | Marché noir : grossiste qui change de coin, revente aux passants, amendes. Règles et écrans |
| `public/roues.js`, `public/volant.js` | Location de véhicules, vol de voitures, casse. Une clé comme `lveloc3` ou `vx3c1` dit : loué ou volé, modèle, couleur |
| `public/hostel.js`, `public/boulot.js`, `public/chantier.js` | L’intérieur des hostels, les mini-jeux de travail. Le chantier en a quatre, tirés au sort sans répétition : le mur, la charpente, la dalle, la poutre |
| `public/pistes.js`, `public/contacts.js` | Comment on trouve du travail : rien dans le téléphone au début, puis des personnages (Théo et Bruno au Tequila, Sami, Nadia, Enzo, Zack, Lenny) et des affiches ouvrent chaque boulot. Règles (partagées avec le serveur), personnages et affiches. Test : `node tests/pistes.cjs` |
| `public/persos.js`, `public/solo.js` | À qui est quoi, monde sans serveur |
| `public/ath.js`, `public/ath.css` | L'écran de jeu : objectif, vie et énergie, bouton des armes, premiers conseils, prochaine étape, clavier, souris, manette, aide à la visée |
| `public/ecran.js` | Plein écran : le bouton sous le téléphone, et sur iPhone la marche à suivre vers l'écran d'accueil (`node tests/ecran.cjs`) |
| `public/fight.js` | Bagarre : coups, vie, passants qui fuient ou répondent, poches |
| `public/table21.js`, `public/blackjack.js` | Table de blackjack partagée : règles côté serveur, vue depuis la chaise |
| `public/rules.js`, `public/tables.js`, `public/roulette.js` | Règles des jeux, tables vues de la chaise |
| `public/cars.js` | Voitures, conduite, son du moteur |
| `public/online.js` | Potes en direct, planques, lieux à débloquer, loot |
| `public/parking.js` | Parking souterrain |
| `public/inside.js` | Lieux où l'on entre : marche, caméra, comptoirs, sac, portes dans la rue |
| `public/ezymart.js` | Intérieur des EzyMart et arrière-boutique (inventés) |
| `public/mary.js` | Mary Street : façades classées, arbres, tour One William Street |
| `public/wharf.js` | The Star Brisbane en plein air : podium, William Street couverte, deux tours courbes, terrasse du niveau 4 et pont, niveau 7 (pelouse, jardins, trois bassins), Sky Deck du niveau 23 |
| `public/atrium.js` | L'atrium de George Street (grand escalier, escalators), le hall de l'hôtel sur William Street, les ascenseurs |
| `public/star.js` | The Star : portes, liaisons entre les étages et salle de casino (inventée) |
| `public/wharf.json`, `pipeline/wharf.py` | William Street prolongée sous le podium et les trottoirs recoupés |
| `tools/star.cjs` | Exporte The Star en GLB, un nom par zone (`node tools/star.cjs dossier`) |
| `public/pompette.js` | L'intérieur de Pompette, refait d'après les photos et le plan de Gas : entrée, bar, trois premières tables, fenêtres, séparation à barreaux, piano et jazz, espace bleu, tables rondes, salon privé |
| `public/pompette-dehors.js` | Pompette côté terrasse : façade, bar ouvert, parasols, pelouses, ascenseur, entrée du pont |
| `public/carriere.js`, `public/carrieres.js` | « Carrière » dans le téléphone : chantier, Uber, livraison, plonge, ferme, colis, missions, comptés un par un. À 4 : prime et +30 % (de meilleurs colis pour les colis). À 10 : grosse prime, +60 %, et on envoie quelqu’un à sa place, salaire tous les 3 jours de jeu. Règles (le serveur compte et paie) et page. Test : `node tests/carriere.cjs` |
| `public/filons.js`, `public/filonier.js` | Les filons : six contacts dans les trois clubs (Jack, Maya, Ghost, Vince, Marcus, Dylan), 18 missions, réputation, SMS, soirées spéciales. Règles (partagées avec le serveur) et écrans. Adresses possibles : `public/filons-lieux.js`, fabriqué par `node tools/filons.cjs`, à relancer après un changement de carte ou de `tools/lieux.cjs`. Tests : `node tests/filons.mjs`, `node tests/filons.cjs`, `node tools/build.mjs && node tests/filons-serveur.mjs` |
| `public/fuel.js` | Essence : réservoir par voiture, jauge, huit stations inventées (aucune vraie sur la carte) |
| `public/jerry.js` | Jerry, le pote au jerrycan : on l’appelle depuis « Potes », il vient faire le plein sur place (prix de la pompe + déplacement) |
| `public/world.json` | Emplacements du loot, des ibis et des lieux, fabriqués par `node tools/world.cjs` |
| `server/index.js` | Monde partagé : WebSocket et sauvegarde (Durable Object) |
| `public/loin.js` | Objets répétés (circulation, voitures garées, pergola, trottinettes) : seules les copies visibles sont dessinées, avec moins de triangles au loin quand l'écart est d'environ un pixel. Un nouvel objet répété et lourd s'ajoute avec `city.many.add(mesh)`. Choisit aussi, par carreau de 520 m, entre le vrai sol et un sol aux pentes un peu plus simples (`lay()` dans `main.js`) |
| `public/invite.js` | Première visite : nom et look d'un invité. Drice, Gas et Mo appartiennent chacun à une personne (`kept()` dans `server/index.js`) ; tous les autres jouent un invité |
| `public/v3.js`, `v3-passe.js`, `v3-filtre.js`, `v3-murs.js`, `v3-masque.js` | Essai, éteint sans `?v3=1` : ce qui est entièrement caché derrière un mur n’est pas dessiné (prototype V3.1 d’Astra). Deux boutons : « Sans V3 / Avec V3 », et « Mesurer » qui compare les deux dans six rues. Test : `node tests/v3.cjs` |
| `public/essai.js` | Réglages > Tester mon appareil : dit où part le temps d'une image sur cet appareil, en coupant une chose à la fois. À lire avant toute optimisation |
| `public/pace.js` | Qualité automatique : netteté et effets selon l'appareil. Reconnaît un téléphone bloqué à 30 images/s (économie d'énergie) et garde alors toute la qualité |
| `public/kit.js` | Matières, façades, lumière |
| `public/city.json` | Rues, bâtiments et lieux de la zone |
| `public/relief.json` | Relief du sol, grille de 5 m |
| `pipeline/ov.py` | Télécharge les données Overture Maps (`python pipeline/ov.py buildings/building`, etc.) |
| `pipeline/build.py` | Fabrique `public/city.json` |
| `pipeline/empiles.py` | Bâtiments superposés dans les données : pose les tours sur leur socle, retire les doubles, coupe le plus bas au mur du plus haut quand ils se chevauchent. Relancer jusqu’à `{}`. À relancer après `build.py`, `relief.py` et `streets.py` (`--dry` pour seulement compter) |
| `public/places.json` | Vrais commerces, services et monuments du centre (voir plus bas) |
| `pipeline/places_fetch.sh`, `places.py`, `places_kinds.py` | Fabriquent `public/places.json` |
| `pipeline/relief.py` | Pose le relief et corrige les hauteurs avec les mesures laser |
| `tests/shot.cjs` | Captures d'écran automatiques (Playwright) |

## Ce qui est réel, ce qui est imaginé

Rues, contours des bâtiments et noms des lieux viennent des données ouvertes. Felix Street est modélisée à la main. Les autres façades sont générées et ressemblent à un quartier d'affaires, pas exactement aux vrais immeubles.

## Données

© les contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) et [Overture Maps Foundation](https://overturemaps.org).

Streets Beach : contours OpenStreetMap (ODbL), redessinés à l’œil sur la photo aérienne du State of Queensland (CC BY 4.0) ; profondeurs du manuel des sauveteurs de Surf Life Saving Queensland. Couleurs et mobilier observés sur des photos, aucune photo n’est dans le jeu.

Relief et hauteurs : © State of Queensland (Department of Natural Resources and Mines, Manufacturing and Regional and Rural Development), CC BY 4.0, mesures de mai 2025, données adaptées.

## Les adresses : `public/addresses.json`

- `streets` : une entrée par rue, `n` nom, `s` numéro du quartier dans `suburbs`, `a` une liste à plat `[numéro, x, z, numéro, x, z, …]`. Le point est sur le trottoir devant l'entrée du terrain, jamais dans un bâtiment. Un numéro peut être un intervalle (`"200-208"`) ou finir par une lettre.
- Sources : État du Queensland et Brisbane City Council, CC BY 4.0. Les appartements sont fusionnés avec leur immeuble et aucun nom n'est lu.
- Pour refaire le fichier : `python3 pipeline/addresses.py`.

## Les vrais lieux : `public/places.json`

Même origine et mêmes axes que `city.json`. La hauteur du sol n'y est pas : utiliser `groundY(x, z)`.

- `places` : `n` nom, `k` type (clé de `kinds`), `b` enseigne (clé de `brands`), `x`, `z`, `r` importance (1 = repère visible de loin, 4 = petite boutique), `src` source, `v: 1` si le lieu vient d'un registre officiel.
- Avec une devanture : `a` est la rotation Y à donner à un plan three.js pour qu'il regarde la rue, `w` la largeur en mètres, et `x`, `z` le milieu de la devanture sur le mur.
- `in: 1` : le lieu est dans un centre commercial ou en étage, sans devanture sur la rue.
- `kinds` et `brands` : libellé, couleurs d'enseigne et accessoires à dessiner. Les couleurs des enseignes sont approchées à la main, aucun logo n'est copié.
- `stops` : arrêts de bus, avec leur nom et leur numéro.
- `attribution` : à afficher dans la page.

Pour refaire le fichier : `sh pipeline/places_fetch.sh && python3 pipeline/places.py && python3 pipeline/ezymart.py`. Les bureaux, les artisans et les activités à domicile sont écartés.

Armes, prix, objets trouvés et règles de vente : `public/trade.js` (partagé avec le serveur). Courses : `public/epreuves.js` pour les prix, `node tools/courses.cjs` pour les tracés. Colis : `node tools/colis.cjs` après un changement de carte.

Argent : le cash (`inv.jetons`) se vole et tombe par terre quand un joueur en met un autre K.O. ; le compte (`inv.banque`) est à l’abri. Banques, armureries et leurs portes : `tools/lieux.cjs`.

Boulots et missions : `public/travail.js` pour les prix (partagé avec le serveur), `public/boulots.js` pour le jeu. Halls d’immeubles : `public/halls.js`, volontairement absents de la carte.

## The Star Brisbane : ce qui est connu et ce qui est supposé

- Relevé (données cartographiques) : contours des deux tours, du podium, de l'ovale au-dessus de William Street et de la verrière de l'atrium.
- Lu sur une coupe indicative de 2020 (document de projet, pas un relevé) : George Street RL 17, niveau 4 RL 21, niveau 5 RL 27, niveau 7 RL 47, Sky Deck RL 110. Dans le jeu, hauteur = RL - 5,5 (hypothèse calée sur George Street).
- Estimé d'après photos : largeur de l'anneau (17,6 m) et sa longueur (environ 250 m), toiture, trame des façades, position des trois bassins, pelouse en trois terrasses, avancée de la terrasse (6,5 m), arrivée du pont.
- Inventé : plan et dimensions de l'atrium, du hall et du casino, noms des commerces autres que Pompette, bars, prix. Les logos et les photos ne sont pas repris. L'Event Centre (niveau 6) n'a pas d'intérieur.
- Les pièces portent un nom (`star_podium`, `star_hotel_tower_a`, `star_skydeck_l23`...). Dans la console : `city.wharf.show('hotel_tower', false)` cache les tours, `city.wharf.show('skydeck', false)` le Sky Deck.

### Pompette

Vu sur photos ou indiqué par Gas : la disposition des salles, les matières, les couleurs, le mobilier. Estimé : toutes les dimensions. Inventé : le salon privé (aucune photo), les tableaux, la musique, les prix, les personnes. La cuisine et l'office se voient mais ne se visitent pas. Les photos ne sont pas dans le dépôt.
