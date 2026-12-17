# Comment c'est construit (v2, 16/12/2026)

## Chaîne de publication
1. `data/jeux-ps5-donnees.json` (tes 373 jeux) — source de vérité, jamais écrite par l'appli.
2. GitHub Actions (`.github/workflows/deploy.yml`) : tests → `scripts/enrichir-rawg.mjs` (jaquettes de tes jeux → `public/rawg.json`) → `scripts/catalogue-rawg.mjs` (découvertes → `public/catalogue.json`) → build → GitHub Pages.
3. Cache RAWG entre publications : `data/rawg-cache.json`, `data/catalogue-cache.json` (catalogue rafraîchi tous les 7 jours, ~115 requêtes max).

## Sécurité
- Clé RAWG : secret `RAWG_KEY`, lue seulement par les scripts dans Actions, masquée dans les journaux (`***`).
- L'appli ne contacte jamais RAWG : elle lit les deux fichiers JSON publiés. Seules les images viennent de media.rawg.io.

## Données gardées sur l'appareil (localStorage)
| Clé `ta-liste-ps5:…` | Contenu |
|---|---|
| `choix` | Par jeu (gid) : statut, prix, priorité 1-3, prix cible, note perso 1-10, support, étiquettes, note, dates début/fin/modif, prix vus, correction genre/niveau (`corr`) |
| `reglages` | Style, jour/nuit, texte, animations, espacement, blocs de l'accueil |
| `reglages-liste`, `swipe` | Onglet, vue, filtres, tri ; catégorie et filtres du swipe |
| `journal` | 200 dernières actions |
| `dernier-export`, `premier-lancement`, `trophees-vus`, `tuto-swipe` | Rappels et affichages uniques |

`gid` = nom sans accents, minuscules, tirets. **Ne renomme jamais un jeu** : ton choix serait perdu.

## Tests
- `npm test` : 51 tests des règles (pioche, panier, budget exact, trophées, outils, corrections, catalogue, sauvegarde).
- `npm run e2e` : 12 tests dans un navigateur (téléphone 390 × 844 et PC 1366 px), zéro erreur console exigée.
