# La bible de Brisbane

Toute l'histoire du jeu, réunie au même endroit le 1er janvier 2027. Gaspard et son collègue travaillent ici, chacun avec son IA.

**On est en phase de conception : ces textes ne changent rien dans le jeu.** Aucun code d'histoire avant la fin des 12 catégories.

## Où en est-on

| Catégorie | État ou responsable | Fichier |
| --- | --- | --- |
| 1. Les fondamentaux | Original retrouvé · points ouverts | [categorie-01.md](categorie-01.md), [compte rendu](categorie-01-compte-rendu.md) |
| 2. Les fins | Validée sous réserve · **les treize scènes validées par les deux** | [Les règles](categorie-02-fins.md), [les nouvelles scènes](categorie-02-cinematiques.md) |
| 3. Les 30 niveaux | Drice · **heures recalculées, à tester** | [Fiche de travail](categorie-03-niveaux.md), [le calcul](categorie-03-calcul-niveaux.md) |
| 4. Les personnages | Gaspard · à relire à deux | [Fiche de travail](categorie-04-personnages.md), [42 fiches](categorie-04-fiches.md), [liens et fins](categorie-04-liens-et-fins.md), [compte rendu](categorie-04-compte-rendu.md) |
| 3 et 4 ensemble | **À lire à deux** | [Correspondance](categorie-03-04-correspondance.md) |
| 5. Les 4 légendaires | Validée par Gaspard · à relire à deux | [Les légendaires](categorie-05-legendaires.md), [les douze missions](categorie-05-missions.md), [compte rendu](categorie-05-compte-rendu.md) |
| 6. Les 18 filons | Règles validées par Gaspard · missions à trier, à relire à deux | [Les 18 filons](categorie-06-filons.md), [les missions](categorie-06-missions.md), [inventaire automobile](inventaire-automobile.md) |
| 7. Les carrières | Corrections validées par Gaspard · accord du collègue et tests C7-2/C7-8 à venir | [Les carrières](categorie-07-carrieres.md), [les missions de métier](categorie-07-missions.md) |
| 8. Les relations | Règles validées par Gaspard · scènes à trier, à relire à deux | [Les relations](categorie-08-relations.md), [les scènes des quatre partenaires](categorie-08-scenes.md), [les histoires des quatre hommes, abandonnées](categorie-08-scenes-hommes.md), [la vie des personnages](categorie-08-vie-des-personnages.md) |
| 9. Le monde de l’ombre | **Validée par les deux** | [Les règles](categorie-09-ombre.md), [les missions et les scènes](categorie-09-missions.md), [l'imprimeur, la suite](categorie-09-imprimeur-suite.md) |
| 10. Les visas | **Validée par les deux** · scènes à relire | [Règles](categorie-10-visas.md) · [Scènes](categorie-10-scenes.md) · [Fiche de Drice](VALIDATION-DRICE-CATEGORIE-10.md) |
| 11. L’économie | **Validée par les deux** · prix à tester | [Règles](categorie-11-economie.md) · [Scènes](categorie-11-scenes.md) |
| 12. Simulation finale | Version 2 · douze parcours rejoués sur papier, tout est proposé | [Simulation](categorie-12-simulation.md) |

## Mise en commun des catégories 3 et 4

Chacun complète sa fiche. Pour chaque personnage, comparer le niveau, le lieu, les conditions de rencontre et la possibilité de revenir après un refus. Vérifier qu’aucun personnage n’est nécessaire pour atteindre le niveau qui le débloque. Si les deux fiches divergent, noter la question dans [questions-ouvertes.md](questions-ouvertes.md) puis corriger les deux fiches après accord.

Le sommaire reprend le découpage initial de la discussion « Résumé du jeu en catégories ». Les listes de travail sont des propositions. L’[ancienne synthèse de la catégorie 1](archives/categorie-01-reconstitution.md) est conservée pour mémoire.

## Les autres fichiers

| Fichier | Ce qu'on y trouve |
| --- | --- |
| [decisions.md](decisions.md) | Ce qui est décidé |
| [questions-ouvertes.md](questions-ouvertes.md) | Ce qu'il reste à trancher et ce qui manque |
| [choix-a-faire.md](choix-a-faire.md) | Les choix à faire avant de coder, avec un conseil pour chacun |
| [schema/](schema/LISEZ-MOI.md) | Le schéma interactif des histoires et des fins, et le test de toutes les combinaisons |
| [personnages.md](personnages.md) | Les personnages, les 18 filons, les légendaires |
| [prix-et-equilibrage.md](prix-et-equilibrage.md) | Les prix, les règles, les niveaux et l'argent de chaque fin ([version Excel](prix-et-equilibrage.xlsx), pas encore corrigée depuis le 2 janvier 2027 : suivre la page) |
| [archives/categorie-05-dossier-original.md](archives/categorie-05-dossier-original.md) | Le dossier d'origine des légendaires |
| [archives/categorie-09-relecture-chatgpt.md](archives/categorie-09-relecture-chatgpt.md) | La relecture de la catégorie 9 par ChatGPT |
| [archives/manifeste-v1.md](archives/manifeste-v1.md) | Le premier document d'histoire, 29 décembre |
| [archives/tes-vies-a-brisbane.md](archives/tes-vies-a-brisbane.md) | L'arbre des choix et les 13 fins d'origine |

## Si deux textes se contredisent

Le plus récent l'emporte, dans cet ordre :

1. La catégorie 10, validée par les deux le 2 janvier.
2. Les décisions de Gaspard du 1er janvier : P, L, B et montants validés.
3. Les réponses de Gaspard dans la catégorie 2 (31 décembre).
4. Le texte d'origine de la catégorie 1 (31 décembre).
5. Les lignes « OK » du tableau de prix (30 décembre).
6. Le manifeste et « Tes vies à Brisbane » (archives).

Une contradiction qui n'est pas réglée va dans `questions-ouvertes.md`. On ne choisit pas en silence.

## Travailler à deux

1. **Reste sur la branche `bible`.** Ne la fusionne pas dans `main` sans l'accord des deux.
2. **Récupère la dernière version avant d'écrire**, et envoie tes changements dès que tu as fini.
3. **Une catégorie par personne à la fois.** Dites-vous laquelle.
4. **Un fichier par catégorie** : `categorie-03-sujet.md`, et ainsi de suite.
5. **Marque chaque règle :** DÉCIDÉ (tranché par vous), PROPOSÉ (idée à valider) ou EN ATTENTE (question ouverte).
6. **Une IA ne passe jamais une ligne en DÉCIDÉ toute seule.** Elle demande.
7. Écris « journée » ou « date », jamais « jour » seul. Une date dure 5 min 45 s, une journée 24 min.
8. Commence le message d'envoi par `[skip ci]`.

**La phrase à donner à ton IA :**

> Ouvre la branche `bible` du projet GitHub underscoreX4static/brisbane-3d et lis `docs/bible/README.md` en entier. On travaille sur la catégorie [numéro]. Ne touche pas au code du jeu.

**Ce projet est public.** Tout le monde peut lire l'histoire et les fins. N'y mettez ni mot de passe, ni information personnelle.
