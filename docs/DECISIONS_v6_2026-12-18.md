# Décisions (v4, 17/12/2026)

| # | Décision | Qui | Effet |
|---|---|---|---|
| 1 | Jeux ajoutés si Metacritic ≥ 50 **ou** note joueurs RAWG ≥ 2,5/5 avec ≥ 20 votes | Joakim (« faire la part des choses ») | ~1 000 à 4 000 jeux selon RAWG |
| 2 | Niveau des nouveaux jeux déduit de la note ; tes jeux gardent le leur | Joakim | Pas de texte inventé pour les découvertes |
| 3 | Swipe : ex-panier Amazon d'abord, puis tout le reste à la suite ; « Revoir mon panier » à tout moment | Joakim | Plus de plafond de pioche |
| 4 | Panier = tes « Je veux » ; l'ex-panier Amazon n'est plus une liste à part | Joakim | Onglet Panier = 56 jeux au départ |
| 5 | 4 styles + jour/nuit | Joakim | Sobre par défaut |
| 6 | iPhone ↔ PC par copier/coller | Joakim | Pas de serveur |
| 7 | Statuts : liste complète (10) | Joakim | Anciennes sauvegardes toujours lisibles |
| 8 | Appels RAWG seulement dans GitHub Actions, clé jamais écrite | Prompt d'origine | Site publié même sans clé |
| 9 | « Fais tout » : les 40 idées, découpées en envois | Joakim | v3 |
| 10 | Fil d'actus possible via les flux RSS lus par GitHub (correction de mon « impossible » du 16/12) | Claude, corrigé | Titres et liens seulement, 1 fois par jour |
| 11 | Achat noté automatiquement au passage à « Je l'ai », avec le prix connu à ce moment | Claude (évident) | Alimente budget du mois et bilan |
| 12 | Copie automatique quotidienne dans l'appareil, en plus de la sauvegarde fichier | Claude (évident) | Ne protège pas d'un téléphone perdu |
| 13 | Idées ChatGPT : tout ce qui est faisable et distinct est fait, groupé en 3 écrans (Labo, Explorer, Ma collection) + carnet dans la fiche, pas 200 menus | Joakim (« fais tout ») + Claude (regroupement) | Appli pas alourdie |
| 14 | Pas de score de compatibilité en %, même proposé 3 fois par ChatGPT : avis en mots + raisons | Décision du 16/12 maintenue | Rien d'affiché qui se tromperait 4 fois sur 10 |
| 15 | Durée, genres et studios RAWG ajoutés à tes 373 jeux (1 appel par jeu, une seule fois) | Claude (évident) | Labo, Explorer, « Quel jeu jouer » plus justes |
| 16 | Accueil : « Nouveautés » réaffiché en haut une fois, suivi de « Conseil du jour » | Claude (suite à « rien n'a bougé ») | Les nouveautés se voient |
| 17 | Style « Vitrine jaquettes » : fond flouté avec la jaquette du jeu du moment, panneaux en verre, peu de texte | Joakim (« trop brouillon », choix 1) | Appli plus propre, jaquettes mises en avant |
| 18 | Accueil : contenu gardé tel quel, seulement restylé ; « À la une » ajouté en haut (masquable dans Personnaliser) | Joakim (« comme c'est là ») + Claude (à la une) | Rien de perdu, 1 bloc en plus |
| 19 | 5 onglets : Accueil · Swipe · Collection (Liste, Mur, Séries) · Panier · Moi (Profil, Labo, Pote) ; Explorer, Actus, Jouer en raccourcis | Joakim (option 1, « modifie pas tout ») | Fonctions regroupées, 2 onglets renommés seulement |
| 20 | Icônes dessinées à la place des émojis, partout (même trait, couleur du thème) | Joakim | Rendu homogène sur tous les téléphones |
| 21 | Couleur d'accent « Jaquette du moment » par défaut ; une couleur déjà choisie est gardée | Joakim (« oui fais ça ») | L'appli prend l'ambiance du jeu en cours |
| 22 | Prochain achat, En cours, Soldes, Pour toi en étagères de jaquettes | Joakim (« oui fais ça ») | Plus visuel, moins de texte |
| 23 | Couleur suit la carte du Swipe ; bannière floutée dans la fiche ; couleur calculée à la publication | Joakim (« je veux tout d'un coup ») | Effet garanti même si RAWG bloque la lecture dans le navigateur |
| 24 | Claude fait d'office tout ce qu'il proposerait ; « Encore possible » seulement pour ce qui demande une décision de Joakim ou qu'il ne peut pas faire | Joakim (« j'en ai marre de répéter ») | Plus d'aller-retour pour des idées évidentes |
| 25 | Tri : séries, horreur (sauf meilleurs), animé/JRPG/tour par tour, vue de dessus, rétro, VR, puzzle, mobile, avant 2013 enlevés, même les jeux déjà marqués | Joakim (« tout enlever ») | 58 de tes 373 jeux enlevés aujourd'hui (plus quand RAWG aura donné les tags), environ 1 500 Découvertes sur 2 373 |
| 26 | Horreur : presse ≥ 88 ; si RAWG n'a pas la note presse, joueurs ≥ 4,4/5 avec 100 avis (même barre ramenée sur 100) | Joakim (≥ 88) + Claude (note joueurs si presse absente : sinon RE4, Silent Hill 2 seraient enlevés faute de note) | RE4, RE2, Silent Hill 2, RE Requiem restent |
| 27 | Pas de note minimum : jugement à la place (DLC, niveaux presse + joueurs ; règle « < 50 avis » retirée le soir même, voir 30) | Joakim (« pas en fonction des notes ») | Fini les « Très bon » sur des jeux notés par 1 personne |
| 28 | Yakuza gardé : Yakuza 0 (85 presse, à égalité avec 2 autres, le plus connu) ; F1 gardé : F1 25 (le dernier) | Claude (évident) | Modifiable dans scripts/tri.mjs (GARDES) |
| 29 | Un jeu enlevé peut être remis à la main (Moi → Diagnostic) | Claude (rien de silencieux) | Aucune perte définitive |
| 30 | Trop enlevé (600 Découvertes restantes) : on retire les règles ajoutées par Claude sans demande (quasi inconnu, VR, casual console) ; on garde toutes celles de Joakim | Joakim (« t'as pas abusé ») + Claude (erreur reconnue) | Environ +500 à +650 Découvertes, à vérifier en ligne |
| 31 | Petits jeux casual sur console et jeux quasi inconnus gardés ; avant 2013 et rétro : seuls les meilleurs (même barre que l'horreur) | Joakim (19/12) | Red Dead Redemption, les grands jeux rétro reviennent |
| 32 | Étiquettes RAWG fausses trop souvent : plus jamais seules pour enlever un jeu (noms, ton genre, ou 2 étiquettes ensemble) | Claude (erreur reconnue, « t'as pas enlevé des trucs ? ») | 65 de tes jeux reviennent (dont God of War, Returnal, Prey, Stray, Forza Horizon 5) |
| 33 | Un seul par catégorie : 1 rallye, 1 course auto, 1 moto, 1 par sport (NFL, basket, golf…), 1 simulateur de ferme, 1 de métier ; le mieux noté des 6 dernières années du groupe | Joakim (19/12) | Environ 210 jeux en moins |
| 34 | Licences (Batman, Marvel, DC, Harry Potter, Star Wars, One Piece, Seigneur des anneaux, Indiana Jones) : le meilleur de chacune | Joakim (19/12, réponse à la question) | — |
| 35 | Tes jeux (Je l'ai, En cours, Fini…) ET tes « Je veux » ne sont jamais enlevés ; dans une catégorie, c'est ton jeu qui reste | Joakim (19/12, « on avait dit que les Je veux on les gardait ») — remplace « Tout enlever » de la ligne 25 | Je veux : 56 sur le jeu d'essai (53 avant) |
| 36 | Toujours enlevés : animés et jeux japonais (Naruto, Persona, Disgaea, Ōkami, Ninja Gaiden…), Metal Gear, The Walking Dead, The Evil Within, Five Nights at Freddy's, karaoké/danse/rythme, jeux de soirée (Jackbox, UNO…), démos, vieux Capcom/arcade ressortis | Joakim (19/12, exemples cités) + Claude (« trucs comme ça ») | Remettable dans Moi → Diagnostic |
| 37 | Seuls les meilleurs : jeux pour enfants (Skylanders, Darksiders, LEGO…), thrillers à choix, robots/monstres, remasters, combat, arcade, 2D | Joakim (19/12) | — |
| 38 | Avant 2010 (PS1, PS2, début PS3 ressortis sur PS4 : GTA Vice City…) : enlevés même bien notés ; les versions refaites (Definitive Edition) restent | Joakim (19/12, « tu m'as mis GTA Vice City ») | 77 jeux en moins |
| 39 | Toujours gardés : Baldur's Gate III, Elden Ring, The Witcher 3 | Joakim (19/12) | Elden Ring sort de la règle « Souls » |
| 40 | Même jeu en plusieurs versions (Remastered, Definitive, Complete…) : une seule reste, celle de ta liste d'abord | Claude (évident, « 1 seul ») | 22 doublons en moins |
| 41 | « Arcade » de RAWG mis partout : ne compte que pour les petits jeux (pas aventure, course, RPG, sport) | Claude (erreur évitée : Little Nightmares III) | — |
| 42 | Vieux jeux d'avant 2010, puzzle, animés et jeux japonais : seuls les meilleurs restent (presse ≥ 88, sinon joueurs ≥ 4,4/5) ; enfants : déjà « seuls les meilleurs » | Joakim (19/12 après-midi, « j'ai l'impression d'en louper ») — remplace la ligne 38 et une partie de la 36 | Environ +30 jeux (Persona 5, Dragon Quest XI, NieR Automata, Tetris Effect, GTA Vice City, Uncharted 2…) |
| 43 | Ancienne version et version refaite d'un même jeu (GTA San Andreas et sa Definitive Edition) : la version récente reste | Claude (évident, jouable sur PS4/PS5) | — |
| 44 | Jeux sortis avant la PS4 (avant 2013) : gardés, avec l'étiquette « Vieux jeu : vérifie le PS Store » (souvent seulement en compilation, version PS2 ou PS Plus Premium, parfois plus vendus) | Joakim (19/12, choix recommandé) | Rien d'enlevé |
| 45 | Bouton « ▶ Gameplay » sur chaque jeu (swipe, fiche, Ma liste) : recherche YouTube « nom + gameplay PS5 », ouverte dans le navigateur | Joakim (19/12) | Remplace le bouton bande-annonce |
| 46 | Description des Découvertes : texte RAWG en anglais (pas de traduction automatique disponible), résumé à 2-3 phrases, marqué « RAWG, en anglais » ; lu une fois par jeu à la publication (600 par publication au plus) | Claude (rien d'inventé ; tes 373 jeux ont déjà leur description en français) | Environ 800 descriptions en 2 publications |
| 47 | D'après tes « Non » du swipe (143 écartés) : horreur, animés / jeux japonais, puzzle, graphismes rétro, combat → tous enlevés, même les meilleurs ; en plus : roguelike (Hades, Dead Cells), jeux de balade / narratifs (Firewatch, Edith Finch), stratégie (XCOM, Civilization), tirs gratuits en ligne (Découvertes), extensions vendues à part | Claude d'après tes choix (« regarde ce que j'ai dégagé ») — remplace la ligne 42 pour les animés et le puzzle | Swipe : environ −180 jeux, plus quand RAWG aura relu les étiquettes |
| 48 | Jeux de ta bibliothèque qui arrivaient par les Découvertes (Destiny 2, Warframe, Apex, 6 Call of Duty, Far Cry 6, Uncharted…) : marqués « à toi » (liste possedesDecouvertes), plus jamais proposés | Claude (évident : tu les as déjà) | 35 jeux |
| 49 | Descriptions des Découvertes en français : traduites par Claude depuis le texte RAWG (data/descriptions-fr.json, 833 jeux), marquées « RAWG, traduit en français » ; 25 textes RAWG sans intérêt (contenu d'édition, offre de précommande) → pas de description ; un jeu ajouté plus tard reste en anglais jusqu'à la prochaine traduction | Toi (« toutes les descriptions en français ») — remplace la ligne 46 pour la langue | 808 descriptions en français, 0 clé ni service en plus |
