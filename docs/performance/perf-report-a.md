# Rapport A

Base : `799f29f`. Mesures sur un serveur sans carte graphique (744 × 1000), sauf mention contraire. Les temps de la carte graphique se mesurent sur l'appareil.

**Qui fait quoi dans A.** Gaspard a commencé A : détails lointains (A03) et ombres (A05), sur `main` depuis le 28 décembre à 23 h 15 (`bafb93d`, `details.js`). L'instance de l'utilisateur ne prend que les matières (A04) et l'essai de la map par carrés (A03, à caler avec Gaspard avant tout code). Le reste de A est à Gaspard.

| Tâche | État | Résultat |
|---|---|---|
| A04, objets immobiles | VALIDÉ sur serveur | Place recalculée seulement si elle change : préparation 5,5 → 5,1 ms, 0 objet déplacé sur 3 358. Appareil : N/D |
| A04, tri par programme | NON_RETENU | Changements 80 → 64 à Felix Street, 57 → 54 au Mall, mais le tri coûte autant qu'il rapporte |
| A04, d'où vient le coût des matières | EN_COURS | iPad mini 6 : moitié moins de pixels ne fait gagner que 3 ms sur 25. Le test de l'appareil sépare maintenant sol, façades, pixels et préparation. Résultat attendu |
| A03, map par carrés | EN_COURS, pas de code | 315 Mo de formes, dont 178 Mo à plus de 520 m de (-300, 200), déjà découpées en morceaux. Difficulté : après envoi, la copie en mémoire est jetée, il faut un moyen de retrouver un morceau |
| A03, map par carrés, étape 1 | COUPÉE | `carres.js`, puce 280 → 160 Mo sur serveur, mais redémarrages en boucle signalés au chargement. Éteinte par défaut (`6237fdf`), `window.__carres = true` pour l'essayer |
| A04, points en double | EN_COURS, éteint par défaut | `share()` dans `leger.js`, essai avec `?points=1` dans l'adresse. Serveur : ville 8,7 → 4,2 M de points, puce 260 → 161 Mo, 1 s de chargement en plus, image identique hors véhicules, passants et pluie. Vitesse de dessin : pas de gain visible sur serveur, à mesurer sur appareil. | Mac, lieu -12,-228 : 8,8 ms sur 16,9 ne dépendent pas des pixels. Même endroit sur serveur : 1,84 M de points calculés, 0,69 M différents. Mesure : `node tests/points.cjs` |
