# La stack en une page

Comment le jeu est fabriqué : ce qu'on a codé nous-mêmes, ce qu'on emprunte, quel algo sert à quoi et pourquoi.
Écrit pour quelqu'un qui n'est pas développeur. À tenir à jour : voir [la règle](#tenir-cette-fiche-à-jour) en bas.

**Dernière vérification complète dans le code : 31 décembre 2026, `main` à `15f6a12`.** Retouches le 1er janvier 2027, à `bf96d54`.

## L'essentiel

- **Une seule librairie tourne dans le jeu : three.js**, qui parle à la carte graphique. Tout le reste est du JavaScript écrit pour nous (« vanilla ») : conduite, GPS, police, circulation, son, interface, casino.
- **Pas de React, pas de moteur de jeu, pas de moteur physique, pas de TypeScript.**
- **Un seul serveur**, chez Cloudflare, sert le site et le monde partagé.
- **Presque tout est fabriqué par du code** : matières, sons, persos, immeubles. Exceptions : sept voitures prises sur Sketchfab et simplifiées, les images de chargement et les vignettes.

```mermaid
flowchart TD
  D["Données ouvertes<br/>Overture, OpenStreetMap, Queensland"] -->|"pipeline/ (Python)"| J["Fichiers de carte<br/>city.json, relief.json, places.json"]
  B["Persos et voitures"] -->|"tools/"| M["Fichiers .bin"]
  J --> P["Le jeu dans le navigateur<br/>public/ : JavaScript maison + three.js"]
  M --> P
  P <-->|"WebSocket"| S["Le serveur<br/>server/index.js, Cloudflare Worker"]
  S --> Q[("Sauvegardes<br/>SQLite, Durable Object")]
  R["Les règles<br/>rules.js, trade.js, vie.js…"] --> P
  R --> S
```

## Ce qu'on emprunte

### Dans le jeu, chez le joueur

| Quoi | Version | Sert à | Pourquoi |
|---|---|---|---|
| [three.js](https://threejs.org) | 0.170.0 (dernière : 0.188.0) | Dessiner en 3D | Évite d'écrire du WebGL à la main. Aucun module complémentaire dans le jeu |
| Figtree (Google Fonts) | | Police de l'écran | Simple choix de style ; le jeu démarre sans |
| Overpass (OpenStreetMap) | | « Filmer la rue » hors de la carte | Seulement sur cette page, jamais dans le jeu |

### Pour fabriquer et mettre en ligne

| Quoi | Sert à | Où |
|---|---|---|
| wrangler 4 | Lancer en local, mettre en ligne chez Cloudflare | `package.json`, `wrangler.jsonc` |
| esbuild (vient avec wrangler) | Réunir tous les scripts en un seul fichier | `tools/build.mjs` |
| Playwright | Ouvrir le jeu tout seul : tests, captures, placement des portes | `tests/`, `tools/*.cjs` |
| gltf-transform, meshoptimizer, draco3d, sharp | Alléger les voitures Sketchfab | `tools/cars.mjs` |
| numpy, scikit-image, fast-simplification | Sculpter les persos | `tools/persos.py` |
| shapely, numpy, scipy, OpenCV, pyarrow | Fabriquer la carte | `pipeline/` |
| ffmpeg | Lire les films de « Filmer la rue » | `pipeline/film.py` |

Seuls three.js et wrangler sont dans `package.json`. Les autres s'installent à la main.

### Les données

| Source | Ce qu'on en tire |
|---|---|
| Overture Maps, OpenStreetMap | Rues, contours des immeubles, commerces |
| État du Queensland | Relief et hauteurs mesurés au laser, adresses |
| Ville de Brisbane | Commerces, arrêts de bus, art public, adresses |
| Sketchfab | Sept voitures, auteurs dans `public/credits.html` |

## Quel algo pour quoi

### Se déplacer

| Fonction | Comment ça marche | Pourquoi | Fichier |
|---|---|---|---|
| **GPS**, à pied et en voiture | **Dijkstra** : on explore les rues de la moins coûteuse à la plus coûteuse jusqu'à l'arrivée. Une autoroute « coûte » moins qu'une ruelle, les sens uniques sont respectés en voiture | Donne toujours le meilleur trajet selon ces coûts | `main.js`, `plan()` |
| **Trajets de Drice et de Jerry** | Un deuxième Dijkstra, plus simple, qui pénalise les virages | Doit suivre les règles de la circulation | `friends.js`, `lead()` |
| **Rues accessibles** | On part de Felix Street et on garde les rues où l'on peut aller **et** revenir | Le GPS n'envoie jamais dans un cul-de-sac à sens unique | `main.js`, `mainNet()` |
| **Conduite des voitures** | Modèle « bicyclette » : un pneu avant, un pneu arrière, chacun avec une limite d'adhérence, et le poids qui se déplace | Donne sous-virage, dérapage et pluie sans moteur physique | `cars.js`, `roll4()` |
| **Conduite des motos** | Version simplifiée, l'adhérence limite le virage | Plus facile au pouce | `cars.js`, `bike()` |
| **Collisions** | La ville est rangée en cases de 12 m : on ne teste que les murs des cases voisines, puis on repousse le joueur | Tester tous les murs à chaque image serait trop lent | `kit.js`, `Grid` et `project()` |
| **Aide à la conduite** | Suit la voie et prend la prochaine rue du côté où l'on pousse | Conduire au pouce | `assist.js` |

### La vie en ville

| Fonction | Comment ça marche | Pourquoi | Fichier |
|---|---|---|---|
| **Circulation** | Chaque voiture suit sa rue, garde sa distance de freinage, s'arrête aux feux. Aux croisements sans feu : premier arrivé, premier passé. Direction tirée au sort, tout droit de préférence | Paraît vivant sans calculer de trajet pour chacun | `traffic.js` |
| **Peuplement** | Voitures et passants loin derrière sont remis plus loin devant, hors de vue | Une ville pleine avec peu de monde | `main.js`, `traffic.js` |
| **Police** | Une jauge de 0 à 100, une étoile tous les 20. Les voitures vont au **dernier endroit où l'on t'a vu**, avec le GPS (sens interdits permis), puis cherchent autour | On peut vraiment les semer | `police.js` |
| **Courses** | Les rivaux freinent selon les virages. Devant toi ils lèvent un peu le pied, derrière ils poussent un peu (« élastique ») | La course reste serrée | `race.js` |
| **Tirs** | Lancer de rayon : la balle est une ligne droite, on cherche le premier obstacle | Classique, immédiat | `play.js`, `impacts.js` |
| **Poker** | Chaque adversaire joue 70 fins de partie au hasard (**Monte-Carlo**) pour estimer ses chances, plus un caractère et un peu de bluff | Crédible sans tricher : il ne regarde pas tes cartes | `rules.js`, `chance()` |
| **Tirages du casino** | Hasard cryptographique, décidé par le serveur en ligne | Le joueur ne peut pas choisir ses cartes | `rules.js`, `dice()` |

### L'image et le son

| Fonction | Comment ça marche | Pourquoi | Fichier |
|---|---|---|---|
| **Matières** (bitume, brique, pelouse…) | Dessinées par la carte graphique au démarrage | Rien à télécharger | `surface.js` |
| **Matières fines** | Du relief en plus autour du joueur, calculé au démarrage (`?textures=0` pour s'en passer) | De près, les surfaces ne sont plus lisses | `fin.js` |
| **Ombres** | Une carte d'ombre nette près du joueur, une carte de toute la ville pour le reste | Net de près, léger de loin | `main.js`, `surface.js` |
| **Reflets** | Six petites photos autour du joueur, plus l'image précédente | Vitres et sol mouillé reflètent la vraie rue | `surface.js`, `kit.js` |
| **Effets d'image** | Ombres de contact, halos, rayons de soleil, flou de vitesse, exposition automatique, sur mesure | Un seul passage final, réglable selon l'appareil | `post.js` |
| **Persos** | Formes mélangées par formules, transformées en surface (**marching cubes**), puis allégées | Une nouvelle coupe s'ajoute dans le code, sans logiciel 3D | `tools/persos.py`, `bd.js` |
| **Animations** | Les angles des articulations sont calculés, pas de fichier d'animation | Marche, course et danse se mélangent sans coupure | `hero.js`, `danse.js` |
| **Foule** | Les poses sont rangées dans une image que la carte graphique lit | Des dizaines de passants en quelques dessins | `people.js` |
| **Sons** | Tout est synthétisé avec Web Audio. Un moteur = une explosion répétée par cylindre | Aucun fichier son | `audio.js` |

### Tenir la cadence

| Fonction | Comment ça marche | Fichier |
|---|---|---|
| **Qualité automatique** | Baisse la netteté si l'appareil peine, la remet si ça n'aide pas | `pace.js` |
| **Objets répétés** | Une forme, beaucoup de copies ; seules les visibles sont dessinées, simplifiées au loin | `loin.js` |
| **Petits détails des immeubles** | Rangés du plus gros au plus petit : de loin, on s'arrête avant la fin | `details.js` |
| **Points partagés** | Les points en double sont fusionnés, sur tous les appareils (`?points=0` pour s'en passer) | `leger.js`, `share()` |
| **Formes compressées** | Voitures et persos compressés avec meshoptimizer, simplifiés au loin (`?maille=0` pour s'en passer) | `maille.js` |
| **Mémoire** | Données compactées, copies jetées après envoi à la carte graphique | `leger.js` |
| **Ville par étapes** | Les alentours du départ d'abord, le lointain vient du disque de l'appareil en avançant. **Éteinte**, en essai avec `?etapes=1` | `carres.js` |

## En ligne et sauvegardes

- **Le serveur** est un *Durable Object* Cloudflare : un seul programme garde tout le monde connecté, 24 joueurs au plus, et sauvegarde dans SQLite.
- **Les autres joueurs** envoient leur position 10 fois par seconde au plus. On les affiche avec 160 ms de retard pour glisser entre deux positions au lieu de sauter.
- **Les règles sont écrites une seule fois**, dans des fichiers partagés par le jeu, le serveur et le mode solo (`rules.js`, `trade.js`, `vie.js`, `tuning.js`…).
- **Décidé par le serveur :** argent, objets, casino, métiers, loyers, voitures possédées.
- **Décidé par l'appareil du joueur :** position, tirs, dégâts, étoiles de police. Le serveur relaie sans vérifier : un tricheur pourrait en profiter.
- **Dans le navigateur** (`localStorage`) : la clé du perso, les réglages, la partie en cours. En solo, tout le monde y est.

## Où ranger quoi

| Dossier | Contenu |
|---|---|
| `public/` | Le jeu. `main.js` est le chef d'orchestre, `kit.js` la boîte à outils commune |
| `server/` | Le monde partagé |
| `tools/` | Fabriquer voitures, persos, portes, et la version en ligne |
| `pipeline/` | Fabriquer la carte à partir des données ouvertes |
| `tests/` | Les vérifications, un sujet par fichier |

Le rôle de chaque fichier est dans [README.md](README.md).

## Points faibles connus

1. **three.js a 18 versions de retard.** Le jeu modifie son code interne (`kit.js`) : une mise à jour demande un vrai lot avec comparaison d'images.
2. **`main.js` fait trop de choses**, et ses lignes sont très longues : le lire et le modifier à plusieurs est difficile.
3. **Deux Dijkstra** (`plan()` et `lead()`) font presque le même travail.
4. **Outils non déclarés** : Playwright et les paquets Python ne sont dans aucune liste d'installation.
5. **Les essais automatiques ne bloquent rien** : GitHub lance `npm test` à chaque envoi, mais `main` accepte quand même du code en échec. Les essais qui ouvrent le jeu restent à lancer à la main.

## En essai, pas dans le jeu

| Branche | Ce qu'elle ajouterait |
|---|---|
| `perf/sol-pixels` | Sol précalculé, 3 % de gain mesuré sur serveur |
| `design-realiste` | Persos MakeHuman, abandonnés pour le style BD |

Changer de moteur (Unity, Unreal, Godot) est en discussion, rien n'est décidé.

## Tenir cette fiche à jour

À modifier **dans la même demande de fusion** que le code, dès qu'on :

- ajoute, retire ou change de version une librairie, un outil, un service ou une source de données ;
- change la façon dont une fonction marche (nouvel algo, algo remplacé ou supprimé) ;
- déplace une décision entre l'appareil et le serveur ;
- allume ou éteint une technique, ou fusionne une branche de la liste « En essai ».

Une ligne par fonction : **quoi, comment, pourquoi, où**. En français simple. On vérifie dans le code, on n'écrit pas de mémoire. On retire ce qui n'existe plus. Puis on met à jour la date en haut et on ajoute une ligne ici :

| Date | Changement |
|---|---|
| 31 décembre 2026 | Création de la fiche, à partir du code de `main` |
| 1er janvier 2027 | Points partagés sur tous les appareils, ville par étapes en essai, essais automatiques, textures fines et Meshopt sortis des essais (déjà en ligne) |
