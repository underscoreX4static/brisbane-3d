# Rapport A

Base : `799f29f`. Mesures sur un serveur sans carte graphique (744 × 1000), sauf mention contraire. Les temps de la carte graphique se mesurent sur l'appareil.

**Qui fait quoi dans A.** L'instance de l'utilisateur prend les matières (A04) et l'essai de la map par carrés (A03). Tout le reste de A est libre pour Gaspard : A01, A02, A05, A06, A07, A08. Fichiers à ne pas modifier en même temps sans prévenir : `leger.js`, `essai.js`, `loin.js`, et `main.js` pour ce qui touche au chargement de la ville.

| Tâche | État | Résultat |
|---|---|---|
| A04, objets immobiles | VALIDÉ sur serveur | Place recalculée seulement si elle change : préparation 5,5 → 5,1 ms, 0 objet déplacé sur 3 358. Appareil : N/D |
| A04, tri par programme | NON_RETENU | Changements 80 → 64 à Felix Street, 57 → 54 au Mall, mais le tri coûte autant qu'il rapporte |
| A04, d'où vient le coût des matières | EN_COURS | iPad mini 6 : moitié moins de pixels ne fait gagner que 3 ms sur 25. Le test de l'appareil sépare maintenant sol, façades, pixels et préparation. Résultat attendu |
| A03, map par carrés | EN_COURS, pas de code | 315 Mo de formes, dont 178 Mo à plus de 520 m de (-300, 200), déjà découpées en morceaux. Difficulté : après envoi, la copie en mémoire est jetée, il faut un moyen de retrouver un morceau |
