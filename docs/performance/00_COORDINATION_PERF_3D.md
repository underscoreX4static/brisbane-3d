# Brisbane Simulator WHV Edition — Coordination des deux instances

**Version de référence auditée :** dépôt `underscoreX4static/brisbane-3d`, branche `main`, commit `ca3dc7f096070bded916631f4a0af43e060b7d58` (26/12/2026). Vérifier le HEAD au démarrage : si le dépôt a évolué, réviser les chemins et vérifier le périmètre, sans écraser les nouveaux travaux.

## Mission commune

Optimiser exclusivement les performances 3D, la fluidité réelle et ressentie, le temps de chargement, l'usage CPU/GPU/mémoire, la stabilité de la cadence, la latence des contrôles et les ralentissements en déplacement ou en multijoueur. Conserver l'identité visuelle, le contenu de Brisbane et l'intégralité des comportements de jeu existants. Aucun changement de monnaie, de paiement, de carrière, de missions, de progression, de règles, de sécurité métier, de sauvegarde fonctionnelle ou de contenu. Pas de nouveau quartier, véhicule ou système de jeu. Aucun refactoring gratuit, aucune réécriture du moteur.

Ce dossier est un cahier de tâches, pas un patch ni un diagnostic de FPS mesurés. Les tests de règles passés durant l'audit ne constituent pas une preuve de performance graphique. Les observations sont à confirmer par profilage.

## À donner aux instances

- **Instance A :** ce document + `01_INSTANCE_A_MOTEUR_RENDU.md` ; elle peut lire le lot B à titre informatif.
- **Instance B :** ce document + `02_INSTANCE_B_ENTITES_FLUIDITE.md` ; elle peut lire le lot A à titre informatif.
- **Charge estimative :** 8 tâches et 33 points d'effort par instance. Les points sont relatifs (3 = modeste, 4 = moyen, 5 = important) et non une promesse de durée.
- A et B commencent en parallèle au même commit de base. A01 et les premières mesures ciblées de B sont en lecture seule ; ne pas attendre la fin d'un lot pour démarrer l'autre.
- Au lieu de prendre les tâches de l'autre instance, terminer une tâche, la tester, faire un commit explicite, puis prendre la suivante de SON propre lot.

## 1. Répartition non négociable

| Instance | Périmètre unique | Exemples de fichiers existants |
|---|---|---|
| A | Boucle centrale, rendu, qualité, monde statique, démarrage, ressources graphiques globales | `main.js`, `pace.js`, `essai.js`, `boite.js`, `kit.js`, `surface.js`, `leger.js`, `loin.js`, `decks.js`, `grass.js`, `post.js`, `mood.js`, `signs.js`, `brisbane.js`, `ville.js`, `felix.js`, `mary.js`, `landmarks.js`, `valley.js`, `wharf.js`, `pompette-dehors.js`, `tools/build.mjs` |
| B | Personnages et véhicules dynamiques, circulation, scènes intérieures, interactions, animations, synchronisation réseau côté rendu | `online.js`, `hero.js`, `bd.js`, `who.js`, `people.js`, `street.js`, `traffic.js`, `cars.js`, `parking.js`, `garage.js`, `collection.js`, `inside.js`, `interieur.js`, `star.js`, `pompette.js`, `met.js`, `prohibition.js`, `lina.js`, `impacts.js`, `play.js`, `fight.js`, `feel.js`, `ath.js`, `phone.js`, `minimap.js`, `streets.js`, `atrium.js`, `ezymart.js`, `hostel.js`, `raccourci.js`, `assist.js`, `volant.js`, `berlines.js`, `alfa.js`, `beta.js`, `porsche.js` |

