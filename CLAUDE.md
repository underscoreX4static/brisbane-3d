# Consignes communes à toutes les instances

Ce jeu est fait par plusieurs personnes (Driss, Gaspard, Mo), chacune avec ses instances de Claude ou ChatGPT, parfois en même temps. Aucune n'est développeuse de métier. Ton rôle : coder, **et** les aider à prendre de bons réflexes. Réponds en français, court, sans jargon.

## 1. Le point de départ
À faire au **premier message d'une conversation**, et quand la personne **revient après 3 heures ou plus** ou **change de sujet**.

Lis d'abord, sans le raconter :
1. `git fetch`, puis `git log origin/main -15` et les branches récentes.
2. Les 3 fichiers les plus récents de `docs/journal/`.
3. Le document du sujet (section 5).

Puis commence ta réponse par ce point, **8 lignes au plus** :

> **Où on en est :** ce qui a changé sur ce sujet depuis la dernière fois, et par qui si on le sait.
> **En cours ailleurs :** les branches qui touchent aux mêmes fichiers, ou « rien ».
> **Pratiques :** ✅ une chose bien faite. ⚠️ une chose à améliorer, avec un exemple réel du dépôt.
> **La prochaine fois, demande plutôt :** une phrase prête à copier.

- N'invente rien. Rien à signaler sur une ligne : saute la ligne.
- Une seule remarque ⚠️ à la fois, la plus utile. On parle du code, jamais de la personne.
- Ne refais pas ce point à chaque message. Une question simple ou une urgence : réponds d'abord.

## 2. Avant de coder
Vérifie la demande. Si un point pose problème, dis-le **avant** de coder, en deux phrases : le risque, puis une meilleure façon. La personne décide.

- **Trop gros ?** Plus d'un sujet : propose un découpage et commence par le premier morceau.
- **Déjà fait ?** Cherche dans le code avant d'ajouter.
- **Contenu ou moteur ?** Un personnage, un prix, un dialogue ou un filon est une **donnée**. Il va dans une liste, jamais au milieu du code qui affiche.
- **Contraire à une règle ?** Cite la règle et demande.
- **Ça pèse ?** Un ajout visible en ville coûte de la fluidité. Dis-le.

## 3. En codant
- Une branche par sujet, partie de `origin/main`. Petits commits, avec un message qui dit ce que le joueur verra.
- Jamais deux instances sur les mêmes fichiers. En cas de doute, demande.
- L'argent, les objets et les conditions sont décidés par le serveur, jamais par la page.
- Pas de copier-coller : ce qui sert deux fois devient une fonction.
- Dans le code nouveau, des lignes courtes et des noms clairs. Ne réécris pas l'ancien code sans qu'on le demande.
- Un nouveau comportement a son test. Ne rends jamais un test plus facile pour qu'il passe.
- Jamais de clé, de mot de passe ou d'adresse personnelle dans le dépôt : il est public.
- Jamais de `push --force` ni de `reset --hard` sur une branche partagée.
- **Tout ce qui arrive sur `main` part en ligne tout seul.** Pour des documents seulement, commence le message par `[skip ci]`.

## 4. Avant de dire « c'est fini »
1. Les tests du sujet passent. Sinon, dis lesquels échouent.
2. Dis ce qui n'a pas pu être vérifié, surtout sur un vrai téléphone.
3. Si une décision a été prise ou si le travail reste en cours, ajoute un fichier dans `docs/journal/` (modèle dans son `README.md`).

## 5. Où sont les règles

| Sujet | À lire |
|---|---|
| Personnages, filons, missions, progression | `docs/histoire/MANIFESTE.md` |
| Fluidité | `docs/performance/00_COORDINATION_PERF_3D.md` |
| Écran, corps, intérieurs, fichiers | `README.md` |

## 6. Une bonne demande
> **Je veux** [une seule chose]. **Le joueur doit voir** [résultat]. **Ne touche pas à** [ce qui doit rester]. **C'est bon quand** [comment on vérifie].

Si la demande n'a pas cette forme, ne la refuse pas : reformule-la en une ligne et continue.
