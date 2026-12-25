# Brisbane en 3D

Une ville 3D navigable autour de Felix Street, dans le centre de Brisbane : à pied, vue du ciel, ou au volant d'une Mazda MX-5 ou d'une Toyota GR Corolla. Pensée d'abord pour l'iPad mini en paysage.

## Lancer en local

```
npx serve public
```

Pas d'étape de compilation : `public/` est le site tel quel. three.js est chargé depuis jsDelivr.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `public/main.js` | Monde, avatar, caméra, trafic, itinéraires, interface |
| `public/felix.js` | Felix Street refaite à la main |
| `public/landmarks.js` | Riparian Plaza, ponts, chantier du Waterfront |
| `public/hero.js` | Personnage animé et caméras cinéma |
| `public/cars.js` | Voitures, conduite, son du moteur |
| `public/kit.js` | Matières, façades, lumière |
| `public/city.json` | Rues, bâtiments et lieux de la zone |
| `public/relief.json` | Relief du sol, grille de 5 m |
| `pipeline/ov.py` | Télécharge les données Overture Maps (`python pipeline/ov.py buildings/building`, etc.) |
| `pipeline/build.py` | Fabrique `public/city.json` |
| `pipeline/relief.py` | Pose le relief et corrige les hauteurs avec les mesures laser |
| `tests/shot.cjs` | Captures d'écran automatiques (Playwright) |

## Ce qui est réel, ce qui est imaginé

Rues, contours des bâtiments et noms des lieux viennent des données ouvertes. Felix Street est modélisée à la main. Les autres façades sont générées et ressemblent à un quartier d'affaires, pas exactement aux vrais immeubles.

## Données

© les contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) et [Overture Maps Foundation](https://overturemaps.org).

Relief et hauteurs : © State of Queensland (Department of Natural Resources and Mines, Manufacturing and Regional and Rural Development), CC BY 4.0, mesures de mai 2025, données adaptées.
