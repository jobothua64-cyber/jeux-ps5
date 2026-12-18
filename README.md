# Ta liste PS5

Ton appli pour trier tes jeux PS4/PS5 en swipe, gérer ton panier (tes « Je veux »), ta collection et ton budget.
Elle s'installe sur l'écran d'accueil de ton iPhone, marche sur PC et même sans réseau.

**En bref**

| Écran | Ce que tu y fais |
|---|---|
| Accueil | Niveau, soldes, prochain achat, « Quel jeu jouer », séries, sorties à venir. Bouton **Personnaliser** pour choisir et ranger les blocs. |
| Swipe | Droite = Je veux · Gauche = Non · Haut = Plus tard. Catégories : Tout, Ex-panier Amazon, Ma liste, Découvertes, Revoir mon panier, Mis de côté. |
| Ma liste | Onglets À trier, Je veux, En cours, Plus tard, À moi, Finis, Écartés. 3 vues, filtres, 7 tris. |
| Panier | Tous tes « Je veux » : prix, priorité (Vite / Normal / Un jour), prix cible, bons plans, budget optimal. |
| Profil | 4 styles + couleur d'accent, jour/nuit, mode une main, défis, bilan de l'année, ta pile, « Avec un pote », trophées, sauvegarde. |
| Actus | Les nouvelles des sites de jeux (lues chaque matin par GitHub), tes jeux d'abord, PS Plus, bons plans. |

