# Instance A — Moteur 3D, rendu et chargement de Brisbane

## Brief d'exécution à lire avant de coder

Tu es l'instance A du chantier performance de Brisbane Simulator WHV Edition, dépôt `underscoreX4static/brisbane-3d`. Référence auditée : `ca3dc7f096070bded916631f4a0af43e060b7d58`. Lis impérativement le fichier commun `00_COORDINATION_PERF_3D.md` (protocole, attributions, mesures, branches, livraison), puis vérifie la version effective du clone. Tu n'as pas à développer de contenu, modifier les règles de jeu, équilibrer l'économie ou corriger les paiements. Gaspard souhaite uniquement une ville plus fluide et stable, même sur mobile. Ne déploie rien.

**Tu travailles en parallèle d'une instance B qui possède les entités dynamiques, voitures, personnages, réseau graphique, effets d'action, intérieurs et interface de jeu.** B ne modifie jamais `main.js`. Tu es seul responsable de ce fichier central, des paramètres du renderer, des optimisations statiques et du chargement. N'édite pas les fichiers de B (notamment `online.js`, `hero.js`, `bd.js`, `people.js`, `street.js`, `traffic.js`, `cars.js`, `inside.js`, `interieur.js`, `play.js`, `ath.js`, `phone.js`, `minimap.js`, constructeurs de salles mixtes). Utilise les demandes REQ du fichier commun si un changement croisé devient nécessaire. Assure la compatibilité des signatures et des hooks déjà utilisés. Respecte l'ordre des tâches ; chaque tâche fait l'objet de mesures avant/après, d'un test et d'un commit isolable. Il est parfaitement acceptable de clôturer une tâche NON_RETENU si le profilage invalide l'hypothèse.

## Plan — 8 tâches, 33 points d'effort

| ID | Priorité | Sujet | Effort | Scénarios |
|---|---|---|---:|---|
| A01 | P0 | Mesurer et instrumenter le rendu | 3 | S0–S8 |
| A02 | P0 | Démarrage, data et asset loading | 5 | S0, S2 |
| A03 | P1 | Monde statique : culling/chunks/LOD | 5 | S1, S2, S5 |
| A04 | P1 | Draw calls, matériaux, géométrie statique | 4 | S1, S2, S3 |
| A05 | P1 | Ombres, reflets, eau, post-traitement | 5 | S2–S5 |
| A06 | P1 | Qualité adaptative et cadence réelle | 4 | S1–S5, S8 |
| A07 | P1 | Boucle frame et scheduler central | 4 | S2, S3, S6, S8 |
| A08 | P1 | Mémoire globale, context loss, rendu studio | 3 | S0, S7, S8 |
| **Total** | | | **33** | |

---

### A01 — Baseline de performance et instrumentation utile (3)

**Fichiers A :** `public/essai.js`, `public/main.js`, `public/boite.js`, script nouveau `tests/perf-a-baseline.*` si utile. Lire `pace.js`, `surface.js` et `leger.js`.

**Observation :** le jeu possède déjà un diagnostic dans Réglages > Tester mon appareil, une cadence adaptive et une boîte noire. Le renderer expose `renderer.info`. Partir de ces outils plutôt que créer une deuxième implémentation de statistiques. La qualité perçue dépend surtout des images longues et non uniquement de la moyenne FPS.

**Travail :** vérifier les données actuelles, relever les périodes CPU lourdes avec DevTools et des marqueurs de performance ciblés ; distinguer aucune image / chargement en cours / scène interactive. Isoler les coûts `update`, `paint`, ombres, effets, réflexions, construction de scène et chargement initial. `renderer.info` ne doit pas introduire de synchronisation GPU forcée par frame. Ajouter si nécessaire un échantillonnage léger, désactivé en jeu normal, et un export de rapport local sans données sensibles. Les métriques communes doivent suivre le protocole S0–S8, y compris quantiles p95/p99 et mémoire de ressources. Ne pas modifier le gameplay pour les mesures. B peut commencer sans ton instrumentation avec `performance.mark` et ses propres scénarios ; partager les résultats sous forme de tableau, pas sous forme de dépendance de code.

