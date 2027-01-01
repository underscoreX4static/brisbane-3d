# Ce qui existe déjà pour les voitures

[Sommaire](README.md) · [Les 18 filons](categorie-06-filons.md) · [Catégorie 5](categorie-05-legendaires.md)

Relevé dans le code de `main` le 1er janvier 2027, en lecture seule. **À réutiliser, pas à refaire.** (Gaspard, L14)

## Dans le jeu aujourd'hui

| Système | Ce qu'il fait | Où sur la carte | Fichiers | Qui l'ouvre |
| --- | --- | --- | --- | --- |
| Garages | Peinture, néon, moteur, pneus, freins. Efface aussi les étoiles de police, même avec une voiture volée | 3 : Centre, Spring Hill, South Bank | `tuning.js`, `atelier.js` | **Personne : ouverts à tous** |
| Parkings | Ranger et reprendre **ses** voitures. On n'y vend rien | 2 : Parking souterrain, Hertz de Charlotte Street | `parking.js`, `garage.js` | Ouverts à tous |
| Casse | Rachète une voiture volée, une toutes les 3 minutes | 1, au sud | `roues.js`, `volant.js` | Lenny en parle, mais on peut y aller sans lui |
| Voler une voiture | Arrêter une voiture ou forcer une voiture garée. 3 modèles | Partout | `roues.js`, `volant.js` | Personne |
| Courses de rue | 5 courses, 3 adversaires, primes et trophée | 5 départs | `epreuves.js`, `race.js`, `courses.json` | **Enzo** |
| Location | 8 véhicules, à la journée | 3 agences | `roues.js`, `volant.js` | Personne |
| Achat | Voitures et motos | Occasions de Kev, Prestige du Centre | `mode.js`, `collection.js` | Personne |
| Essence | Panne sèche, dépannage | Partout | `fuel.js`, `jerry.js` | Jerry |

**Les filons liés aux voitures.** « Une voiture à récupérer » (Ghost) finit à la casse. « Un pari sur une course » (Vince) utilise une des 5 courses. « Chauffeur privé » (Marcus) demande une voiture.

## Comparé à la décision L14

| Demande | Ce qui existe | Ce qui manque |
| --- | --- | --- |
| Ghost : missions de voitures volées | Le vol, le filon et la casse | Relier la confiance de Ghost |
| Ghost : parkings de revente | Seulement la casse. Les deux parkings servent à ranger | **La revente dans un parking n'existe pas** |
| Vince : courses | Les 5 courses et son filon | Dire ce que devient Enzo |
| Vince : garages partenaires | Les 3 garages | Ils sont ouverts à tous : il faudrait un avantage réservé |
| Vince : courses exclusives | Rien de réservé | Choisir parmi les 5, ou en prévoir d'autres |

## Ce que Gaspard a décidé ensuite

- **Courses (B6) :** Enzo garde les cinq courses. Vince a les paris et les courses exclusives.
- **Garages (B7) :** ouverts à tous. À 40 % avec Vince, 20 % de remise (F6-8).
- **Casse (B8) :** ouverte à tous. À 40 % avec Ghost, un point de revente qui paie 25 % de plus (F6-8).
- **Ordre des voitures :** camionnette, Twingo, 206, Golf, GT-R. Il tient même avec le moteur au maximum.

Rien n'est retiré au joueur. À créer plus tard : le point de revente, les avantages et les courses exclusives.

## Pour les véhicules surprises

Décisions L16 et L17, dans la [catégorie 5](categorie-05-legendaires.md).

- **À réutiliser :** le tuning (16 couleurs, 4 finitions, moteur en 3 niveaux), la garde-robe pour la tenue, et la liste des voitures possédées.
- **À créer plus tard :** les cinq modèles, la peinture caméléon et les jantes uniques.

## Le reste du jeu, comparé aux nouvelles règles

- **Confiance.** Le jeu a déjà une jauge de 0 à 100 pour les six contacts, avec les mêmes paliers : 20, 40, 60 et 80. Les gains par mission ne sont pas ceux du nouveau barème.
- **Fausses fiches.** L'imprimeur en vend dès le début, sans rien cacher : 700 $ la fiche, 10 jours chacune, avec un risque d'amende. La décision L13 demande de cacher cette voie jusqu'à 26 h, et B5 ajoute ses conditions.
- **Petit grossiste.** Zack donne sa position chaque jour. Il vend, mais n'a ni mission ni jauge de confiance. Il lui faudra les deux, au niveau 9 (B3).