🔍 La loupe en bas à droite cherche partout (touche **/** sur PC). **Ctrl+Z** annule (20 actions).

- **Tout est dans le swipe, à la suite** : d'abord les jeux de l'ex-panier Amazon, puis le reste de ta liste, puis les **découvertes** RAWG (tous les jeux PS4/PS5 notés au moins 5/10).
- **Panier = tes « Je veux »** : ce que tu veux va au panier ; l'ex-panier Amazon passe d'abord dans le swipe.
- **Statuts** : Je veux, Non, Plus tard, Je l'ai, En cours, Fini, Abandonné, À rejouer, À vendre, Prêté.
- Les découvertes ont un niveau **déduit de la note** (marqué « auto ») et aucun texte inventé.
- **Un genre ou un niveau faux ?** Ouvre la fiche du jeu → *Corriger le genre ou le niveau*. C'est gardé dans ta sauvegarde (marqué ✎).

Adresse du site : **https://jobothua64-cyber.github.io/jeux-ps5/**

---

## 1. Installer le site sur ton iPhone

1. Ouvre l'adresse ci-dessus dans **Safari** (pas Chrome).
2. Touche le bouton **Partager** (le carré avec une flèche vers le haut).
3. Choisis **Sur l'écran d'accueil**, puis **Ajouter**.
4. L'icône néon « Liste PS5 » apparaît. Ouvre-la : elle s'affiche en plein écran.

Au tout premier lancement, l'appli reprend tes 186 choix du fichier de données.
Ensuite, tes choix restent sur ton téléphone.

## 2. Ajouter un jeu

1. Sur GitHub, ouvre `data/jeux-ps5-donnees.json` et touche le crayon (Modifier).
2. Dans la liste `"jeux"`, copie un jeu existant et change ses valeurs :

```json
{
  "n": "Nom exact du jeu",
  "y": 2026,
  "p": "PS5",
  "g": "aventure",
  "m": "s",
  "t": 2,
  "d": "Une ou deux phrases sur le jeu."
}
```

- `p` : `"PS5"`, `"PS4"` ou `"PS4/PS5"`.
- `g` : `postapo`, `sf`, `tir`, `aventure`, `rpg`, `coop`, `horreur`, `course` ou `inde`.
- `m` : façons de jouer, lettres à combiner : `s` solo, `l` coop canapé, `c` coop en ligne, `e` multi en ligne, `o` en ligne uniquement.
- `t` : niveau, de `3` (Incontournable) à `-2` (Mauvais) ; `-1` = avis pas contrôlés.
- En option : `"s": "p"` s'il est dans ton panier Amazon, `"s": "r"` si c'est une référence ;
  `"k"` pour les drapeaux (`z` zombies, `f` fantasy, `m` mythologie, `F` gratuit, `n` sans PS Plus, `x` PS Plus Extra, `w` connexion obligatoire).
3. Pense aux virgules entre les jeux. Valide avec **Commit changes**.
4. Le site se republie tout seul en 2 à 3 minutes, avec la jaquette du nouveau jeu.

**Ne renomme jamais un jeu** : ton choix enregistré pour ce jeu serait perdu.

## 3. Corriger une jaquette mal trouvée

1. Dans l'appli : **Profil → Diagnostic RAWG**. Tu y vois les jeux douteux et ceux non trouvés. Le plus simple : « Copier la liste pour Claude » et tu me l'envoies.
2. Sur [rawg.io](https://rawg.io), cherche le bon jeu. Dans l'adresse de sa page,
   `https://rawg.io/games/dead-space-2`, le morceau après `/games/` est son **slug** : `dead-space-2`.
3. Sur GitHub, modifie `data/rawg-corrections.json` :

```json
{
  "Dead Space": "dead-space-2",
  "Nom exact d'un autre jeu": "son-slug-rawg"
}
```

4. Valide. À la publication suivante, la correction remplace la recherche automatique.

## 4. Sauvegarder et restaurer tes choix

Tes choix sont gardés dans ton téléphone. Si tu effaces Safari ou changes de téléphone, ils partent.
Fais une sauvegarde de temps en temps : l'appli te le rappelle après 14 jours.

Dans **Profil → Sauvegarde** :

- **Exporter ma sauvegarde** : crée un fichier daté (range-le dans Fichiers ou iCloud).
- **Copier ma sauvegarde** : copie le texte, à coller dans Notes par exemple. Le plus pratique sur iPhone.
- **Restaurer** (ouvre le bloc) : choisis le fichier, ou colle le texte puis « Lire le texte collé ».
  Tu vois combien de choix seront remis avant de valider. Tes choix actuels sont alors remplacés.

L'appli n'écrase jamais tes choix avec ceux du fichier de données, sauf si tu cliques sur « Restaurer ».

**Passer de l'iPhone au PC (ou l'inverse)** : sur l'appareil à jour, *Copier ma sauvegarde* → envoie-toi le texte
(Notes iCloud, mail, message) → sur l'autre appareil, *Restaurer* → colle → valide.
Il n'y a pas de synchro automatique : il faudrait un serveur et un compte.

**Tableur** : *Exporter en tableur (Excel)* crée un fichier CSV de tous tes choix (statut, prix, note perso, dates).

---

## Réglages GitHub (une seule fois)

1. **Settings → Pages → Build and deployment → Source : GitHub Actions.**
2. **Settings → Secrets and variables → Actions** : le secret `RAWG_KEY` doit exister (ta clé RAWG).
   Sans lui, le site se publie quand même, avec des visuels néon à la place des jaquettes.
3. Pour relancer une publication à la main : **Actions → Publier le site → Run workflow**.

## Sources des données

- Notes, descriptions, prix et dates du panier : ton fichier `data/jeux-ps5-donnees.json`.
- Jaquettes, captures, Metacritic et dates de sortie marquées « RAWG » : [RAWG](https://rawg.io).
- Découvertes (`public/catalogue.json`) : RAWG, règle **Metacritic ≥ 50, ou note des joueurs ≥ 2,5/5 avec au moins 20 votes**.
  Récupérées par GitHub Actions une fois par semaine (cache), jamais depuis l'appli.

Le détail des ajouts (v3, v4 et le tri des idées ChatGPT) et de ce qui est impossible est dans `docs/FONCTIONS_v6_2026-12-18.md`.
Le détail (ce qui marche, ce qui est impossible et pourquoi, décisions, schéma des données) est dans [`docs/`](docs/).

## Pour l'aide technique

```
npm ci              # installe
npm run dev         # appli en local
npm test            # tests des règles (Vitest)
npm run e2e         # tests dans un navigateur 390 × 844 (Playwright)
npm run icones      # redessine l'icône
```
