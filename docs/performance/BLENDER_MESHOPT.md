# Blender et Meshoptimizer : deuxième étape

Branche `blender-meshopt`, à partir de `essai-textures-felix`. Le rendu de Felix Street dans toute la ville est à part, sur `felix-partout`. **Les deux sont dans `main` depuis le 31 décembre 2026 (`db960d9`).** Suite de `PRE_UNITY_REPORT.md`.

## Ce qui dessinait trop
`tools/pre-unity/qui.cjs` compte les triangles de chaque objet, image et ombre du soleil séparées.
- L'herbe : 93 600 triangles à chaque image sur petit appareil (216 000 sur ordinateur), même en ville sans une pelouse en vue.
- Les personnages : 12 000 triangles pour le joueur, 4 200 par passant proche, redessinés dans les ombres sur une grille de 7 à 14 cm.

## Changements dans le jeu
| Quoi | Fichiers | Annuler |
|---|---|---|
| Herbe : seules les touffes en vue et sur une pelouse sont dessinées | `grass.js`, `loin.js`, `main.js` | commit « Grass » |
| Personnages : trois niveaux plus légers (8, 25 et 60 mm d'écart au plus) sur les mêmes points, choisis selon la distance et la taille de l'écran ; ombres plus légères aussi, voitures comprises | `maille.js`, `bd.js`, `people.js`, `hero.js`, `inside.js`, `met.js` | commit « People », ou `?maille=0` |
| Textures fines : retirées toutes seules sur un appareil déjà au minimum de netteté. L'extension à toute la ville est éteinte sur `blender-meshopt`, allumée sur `felix-partout` | `fin.js`, `main.js` | commit « Fine textures » |

Un niveau n'est pris que si aucun point ne bouge de plus d'un pixel. Gameplay, économie, missions, sauvegardes et serveur : aucun fichier touché.

## Mesures dans le jeu
Machine sans carte graphique (SwiftShader), 960 × 540 : seuls les écarts comptent. Triangles et points changés : `allege.cjs`, même image avec et sans, mêmes positions.

| Scène | Triangles avant | après | Points de l'image changés |
|---|---|---|---|
| Felix Street | 1 315 163 | 1 221 563 | 0 |
| The Star, dehors | 793 484 | 699 884 | voir plus bas |
| Mary Street | 987 658 | 894 058 | 0 |
| Pelouse | 489 057 | 479 697 | 0 |
| Foule (60 passants) | 1 564 517 | 1 349 035 | 0,07 % |
| Pompette | 590 554 | 521 618 | 0,10 % |
| Hall de The Star | 157 582 | 136 464 | 0,11 % |

The Star, dehors : 1,73 % de points changés, mais 1,38 % changent déjà entre deux images de la même version (l'eau bouge).

Ombres seules (`qui.cjs`, avant et après cette étape) : Circulation 246 945 → 189 877 triangles (-23 %), Pompette 273 840 → 211 268 (-23 %), Mary Street 159 097 → 131 721 (-17 %), Felix Street 313 840 → 290 054 (-8 %).

Temps par image, avant et après, une scène à la fois : The Star 486,7 → 465,5 ms (-4,4 %), Mary Street 618,6 → 598,7 ms (-3,2 %), Pompette 503,1 → 504,5 ms (aucun gain). Ces écarts sont proches de la marge d'erreur (3 à 5 %).

Téléchargement : `maille-persos.bin` passe de 614 à 753 Ko (+139 Ko). Il reste 639 Ko sous le fichier d'origine.

![avant et après](pre-unity/allege.jpg)

## Ressources pour Three.js et Unity
`batiment.py` (Blender 5.3.1, sans interface) recolle les points, réunit les faces plates coupées pour rien et retire les faces en double. `batiment.mjs` ajoute deux niveaux de détail et code les nombres plus court.

| Export | Avant | GLB, s'ouvre partout | GLB Meshopt | Triangles, plein / LOD1 / LOD2 |
|---|---|---|---|---|
| The Star, bâtiment | 28,8 Mo (31,1 brut) | **12,7 Mo** | **6,0 Mo** | 267 191 / 218 571 / 97 811 |
| Pompette | 27,2 Mo | 7,9 Mo | 4,0 Mo | 195 680 / 112 016 / 35 263 |
| Casino | 15,1 Mo | 6,1 Mo | 4,0 Mo | 92 762 / 51 954 / 20 294 |
| Atrium | 8,9 Mo | 3,4 Mo | 1,6 Mo | 62 796 / 41 816 / 27 122 |
| Hall de l'hôtel | 3,3 Mo | 1,3 Mo | 0,9 Mo | 21 360 / 16 032 / 7 696 |
| Voiture Gaspish GT3 | 5,0 Mo | 3,3 Mo | 1,1 Mo | inchangés |
| Personnage, avec squelette | nouveau | 0,45 Mo | | 11 966 / 3 366 / 1 308 / 656 |

- The Star comparé dans Three.js à l'export brut (`glb-images.cjs`) : au plus 0,07 % de points changés de près, 0,13 % pour LOD2 vu de loin. Voiture : 0,04 %.
- Cause des 29 Mo : 848 584 points jamais partagés, écrits en nombres longs. Les images ne pesaient que 0,45 Mo.
- Rouverts dans Blender : mêmes dimensions à 1 mm près, mêmes triangles, mêmes pivots de roues, 14 os pour le personnage.
- Dans le dépôt : la voiture et le personnage. The Star et ses salles se refont avec les commandes, faute de place.

## Le rendu de Felix Street dans toute la ville
Demandé après essai, fait sur `felix-partout`. La zone fine suit le joueur, avec les cinq matières déjà en mémoire. Aucun téléchargement ni mémoire en plus.
- Rendu : net sur les routes, trottoirs, béton et pierre. Façades vitrées, enseignes, herbe et eau : aucun changement. Vérifié de jour, au couchant, de nuit et sous la pluie.
- Temps d'image, mesuré seul (`etendre.cjs`) : Kangaroo Point -1,0 %, Mary Street +1,6 %, Holman Street +2,1 % : dans la marge d'erreur.
- Téléphones et tablettes : zone de 60 m, qui s'élargit à 150 m en arrivant à Felix Street, dont le rendu ne change pas. Images de 512 points pour trois matières sur cinq (déjà le cas). Retrait automatique si l'appareil est déjà au minimum de netteté.
- Annuler : `?textures=0`, ou `all = false` dans `fin.js` pour revenir à Felix Street seule.

![rendu d'avant, puis rendu fin](pre-unity/etendre.jpg)

## Regardé, non fait
- Sol lointain (environ 60 000 triangles entre 850 et 1 600 m) : construit par le jeu au démarrage. Le simplifier allongerait ce démarrage, fragile sur iPhone.
- Meubles des salles : déjà compacts, Blender n'y retire que 2 à 3 % des triangles.
- Géométries JavaScript de la ville : conservées.

## Limites
- Aucune mesure sur un vrai téléphone, une tablette ou dans Unity : N/D.
- Les GLB Meshopt ne s'ouvrent pas dans Blender. Dans Unity, il faut glTFast, et le paquet `com.unity.meshopt.decompress` pour la version Meshopt. Non essayé.
- Le personnage est au repos : la marche est calculée par le jeu, pas enregistrée dans le fichier.

## Tests
- `blender-meshopt` : 29 fichiers de tests automatiques, et 3 multijoueurs sur un vrai serveur local (`online`, `garage`, `basket`), chacun dans un monde neuf.
- `felix-partout` : 16 fichiers automatiques, et les 3 mêmes multijoueurs.
- Tous passent, trois après une relance ou une correction :
  - `loin` : son image de référence gardait l'herbe de l'endroit précédent. Le test dessine maintenant toute l'herbe dans la référence, et passe (0,07 %).
  - `fight` : 18,66 pour une limite de 18,6, une fois. Ce combat contient du hasard ; il est repassé 2 fois sur 2.
  - `valley` : un taxi garé devant la porte a changé le texte du bouton, une fois. Repassé 2 fois sur 2.
- Non relancés : `lieux.cjs` et `invite.mjs`, qui échouaient déjà avant ce chantier, et les tests des autres métiers et menus.

## Commandes
```
node tools/pre-unity/qui.cjs <sortie.json>
node tools/pre-unity/allege.cjs <dossier> felix,foule
node tools/pre-unity/etendre.cjs <dossier> mary,queen 150
node tools/star.cjs <dossier>
<python avec bpy 5.3> tools/pre-unity/batiment.py <entrée.glb> <propre.glb> [source.blend]
NODE_DIR=<dossier> node tools/pre-unity/batiment.mjs <propre.glb> <sortie.glb> 0.05,0.3 <sortie-meshopt.glb>
node tools/pre-unity/perso.cjs <sortie.glb> chauffeur
node tools/pre-unity/glb-images.cjs <avant.glb> <après.glb> <dossier> <nom>
```
