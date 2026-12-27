# Instance B — Entités dynamiques, déplacements et fluidité du jeu

## Brief d'exécution à lire avant de coder

Tu es l'instance B du chantier performance de Brisbane Simulator WHV Edition, dépôt `underscoreX4static/brisbane-3d`. Référence auditée : `ca3dc7f096070bded916631f4a0af43e060b7d58`. Lis impérativement le fichier commun `00_COORDINATION_PERF_3D.md` (protocole, attributions, mesures, branches, livraison), puis vérifie la version effective du clone. Tu n'as pas à développer de contenu ni à modifier les règles de jeu, la progression, les paiements, l'économie, la sauvegarde fonctionnelle ou les missions. Gaspard souhaite exclusivement des performances plus stables et une meilleure réactivité, notamment sur mobile. Ne déploie rien.

**Tu travailles en parallèle d'une instance A qui possède exclusivement `public/main.js`, le renderer, les ombres/reflets globaux, le monde statique, le chargement initial, le diagnostic global et la cadence.** Tu es seul responsable de `online.js`, des avatars, véhicules, circulation, Room et systèmes dynamiques/interaction. N'édite pas `main.js`, `pace.js`, `kit.js`, `surface.js`, `leger.js`, `loin.js`, `essai.js`, `boite.js`, ni les autres fichiers A. Tu peux lire et profiler la boucle centrale : si une optimisation nécessite une modification de celle-ci, envoie une demande REQ-B à A comme décrit dans le cahier commun. Ne change jamais les contrats partagés unilatéralement. Respecte l'ordre des tâches ; chaque tâche fait l'objet de mesures avant/après, d'un test et d'un commit isolable. Si les mesures invalident l'hypothèse, indiquer NON_RETENU et passer à la suite.

## Plan — 8 tâches, 33 points d'effort

| ID | Priorité | Sujet | Effort | Scénarios |
|---|---|---|---:|---|
| B01 | P0 | Avatars, PNJ, mémoire et animations | 5 | S1, S4, S6, S7 |
| B02 | P1 | Circulation, véhicules et physique locale | 5 | S1, S2, S6 |
| B03 | P0 | Cycle de vie des intérieurs et transitions | 5 | S3, S4, S5, S7 |
| B04 | P1 | Fluidité multijoueur côté client | 4 | S2, S6, S7 |
| B05 | P1 | Effets d'action, pools et saccades de première utilisation | 4 | S1, S4, S6 |
| B06 | P1 | Proximité, DOM, HUD et GPS | 4 | S1, S2, S3, S8 |
| B07 | P1 | Contrôles, caméra auxiliaire et réactivité | 3 | S2, S3, S8 |
| B08 | P0 | Tests ciblés dynamiques et endurance | 3 | S3, S4, S6, S7 |
| **Total** | | | **33** | |

---

### B01 — Cycle de vie des avatars, PNJ et animation à distance (5)

