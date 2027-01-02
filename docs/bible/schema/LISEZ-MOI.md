# Le schéma interactif de l'histoire

Ouvrir `histoires.html` dans un navigateur : on choisit sa vie année par année, et on voit quelles fins s'ouvrent.

| Fichier | À quoi il sert |
| --- | --- |
| `histoires.html` | La page finale. Ne pas la modifier à la main |
| `moteur.js` | Les règles de l'histoire, année par année |
| `tester.js` | Joue toutes les combinaisons et vérifie 15 règles |
| `textes.json` | Les textes des fins, des rencontres et des légendaires |
| `choix.json` | Les questions de la page « À décider », voir aussi [la liste](../choix-a-faire.md) |
| `gabarit.html`, `construire.py` | Fabriquent la page |
| `package.json` | Permet de lancer `tester.js` ici. Ne touche pas au jeu |

**Quand une règle change :** modifier `moteur.js` ou `textes.json`, puis, dans ce dossier, lancer `node tester.js` (environ 16 secondes) et `python3 construire.py`.

**Dernier test, 2 janvier 2027 :** 15 676 860 années jouées, 11 663 situations, les 13 fins atteintes, les 15 règles respectées.

**Ce que ce test ne voit pas :** il vérifie l'histoire sur le papier, pas le jeu. Il avance année par année et ne compte ni l'argent, ni les dates exactes, ni les trajets, ni les missions ratées. Quand une règle n'est pas encore décidée, il suit une hypothèse.