**Acceptation :** référence reproductible avec versions et qualité affichées ; démarrage à froid/chaud et au moins un trajet CBD/Valley ; distinguer CPU/GPU quand observable, noter N/D autrement. Les métriques ne doivent pas coûter un rendu par image supplémentaire ni modifier le profil qualité à elles seules. Commit indépendant ; communiquer le format de rapport à B.

### A02 — Accélérer le premier chargement et éviter les pauses de construction (5)

**Fichiers A :** `public/main.js` (`load()`, `main()`), `tools/build.mjs`, éventuellement `public/index.html`, `public/leger.js`. Pas de modification de `online.js`, des données géographiques ou des constructeurs B. Si un constructeur B constitue le goulot, transmettre REQ-A.

**Observation auditée :** `load()` télécharge `city.json` puis plusieurs JSON successifs (`relief`, `valley`, `streets`, `places`, `world`, `wharf`), et `main()` construit une grande partie de la ville avant le premier jeu. La carte `city.json` seule faisait environ 2,3 Mo bruts ; les personnages binaires sont chargés en parallèle via `loadPeople()`. `tools/build.mjs` précharge tous les JS avec `modulepreload`, alors que certains concernent des systèmes rarement ouverts.

**Travail :** mesurer réseau, parsing, allocations et construction. Paralléliser seulement les ressources indépendantes, maintenir les dépendances d'initialisation et vérifier les statuts HTTP. Éviter les téléchargements identiques redondants lorsque le cache ou une promesse partagée suffit ; ne pas déplacer le format de données sans preuve. Évaluer construction incrémentale : afficher rapidement une scène sûre et laisser la construction non critique se poursuivre via étapes bornées ; garder collisions/relief et accès nécessaires prêts avant mouvement, et afficher une vraie progression. Tester la réduction du `modulepreload` aux modules indispensables (préfetch contrôlé des modules suivants) seulement si le réseau ou le parsing initial sont limitants ; préserver le versionnement et imports dynamiques. Ne pas remplacer les imports CDN à travers tout le repo dans ce lot.

**Acceptation :** S0 à froid/chaud avec délai jusqu'à première image et délai jusqu'à contrôles sûrs, long tasks et erreurs; aucun écran noir permanent ni accès à une zone non initialisée. Le gameplay se lance depuis une copie locale versionnée et conserve le chargement des lieux. Test `tests/build.mjs` si déploiement touché, plus test local de chargement sur faible débit. Si l'incrémentalité est trop risquée, conserver le gain minimal prouvé et documenter la suite.

### A03 — Culling spatial, objets éloignés et monde statique (5)

**Fichiers A :** `public/main.js`, `public/loin.js`, `public/leger.js`, et constructeurs statiques autorisés (`felix.js`, `mary.js`, `landmarks.js`, `valley.js`, `wharf.js`, `pompette-dehors.js`, `brisbane.js`, `ville.js`). Ne pas toucher les scènes intérieures, le trafic, les personnages ou `street.js`.

**Observation :** le projet dispose déjà de `Many` (`loin.js`), d'instancing et de maillages simplifiés, d'une grille spatiale et de découpage de gros maillages. Le rendu peut cependant encore parcourir ou dessiner des zones non pertinentes, surtout depuis une caméra rapide ou élevée. Une reconstruction complète de la carte n'est pas nécessaire pour tester cette hypothèse.

