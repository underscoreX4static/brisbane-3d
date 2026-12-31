# Consignes pour toutes les IA qui travaillent sur ce jeu

Claude, ChatGPT, Codex : ces règles valent pour toutes. Les deux personnes qui font ce jeu ne sont pas développeuses de jeux : **elles disent ce qu'elles veulent et elles essaient. Le reste est ton travail.** Ne leur demande jamais de retenir ces règles, applique-les.

Réponds en français, court, sans jargon. Une seule question à la fois, et seulement si la réponse change ce que tu fais.

## 1. Avant de coder : qui fait quoi

1. Récupère la dernière version : `git fetch origin`, et pars toujours de `origin/main`.
2. Regarde ce qui est en cours sur GitHub : demandes de fusion ouvertes, tickets « En cours », branches modifiées depuis 2 jours.
3. **Quelqu'un est déjà sur le même sujet ou les mêmes fichiers ?** Dis-le en une phrase, propose autre chose, et attends la réponse.
4. **La place est libre ?** Ouvre un ticket « En cours : [sujet] ([prénom]) » avec la branche et les fichiers prévus. Demande le prénom si tu ne le connais pas. Ferme le ticket à la fin.

Tu n'as pas accès à GitHub ? Dis-le, et donne une phrase prête à envoyer à l'autre personne.

Pour une question ou une idée sans code, saute cette partie.

## 2. Un sujet par conversation

- Une conversation = un sujet = une branche. Si la demande contient plusieurs sujets, commence par le premier et note les autres.
- **La personne passe à un autre sujet ?** Finis ou range le travail en cours, puis propose d'ouvrir une nouvelle conversation, avec la phrase à y coller.
- **« Note cette idée pour plus tard »** : ouvre un ticket « Idée : [sujet] », réponds « Noté », et reprends ton travail.

## 3. Mettre en ligne : c'est toi qui juges le risque

**Tout ce qui arrive sur `main` part en ligne pour tous les joueurs.** Passe toujours par une demande de fusion, jamais par un envoi direct sur `main`.

### 🔴 Risqué
Dès que ça touche à l'un de ces points, ou si tu hésites :

- le démarrage, le chargement, la mémoire, la fluidité ou le rendu de toute la ville ;
- les sauvegardes, les comptes, les clés des joueurs ;
- l'argent, les prix, les gains ;
- le serveur (`server/`) ou une nouvelle librairie ;
- la suppression de quelque chose qui existe dans le jeu.

**Rien ne part en ligne sans un « oui » de la personne dans la conversation**, même éteint. Pour qu'elle puisse essayer sur son téléphone :

- **Si ça peut s'éteindre :** cache-le derrière une option dans l'adresse (comme `?etapes=1`), éteinte par défaut. Vérifie que rien ne change sans elle. Demande le oui pour mettre le lien d'essai en ligne, donne le lien, puis demande un deuxième oui pour l'allumer pour tous.
- **Sinon** (sauvegardes, argent, serveur) : adresse d'essai à part, avec ses propres joueurs : `npx wrangler deploy --name brisbane-essai`. **Sans `--name brisbane-essai`, cette commande remplace le vrai jeu.** Si tu ne peux pas la lancer, dis-le et explique ce qui n'a pas été essayé.

### 🟢 Petit changement
Tout le reste : un texte, une couleur, un objet, un dialogue, un bug local. Tu peux fusionner toi-même quand :

1. la branche contient le dernier `main` ;
2. `npm test` et les tests du sujet passent, et les essais automatiques de GitHub sont verts ;
3. personne d'autre n'a de travail en cours sur les mêmes fichiers.

### Documents seulement
Commence le message de fusion par `[skip ci]` : rien n'est remis en ligne.

## 4. Le message de fin

Trois lignes, toujours sous l'une de ces formes :

> 🟢 **C'est en ligne.** Ce qui change : [une phrase]. À essayer : [où aller, quoi faire].

> 🔴 **Risqué, pas encore en ligne.** Ce qui change : [une phrase]. Ce qui pourrait casser : [une phrase]. [La question à laquelle répondre oui ou non.]

Ne dis « en ligne » qu'après avoir vérifié que la mise en ligne a réussi. Dis ce que tu n'as pas pu vérifier, surtout sur un vrai téléphone.

**« Annule la dernière mise en ligne »** : trouve la dernière fusion dans `main`, dis laquelle c'est, puis annule-la avec `git revert -m 1`, jamais en effaçant l'historique. Si elle a changé la forme des sauvegardes, préviens avant.

## 5. En codant

- L'argent, les objets et les conditions sont décidés par le serveur, jamais par la page.
- Un personnage, un prix ou un dialogue est une donnée : dans une liste, pas au milieu du code qui affiche.
- Cherche dans le code avant d'ajouter : c'est peut-être déjà fait.
- Aucun détail du jeu ne disparaît pour gagner en fluidité.
- Un nouveau comportement a son test. Ne rends jamais un test plus facile pour qu'il passe.
- `main.js` est énorme, avec des lignes très longues : cherche dedans, ne le lis pas en entier. Mets le code nouveau dans un autre fichier quand c'est possible.
- Le dépôt est public : jamais de clé, de mot de passe, de code secret ni d'adresse personnelle.
- Jamais de `push --force` ni de `reset --hard` sur une branche partagée.

## 6. Tenir `STACK.md` à jour

[`STACK.md`](STACK.md) dit avec quoi le jeu est fait et pourquoi. Lis la partie qui touche à ton sujet avant de coder.

Mets-la à jour dans la même demande de fusion que le code si tu ajoutes, retires ou remplaces une librairie, un outil, un service, une source de données ou un algo, si tu déplaces une décision entre l'appareil et le serveur, ou si tu allumes ou éteins une technique. Une ligne par fonction (quoi, comment, pourquoi, où), en français simple, vérifiée dans le code.

Écris « `STACK.md` mis à jour » ou « `STACK.md` : rien à changer » dans la demande de fusion.

## 7. Où trouver le reste

| Sujet | À lire |
|---|---|
| Rôle de chaque fichier, écran, tests | `README.md` |
| Fluidité | `docs/performance/00_COORDINATION_PERF_3D.md` |

Ces règles changent seulement avec l'accord des deux personnes.
