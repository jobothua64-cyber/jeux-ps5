/** Statuts d'un jeu (liste complète décidée le 16/12/2026). */
export type Statut =
  | ''
  | 'veux' // Je veux = mon panier
  | 'non' // Je prends pas
  | 'plustard' // Mettre de côté
  | 'aie' // Je l'ai, pas commencé
  | 'encours' // J'y joue
  | 'fini' // Terminé
  | 'abandon' // Abandonné
  | 'rejouer' // À rejouer
  | 'vendre' // À vendre
  | 'prete'; // Prêté

export interface InfoRawg {
  nom?: string;
  desc?: string; // description RAWG résumée pour les Découvertes (traduite en français si descFr)
  descFr?: boolean; // desc traduite en français (data/descriptions-fr.json)
  slug: string;
  image: string | null;
  /** Teinte dominante de la jaquette (0–359), calculée à la publication */
  teinte?: number;
  captures: string[];
  metacritic: number | null;
  released: string | null;
  note?: number | null; // note des joueurs RAWG sur 5
  votes?: number;
  duree?: number | null; // durée moyenne de jeu en heures (RAWG)
  age?: string | null; // classification ESRB (RAWG)
  genres?: string[];
  /** Tags RAWG utiles au tri, plateforme mobile, nombre de jeux parents (DLC) */
  tags?: string[];
  mobile?: boolean;
  parents?: number;
  /** Studios et éditeurs (RAWG, tes jeux seulement) */
  devs?: string[];
  editeurs?: string[];
}

export interface Jeu {
  n: string;
  y: number;
  p: 'PS5' | 'PS4' | 'PS4/PS5';
  g: string;
  m: string;
  t: number;
  s?: 'p' | 'r';
  k?: string;
  d: string;
  /** 'rawg' = découverte ajoutée automatiquement (niveau déduit de la note). Absent = ta liste. */
  src?: 'rawg' | 'perso';
  rawg?: InfoRawg;
  /** Genre ou niveau corrigé par toi dans l'appli */
  corr?: boolean;
  /** Sélection Claude : pourquoi Claude te le propose (son avis, pas une donnée RAWG) */
  sel?: string;
  /** Repêché : raison pour laquelle le tri l'avait enlevé */
  rep?: string;
}

export interface LignePanier {
  n: string;
  p: number | null;
  v: 'r' | 'v' | 'o' | 'g';
  w: string;
}

export interface Donnees {
  _lisezmoi?: string;
  genres: Record<string, string>;
  niveaux: Record<string, string>;
  jeux: Jeu[];
  panierAmazon: LignePanier[];
  sorties2027: [string, string, string, string][];
  bibliotheque: string[];
  dejaAMoi: string[];
  /** Jeux de ta bibliothèque qui arrivent par les Découvertes RAWG (nom RAWG exact) : à toi, jamais proposés */
  possedesDecouvertes?: string[];
  soldesPSStore: { finLe: string; prix: Record<string, [number, string]> };
  alertesDealabs: Record<string, [number, string]>;
  mesChoix: Record<string, Choix>;
}

export interface Choix {
  statut?: Statut | null;
  prix?: number | null;
  /** Priorité dans le panier : 1 = vite, 2 = normal, 3 = un jour */
  prio?: 1 | 2 | 3 | null;
  /** Prix sous lequel j'achète */
  cible?: number | null;
  /** Note perso sur 10 */
  perso?: number | null;
  /** Remarque libre */
  note?: string | null;
  support?: 'physique' | 'numerique' | null;
  /** Collections perso (ex. « Avec Paul ») */
  tags?: string[];
  /** Dates ISO : premier « En cours », passage à « Fini », dernière modif */
  debut?: string | null;
  fin?: string | null;
  maj?: string | null;
  /** Historique des prix tapés : [date ISO, prix] */
  prixVus?: [string, number][];
  /** Ta correction du genre ou du niveau (prime sur le fichier et sur RAWG) */
  corr?: { g?: string; t?: number };
  /** Achat : [date ISO, prix] (noté quand le jeu passe à « à toi ») */
  achat?: [string, number | null];
  /** Temps de jeu perso (heures) et avancement (0-100 %) */
  heures?: number;
  avance?: number;
  /** Prix de revente souhaité */
  revente?: number;
  /** Prêt : à qui, depuis quand */
  pretA?: string;
  pretLe?: string;
  /* ---- Carnet (v4) ---- */
  /** « La prochaine fois » : où tu en es, quoi faire en reprenant */
  reprise?: string;
  /** Sessions : [date ISO, minutes, ressenti 1 à 3, avancement % au moment] */
  sessions?: [string, number, number | null, number | null][];
  /** Installé sur quelle console */
  installe?: 'ps4' | 'ps5' | null;
  /** Comment tu l'as eu */
  origine?: 'achat' | 'cadeau' | 'psplus' | 'gratuit' | 'occasion' | null;
  /** Pourquoi ce choix (acheté, refusé, abandonné…) */
  pourquoi?: string;
  /** Souvenirs : fins obtenues, meilleures scènes, astuces */
  souvenirs?: string[];
  /** Ambiances que tu associes au jeu */
  humeurs?: string[];
  /** Frais en plus (port, DLC, extension) */
  frais?: number;
  /** Vendu : [date ISO, prix réellement obtenu] */
  vendu?: [string, number];
  /** Mis en pause le (date ISO) */
  pause?: string;
}

export interface Actu { titre: string; lien: string; date: string | null; source: string; cat: 'actu' | 'psplus' | 'deal'; jeux: string[] }
export interface Actus { genere: string | null; rapport: { source: string; ok: boolean; n: number; erreur?: string }[]; items: Actu[] }

export type MesChoix = Record<string, Choix>;

export interface RapportRawg {
  genere: string | null;
  message?: string;
  douteux: { n: string; trouve: string; slug: string; score: number; annee: number | null }[];
  introuvables: string[];
  requetes?: number;
}

export interface DonneesRawg {
  jeux: Record<string, InfoRawg>;
  rapport: RapportRawg;
}

export interface Catalogue {
  genere: string | null;
  message?: string;
  regle?: string;
  /** Découvertes enlevées par le tri à la publication, par raison */
  enleves?: Record<string, number>;
  jeux: Jeu[];
  /** Sélection Claude (data/selection-claude.json), fiches RAWG, hors tri */
  selection?: Jeu[];
  /** Repêchés : les mieux notés des catégories enlevées par le tri, avec rep = raison */
  repeche?: Jeu[];
  aVenir: { n: string; date: string | null; slug: string; image: string | null; suivis: number }[];
}

/** Entrée compacte de public/index-jeux.json (voir scripts/catalogue-rawg.mjs, entreeIndex) */
export interface EntreeIndex { n: string; y: number; p: Jeu['p']; g: string; m: string; t: number; s?: string; i?: string; c?: number; r?: number; e?: string[]; h?: number; q?: number; x?: 1 | 2; w?: 1 }
export interface IndexJeux { genere: string | null; prefixeImage: string; jeux: EntreeIndex[] }
