# Comment c'est construit (v3, 17/12/2026)

## Chaîne de publication
1. `data/jeux-ps5-donnees.json` (tes 373 jeux) — source de vérité, jamais écrite par l'appli.
2. GitHub Actions (`.github/workflows/deploy.yml`) : tests → `scripts/enrichir-rawg.mjs` (jaquettes de tes jeux → `public/rawg.json`) → `scripts/catalogue-rawg.mjs` (découvertes → `public/catalogue.json`) → `scripts/actus.mjs` (flux RSS → `public/actus.json`) → build → GitHub Pages. Lancé à chaque fusion et chaque matin (5 h 23, heure d'hiver).
3. Cache RAWG entre publications : `data/rawg-cache.json`, `data/catalogue-cache.json` (catalogue rafraîchi tous les 7 jours, ~115 requêtes max).

## Sécurité
- Actus : seules des adresses publiques de flux RSS sont lues, sans clé ; titres et liens seulement.
- Clé RAWG : secret `RAWG_KEY`, lue seulement par les scripts dans Actions, masquée dans les journaux (`***`).
- L'appli ne contacte jamais RAWG : elle lit les deux fichiers JSON publiés. Seules les images viennent de media.rawg.io.

## Données gardées sur l'appareil (localStorage)
| Clé `ta-liste-ps5:…` | Contenu |
|---|---|
| `choix` | Par jeu (gid) : statut, prix, priorité 1-3, prix cible, note perso 1-10, support, étiquettes, note, dates début/fin/modif, prix vus, correction genre/niveau (`corr`), achat, heures, avancement, revente, prêt |
| `mes-ajouts` | Jeux ajoutés à la main (repartent dans la sauvegarde) |
| `copies` | 7 copies automatiques (une par jour) |
| `jours`, `objectif`, `budget-mois`, `pote` | Tri par jour, objectif, budget du mois, sauvegarde du pote |
| `reglages` | Style, jour/nuit, texte, animations, espacement, blocs de l'accueil |
| `reglages-liste`, `swipe` | Onglet, vue, filtres, tri ; catégorie et filtres du swipe |
| `journal` | 200 dernières actions |
| `dernier-export`, `premier-lancement`, `trophees-vus`, `tuto-swipe` | Rappels et affichages uniques |

`gid` = nom sans accents, minuscules, tirets. **Ne renomme jamais un jeu** : ton choix serait perdu.

## Tests
- `npm test` : 69 tests des règles (dont actus, bilan, défis, pote, calendrier, copies).
- `npm run e2e` : 20 tests dans un navigateur (téléphone 390 × 844 et PC 1366 px), zéro erreur console exigée.
