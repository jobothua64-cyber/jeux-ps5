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
