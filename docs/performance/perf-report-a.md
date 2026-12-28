# Rapport A

Base : `799f29f`. Mesures sur un serveur sans carte graphique (744 × 1000), sauf mention contraire. Les temps de la carte graphique se mesurent sur l'appareil.

**Qui fait quoi dans A.** Gaspard a commencé A : détails lointains (A03) et ombres (A05), sur `main` depuis le 28 décembre à 23 h 15 (`bafb93d`, `details.js`). L'instance de l'utilisateur ne prend que les matières (A04) et l'essai de la map par carrés (A03, à caler avec Gaspard avant tout code). Le reste de A est à Gaspard.

| Tâche | État | Résultat |
|---|---|---|
| A04, objets immobiles | VALIDÉ sur serveur | Place recalculée seulement si elle change : préparation 5,5 → 5,1 ms, 0 objet déplacé sur 3 358. Appareil : N/D |
| A04, tri par programme | NON_RETENU | Changements 80 → 64 à Felix Street, 57 → 54 au Mall, mais le tri coûte autant qu'il rapporte |
| A04, d'où vient le coût des matières | EN_COURS | iPad mini 6 : moitié moins de pixels ne fait gagner que 3 ms sur 25. Le test de l'appareil sépare maintenant sol, façades, pixels et préparation. Résultat attendu |
| A03, map par carrés | EN_COURS, pas de code | 315 Mo de formes, dont 178 Mo à plus de 520 m de (-300, 200), déjà découpées en morceaux. Difficulté : après envoi, la copie en mémoire est jetée, il faut un moyen de retrouver un morceau |
