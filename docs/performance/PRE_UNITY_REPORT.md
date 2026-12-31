# Rapport pré-Unity

Branche `pre-unity-assets`, partie de `15f6a12` (`main`, 30 décembre 2026). `main` n'est pas touché, rien n'est en ligne. Aucun changement de gameplay, d'économie, de missions, de sauvegarde, de PNJ, de collisions ni de serveur.

## Résumé
| Sujet | État | Résultat |
|---|---|---|
| Voitures détaillées (8) | **Réalisé, dans le jeu** | Fichiers 14 à 50 % plus légers (26 % au total), 45 % de triangles en moins sur la scène test, 15 % d'images par seconde en plus sur cette scène |
| Personnages | **Réalisé, dans le jeu** | 1,39 → 0,61 Mo, points et triangles identiques |
| Matières portables (6) | **Réalisé, hors du jeu** | Vrais exports Material Maker 1.8. Non retenues dans le jeu |
| Voiture dans Blender | **Réalisé, hors du jeu** | Aller-retour GLB et FBX : 0 mm d'écart, mêmes triangles |
| Bâtiment The Star | **Essayé, non retenu dans le jeu** | Les niveaux de détail gagnent peu (9 % puis 45 %) et The Star est construit par du code, sans fichier à charger |
| Ouverture dans Unity | **Non testé** | Unity absent de cette machine |
| Téléphone, tablette, vraie carte graphique | **Non testé** | À mesurer avec « Tester mon appareil » |

## Ce qui existait déjà (audit)
- meshoptimizer servait déjà à réduire les triangles des voitures (`tools/cars.mjs`), avec positions sur 16 bits et gzip.
- Trafic, arbres, scooters : copies instanciées, tri des copies visibles et formes simplifiées au loin (`loin.js`). Petits détails des bâtiments non dessinés de loin (`details.js`). Points partagés sur mobile (`leger.js`). Rien de cela n'est refait.
- Les `.bin` sont un format propre au jeu, pas du glTF : `EXT_meshopt_compression` ne s'y applique pas tel quel. Seul le codage de meshoptimizer est repris.
- La ville, les bâtiments et les salles sont construits par du code à partir de `city.json`. Les textures de sol et de façade sont calculées au démarrage (`surface.js`) : 0 octet à télécharger.
- Manques trouvés : `persos-bd.bin` stocké sans compression, et aucune version éloignée pour les voitures détaillées.

## Mesures avant / après
Trois passages alternés par version, même machine : processeur 4 cœurs **sans carte graphique** (rendu logiciel SwiftShader), 640 × 360, même heure, mêmes tirages au hasard. **Ces images par seconde ne sont pas celles d'un téléphone : seul l'écart compte.** Données : `pre-unity/mesures.json`.

| Scène | Images/s | Temps médian (ms) | p95 (ms) | Triangles | Appels |
|---|---|---|---|---|---|
| Abords de Felix Street | 3,37 → 3,41 | 296,4 → 293,0 | 358 → 339 | 1 469 834, inchangé | 986 |
| The Star | 4,57 → 4,63 | 219,0 → 215,8 | 252 → 230 | 772 724, inchangé | 305 |
| Circulation | 4,27 → 4,32 | 234,3 → 231,5 | 278 → 256 | 1 039 721, inchangé | 499 |
| **8 voitures détaillées** | **4,35 → 4,99** | **229,8 → 200,4** | **267 → 218** | **1 306 304 → 722 188** | 372 |
| Pompette | 5,24 → 5,20 | 190,7 → 192,2 | 261 → 240 | 590 554, inchangé | 88 |

Hors de la scène des voitures, les écarts sont dans la variation normale des mesures : **pas de gain**.

| Chargement | Avant | Après |
|---|---|---|
| Premier lancement, données reçues | 4,36 Mo | 3,59 Mo (-18 %) |
| Premier lancement, durée | 17,9 s | 18,2 s (pas de gain mesurable) |
| Avec cache, durée | 22,6 s | 23,1 s (pas de gain mesurable) |