**Fichiers B :** `public/online.js` (construction/remplacement/suppression d'avatar uniquement), `public/hero.js`, `public/bd.js`, `public/who.js`, `public/people.js`, `public/street.js`. A est responsable du chargement initial et du renderer ; B ne change pas leurs APIs.

**Observation auditée :** `online.js` recrée certains corps distants dans `join(o)` et retire le corps dans `drop(k)` avec `removeFromParent()` sans appeler systématiquement `free()`. Le modèle `makeHero()` de `hero.js` possède une méthode `free()` qui libère ses géométries skinnées et son squelette. C'est un risque de croissance des ressources GPU après connexions/apparences répétées, pas une fuite quantifiée sur téléphone. Les avatars, personnages assis et passants ont des animations dont une partie peut parfois être évitée hors écran.

**Travail :** reproduire sur copie locale des entrées/sorties/reconnexions, changements d'apparence, nage et salles. Vérifier la propriété de chaque ressource (unique ou partagée) et appeler une routine de libération exactement une fois sur les corps définitivement remplacés ou supprimés ; ne pas libérer les ressources encore utilisées par la scène ni modifier les matériaux partagés. Identifier les créations répétées coûteuses, réutiliser les avatars à look identique lorsque sûr ; optimiser les allocations temporaires et la fréquence de pose des PNJ éloignés/hors vue, avec interpolation de mouvement près du joueur, sans supprimer des interactions. Garder les personnages utiles et la densité de foule normale en vue proche. Éviter de reconstruire les personnages à chaque message de présence si rien n'a changé. Gérer l'invalidation des callbacks async si un joueur est parti.

**Acceptation :** S1/S4/S6/S7, ressources et time-frame relevés après une série d'au moins 20 reconnexions/remplacements/entrées-sorties ; après chauffe, pas de croissance inexpliquée répétitive ; aucun corps fantôme, personnage invisible ou texture/squelette disparu. Tester marche, animation, nage, tenue et personnage assis. Relever les ressources partagées restantes plutôt que supposer que tout doit revenir à zéro. Les tests actuels `memoire.cjs`, `shots.cjs`, `streets.cjs` restent valides selon le code touché.

### B02 — Circulation, véhicules, collisions et simulations locales (5)

**Fichiers B :** `public/traffic.js`, `public/street.js`, `public/cars.js`, `public/parking.js`, `public/garage.js`, `public/collection.js`, `public/berlines.js`, `public/alfa.js`, `public/beta.js`, `public/porsche.js`, modules de véhicules autorisés. B peut profiler `traffic(dt, T)` et les fonctions de conduite de `main.js` mais ne les modifie pas : si un goulot central est démontré, REQ-B à A.

**Observation :** le projet utilise déjà des systèmes d'instancing, un modèle de conduite, des véhicules dynamiques et une grille de proximité. À grande vitesse, les calculs de circulation, détection de proximité, collisions, chargement de véhicules, freins/feux et mises à jour d'autres voitures peuvent s'accumuler. Leur coût réel doit être distingué de celui des ombres et du monde statique (A).

**Travail :** profiler conduite sur le même trajet en ville avec et sans trafic dynamique dans un mode diagnostic local. Mesurer les recherches de voisins/collisions, la mise à jour CPU des voitures, créations/suppressions et modèles chargés. Mettre à profit l'index spatial si utile, limiter les recherches larges, éviter les allocations dans les passages chauds, recycler les objets temporaires ou véhicules appropriés sans rémanence d'état. Étaler les mises à jour des voitures éloignées, interpoler les positions et précharger/mettre en cache les modèles fréquemment utilisés sans charger toute la collection en mémoire. Garder les collisions et la physique à pleine précision dans la zone de danger/proximité. Ne toucher ni vitesse réelle des véhicules, ni adhérence, freinage, tarifs, stationnement, propriété, ni règles de course. Ne pas changer les modèles statiques A.

**Acceptation :** S1/S2/S6 à qualité identique : baisse de p95/p99 ou du coût CPU de circulation/chargement, aucun véhicule qui apparaît devant le joueur à distance dangereuse, aucun traversage de murs, pas de trajectoires saccadées ni de changement de comportement entre 30/60 FPS. Tests `drive.cjs`, `circulation.cjs`, `roues.cjs`, `race.cjs` et tests de parking pertinents. Si le goulet est dans `main.js`, fournir à A la fonction, la trace et un test, sans éditer ce fichier.

### B03 — Entrées/sorties des intérieurs, mémoire de Room et transitions (5)

**Fichiers B :** `public/inside.js`, `public/interieur.js`, `public/online.js` (gestion de salles), `public/star.js`, `public/pompette.js`, `public/met.js`, `public/prohibition.js`, `public/lina.js`, `public/atrium.js`, `public/ezymart.js`, `public/hostel.js`, `public/parking.js` et autres modules de salles seulement après vérification de leur attribution. Les paramètres du renderer et le `bake()` général restent à A.

**Observation auditée :** les intérieurs sont des `Room` séparées avec scènes, lumières, personnages, textures et gestion d'événements. `Room.leave()` libère déjà certains éléments et une ressource d'environnement ; `online.js` conserve également des Room en cache. Conserver des scènes en cache est parfois bénéfique, mais certaines transitions peuvent accumuler des ressources, timers, handlers ou constructions synchrones. Ce sont des hypothèses à valider.

**Travail :** mesurer une première entrée et les revisites de Pompette, The Star, clubs, hostel/garage et autres salles lourdes. Tracer CPU, GPU, mémoire de ressources et nombre d'objets/handlers actifs. Vérifier arrêt propre des animations, effets périodiques et hooks de la salle quittée ; ne pas les laisser calculer hors salle, sauf si nécessaires au gameplay. Définir une stratégie de cache bornée ou d'éviction par coût/usage pour les salles réellement coûteuses, en gardant leurs géométries/tex partagées et états persistants. Préparer progressivement ou réchauffer à proximité une salle juste avant son entrée si les mesures démontrent une transition lourde, sans charger tous les locaux. Éviter les recompositions de matériaux/éclairage intérieur inutiles et les reconstructions de la même pièce à répétition. B ne change pas les réglages globaux d'ombre/rendu, seulement l'usage des objets et cycles de vie propres aux salles. Préserver les portes, étages, ascenseurs, coordonnées, scènes et interactions.

**Acceptation :** S3/S4/S5/S7, au moins 20 allers-retours distribués entre lieux, délai entrée/sortie et mémoire après chauffe. Aucune salle noire, personnage coincé, handler qui se déclenche deux fois, décor disparu, lumière figée ni changement de contenus ou états de missions. Tests `inside.cjs`, `star.cjs`, `pompette.cjs`, `met.cjs`, `prohibition.cjs`, `lina.cjs`, `memoire.cjs`, `streets.cjs` selon zones. Ne pas annoncer de fuite résolue sans données comparatives.

### B04 — Réseau graphique et interpolation multijoueur (4)

**Fichiers B :** `public/online.js` (synchronisation et interpolation des joueurs/voitures, cadence de rendu distante). Lire `server/index.js` uniquement pour comprendre le protocole. Ce lot ne modifie pas le serveur, les paiements, la sécurité, les authentifications, inventaires ou règles multijoueur. La libération des avatars est B01, ne pas refaire cette tâche ici.

**Observation auditée :** la position du joueur est transmise sur changement au plus toutes les 100 ms et le client interpole les autres joueurs à partir d'une file bornée (`p.q`, `LATE = 160`). Les messages de positions, l'interpolation, les cartes et animations de joueurs distants peuvent générer du coût CPU, des sauts ou un décalage visible. Le serveur fixe un plafond de 24 joueurs ; l'objectif n'est pas d'augmenter le plafond mais de conserver une qualité de jeu stable à plusieurs.

**Travail :** utiliser plusieurs clients locaux et des scénarios réseau dégradé reproductibles (latence/jitter si l'outil le permet). Mesurer réception/traitement, frame-time et continuité de déplacement, distinguer la latence réseau de la charge GPU. Vérifier réutilisation des vecteurs/structures, fréquence de rafraîchissement des tags/animations distants, interpolation angulaire, files de snapshots bornées, et holdup lors d'une brève perte de réseau. Si nécessaire, limiter localement les calculs d'avatars lointains/hors vue et lisser les petits écarts sans créer une latence de commande inacceptable. Les messages/actions importants ne doivent pas être supprimés ou fusionnés par erreur. Conserver les unités et format des messages serveur, les règles de synchronisation, les rencontres et transitions. Ne pas implémenter une diffusion par proximité serveur sans un projet distinct hors périmètre : ici optimisation côté rendu/client uniquement.

**Acceptation :** S2/S6/S7 : mesures avant/après du coût CPU client et du jitter visuel, reste fluide avec 2–4 joueurs locaux à défaut d'un vrai groupe plus grand ; positions stables et absence de corps fantôme à la reconnexion, pas de dégradation des interactions. Tester `tests/online.mjs` avec serveur local si disponible et `silence.mjs` pour les connexions silencieuses ; ne pas annoncer un test à 24 joueurs si seulement 2 ou 4 ont été utilisés. Si réseau réel n'est pas disponible, livrer le scénario reproductible et marquer N/D.

### B05 — Effets visuels et micro-freezes à la première action (4)

**Fichiers B :** `public/impacts.js`, `public/play.js`, `public/fight.js`, `public/feel.js` (traces de pneus/fumée), modules d'effets/animations dynamiques autorisés. A possède le warm-up global dans `boite.js` et le rendu/shaders généraux. Ne pas modifier `boite.js`, `surface.js` ou `kit.js` : communiquer une demande REQ-B pour préchauffage global supplémentaire.

**Observation :** la boîte noire et un warm-up existent déjà pour préparer les premières interactions graphiques, les particules et certains modèles. La première utilisation d'un effet, ou une succession rapide d'effets/animations en ville, peut malgré tout provoquer un coût de création de géométrie, shader ou allocation JS.

**Travail :** mesurer première action et actions répétées dans des scénarios de jeu normaux. Repérer les créations/détructions massives, l'effet récurrent trop coûteux, les buffers non réutilisés, les timers non arrêtés et les objets non libérés. Réutiliser les pools existants lorsque sûr, plafonner uniquement les effets visuels secondaires selon le profil/visibilité (pas les entités ni règles de jeu), éviter de recalculer la même donnée à chaque frame, réinitialiser l'état des objets au retour en pool. Éviter que plusieurs effets lourds commencent sur la même frame si un étalement discret est possible sans retard perceptible. Ne pas modifier dégâts, animation de commande essentielle, timings des actions, contenu, sons ou règles de gameplay. Si la compilation de shader et non les objets dynamiques est responsable, demander à A un warm-up ciblé et documenté.

**Acceptation :** S1/S4/S6 : quantifier le premier pic et les pics répétés, baisse du nombre d'allocations ou temps d'image long, ressources stabilisées, effet visible cohérent, commande immédiatement prise en compte, absence d'objet fantôme. Les tests existants `tir.cjs`, `shots.cjs`, `fight.cjs` pertinents restent valides. Limiter le patch aux symptômes réellement reproduits.

### B06 — Proximité, HUD, mini-carte, GPS et DOM (4)

**Fichiers B :** `public/online.js` (`nearby`, `items`, affichages distants), `public/ath.js`, `public/phone.js`, `public/minimap.js`, `public/raccourci.js`, `public/inside.js`, `public/street.js` (proximité), autres interfaces de proximité attribuées après accord. A possède `hud()`, `chooseLabels()` et `moveLabels()` si définies dans `main.js` ; ne les touche pas. Limiter les modifications à la performance sans refonte visuelle.

**Observation :** le jeu propose beaucoup de points proches, repères, petites interfaces et couches DOM autour d'une vue 3D. Les recherches, projections de labels, mesures de layout, mises à jour de `textContent` et recalculs carte/GPS peuvent être coûteux en déplacement, alors que le renderer lui-même est parfois peu chargé. Comparer les coûts DOM/JS avant de conclure.

**Travail :** instrumenter les handlers de proximité, le coût des scans et les mutations DOM, surtout en zone de commerces, en conduite et avec plusieurs joueurs. Éviter les recherches exhaustives à chaque frame lorsqu'un index/proximité stable est suffisant; déclencher la recherche sur mouvement réel avec seuil raisonnable et périodicité adaptée. Actualiser les labels et textes seulement si la valeur a changé, utiliser des transformations sans relayout forcé lorsque sûr, ne pas reconstruire une carte ou liste entière si seules quelques valeurs changent. Réduire la fréquence de rafraîchissement des composants cachés ou hors écran, tout en gardant l'apparition de l'action près du joueur, le GPS et les objectifs rapides et fiables. Aucun déplacement de boutons ou changement graphique gratuit. Si le coût est dans les fonctions HUD de `main.js`, envoyer REQ-B à A.

**Acceptation :** S1/S2/S3/S8 : réduction mesurée du coût JS/DOM, aucune action contextuelle manquée, aucune carte figée, aucun bouton retardé ou touch target cassé; vérifier cinq tailles d'écran si tests disponibles, tactile/clavier/manette. Tests `ath.cjs`, `raccourci.cjs`, `ipad.cjs`, `inside.cjs` selon changements. Les textes, repères et menus gardent leur comportement existant.

### B07 — Réactivité des commandes et auxiliaires de mouvement/caméra (3)

**Fichiers B :** `public/ath.js`, `public/assist.js`, `public/volant.js`, `public/hero.js`, `public/interieur.js`, `public/phone.js` si concerné ; les effets de pneus/fumée de `feel.js` restent en B05. Les gestionnaires centraux `wire`, `frame`, `walk`, `camera`, `tryMove` qui sont dans `main.js` restent à A.

**Observation :** la fluidité ressentie dépend de la réponse à un geste, du temps entre commande et mouvement visible et de la continuité d'une caméra, pas seulement des FPS. Des listeners multiples, transitions de focus, interactions tactiles/menus ou assistants de conduite peuvent occasionner des délais ou calculs inutiles.

**Travail :** profiler en tactile et clavier, portrait/paysage, marche/conduite et intérieur; reconnaître délai de mouvement vs rendu et jitter de caméra. Vérifier nettoyage des listeners au cycle de vie, réduction d'appels répétés inutiles, absence de lecture layout synchrone dans la boucle gestuelle, cohérence des entrées après interruption/pause ou dialogue. Optimiser uniquement les modules auxiliaires B mesurés. Conserver sensibilité, logique du joystick, physique, angles voulus, aide à la conduite, vitesse du personnage et fonctionnalités. Ne pas remplacer tout le système d'input ou de caméra ; demander à A toute intervention dans `main.js` avec scénario et test.

**Acceptation :** S2/S3/S8, commande vers mouvement observée en vidéo/profiler si possible, caméra stable, pas de geste coincé après rotation écran ou menu, pas de différence de fonctionnalité ni réglage modifié. Tester `ath.cjs`, `ipad.cjs` et `drive.cjs` selon modifications. Si aucun goulot n'est reproduit, NON_RETENU ; ne pas bricoler le comportement pour remplir la tâche.

### B08 — Scénarios automatisés dynamiques et endurance (3)

**Fichiers B :** nouveaux scripts `tests/perf-b-*.mjs` / `.cjs`, `perf-report-b.md`. Tests existants en lecture/exécution, pas de changement de `package.json` ou d'outillage central. A01/A08 possèdent respectivement le diagnostic central et la mémoire de renderer ; B08 vérifie l'endurance des systèmes B et ne recode pas l'outil de mesure.

**Observation :** le dépôt possède déjà des tests sur la mémoire, les entrées/sorties, la conduite, le HUD, les tirs et le réseau. Ils valident des comportements mais ne mesurent pas nécessairement les micro-freezes, ni une session de 20–30 minutes. L'audit initial n'a pas exécuté les parcours 3D complets sur matériel réel.

**Travail :** ajouter si utile un scénario local indépendant qui fait une boucle réaliste de déplacement, voitures, plusieurs Room, avatars et reconnexions pendant au moins 20 minutes, avec mesures de p95/p99, mémoire de ressources et long tasks selon le cahier commun. S'assurer que les points de test restent dans une copie locale et n'affectent pas une partie publiée. Utiliser Playwright et le serveur local existants si disponibles ; sinon livrer pas-à-pas manuel et expliquer pourquoi l'environnement empêche l'exécution. Comparer la base et la branche B dans les mêmes conditions; transmettre le test d'endurance à l'intégrateur après fusion A+B. Garder le diagnostic léger et ne pas installer une pile de monitoring ou de télémétrie permanente.

**Acceptation :** scénario reproductible S3/S4/S6/S7, résultats avant/après ou limites explicites, liste des tests actuels exécutés. Une session plus longue ne doit pas se dégrader brutalement ni accumuler des ressources sans stabilisation après chauffe. Après réintégration des deux lots, relancer le scénario et vérifier que les gains mesurés séparément ne provoquent pas de régression combinée. Si environnement incomplet, résultat marqué N/D, pas un « OK » factice.

---

## Rapport à transmettre après tes 8 tâches

Mettre à jour `perf-report-b.md` selon le format commun : mesures avant/après, commits, fichiers réellement touchés, tests, risques, demandes à A et résultats d'endurance. Indiquer clairement les mesures impossibles (restriction de matériel, dépendances, serveur local). Ne pas annoncer un gain sur la branche intégrée avant que celle-ci soit réellement testée. Une fois B prêt, attendre la fusion coordonnée ; ne pas prendre les tâches A ni publier sur `main`.