**Travail :** mesurer nombre de maillages visités/rendus par zone, distance et caméra. Auditer les objets `frustumCulled: false` et les culling de distance, bounds corrects, `thin()`, `squares()` et `Many`. Corriger seulement ce dont l'inutilité est prouvée. Tester partitions spatiales du monde statique, activation de secteurs proches, visibilité par angle/distance, LOD à hystérésis, réactivation anticipée dans le sens du mouvement, silhouette des immeubles distante. Séparer rendu et collisions : une façade masquée pour le GPU ne supprime pas les murs, routes ou accès. Ne pas faire scintiller les limites de zones à la rotation de caméra. Préférer réutiliser les buffers et index existants à créer et détruire une géométrie à chaque passage. Conserver les vues aériennes, le Sky Deck et le paysage de Brisbane.

**Acceptation :** S1/S2/S5 : baisse mesurée du coût statique/triangles/draw calls ou p95, aucun trou visible pendant un virage ou sprint, pas de collision manquante, de route invisible devant le joueur, ni de disparition du skyline au loin. Les tests `loin.cjs`, `streets.cjs`, `star.cjs` applicables doivent passer ; vérifier screenshots comparables et documenter toute perte visuelle mineure acceptée. Pas de nouveau système de streaming massif sans résultat préalable.

### A04 — Réduire les draw calls et allocations des matériaux statiques (4)

**Fichiers A :** `public/kit.js`, `public/main.js`, `public/leger.js`, `public/loin.js`, `public/grass.js`, `public/signs.js`, constructeurs statiques attribués. Ne pas optimiser les modèles animés, silhouettes de passants, voitures dynamiques, Room ou avatars (B).

**Observation :** la ville est construite avec de nombreux maillages procéduraux, façades et détails ; certains objets répétitifs sont déjà instanciés. Les noms de quartiers ne suffisent pas à déterminer si le GPU est limité par la géométrie ou les appels de rendu.

**Travail :** identifier les groupes statiques réellement coûteux (`renderer.info.render.calls`, triangles ; profiler GPU si disponible). Vérifier mutualisation des matériaux/tex, doublons de géométries, batches compatibles, instancing d'objets identiques et fusion locale de maillages opaques de même matériau. Respecter le culling spatial (un mesh géant fusionné peut être pire), la transparence, l'ordre de rendu, les ombres, les UV et les détails utiles des façades. Ne pas détruire la lisibilité ou l'apparence distincte de quartiers. Réduire la génération d'objets JS temporaires dans les boucles statiques lourdes lorsqu'un profil l'indique. Préserver les API et ne pas imposer de buffers communs aux entités B. Éviter un changement général de shaders si l'effet n'est pas démontré.

**Acceptation :** S1/S2/S3, comparaison de mêmes images jour/nuit et des métriques ; recul mesuré des draws statiques ou du temps de rendu sur la zone ciblée. Pas de changement de collision, aucun matériau disparu, aucune dégradation de netteté imposée pour maquiller les gains. Tests `loin.cjs` et tests des zones touchées. Si un groupe est déjà bien optimisé, le laisser tel quel.

### A05 — Ombres, éclairages, reflets, eau et finition graphique (5)

**Fichiers A :** `public/main.js` (`moveSun`, `mirrorCity`, `paint`, `quality`, `bake`), `public/surface.js`, `public/kit.js`, `public/post.js`, `public/mood.js`, `public/grass.js`. B possède les éclairages/objets créés à l'intérieur des salles et les effets spécifiques d'action ; tu peux optimiser leur passage au renderer sans modifier les salles.

**Observation auditée :** shadow maps 1024/1536/2048, mise à jour manuelle, probe de reflets cubiques rafraîchie par face, effets de finition variables, `bake()` au démarrage et après récupération WebGL. Les reflets, l'environnement, l'eau et les ombres peuvent coûter très cher sur téléphones ; une voie directe de rendu existe déjà. `mirrorCity()` peut demander une mise à jour complète lorsque l'environnement n'a pas encore été activé.

