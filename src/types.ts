export type Statut = '' | 'veux' | 'aie' | 'fini' | 'non';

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
  soldesPSStore: { finLe: string; prix: Record<string, [number, string]> };
  alertesDealabs: Record<string, [number, string]>;
  mesChoix: Record<string, Choix>;
}

export interface Choix {
  statut?: Statut | null;
  prix?: number | null;
}

export type MesChoix = Record<string, Choix>;

export interface InfoRawg {
  nom?: string;
  slug: string;
  image: string | null;
  captures: string[];
  metacritic: number | null;
  released: string | null;
}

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
