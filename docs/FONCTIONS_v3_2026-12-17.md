# Fonctions — état au 17/12/2026 (v3)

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

## Ajouts v3 (les 40 idées)

| # | Fonction | Où | État |
|---|---|---|---|
| 1 | Publication automatique chaque matin ; découvertes RAWG rafraîchies chaque semaine | GitHub Actions | fait |
| 2 | Ordre du swipe : conseillé, meilleurs d'abord, plus récents, au hasard | Swipe → Filtres | fait |
| 3 | Revoir mes Non en swipe | Swipe → catégories | fait |
| 4 | Diaporama des captures (toucher le haut de la carte à gauche/droite) | Swipe | fait |
| 5 | Bouton bande-annonce sur la carte | Swipe | fait |
| 6 | Objectif du jour + série de jours | Accueil | fait |
| 7 | Tri du panier par prix par heure | Panier | fait |
| 8 | Budget du mois et dépenses (achat noté au passage à « Je l'ai ») | Panier | fait |
| 9 | Courbe des prix tapés | Fiche | fait |
| 10 | Liste cadeaux à copier | Panier → 🎁 | fait |
| 11 | Chercher le prix : Amazon, PS Store, Dealabs, occasion | Fiche | fait |
| 12 | Corriger en lot (genre, niveau, statut) | Ma liste → Lot | fait |
| 13 | Ajouter un jeu soi-même (gardé dans la sauvegarde) | Ma liste → ＋ | fait, sans jaquette |
| 14 | Comparer 2 jeux | Fiche | fait |
| 15 | Heures jouées et avancement | Fiche (jeux à toi) | fait |
| 16 | Bilan de l'année | Profil | fait |
| 17 | Recherche globale (loupe, touche /) | Partout | fait |
| 18 | Raccourcis sur l'icône | Android et PC | partiel : l'iPhone ne les propose pas |
| 19 | Couleur d'accent (7 choix) | Profil | fait |
| 20 | Partager une fiche en image | Fiche → ⇪ | fait (image RAWG si le site l'autorise, sinon fond coloré) |
| 21 | Mode une main | Profil | fait |
| 22 | Copie automatique quotidienne (7 jours) + rappel d'enregistrement | Accueil, Profil → Restaurer | fait (copies dans l'appareil : un fichier reste nécessaire contre la perte du téléphone) |
| 23 | Annuler jusqu'à 20 actions | Accueil (Activité), Ctrl+Z | fait |
| 24 | Santé des données | Profil → Diagnostic | fait |
| 25 | Fil d'actus, tes jeux d'abord | Accueil, écran Actus | fait ; sources pas contrôlées avant le 1er passage |
| 26 | Bons plans Dealabs | Actus → Bons plans | hypothèse : adresse du flux Dealabs à confirmer |
| 27 | PS Plus du mois | Actus → PS Plus | fait (titres qui parlent du PS Plus) |
| 28 | Calendrier des sorties (.ics, rappel la veille) | Panier → 📅 | fait |
| 29 | Jeux comme celui-ci | Fiche | fait (même genre, calcul local) |
| 30 | Soirée à deux | Avec un pote | fait |
| 31 | Tirage au sort | Quel jeu jouer | fait |
| 32 | Tableau de bord PC (3 colonnes ≥ 1400 px) | Accueil | fait |
| 33 | Mode revente + annonce à copier | Fiche (statut À vendre) | fait |
| 34 | Suivi des prêts (à qui, depuis quand, alerte 30 j) | Fiche, Accueil | fait |
| 35 | Jeux qui quittent le PS Plus | Actus → PS Plus | partiel : seulement si un titre d'actu le dit |
| 36 | Durée restante de ta pile | Profil | fait (durées RAWG) |
| 37 | Profil de joueur | Profil | fait |
| 38 | Défis du mois / de la semaine | Profil | fait, sans trophée dédié |
| 39 | Comparer avec un pote (sa sauvegarde collée) | Profil → Avec un pote | fait |
| 40 | Jaquettes gardées hors ligne | Profil → Hors ligne | fait |

## Impossible (et pourquoi)

| Demande | Raison |
|---|---|
| Synchro automatique iPhone ↔ PC | Il faut un serveur et un compte. Remplacé par copier/coller de la sauvegarde. |
| Trophées PSN, ta vraie bibliothèque PlayStation | Sony n'ouvre pas d'accès public. |
| Prix en direct et historique des boutiques | Pas d'accès gratuit et autorisé aux prix Amazon / PS Store ; l'appli garde les prix que tu tapes (historique perso). |
| Assistant IA intégré | Demande une clé payante et un serveur ; remplacé par « Copier la liste pour Claude ». |
| Notifications sur le téléphone | Il faut un serveur d'envoi ; les alertes s'affichent dans l'appli. |

## Partiel

| Fonction | Limite |
|---|---|
| Découvertes | Arrivent après la 1re publication avec la clé RAWG (cache d'une semaine). Sans clé : la liste reste vide, le site marche. |
| Genre / modes des découvertes | Déduits des étiquettes RAWG : approché. Genre et niveau corrigeables dans la fiche ; les modes (solo, coop) non. |
| Séries | Regroupées par les 2 premiers mots du nom : « EA Sports WRC » et « EA Sports FC » vont ensemble. |