**Travail :** Comparer chaque passe activée/désactivée (dans *ce* lot) avec les outils de diagnostic, de jour, nuit, pluie et lieux à surface d'eau; déterminer les goulets. Espacer les mises à jour d'ombres/probes selon déplacement/angle/variation de lumière et coût, avec budget de travail par frame, décalage temporel raisonnable et hystérésis. Si nécessaire, limiter le rayon des ombres dynamiques et les coûts de résolution par profil, privilégier la stabilité des reflets, éviter des réallocations répétées de render targets. Précompiler/réchauffer les variantes coûteuses de shaders uniquement si cela évite un micro-freeze et si le warm-up est borné. Préserver le rendu nocturne, l'eau de South Bank, les dégradés, les effets de caméra et le choix qualité haute. Éviter de désactiver tout post-traitement globalement.

**Acceptation :** S2–S5 à qualité comparable : p95/p99 ou coût de passe réduit ; aucune ombre collée obsolète, éclairage qui clignote, piscine noire, reflet cassé ou image trop sombre. Mesurer aussi le premier affichage des passages lourds. Les tests existants `streets.cjs`, `nuit.cjs`, `star.cjs`, `pompette.cjs` et `lina.cjs` (selon changements) restent valides.

### A06 — Cadence stable et qualité adaptative mobile (4)

**Fichiers A :** `public/pace.js`, `public/main.js` (`size`, `pace`, `frame`, `plainly`, `quality`), `public/leger.js`, `public/essai.js`. B ne change pas la résolution ou la cadence globale.

**Observation :** `Pace` adapte déjà la résolution et certains effets, reconnaît des appareils bloqués à 30 Hz, ignore les pics isolés pour éviter les oscillations, et `Beat` cadence les rafraîchissements sur écran 60/120 Hz. Ne pas remplacer un mécanisme déjà testé sans raison ; l'audit n'a pas mesuré de FPS réels.

**Travail :** profiler le mode auto en zones lourdes, écrans 60/120 Hz, passage portrait/paysage, passage de mode bureau au mobile, iPad en économie d'énergie et Android haute fréquence. S'assurer que recalcul de taille/DPR n'est pas fait excessivement, que la baisse/remontée du niveau de rendu est graduelle et que la préférence manuelle reste utilisable. Vérifier les bornes, la chauffe et le frame pacing ; si un système est déjà satisfaisant, limiter le patch aux conditions reproduites. Stabiliser le rendu sur 30/60 images/s selon la cadence demandée et réellement atteignable, sans toucher à la vitesse du jeu ni interpoler artificiellement les statistiques.

**Acceptation :** `node tests/pace.mjs`, scénarios S1–S5/S8, séries avant/après de p95/p99 et d'oscillations du DPR, aucun clignotement lié au changement de qualité, aucune baisse non justifiée en mode 30 FPS volontaire. Un appareil plafonné par l'OS ne doit pas perdre sa qualité pour un faux goulot. Conserver le mode haute qualité, le mode automatique et les réglages existants. Étiqueter les observations non réalisées sur appareil physique.

### A07 — Boucle principale, frame-time et ordre des systèmes (4)

**Fichiers A :** `public/main.js` (`update`, `frame`, `hooks`, `paint`), `public/boite.js`, éventuellement `public/pace.js`. Les modules B gardent leur fonctionnement local. B possède le choix de fréquence interne d'une entité distante ; A possède la cadence et l'ordre des appels centraux.

**Observation auditée :** `update(dt)` enchaîne marche, circulation, caméra, soleil, reflets, HUD et hooks. `frame(t)` effectue simulation puis rendu, compense certaines variations de dt et utilise un catch global ; une erreur récurrente dans un hook peut bloquer ses suivants sans faire sortir de la boucle, provoquer des logs répétés et aggraver la fluidité. En intérieur, la boucle appelle `room.update` et les hooks. Le code mélange des fréquences par nombre de frames et des timers.