**A est l'unique propriétaire de `public/main.js`. B est l'unique propriétaire de `public/online.js` et des modules des entités.** A peut appeler les fonctions existantes de B mais ne modifie pas leurs fichiers. B peut lire et profiler `main.js` mais ne doit jamais l'éditer. Le rendu intérieur est B (cycle de vie des Room, objets et mises à jour) ; le renderer/les effets globaux sont A. Les constructeurs de lieux mixtes `met.js`, `lina.js`, `star.js`, `pompette.js`, `prohibition.js` appartiennent à B, y compris si A repère une lourdeur dans leur construction. Le `street.js` dynamique appartient à B ; `streets.js` (Streets Beach) est attribué à B si une intervention mesurée est nécessaire.

**Autres fichiers :** chaque liste est un droit d'intervention, pas une obligation de modifier tous ces fichiers. Avant d'éditer un fichier public non listé, le déclarer dans le journal de son lot et vérifier qu'il ne figure pas dans l'autre lot. Si ce fichier touche les deux périmètres, obtenir une attribution explicite du coordinateur (Gaspard) avant modification. Ne pas modifier `server/index.js`, `public/rules.js`, `public/vie.js`, `public/travail.js`, `public/carriere.js`, `public/reprise.js`, `public/suite.js` ni les données géographiques pour cette phase. Ne pas modifier les imports de Three.js à travers tout le projet : c'est transversal et hors périmètre immédiat. Pas d'ajout de dépendance lourde ni de changement de version de Three.js.

**Fichiers partagés protégés :** `package.json`, `package-lock.json`, `wrangler.jsonc`, `README.md`, `public/index.html`, styles globaux, tests existants communs. Les garder inchangés sauf accord explicite. Exception : A peut modifier `public/index.html` / `tools/build.mjs` pour un problème de démarrage mesuré et documenté ; B ne les modifie jamais. Les scripts de test nouveaux sont nommés `tests/perf-a-*.mjs` / `tests/perf-a-*.cjs` ou `tests/perf-b-*.mjs` / `tests/perf-b-*.cjs` ; aucune modification d'un test de l'autre lot. Si un test existant doit évoluer pour une raison légitime, son propriétaire est celui du code concerné, après accord si partagé. Ne jamais rendre un test plus permissif pour faire apparaître un gain artificiel.

## 2. Contrats d'intégration entre A et B

Conserver les exports, les signatures et les données de `window.city` (dont `city.hooks`, `city.room`, `city.renderer`, `city.me`, `city.drive` et les API de `online`, de `Room` et des véhicules), ainsi que les unités, règles de temps et comportements des entrées. Pas de renommage massif.

- A peut améliorer le scheduling et la boucle centrale, mais doit garantir que les callbacks existants de `city.hooks` reçoivent des `dt`/`T` compatibles, que les mises à jour intérieures gardent leur fonctionnement et que les champs exposés restent valides. Une interface nouvelle doit être **facultative** et rétrocompatible ; B ne dépend pas d'une modification A non fusionnée.
- B peut optimiser ses propres callbacks, la fréquence de calcul des entités non proches et la durée de vie de ses ressources. B ne change pas la fréquence de la boucle entière, les paramètres globaux de rendu, le format des messages réseau ou la physique globale. Les actions importantes et les commandes gardent leur réactivité.
- A traite le renderer, les cibles de rendu, les textures globales et le cache de portraits de `main.js`. B traite les ressources **uniques** de ses personnages, voitures, effets et salles. Une géométrie ou un matériau partagé ne doit jamais être détruit tant qu'un autre objet l'utilise.
- A traite les objets statiques et le chargement initial ; B traite les objets dynamiques et les intérieurs. Si `main.js` construit ou appelle un module de B, A adapte seulement l'appel ou l'ordre des appels sans modifier ce module. B préserve la signature ou propose un changement d'API facultatif.
- Si B découvre qu'une optimisation doit modifier `main.js`, créer une demande `REQ-B-XX` (fichier, fonction, problème mesuré, interface proposée, test). A décide et implémente côté `main.js` en gardant la compatibilité. Inversement, A transmet `REQ-A-XX` pour toute intervention dans un module B. Ne jamais appliquer le patch du voisin soi-même.
- **Les deux lots partagent un protocole de mesure, pas un fichier de code en cours d'édition.** A01 est responsable de l'outillage central. B08 est responsable des scénarios dynamiques supplémentaires. B peut utiliser `performance.mark/measure` ou un script indépendant pour ses tests sans attendre une API de métriques A.

