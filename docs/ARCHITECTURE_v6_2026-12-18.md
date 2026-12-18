# Comment c'est construit (v4, 17/12/2026)

## Chaîne de publication
1. `data/jeux-ps5-donnees.json` (tes 373 jeux) — source de vérité, jamais écrite par l'appli.
2. GitHub Actions (`.github/workflows/deploy.yml`) : tests → `scripts/enrichir-rawg.mjs` (jaquettes de tes jeux, puis compléments durée / genres / studios une fois par jeu → `public/rawg.json`) → `scripts/catalogue-rawg.mjs` (découvertes → `public/catalogue.json`) → `scripts/actus.mjs` (flux RSS → `public/actus.json`) → build → GitHub Pages. Lancé à chaque fusion et chaque matin (5 h 23, heure d'hiver).
3. Cache RAWG entre publications : `data/rawg-cache.json`, `data/catalogue-cache.json` (catalogue rafraîchi tous les 7 jours, ~115 requêtes max).

## Sécurité
- Actus : seules des adresses publiques de flux RSS sont lues, sans clé ; titres et liens seulement.
- Clé RAWG : secret `RAWG_KEY`, lue seulement par les scripts dans Actions, masquée dans les journaux (`***`).
- L'appli ne contacte jamais RAWG : elle lit les deux fichiers JSON publiés. Seules les images viennent de media.rawg.io.

## Données gardées sur l'appareil (localStorage)
| Clé `ta-liste-ps5:…` | Contenu |
|---|---|
| `choix` | Par jeu (gid) : statut, prix, priorité 1-3, prix cible, note perso 1-10, support, étiquettes, note, dates début/fin/modif, prix vus, correction genre/niveau (`corr`), achat, heures, avancement, revente, prêt ; carnet v4 : `reprise`, `sessions` [date, minutes, ressenti, avancement], `installe`, `origine`, `pourquoi`, `souvenirs`, `humeurs`, `frais`, `vendu`, `pause` |
| `mes-ajouts` | Jeux ajoutés à la main (repartent dans la sauvegarde) |
| `copies` | 7 copies automatiques (une par jour) |
| `jours`, `objectif`, `budget-mois`, `pote` | Tri par jour, objectif, budget du mois, sauvegarde du pote |
| `heures-semaine`, `zero-achat` | Labo : temps de jeu par semaine, début du défi zéro achat |
| `reglages` | Style, jour/nuit, texte, animations, espacement, blocs de l'accueil, `sansNotes`, `v` (rangement de l'accueil, 4) |
| `reglages-liste`, `swipe` | Onglet, vue, filtres, tri ; catégorie et filtres du swipe |
| `journal` | 200 dernières actions |
| `dernier-export`, `premier-lancement`, `trophees-vus`, `tuto-swipe` | Rappels et affichages uniques |

`gid` = nom sans accents, minuscules, tirets. **Ne renomme jamais un jeu** : ton choix serait perdu.

## Tests
- `npm test` : 90 tests des règles (dont actus, bilan, défis, pote, calendrier, copies ; v4 : `tests/analyse.test.ts`).
- `npm run e2e` : 27 tests dans un navigateur (téléphone 390 × 844 et PC 1366 px), zéro erreur console exigée.

## Code de la v4
| Fichier | Rôle |
|---|---|
| `src/analyse.ts` | Calculs du Labo, d'Explorer, de l'avis d'achat, de la recherche en phrase, de la frise, de l'archive HTML (fonctions pures, testées) |
| `src/carnet.tsx` | Carnet et avis d'achat dans la fiche |
| `scripts/tri.mjs` | Règles du tri (jeux enlevés + raison) : partagé entre l'appli et la publication des Découvertes |
| `scripts/teinte.mjs` | Teinte dominante d'une image : partagé entre la publication (Actions) et l'appli |
| `src/couleur.ts` | Couleur d'accent tirée de la jaquette du moment (testée) |
| `src/icones.tsx` | Les icônes dessinées (un seul trait, couleur du thème) utilisées partout à la place des émojis |
| `src/ecrans/Labo.tsx`, `Explorer.tsx`, `Mur.tsx` | Les 3 nouveaux écrans (`#labo`, `#explorer`, `#mur`) |
| `src/sauvegarde.ts` | + empreinte et différences avant restauration |