**Travail :** mesurer le coût de chaque étape et des hooks en debug. Étaler les traitements non critiques qui se déclenchent au même frame ; conserver l'ordre essentiel et les entrées, collision, mouvement et rendu lisses. Ne pas changer en bloc les unités `dt`/`T`, ni ralentir les temps de jeu, ni multiplier les ticks économiques. Si nécessaire, évaluer simulateur à pas bornés/accumulateur uniquement pour les calculs appropriés et après vérification des comportements déjà définis. Gérer les longues pauses / reprise d'onglet sans effectuer une rafale de travail ou créer une grande téléportation. Isoler une erreur de hook avec signalement/limitation de logs, sans masquer les erreurs persistantes ni désactiver silencieusement les fonctionnalités. Si un hook B monopolise une frame, transmettre REQ-A ; ne pas réécrire ce hook côté A.

**Acceptation :** S2/S3/S6/S8 : pas de différence de vitesse de marche/conduite entre modes 30/60, pas d'input perdu, pas de désynchronisation ou changement de comportement des intérieurs, pas de ralentissement après une exception non fatale. Test de mesure d'injection contrôlée dans un hook de test uniquement ; vérifier que les autres hooks continuent. P95/p99 ou grosses saccades doivent s'améliorer sur le scénario identifié. Vérifier également `tests/drive.cjs`, `tests/circulation.cjs`, `tests/inside.cjs`, `tests/ath.cjs` selon modifications.

### A08 — Mémoire globale, restauration WebGL et rendu hors scène (3)

**Fichiers A :** `public/main.js` (`bake`, `portrait`, `studio`, `shots`, listeners WebGL), `public/boite.js`, `public/surface.js`, `public/leger.js`. B gère ses propres avatars, véhicules, Room et effets et les libère à leur retrait. Les ressources partagées restent protégées.

**Observation auditée :** récupération WebGL par rebake ou rechargement, boîte noire, caches de portraits (Map dans `main.js`) et rendu temporaire des images de véhicules/portraits via les réglages globaux du renderer. Le cache des portraits est non borné dans le code examiné ; il faut confirmer que le cas se produit en usage réel. Toute exception dans un rendu hors scène peut laisser la taille, l'environnement ou les ombres du renderer modifiés si la restauration n'est pas systématique.

**Travail :** instrumenter la croissance de mémoire propre au moteur après changements d'apparence, réglages, fond/retour, contexte perdu. Vérifier éviction bornée raisonnable des portraits (clé inclut dimensions pertinentes) sans dégrader l'expérience, nettoyage des anciens render targets et ressources de probe/bake/PMREM lors de remplacement, et restauration des états du renderer via `try/finally` quand nécessaire. Préserver les assets partagés et les captures normales. Envisager ne pas lancer de rebake multiple sur reprise d'onglet ; garder un chemin de repli explicite si le GPU ne revient pas. Ne pas modifier la logique de sauvegarde ou de reprise de missions sous prétexte de récupération graphique.

**Acceptation :** S0/S7/S8 : graphe de ressources qui se stabilise après chauffe et retours, rendu normal conservé après portrait/garage/réglages, aucune chaîne de rechargements lors d'une restauration simulée contrôlée (si test possible). `tests/memoire.cjs`, `tests/shot.cjs`, `tests/essai.cjs` selon pertinence. Les mesures d'objets partagés ne sont pas une raison de les disposer plusieurs fois. Tout cas non reproductible doit rester qualifié de risque.

---

## Rapport à transmettre après tes 8 tâches

Mettre à jour `perf-report-a.md` selon le format commun : synthèse avant/après, liste des commits, fichier par fichier, tests passés/bloqués, captures/mesures si disponibles, changements non retenus, demandes à B et interfaces réellement touchées. Ne pas annoncer une amélioration chiffrée sur mobile si tu as seulement testé une machine de développement. Une fois A prêt, attendre l'intégration des deux lots ; ne pas prendre le lot B ni publier sur `main`.