## 3. Travail Git : véritable séparation

Dans un clone Git propre, regarder `git status --short`, `git branch --show-current`, `git rev-parse HEAD`. Ne jamais supprimer des modifications utilisateur. Créer deux branches et deux répertoires de travail distincts au **même SHA validé**. Exemple (depuis la racine du clone, uniquement si les noms/dossiers n'existent pas) :

```bash
git worktree add -b perf/a-moteur ../brisbane-perf-a <SHA_BASE>
git worktree add -b perf/b-entites ../brisbane-perf-b <SHA_BASE>
```

Si deux clones indépendants sont déjà disponibles, ils constituent aussi une séparation suffisante. Ne pas utiliser deux sessions dans le même worktree et ne pas modifier la branche `main`. Aucun `push --force`, `reset --hard`, `clean -fd`, déploiement Cloudflare, modification de secrets ou écrasement du travail d'autrui. Committer une tâche à la fois (`perf(a): A03 ...`, `perf(b): B01 ...`), avec diff limité. Les tests/builds doivent écrire dans le worktree propre de chaque instance ou dans un répertoire temporaire dédié ; `dist/` généré ne doit pas être committé. Utiliser des ports locaux distincts (ex. A 8787/B 8788 si disponibles, adapter la commande), jamais le jeu public pour les tests qui changent la partie. Avant chaque commit : inspecter `git diff --stat`, `git diff --name-only`, et vérifier l'attribution des fichiers. Si un nom de branche existe, ne pas l'écraser.

## 4. Protocole de mesure identique

### Avant et après toute optimisation

1. Relever commit, appareil réel ou environnement d'émulation, OS, navigateur, résolution / DPR effectif, profil qualité, cadence demandée, conditions réseau, chauffe, mode économie d'énergie et nombre de joueurs. Ne pas mélanger appareils ni profils dans une comparaison. Sur machine virtuelle/logicielle, signaler que ce n'est pas représentatif du GPU d'un téléphone.
2. Utiliser le réglage existant **Tester mon appareil** (`essai.js`) et les informations `renderer.info`; compléter avec le profiler navigateur / `performance.now()` lorsque possible. La moyenne FPS seule est insuffisante. Mesurer : médiane des temps d'image, p95/p99, FPS, frames > 33,3 et > 50 ms, long tasks > 50 ms, draw calls, triangles, géométries, textures, programmes GPU, délai de première image et délai avant contrôles jouables. Pour le réseau, mesurer messages/s si pertinent, sans toucher aux règles serveur. Métriques GPU indisponibles : marquer N/D, pas zéro.
3. Au moins 3 répétitions de 60 s sur le même trajet/scénario, avec une phase chaude de 10 s à part ; distinguer démarrage à froid (cache navigateur dédié) et trajet chaud. Noter la médiane des répétitions et le pire cas. Refaire le scénario de chauffe plus long (20–30 min) au minimum après les optimisations combinées ; si matériel indisponible, fournir le script et la procédure, sans annoncer un résultat.
4. Comparer à qualité et cadence identiques, puis tester le mode adaptatif séparément. 60 FPS ≈ 16,7 ms/image ; 30 FPS ≈ 33,3 ms/image. Objectif indicatif : p95 le plus proche possible du budget de la cadence cible, réduction des grosses saccades et de la mémoire, sans promettre une fréquence sur un matériel non testé. Ne pas considérer une diminution de résolution ou de population comme un succès à elle seule.
5. Pour chaque changement : valider visuellement jour/nuit, intérieurs, conduite, marche et commandes tactiles. Une optimisation non mesurable, régressive ou qui change trop le rendu doit rester proposée ou être retirée du commit (sans effacer le travail d'autrui).

### Parcours de référence communs

| ID | Parcours (mêmes conditions avant/après) | Focus |
|---|---|---|
| S0 | Lancement à froid puis à chaud, choix d'un personnage local de test, marche possible | Démarrage, blocages JS, réseau |
| S1 | Felix Street → CBD, marche et caméra tournée à 360° | Géométrie, ombres, pop-in, inputs |
| S2 | Conduite rapide CBD → Fortitude Valley, virages, freinage, retour | Streaming, collision, trafic, frame-time |
| S3 | The Star : entrée, ascenseurs, niveaux, Pompette, sortie | Transitions, objets/ressources, stabilité |
| S4 | Prohibition, The MET, Lina Rooftop, extérieur/intérieur, jour/nuit | Éclairages, personnages, transitions |
| S5 | South Bank/Streets Beach : terre/eau, natation, vue de l'eau | Reflets, shaders, collisions |
| S6 | Deux à quatre joueurs de test, mouvements simultanés, entrées/sorties/reconnexions | Avatars, interpolation, mémoire GPU |
| S7 | 20 min dont au moins 20 entrées/sorties/retours, rotation caméra ; changer d'onglet puis revenir | Fuites, récupération WebGL, chauffe |
| S8 | Mode portrait/paysage mobile, bascule 30/60, qualité haute/auto, commandes tactiles/clavier | Cadence, interface, entrées |

Ne pas inventer un trajet ou un accès qui n'existe pas dans cette version : adapter le parcours aux entrées effectivement disponibles, documenter le trajet précis. Si The Star ou un club manque dans le clone actualisé, le signaler et choisir le lieu équivalent sans l'ajouter. Les cibles sont le Samsung de Gaspard, l'iPad mini et un PC ; des captures ou tests émulateur ne remplacent pas les mesures sur ces appareils.

## 5. Journal de livraison par instance

Chaque instance tient un rapport distinct dans son worktree (par ex. `perf-report-a.md` / `perf-report-b.md`, ne jamais éditer le présent cahier commun). Une ligne par tâche : `ID | état | commit | fichiers | scénario | avant/après | tests | risques | demande d'interface`. États : À_FAIRE, EN_COURS, VALIDÉ, BLOQUÉ, NON_RETENU. Un gain non observé n'est pas VALIDÉ. Préciser N/D et pourquoi. Pour chaque action, inclure : problème mesuré, changement minimal, preuves, régression éventuelle, procédure de retour en arrière (revert du commit par le coordinateur si nécessaire). Lorsque toutes les actions d'un lot finissent, fournir liste des commits, fichiers modifiés, résultats et demandes non traitées.

## 6. Intégration finale (Gaspard / instance désignée)

1. S'assurer que les deux branches partent du même SHA ou que toute évolution est expliquée. Comparer `git diff --name-only <BASE>...perf/a-moteur` et l'équivalent B. Une intersection non autorisée = STOP et attribution explicite ; ne pas résoudre automatiquement en prenant une version entière.
2. Créer une branche d'intégration dédiée depuis la base validée. Fusionner A puis B **sur cette branche**, résoudre les conflits seulement après analyse, ne jamais écraser une branche source. Les branches A/B restent disponibles. Faire un nouveau passage sur les contrats `main.js`/modules B et les demandes REQ.
3. Relancer les tests des deux lots, les tests existants ciblés et les parcours S0–S8. Les améliorations combinées ne sont pas forcément la somme des gains individuels : mesurer la version intégrée à paramètres égaux.
4. Valider que les graphismes restent cohérents et qu'aucune régression de gameplay n'a été ajoutée. Pas de publication ni de fusion dans `main` sans accord de Gaspard. Si un gain apporte une régression, isoler le commit concerné et proposer son retrait ; ne pas annuler en bloc le travail utile de l'autre instance.

**Règle finale :** améliorer le jeu déjà existant, pas faire de Brisbane un autre jeu plus vide. On recherche surtout la disparition des micro-freezes, des chutes brutales de FPS, des plantages graphiques et des délais d'interaction. Les décisions de qualité graphique doivent être justifiées par les mesures.