La taille reçue suppose que l'hébergeur envoie les `.bin` sans les compresser, ce qui n'a pas pu être vérifié (site non joignable d'ici). S'il compresse, le gain sur les personnages passe de 0,78 à environ 0,24 Mo. Mémoire graphique réelle : N/D. Mémoire JavaScript : pas d'écart net.

| Voiture | Fichier (Ko) | Triangles du fichier : près / moyen / loin |
|---|---|---|
| Gaspish GT3 | 877 → 436 | 90 145 / 45 103 / 18 000 |
| Ferrari 458 | 610 → 517 | 62 820 / 46 400 / 18 261 |
| Huracán | 520 → 411 | 39 991 / 22 750 / 8 245 |
| AMG GT3 | 494 → 384 | 39 512 / 22 446 / 8 662 |
| BMW M4 | 491 → 414 | 36 846 / 24 895 / 7 434 |
| SLS GT3 | 483 → 361 | 39 620 / 23 657 / 9 168 |
| R8 LMS | 386 → 274 | 34 482 / 17 242 / 6 898 |
| R8 LMS Evo | 382 → 327 | 39 991 / 35 254 / 8 726 |

M4, Ferrari et R8 Evo restent sous la cible de 20 % de poids, mais dépassent celle de 20 % de triangles de loin.

Images : `pre-unity/avant-apres-jeu.jpg` (0,000 % de pixels changés, 0,065 % sur la scène des voitures) et `pre-unity/avant-apres-voitures.jpg`.

## Matières : pourquoi pas dans le jeu
Essai dans le jeu même (`tools/pre-unity/pilote-matieres.cjs`, images `pre-unity/pilote-matieres.jpg`) : asphalte sur Felix Street de jour et de nuit, bois au Pompette. Chaque matière ajoute 0,2 à 1,6 Mo à télécharger et environ 17 Mo de mémoire graphique en 1024 (calculé, avec mipmaps, trois images). Temps par image : +2 à +4 %. De nuit, l'asphalte perd les reflets mouillés du jeu. Le bois dessiné tranche avec le parquet actuel du Pompette. Elles servent donc à Unity, où nos matières calculées n'existent pas.
Asphalte, trottoir, béton et grès reprennent le dessin exact du jeu ; bois et métal sont nouveaux. Contrôles automatiques : pas de couture, sens des normales. Asphalte et béton en 512, autres couleurs et normales en 1024, cartes grises en 512.

## Essai : textures plus fines sur Felix Street
Branche `essai-textures-felix`. Autour de Felix Street (150 m), asphalte, pavés, crépi, grès et brique sont redessinés plus finement, avec un vrai relief éclairé par le soleil (`public/fin.js`). Les dessins sont calculés au démarrage, comme ceux de `surface.js` : 0 image à télécharger, les reflets mouillés sont gardés. `?textures=0` les coupe. Ils n'ont pas encore de version Material Maker pour Unity.
Temps par image, avec puis sans, en alternance, neuf fois (960 × 540, sans carte graphique) : trottoir 607,9 → 619,3 ms, route 561,8 → 581,1, façade 558,2 → 601,4, rue 614,4 → 641,8, soir 734,6 → 739,6, nuit 664,3 → 697,1, immeuble 454,1 → 472,0. Soit +1 à +8 %. Mémoire graphique calculée : environ 28 Mo sur ordinateur, 15 Mo sur téléphone. Non mesuré sur un vrai appareil.
Images : `pre-unity/felix-jour.jpg`, `pre-unity/felix-nuit.jpg`. Mesure : `node tools/pre-unity/textures.cjs <dossier>`.

## Poids ajouté
- Dépôt : 14,5 Mo, rapport et images compris (limite fixée : 15 Mo).
- Site publié : 3,8 Mo de plus sur l'hébergeur, car les fichiers d'origine restent en secours. Un joueur ne reçoit qu'une des deux versions : il télécharge **moins** qu'avant.

## Fichiers modifiés
- Jeu : `public/collection.js` et `public/bd.js` (lecture du fichier compressé d'abord), `public/maille.js` et `public/meshopt.js` (nouveaux), `public/maille-*.bin`.
- Outils : `tools/pre-unity/`. Test : `tests/perf-a-maille.cjs`. Ressources : `assets-portables/`. `README.md`.

## Commandes
```
npm i --prefix <dossier> meshoptimizer@1.3.0 @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1
NODE_DIR=<dossier> node tools/pre-unity/meshopt.mjs docs/performance/pre-unity/meshopt.json
NODE_DIR=<dossier> node tools/pre-unity/glb.mjs <sortie> griffe
node tools/star.cjs <sortie> && NODE_DIR=<dossier> node tools/pre-unity/batiment.mjs <sortie>/star_brisbane.glb <sortie>/star.glb
<python avec bpy 5.3.1> tools/pre-unity/blender.py <entrée.glb> <sortie>
MM=<material_maker.x86_64> sh tools/pre-unity/matieres.sh
node tools/pre-unity/mesure.cjs apres 3        # JEU=<autre copie du dépôt> pour mesurer l'ancienne version
node tests/perf-a-maille.cjs
```
Dépendances et licences : `assets-portables/README.md`. Aucune dépendance ajoutée à `package.json`. Le décodeur fait 29 Ko (8 Ko compressé).

## Tests
Réussis sur la branche : perf-a-maille (dont fichiers absents ou abîmés), build, lancement, spawn, drive, race, garage (écran et serveur), boutique, inside (portes), pompette, nuit, reprise (sauvegarde), carriere, boulots, jerry, basket, rules, online. Aucune erreur de page pendant les six passages de mesure.
`tests/lieux.cjs` n'a pas été relancé : il échouait déjà avant ce chantier, après la caisse de Mo.

## Problèmes rencontrés
- Material Maker 1.8 plante en ligne de commande avec son nœud « normal map » : le relief est calculé dans nos sources. Il ne se ferme pas toujours seul après l'export : le script s'en charge. Il retourne aussi le vert et le bleu des normales : corrigé et contrôlé.
- The Star : 31,1 → 28,8 Mo en GLB standard, 6,3 Mo avec Meshopt. Trop lourd pour le dépôt, il se refait avec la commande ci-dessus.
- Les fichiers compressés sont à refaire quand une source change. Le test échoue si on l'oublie.
- Les niveaux de détail servent quand plusieurs voitures détaillées sont loin (multijoueur, courses). Seul dans la rue, le gain est nul. Les GLB n'ont pas d'UV sur la voiture : elle utilise des couleurs par point.

## Retour en arrière
`?maille=0` dans l'adresse pour comparer. Pour tout retirer du jeu : annuler le commit « pilote mesh ». Les fichiers d'origine n'ont pas changé.

## Reste à faire
1. Proposé : mesurer sur l'iPad, l'iPhone et le Samsung, avec et sans `?maille=0`.
2. Proposé : ouvrir le GLB et les matières dans un projet Unity séparé.
3. Le comparatif Unity (section 8 du mandat) : scène, trajet et mesures sont fixés par `mesure.cjs`. Le chemin de 50 PNJ et 20 véhicules reste à préparer.

Estimation : une courte séance de mesures par appareil, puis une séance pour le premier essai Unity, à confirmer par ceux qui le feront.
