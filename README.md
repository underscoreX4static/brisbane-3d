# Brisbane en 3D

Une ville 3D navigable autour de Felix Street, dans le centre de Brisbane : à pied, vue du ciel, ou au volant d'une Mazda MX-5 ou d'une Toyota GR Corolla. Pensée d'abord pour l'iPad mini en paysage.

## Jouer à plusieurs en local

```
npm install
npm run dev      # le jeu et le monde partagé sur http://localhost:8787
npm test         # dans un autre terminal : deux joueurs simulés
```

Le site et le serveur partagé forment un seul Worker Cloudflare (`wrangler.jsonc`), mis en ligne par `npm run deploy` ou par la liaison GitHub de Cloudflare. Les parties tiennent dans l'offre gratuite. Pour n'accepter que des invités, ajoute un secret `INVITE` au Worker et partage `https://…/#invite=le-code`.

Chaque joueur a un perso, retrouvé grâce à une clé gardée dans son navigateur. Une planque n'est envoyée qu'à son propriétaire et aux potes qu'il y a amenés.

## Lancer en local, seul

```
npx serve public
```

Pas d'étape de compilation : `public/` est le site tel quel. three.js est chargé depuis jsDelivr.

## Les persos et leurs lieux

Au premier lancement, on choisit qui on joue. Chaque perso garde sa propre progression, en ligne comme en solo (sans serveur, `public/solo.js` tient le monde dans le navigateur). Noms, tenue de départ, voitures et planques : `public/persos.json`.

| Perso | À lui |
| --- | --- |
| Drice | Toute la collection, le garage Hertz de Charlotte Street et ses trois voitures de location, planque Felix Street |
| Gas | Membre des trois cercles (mises jusqu'à 500), planques Skytower et Mary Street |
| Mo | Trois EzyMart dont il relève la caisse, A 45, Série 4 Gran Coupé et X3, planque Felix Street |

Le parking et les cercles sont ouverts à tout le monde : un visiteur mise jusqu'à 100. Les jetons se ramassent en ville et ne s'achètent pas. Aucune adresse n'est écrite dans le jeu : garde-la ainsi si les persos ressemblent à de vraies personnes.

Déplacer une porte ou en ajouter une : la liste `WISH` de `tools/lieux.cjs`, puis `node tools/lieux.cjs`.

## Le standard, à suivre pour la suite

- **Un seul geste à la fois.** Un bouton chaud (`#ctx`) dit ce qu'on peut faire ici. Le reste est dans le téléphone ou derrière les trois points. Tout le style est dans `public/hud.css`.
- **On entre vraiment.** Un nouvel intérieur est une `Room` (`public/interieur.js`) : mêmes pouces, même corps, mêmes murs qu'ailleurs.
- **Un seul corps.** Joueur, potes, passants et croupiers viennent de `public/corps.js`, réglés par `public/look.js`.
- **Le poids ne monte pas.** Les passants et voitures trop loin reviennent près du joueur, au lieu d'être dessinés partout.
- **Rien de décisif côté page.** Les règles et les mises sont dans `public/regles.js`, exécutées par le serveur.

Tests : `node tests/lieux.cjs` (solo, de la porte au tapis vert), `npm test` (à plusieurs), `node tests/build.mjs`.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `public/main.js` | Monde, avatar, caméra, trafic, itinéraires, interface |
| `public/garage.js`, `public/parking.js`, `public/collection.js` | Voitures, parking souterrain, trottinettes |
| `public/car-*.bin` | Modèles allégés par `tools/cars.mjs`, auteurs dans `public/credits.html` |
| `public/felix.js` | Felix Street refaite à la main |
| `public/landmarks.js` | Riparian Plaza, ponts, chantier du Waterfront |
| `public/corps.js`, `public/look.js`, `public/hero.js` | Corps, visage et vêtements, apparence, animation et caméras cinéma |
| `public/berlines.js` | A 45, Série 4, X3 et les voitures de la circulation |
| `public/interieur.js`, `public/cercle.js`, `public/planque.js` | Marcher à l'intérieur, cercles de jeu, planques et miroir |
| `public/lieux.js`, `tools/lieux.cjs` | Les portes en ville |
| `public/regles.js`, `public/solo.js` | Règles communes, monde sans serveur |
| `public/cars.js` | Voitures, conduite, son du moteur |
| `public/online.js` | Potes en direct, planques, lieux à débloquer, loot |
| `public/parking.js` | Parking souterrain |
| `public/world.json` | Emplacements du loot, des ibis et des lieux, fabriqués par `node tools/world.cjs` |
| `server/index.js` | Monde partagé : WebSocket et sauvegarde (Durable Object) |
| `public/kit.js` | Matières, façades, lumière |
| `public/city.json` | Rues, bâtiments et lieux de la zone |
| `public/relief.json` | Relief du sol, grille de 5 m |
| `pipeline/ov.py` | Télécharge les données Overture Maps (`python pipeline/ov.py buildings/building`, etc.) |
| `pipeline/build.py` | Fabrique `public/city.json` |
| `public/places.json` | Vrais commerces, services et monuments du centre (voir plus bas) |
| `pipeline/places_fetch.sh`, `places.py`, `places_kinds.py` | Fabriquent `public/places.json` |
| `pipeline/relief.py` | Pose le relief et corrige les hauteurs avec les mesures laser |
| `tests/shot.cjs` | Captures d'écran automatiques (Playwright) |

## Ce qui est réel, ce qui est imaginé

Rues, contours des bâtiments et noms des lieux viennent des données ouvertes. Felix Street est modélisée à la main. Les autres façades sont générées et ressemblent à un quartier d'affaires, pas exactement aux vrais immeubles.

## Données

© les contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) et [Overture Maps Foundation](https://overturemaps.org).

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

Pour refaire le fichier : `sh pipeline/places_fetch.sh && python3 pipeline/places.py`. Les bureaux, les artisans et les activités à domicile sont écartés.
