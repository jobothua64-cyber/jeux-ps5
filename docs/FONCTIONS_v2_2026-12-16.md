# Fonctions — état au 16/12/2026 (v2)

Statut : **fait** (testé) · **partiel** · **impossible** (raison en une ligne).

## Fait

| Domaine | Fonction | Preuve |
|---|---|---|
| Catalogue | Tous les jeux PS4/PS5 RAWG notés ≥ 5/10 (Metacritic ≥ 50 ou joueurs ≥ 2,5/5 avec ≥ 20 votes), ajoutés en « Découvertes » | `scripts/catalogue-rawg.mjs`, `tests/catalogue.test.ts` |
| Catalogue | Niveau des découvertes déduit de la note (≥85 Incontournable … ≥50 Correct), marqué « auto » | idem |
| Catalogue | Tes 373 jeux gardent leur niveau et leur texte ; doublons retirés (nom ou fiche RAWG) | idem |
| Swipe | Tout à la suite : ex-panier Amazon → ta liste (sans zombies/fantasy d'abord) → découvertes. Aucun plafond | `tests/logique.test.ts` « pioche » |
| Swipe | Catégories : Tout, Ex-panier Amazon, Ma liste, Découvertes, Revoir mon panier, Mis de côté + filtres (genre, depuis 2020…) | e2e « catégories du swipe » |
| Swipe | Droite / gauche / haut, boutons icônes, annuler, combo, clavier | e2e « 5 swipes » |
| Panier | Panier = tes « Je veux » ; priorité, prix cible, bons plans en jaquettes, budget optimal exact (jusqu'à 2000 €) | tests « panier », « budget » |
| Statuts | Je veux, Non, Plus tard, Je l'ai, En cours, Fini, Abandonné, À rejouer, À vendre, Prêté (+ dates, note perso 1-10, support, étiquettes, note libre) | test « sauvegarde » |
| Style | 4 styles (Sobre, Néon, Clair, Noir OLED) + jour/nuit automatique, taille du texte, animations, espacement | e2e « changer de style » |
| Style | Coins arrondis, moins de texte, icônes ; PC : barre à gauche et 2 colonnes | e2e « sur ordinateur » |
| Accueil | Blocs à choisir et ranger ; soldes, prochain achat, pour toi (avec raisons), en cours, sorties à venir, activité | captures |
| Outils | « Quel jeu jouer » (temps, avec qui, envie), séries regroupées, recommandations expliquées | tests « outils » |
| Export | Sauvegarde fichier / texte, export tableur CSV (Excel), texte pour Claude | e2e « sauvegarde » |
| Correction | Genre et niveau corrigeables dans la fiche (« Corriger le genre ou le niveau »), gardés dans ta sauvegarde, marqués ✎ | test « corrections », e2e « découvertes » |
| Accueil | Bloc « Découvertes » : nombre ajouté, à trier, Je veux, date de mise à jour RAWG, bouton « Swiper les découvertes » | e2e « découvertes » |
| Swipe | Filtres « Très bons seulement » et « Sur PS5 » ; les découvertes montrent genres, durée et âge RAWG à la place d'un texte | test « filtres » |
| Panier | Heures de jeu totales (≈, durée moyenne RAWG) et prix par heure sur chaque jeu | test « prix par heure » |
| Gamification | XP, niveaux, 14 trophées + platine | test « trophées » |

## Impossible (et pourquoi)

| Demande | Raison |
|---|---|
| Synchro automatique iPhone ↔ PC | Il faut un serveur et un compte. Remplacé par copier/coller de la sauvegarde. |
| Trophées PSN, ta vraie bibliothèque PlayStation | Sony n'ouvre pas d'accès public. |
| Prix en direct et historique des boutiques | Pas d'accès gratuit et autorisé aux prix Amazon / PS Store ; l'appli garde les prix que tu tapes (historique perso). |
| Assistant IA intégré | Demande une clé payante et un serveur ; remplacé par « Copier la liste pour Claude ». |
| Fil d'actus jeux | Pas de source gratuite fiable sans serveur. |
| Notifications de baisse de prix | Pas de prix en direct (voir plus haut). |

## Partiel

| Fonction | Limite |
|---|---|
| Découvertes | Arrivent après la 1re publication avec la clé RAWG (cache d'une semaine). Sans clé : la liste reste vide, le site marche. |
| Genre / modes des découvertes | Déduits des étiquettes RAWG : approché. Genre et niveau corrigeables dans la fiche ; les modes (solo, coop) non. |
| Séries | Regroupées par les 2 premiers mots du nom : « EA Sports WRC » et « EA Sports FC » vont ensemble. |
