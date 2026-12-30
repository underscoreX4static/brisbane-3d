# Ressources réutilisables hors du jeu (Unity, Blender)

Rien ici n'est chargé par le jeu en ligne.

- `matieres/<nom>/` : `baseColor` (sRGB), `normal`, `roughness`, `metallic`, `occlusion` (linéaires). Normales au format OpenGL (vert vers le haut), celui de three.js et de Unity. Taille réelle d'un carreau : `matieres.json`.
- `matieres/sources/*.ptex` : sources Material Maker 1.8, écrites par `tools/pre-unity/matieres.mjs`. Export : `tools/pre-unity/matieres.sh`.
- `modeles/voiture-griffe.glb` : la Gaspish GT3, passée par Blender. Mètres, haut +y, avant +z, origine au sol, roues séparées avec leur pivot, trois niveaux `_LOD0/1/2`. Sans compression. Les roues de droite sont le miroir (échelle x = -1) de celles de gauche.

Dans Unity : `baseColor` en sRGB, `normal` en type Normal map, les autres avec sRGB décoché. Unity attend l'inverse de `roughness` (smoothness = 1 - roughness) : Material Maker sait l'écrire avec `--target "Unity/URP"`.
Le GLB demande le paquet glTFast, et n'a pas été ouvert dans Unity. Le `.blend` et le `.fbx` se refont avec `tools/pre-unity/blender.py`.

## Licences
- Matières et Gaspish GT3 : dessins du projet.
- Les sept autres voitures : modèles Sketchfab sous CC BY 4.0, auteurs dans `public/credits.html`. À citer aussi dans une version Unity. Les marques et modèles réels ont leurs propres droits.
- meshoptimizer 1.3.0 (`public/meshopt.js`), Material Maker 1.8, glTF Transform 4.5.1 : MIT. Blender 5.3.1 : GPL, l'outil seulement, pas les fichiers produits.
