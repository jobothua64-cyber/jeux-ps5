import type { NomIcone } from './icones';
import type { Donnees, EntreeIndex, Jeu, MesChoix, Statut } from './types';

/* =========================================================
   Identifiant
   ========================================================= */

/** Identifiant stable d'un jeu. Ne jamais renommer un jeu : son choix serait perdu. */
export function gid(n: string): string {
  return n
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* =========================================================
   Libellés
   ========================================================= */

export const MODES: Record<string, string> = {
  s: 'Solo',
  l: 'Coop canapé',
  c: 'Coop en ligne',
  e: 'Multi en ligne',
  o: 'En ligne uniquement',
};

export const DRAPEAUX: Record<string, string> = {
  z: 'Zombies',
  f: 'Fantasy ou médiéval',
  m: 'Mythologie',
  F: 'Gratuit',
  n: 'Jouable sans PS Plus',
  x: 'Dans le PS Plus Extra',
  w: 'Connexion obligatoire',
};

export interface InfoStatut { label: string; court: string; icone: NomIcone; famille: 'envie' | 'possede' | 'ecarte' | 'attente' }

export const STATUTS: Record<Exclude<Statut, ''>, InfoStatut> = {
  veux: { label: 'Je veux', court: 'Veux', icone: 'coeur', famille: 'envie' },
  non: { label: 'Je prends pas', court: 'Non', icone: 'croix', famille: 'ecarte' },
  plustard: { label: 'Plus tard', court: 'Plus tard', icone: 'pause', famille: 'attente' },
  aie: { label: "Je l'ai", court: "L'ai", icone: 'coche', famille: 'possede' },
  encours: { label: "J'y joue", court: 'En cours', icone: 'lecture', famille: 'possede' },
  fini: { label: 'Fini', court: 'Fini', icone: 'etoile', famille: 'possede' },
  abandon: { label: 'Abandonné', court: 'Abandon', icone: 'stop', famille: 'possede' },
  rejouer: { label: 'À rejouer', court: 'Rejouer', icone: 'reprendre', famille: 'possede' },
  vendre: { label: 'À vendre', court: 'Vendre', icone: 'euro', famille: 'possede' },
  prete: { label: 'Prêté', court: 'Prêté', icone: 'echange', famille: 'possede' },
};

export const POSSEDES: Statut[] = ['aie', 'encours', 'fini', 'abandon', 'rejouer', 'vendre', 'prete'];
export const estPossede = (s: Statut) => POSSEDES.includes(s);

export function libellePlateforme(p: Jeu['p']): string {
  return p === 'PS4' ? 'PS4 sur PS5' : p;
}

export function libelleModes(m: string): string {
  return m.split('').map((c) => MODES[c]).filter(Boolean).join(' · ');
}

export const a = (k: string | undefined, c: string) => (k ?? '').includes(c);
export const estDecouverte = (j: Jeu) => j.src === 'rawg';

/* =========================================================
   Statuts
   ========================================================= */

export interface Contexte {
  donnees: Donnees;
  choix: MesChoix;
  maintenant: Date;
  /** Jeux remis selon tes goûts (nom → « même série que … ») : en tête du swipe */
  gouts?: Record<string, string>;
  /** Ordre des jeux selon tes goûts (0 = le premier du swipe) */
  rangGouts?: Record<string, number>;
  /** Sélection Claude : nom du jeu → pourquoi */
  selection?: Record<string, string>;
  /** Repêchés (les mieux notés des catégories enlevées) : nom du jeu → raison du tri */
  repris?: Record<string, string>;
  /** Découvertes hors des 50 meilleures selon tes goûts (31/12), figées une fois : gid → caché du swipe */
  masques?: Set<string>;
}

export function possede(d: Donnees, j: Jeu): boolean {
  return d.dejaAMoi.includes(j.n) || !!d.possedesDecouvertes?.includes(j.n);
}

/**
 * Un jeu de « dejaAMoi » est toujours à toi : il garde son statut de jeu possédé
 * (En cours, Fini, À rejouer…), sinon il est « Je l'ai ».
 */
export function statutDe(ctx: Contexte, j: Jeu): Statut {
  const c = (ctx.choix[gid(j.n)]?.statut ?? '') as Statut;
  if (possede(ctx.donnees, j)) return estPossede(c) ? c : 'aie';
  return c || '';
}

/* =========================================================
   Pioche du swipe
   ========================================================= */

export type ModePioche = 'tout' | 'amazon' | 'miens' | 'decouvertes' | 'panier' | 'plustard' | 'non';

export const MODES_PIOCHE: { id: ModePioche; label: string }[] = [
  // Les trois swipes principaux d'abord : ce qui reste à trier, tes Je veux, tes Plus tard
  { id: 'tout', label: 'À trier' },
  { id: 'panier', label: 'Mes Je veux' },
  { id: 'plustard', label: 'Mes Plus tard' },
  { id: 'decouvertes', label: 'Découvertes' },
  { id: 'miens', label: 'Ma liste' },
  { id: 'amazon', label: 'Ex-panier Amazon' },
  { id: 'non', label: 'Revoir mes Non' },
];

export type OrdrePioche = 'conseil' | 'note' | 'recent' | 'hasard';
export const ORDRES_PIOCHE: { id: OrdrePioche; label: string }[] = [
  { id: 'conseil', label: 'Conseillé' },
  { id: 'note', label: 'Meilleurs d’abord' },
  { id: 'recent', label: 'Plus récents' },
  { id: 'hasard', label: 'Au hasard' },
];

/** Mélange stable (même graine = même ordre), pour que « Au hasard » ne bouge pas à chaque affichage. */
export function melanger<T>(l: T[], graine: number): T[] {
  const r = [...l];
  let x = graine || 1;
  for (let i = r.length - 1; i > 0; i--) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const k = x % (i + 1);
    [r[i], r[k]] = [r[k], r[i]];
  }
  return r;
}

export interface FiltresPioche { genre?: string; sansPlus?: boolean; depuis2020?: boolean; jeu?: 'solo' | 'coop' | ''; top?: boolean; ps5?: boolean; ordre?: OrdrePioche; graine?: number }

export function compareNom(x: string, y: string) {
  return x.localeCompare(y, 'fr', { sensitivity: 'base' });
}

/** Note de 0 à 100 pour départager : Metacritic, sinon note des joueurs. */
export function noteSur100(j: Jeu): number {
  const r = j.rawg;
  if (!r) return 0;
  return r.metacritic ?? (r.note ? r.note * 20 : 0);
}

function groupePioche(j: Jeu) {
  if (estDecouverte(j)) return 3;
  if (j.s === 'p') return 0;
  return a(j.k, 'z') || a(j.k, 'f') ? 2 : 1;
}

const ordrePioche = (x: Jeu, y: Jeu) =>
  groupePioche(x) - groupePioche(y) || y.t - x.t || noteSur100(y) - noteSur100(x) || y.y - x.y || compareNom(x.n, y.n);

export function filtreOk(j: Jeu, f: FiltresPioche = {}) {
  if (f.genre && j.g !== f.genre) return false;
  if (f.sansPlus && !a(j.k, 'n') && !a(j.k, 'F')) return false;
  if (f.depuis2020 && j.y < 2020) return false;
  if (f.jeu === 'solo' && !j.m.includes('s')) return false;
  if (f.jeu === 'coop' && !/[lc]/.test(j.m)) return false;
  if (f.top && j.t < 2) return false;
  if (f.ps5 && !j.p.includes('PS5')) return false;
  return true;
}

/** Applique tes corrections de genre et de niveau (faites dans la fiche). */
export function appliquerCorrections(d: Donnees, choix: MesChoix): Donnees {
  const corr = Object.entries(choix).filter(([, c]) => c.corr && (c.corr.g || c.corr.t != null));
  if (!corr.length) return d;
  const m = new Map(corr.map(([id, c]) => [id, c.corr!]));
  return {
    ...d,
    jeux: d.jeux.map((j) => {
      const c = m.get(gid(j.n));
      if (!c) return j;
      return { ...j, g: c.g && d.genres[c.g] ? c.g : j.g, t: c.t != null && d.niveaux[String(c.t)] ? c.t : j.t, corr: true };
    }),
  };
}

/** Heures de jeu (durée moyenne RAWG) et prix par heure. */
export function prixParHeure(prix: number | null, heures: number | null | undefined): number | null {
  return prix != null && heures && heures > 0 ? Math.round((prix / heures) * 100) / 100 : null;
}

/** Jeu encore à trier : sans statut et pas à toi. */
export function aTrier(ctx: Contexte, j: Jeu) {
  return statutDe(ctx, j) === '' && !possede(ctx.donnees, j);
}

/**
 * Pioche (décision du 16/12/2026) : tout est dans le swipe, à la suite :
 * 1. les jeux de l'ex-panier Amazon, 2. tes autres jeux pas triés (sans zombies ni fantasy, puis avec),
 * 3. les découvertes RAWG. Dans chaque groupe : niveau, note, année, nom.
 * « Mes Je veux » et « Mes Plus tard » reprennent tes Je veux ou tes jeux mis de côté.
 */
export function pioche(ctx: Contexte, mode: ModePioche = 'tout', f: FiltresPioche = {}): Jeu[] {
  const j = ctx.donnees.jeux;
  let l: Jeu[];
  switch (mode) {
    case 'panier':
      l = j.filter((x) => statutDe(ctx, x) === 'veux');
      break;
    case 'plustard':
      l = j.filter((x) => statutDe(ctx, x) === 'plustard');
      break;
    case 'non':
      l = j.filter((x) => statutDe(ctx, x) === 'non');
      break;
    case 'amazon':
      l = j.filter((x) => aTrier(ctx, x) && x.s === 'p');
      break;
    case 'miens':
      l = j.filter((x) => aTrier(ctx, x) && !estDecouverte(x));
      break;
    case 'decouvertes':
      // Les jeux remis selon tes goûts y sont aussi (Spider-Man 2… sont des jeux de ta liste de base)
      l = j.filter((x) => aTrier(ctx, x) && (estDecouverte(x) || !!ctx.gouts?.[x.n] || !!ctx.selection?.[x.n] || !!ctx.repris?.[x.n]));
      break;
    default:
      l = j.filter((x) => aTrier(ctx, x));
  }
  // 31/12 : dans « À trier » et « Découvertes », seulement les 50 meilleures découvertes selon tes goûts (les autres sont figées à part)
  if ((mode === 'tout' || mode === 'decouvertes') && ctx.masques?.size) l = l.filter((x) => !ctx.masques!.has(gid(x.n)));
  l = l.filter((x) => filtreOk(x, f));
  switch (f.ordre) {
    case 'note':
      return l.sort((a, b) => b.t - a.t || noteSur100(b) - noteSur100(a) || b.y - a.y || compareNom(a.n, b.n));
    case 'recent':
      return l.sort((a, b) => b.y - a.y || b.t - a.t || compareNom(a.n, b.n));
    case 'hasard':
      return melanger(l.sort((a, b) => compareNom(a.n, b.n)), f.graine ?? 1);
    default: {
      // Conseillé : les jeux remis selon tes goûts d'abord
      const r = ctx.rangGouts ?? {};
      const rang = (j: Jeu) => r[j.n] ?? Infinity;
      return l.sort((x, y) => (rang(x) === rang(y) ? 0 : rang(x) < rang(y) ? -1 : 1) || ordrePioche(x, y));
    }
  }
}

/* =========================================================
   Onglets de « Ma liste »
   ========================================================= */

export const ONGLETS = [
  { id: 'trier', label: 'À trier' },
  { id: 'veux', label: 'Je veux' },
  { id: 'encours', label: 'En cours' },
  { id: 'plustard', label: 'Plus tard' },
  { id: 'amoi', label: 'À moi' },
  { id: 'fini', label: 'Finis' },
  { id: 'non', label: 'Écartés' },
] as const;
export type Onglet = (typeof ONGLETS)[number]['id'];

export function dansOnglet(ctx: Contexte, j: Jeu, o: Onglet): boolean {
  const st = statutDe(ctx, j);
  switch (o) {
    case 'trier':
      return aTrier(ctx, j);
    case 'veux':
      return st === 'veux';
    case 'encours':
      return st === 'encours';
    case 'plustard':
      return st === 'plustard';
    case 'amoi':
      return estPossede(st);
    case 'fini':
      return st === 'fini';
    case 'non':
      return st === 'non';
  }
}

export function compteurs(ctx: Contexte): Record<Onglet, number> {
  const r = { trier: 0, veux: 0, encours: 0, plustard: 0, amoi: 0, fini: 0, non: 0 } as Record<Onglet, number>;
  for (const j of ctx.donnees.jeux) for (const o of ONGLETS) if (dansOnglet(ctx, j, o.id)) r[o.id]++;
  return r;
}

export function miensATrier(ctx: Contexte) {
  return ctx.donnees.jeux.filter((j) => !estDecouverte(j) && aTrier(ctx, j)).length;
}

/* =========================================================
   Prix
   ========================================================= */

export interface OffrePrix {
  prix: number;
  source: 'tape' | 'amazon' | 'soldes' | 'alerte';
  libelle: string;
  detail?: string;
}

export function soldesActives(d: Donnees, maintenant: Date) {
  return maintenant.getTime() < new Date(d.soldesPSStore.finLe).getTime();
}

export function lignePanier(d: Donnees, nom: string) {
  return d.panierAmazon.find((l) => l.n === nom);
}

/** Toutes les offres connues d'un jeu, hors prix tapé. */
export function offres(ctx: Contexte, j: Jeu): OffrePrix[] {
  const d = ctx.donnees;
  const r: OffrePrix[] = [];
  const lp = lignePanier(d, j.n);
  if (lp && lp.p != null) r.push({ prix: lp.p, source: 'amazon', libelle: 'Amazon' });
  if (soldesActives(d, ctx.maintenant)) {
    const s = d.soldesPSStore.prix[j.n];
    if (s) r.push({ prix: s[0], source: 'soldes', libelle: 'Soldes PS Store', detail: s[1] });
  }
  const al = d.alertesDealabs[j.n];
  if (al) r.push({ prix: al[0], source: 'alerte', libelle: 'Vu sur ton alerte, à revérifier', detail: String(al[1]) });
  return r.sort((x, y) => x.prix - y.prix);
}

export interface Prix {
  principal: OffrePrix | null;
  autres: OffrePrix[];
}

export function prixDe(ctx: Contexte, j: Jeu): Prix {
  const tape = ctx.choix[gid(j.n)]?.prix;
  const o = offres(ctx, j);
  if (tape != null && Number.isFinite(tape)) {
    return { principal: { prix: tape, source: 'tape', libelle: 'Ton prix' }, autres: o };
  }
  return { principal: o[0] ?? null, autres: o.slice(1) };
}

export function prixNombre(ctx: Contexte, j: Jeu): number | null {
  return prixDe(ctx, j).principal?.prix ?? null;
}

export function euros(n: number | null | undefined): string {
  if (n == null) return '—';
  return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€';
}

/* =========================================================
   Panier = mes « Je veux » (décision du 16/12/2026)
   ========================================================= */

export interface LigneDuPanier {
  jeu: Jeu;
  prix: number | null;
  prio: 1 | 2 | 3;
  cible: number | null;
  /** Prix connu sous le prix cible */
  sousCible: boolean;
}

export type TriPanier = 'prix' | 'prio' | 'niveau';

export function panier(ctx: Contexte, tri: TriPanier = 'prix'): LigneDuPanier[] {
  const l = ctx.donnees.jeux
    .filter((j) => statutDe(ctx, j) === 'veux')
    .map((jeu) => {
      const c = ctx.choix[gid(jeu.n)] ?? {};
      const prix = prixNombre(ctx, jeu);
      const cible = c.cible ?? null;
      return { jeu, prix, prio: (c.prio ?? 2) as 1 | 2 | 3, cible, sousCible: prix != null && cible != null && prix <= cible };
    });
  const parPrix = (x: LigneDuPanier, y: LigneDuPanier) => {
    if (x.prix == null && y.prix == null) return compareNom(x.jeu.n, y.jeu.n);
    if (x.prix == null) return 1;
    if (y.prix == null) return -1;
    return x.prix - y.prix || compareNom(x.jeu.n, y.jeu.n);
  };
  const f: Record<TriPanier, (x: LigneDuPanier, y: LigneDuPanier) => number> = {
    prix: parPrix,
    prio: (x, y) => x.prio - y.prio || parPrix(x, y),
    niveau: (x, y) => y.jeu.t - x.jeu.t || parPrix(x, y),
  };
  return l.sort(f[tri]);
}

/* =========================================================
   Budget (sac à dos)
   ========================================================= */

export const VALEUR_NIVEAU: Record<number, number> = { 3: 10, 2: 6, 1: 3, 0: 1, [-1]: 3, [-2]: 0 };
export const BONUS_PRIO: Record<number, number> = { 1: 3, 2: 0, 3: -1 };
export const BUDGET_MAX = 2000;

export type SourceBudget = 'panier' | 'prio1' | 'tous';
export const SOURCES_BUDGET: { id: SourceBudget; label: string }[] = [
  { id: 'panier', label: 'Mon panier (Je veux)' },
  { id: 'prio1', label: 'Seulement mes priorités' },
  { id: 'tous', label: 'Tous les jeux qui ont un prix' },
];

export function valeurJeu(ctx: Contexte, j: Jeu): number {
  let v = VALEUR_NIVEAU[j.t] ?? 0;
  if (statutDe(ctx, j) === 'veux') {
    v += 4;
    const p = ctx.choix[gid(j.n)]?.prio;
    if (p) v += BONUS_PRIO[p] ?? 0;
  }
  if (j.s === 'p') v += 1;
  return Math.max(0, v);
}

export interface ResultatBudget {
  jeux: { jeu: Jeu; prix: number; valeur: number }[];
  total: number;
  reste: number;
  valeur: number;
  budget: number;
  candidats: number;
}

export function candidatsBudget(ctx: Contexte, source: SourceBudget) {
  return ctx.donnees.jeux
    .filter((j) => {
      const st = statutDe(ctx, j);
      if (st !== '' && st !== 'veux' && st !== 'plustard') return false;
      if (prixNombre(ctx, j) == null) return false;
      if (source === 'panier') return st === 'veux';
      if (source === 'prio1') return st === 'veux' && ctx.choix[gid(j.n)]?.prio === 1;
      return true;
    })
    .map((jeu) => ({ jeu, prix: prixNombre(ctx, jeu) as number, valeur: valeurJeu(ctx, jeu) }));
}

/**
 * Sac à dos exact au centime : programmation dynamique sur la valeur
 * (coût minimal en centimes pour chaque valeur), budget plafonné à 2000 €.
 */
export function budget(ctx: Contexte, euro: number, source: SourceBudget): ResultatBudget {
  const b = Math.max(0, Math.min(BUDGET_MAX, Number.isFinite(euro) ? euro : 0));
  const cap = Math.round(b * 100);
  const items = candidatsBudget(ctx, source).filter((i) => i.valeur > 0);
  const cents = items.map((i) => Math.round(i.prix * 100));
  const V = items.reduce((s, i) => s + i.valeur, 0);
  const INF = Number.MAX_SAFE_INTEGER;
  const n = items.length;
  const cout: Float64Array[] = [new Float64Array(V + 1).fill(INF)];
  cout[0][0] = 0;
  for (let k = 0; k < n; k++) {
    const prev = cout[k];
    const cur = Float64Array.from(prev);
    const w = items[k].valeur, c = cents[k];
    for (let v = w; v <= V; v++) {
      if (prev[v - w] !== INF && prev[v - w] + c < cur[v]) cur[v] = prev[v - w] + c;
    }
    cout.push(cur);
  }
  let best = 0;
  for (let v = V; v >= 0; v--) if (cout[n][v] <= cap) { best = v; break; }
  const pris: ResultatBudget['jeux'] = [];
  let v = best;
  for (let k = n; k > 0 && v > 0; k--) {
    if (cout[k][v] !== cout[k - 1][v]) {
      pris.push(items[k - 1]);
      v -= items[k - 1].valeur;
    }
  }
  pris.sort((x, y) => x.prix - y.prix);
  const totalC = pris.reduce((s, i) => s + Math.round(i.prix * 100), 0);
  return { jeux: pris, total: totalC / 100, reste: (cap - totalC) / 100, valeur: best, budget: b, candidats: items.length };
}

/* =========================================================
   Profil et statistiques
   ========================================================= */

export interface StatGenre { code: string; label: string; veux: number; non: number; taux: number | null }

export interface Profil {
  veux: number;
  non: number;
  possedes: number;
  fini: number;
  encours: number;
  taux: number | null;
  genres: StatGenre[];
  ouiPlus: StatGenre[];
  presqueNon: StatGenre[];
  facon: {
    recentsVeux: number | null;
    recentsNon: number | null;
    soloVeux: number | null;
    incontournables: number | null;
    tresBons: number | null;
    zfVeux: number;
    zfNon: number;
    prixConnus: number;
    totalPrix: number;
    moyennePrix: number | null;
  };
  parStatut: { statut: Statut; label: string; n: number }[];
  parPlateforme: { label: string; n: number }[];
  parDecennie: { label: string; n: number }[];
  depensesConnues: number;
}

const pct = (x: number, n: number) => (n ? x / n : null);

export function profil(ctx: Contexte): Profil {
  const jeux = ctx.donnees.jeux;
  const st = new Map(jeux.map((j) => [j, statutDe(ctx, j)]));
  const veux = jeux.filter((j) => st.get(j) === 'veux');
  const non = jeux.filter((j) => st.get(j) === 'non');
  const taux = pct(veux.length, veux.length + non.length);
  const genres: StatGenre[] = Object.entries(ctx.donnees.genres).map(([code, label]) => {
    const v = veux.filter((j) => j.g === code).length;
    const n = non.filter((j) => j.g === code).length;
    return { code, label, veux: v, non: n, taux: pct(v, v + n) };
  });
  const assez = genres.filter((g) => g.veux + g.non >= 3 && g.taux != null);
  const ouiPlus = taux == null ? [] : assez.filter((g) => g.taux! >= taux * 1.25 && g.taux! > taux);
  const presqueNon = taux == null ? [] : assez.filter((g) => g.taux! <= taux * 0.6);
  const zf = (j: Jeu) => a(j.k, 'z') || a(j.k, 'f');
  const prixVeux = veux.map((j) => prixNombre(ctx, j)).filter((p): p is number => p != null);
  const totalPrix = Math.round(prixVeux.reduce((s, p) => s + p, 0) * 100) / 100;
  const tries = jeux.filter((j) => st.get(j));
  const compte = <K,>(l: Jeu[], cle: (j: Jeu) => K) => {
    const m = new Map<K, number>();
    for (const j of l) m.set(cle(j), (m.get(cle(j)) ?? 0) + 1);
    return m;
  };
  const possedesListe = jeux.filter((j) => estPossede(st.get(j)!));
  return {
    veux: veux.length,
    non: non.length,
    possedes: possedesListe.length,
    fini: jeux.filter((j) => st.get(j) === 'fini').length,
    encours: jeux.filter((j) => st.get(j) === 'encours').length,
    taux,
    genres,
    ouiPlus: ouiPlus.sort((x, y) => y.taux! - x.taux!),
    presqueNon: presqueNon.sort((x, y) => x.taux! - y.taux!),
    facon: {
      recentsVeux: pct(veux.filter((j) => j.y >= 2020).length, veux.length),
      recentsNon: pct(non.filter((j) => j.y >= 2020).length, non.length),
      soloVeux: pct(veux.filter((j) => j.m.includes('s')).length, veux.length),
      incontournables: pct(veux.filter((j) => j.t === 3).length, veux.length),
      tresBons: pct(veux.filter((j) => j.t >= 2).length, veux.length),
      zfVeux: veux.filter(zf).length,
      zfNon: non.filter(zf).length,
      prixConnus: prixVeux.length,
      totalPrix,
      moyennePrix: prixVeux.length ? Math.round((totalPrix / prixVeux.length) * 100) / 100 : null,
    },
    parStatut: (Object.keys(STATUTS) as Exclude<Statut, ''>[])
      .map((s) => ({ statut: s, label: STATUTS[s].label, n: tries.filter((j) => st.get(j) === s).length }))
      .filter((x) => x.n > 0),
    parPlateforme: [...compte(tries, (j) => libellePlateforme(j.p))].map(([label, n]) => ({ label, n })).sort((x, y) => y.n - x.n),
    parDecennie: [...compte(tries.filter((j) => j.y > 0), (j) => (j.y >= 2020 ? 'Depuis 2020' : j.y >= 2015 ? '2015 à 2019' : j.y >= 2010 ? '2010 à 2014' : 'Avant 2010'))]
      .map(([label, n]) => ({ label, n })),
    depensesConnues:
      Math.round(possedesListe.reduce((s, j) => s + (ctx.choix[gid(j.n)]?.prix ?? 0), 0) * 100) / 100,
  };
}

export function statGenreTexte(p: Profil, code: string): string {
  const g = p.genres.find((x) => x.code === code);
  if (!g) return '';
  return `Tes choix · ${g.label} : ${g.veux} / ${g.veux + g.non} gardés`;
}

export function pourcent(x: number | null): string {
  return x == null ? '—' : `${Math.round(x * 100)} %`;
}

/* =========================================================
   XP, niveaux
   ========================================================= */

export function xp(ctx: Contexte): number {
  let total = 0;
  for (const j of ctx.donnees.jeux) {
    const st = statutDe(ctx, j);
    if (st) total += 10;
    if (st === 'fini') total += 15;
    if (ctx.choix[gid(j.n)]?.prix != null) total += 5;
  }
  return total;
}

export const XP_PAR_NIVEAU = 150;
export const niveau = (x: number) => Math.floor(x / XP_PAR_NIVEAU) + 1;

export const RANGS: [number, string][] = [
  [1, 'Recrue'],
  [5, 'Chasseur de pépites'],
  [10, 'Expert du tri'],
  [20, 'Élite'],
  [30, 'Légende'],
];

export function rang(niv: number): string {
  let r = RANGS[0][1];
  for (const [n, nom] of RANGS) if (niv >= n) r = nom;
  return r;
}

/* =========================================================
   Trophées
   ========================================================= */

export type NiveauTrophee = 'Bronze' | 'Argent' | 'Or' | 'Platine';
export interface Trophee { id: string; niveau: NiveauTrophee; nom: string; condition: string; actuel: number; cible: number; debloque: boolean }

export function trophees(ctx: Contexte): Trophee[] {
  const jeux = ctx.donnees.jeux;
  const st = jeux.map((j) => statutDe(ctx, j));
  const nb = (s: Statut) => st.filter((x) => x === s).length;
  const tries = st.filter(Boolean).length;
  const prixTapes = jeux.filter((j) => ctx.choix[gid(j.n)]?.prix != null).length;
  const genresVeux = new Set(jeux.filter((_, i) => st[i] === 'veux').map((j) => j.g)).size;
  const amazon = jeux.filter((j) => j.s === 'p');
  const amazonTrie = amazon.filter((j) => statutDe(ctx, j) !== '').length;
  const decouvTriees = jeux.filter((j, i) => estDecouverte(j) && st[i]).length;
  const base: Omit<Trophee, 'debloque'>[] = [
    { id: 'premier', niveau: 'Bronze', nom: 'Premier tri', condition: '1 jeu trié', actuel: tries, cible: 1 },
    { id: 'commence', niveau: 'Bronze', nom: 'Ça commence', condition: '25 jeux triés', actuel: tries, cible: 25 },
    { id: 'exigeant', niveau: 'Bronze', nom: 'Exigeant', condition: '25 écartés', actuel: nb('non'), cible: 25 },
    { id: 'collection', niveau: 'Bronze', nom: 'Ma collection', condition: '10 jeux à toi', actuel: st.filter(estPossede).length, cible: 10 },
    { id: 'marche', niveau: 'Bronze', nom: 'Œil du marché', condition: '5 prix tapés', actuel: prixTapes, cible: 5 },
    { id: 'manette', niveau: 'Bronze', nom: 'Manette en main', condition: '1 jeu en cours', actuel: nb('encours'), cible: 1 },
    { id: 'centurion', niveau: 'Argent', nom: 'Centurion', condition: '100 jeux triés', actuel: tries, cible: 100 },
    { id: 'grosse', niveau: 'Argent', nom: 'Grosse liste', condition: '50 Je veux', actuel: nb('veux'), cible: 50 },
    { id: 'pitie', niveau: 'Argent', nom: 'Sans pitié', condition: '100 écartés', actuel: nb('non'), cible: 100 },
    { id: 'touche', niveau: 'Argent', nom: 'Touche-à-tout', condition: 'Des Je veux dans 6 genres', actuel: genresVeux, cible: 6 },
    { id: 'explorateur', niveau: 'Argent', nom: 'Explorateur', condition: '50 découvertes triées', actuel: decouvTriees, cible: 50 },
    { id: 'panier', niveau: 'Or', nom: 'Panier propre', condition: 'Tout l’ex-panier Amazon trié', actuel: amazonTrie, cible: amazon.length },
    { id: 'mission', niveau: 'Or', nom: 'Mission accomplie', condition: '5 jeux finis', actuel: nb('fini'), cible: 5 },
    { id: 'parfait', niveau: 'Or', nom: 'Tri parfait', condition: 'Toute ta liste triée', actuel: miensATrier(ctx) === 0 ? 1 : 0, cible: 1 },
  ];
  const liste: Trophee[] = base.map((t) => ({ ...t, actuel: Math.min(t.actuel, t.cible), debloque: t.actuel >= t.cible }));
  const faits = liste.filter((t) => t.debloque).length;
  liste.push({ id: 'platine', niveau: 'Platine', nom: 'Platine', condition: 'Tous les autres trophées', actuel: faits, cible: liste.length, debloque: faits === liste.length });
  return liste;
}

/* =========================================================
   Prochain achat, soldes
   ========================================================= */

export const COEF_ACHAT: Record<number, number> = { 3: 1, 2: 0.82, 1: 0.6, 0: 0.35, [-1]: 0.45, [-2]: 0 };
const COEF_PRIO: Record<number, number> = { 1: 1.3, 2: 1, 3: 0.8 };

export function prochainAchat(ctx: Contexte, nb = 3) {
  return ctx.donnees.jeux
    .filter((j) => statutDe(ctx, j) === 'veux' && prixNombre(ctx, j) != null)
    .map((j) => {
      const p = prixNombre(ctx, j) as number;
      const prio = ctx.choix[gid(j.n)]?.prio ?? 2;
      return { jeu: j, prix: p, score: ((COEF_ACHAT[j.t] ?? 0) * (COEF_PRIO[prio] ?? 1)) / Math.sqrt(Math.max(p, 5)) };
    })
    .sort((x, y) => y.score - x.score || x.prix - y.prix || compareNom(x.jeu.n, y.jeu.n))
    .slice(0, nb);
}

export function veuxEnSoldes(ctx: Contexte): Jeu[] {
  if (!soldesActives(ctx.donnees, ctx.maintenant)) return [];
  return ctx.donnees.jeux.filter((j) => statutDe(ctx, j) === 'veux' && ctx.donnees.soldesPSStore.prix[j.n]);
}

export function compteARebours(finLe: string, maintenant: Date) {
  const ms = Math.max(0, new Date(finLe).getTime() - maintenant.getTime());
  const s = Math.floor(ms / 1000);
  return { fini: ms === 0, j: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function dateParis(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

/* =========================================================
   « Quel jeu jouer maintenant ? »
   ========================================================= */

export type Temps = 'court' | 'soiree' | 'long';
export interface Envie { temps: Temps; genre: string; avec: '' | 'solo' | 'coop'; installe?: boolean }
export interface Suggestion { jeu: Jeu; score: number; raisons: string[] }

export function quelJeuJouer(ctx: Contexte, e: Envie, nb = 3, bonus?: (j: Jeu) => { s: number; raison?: string }): Suggestion[] {
  const candidats = ctx.donnees.jeux.filter((j) => ['encours', 'aie', 'rejouer'].includes(statutDe(ctx, j)) && (!e.installe || ctx.choix[gid(j.n)]?.installe));
  return candidats
    .map((jeu) => {
      const st = statutDe(ctx, jeu);
      const raisons: string[] = [];
      let s = (VALEUR_NIVEAU[jeu.t] ?? 0) / 2;
      if (st === 'encours') { s += 6; raisons.push('Tu y joues déjà'); }
      if (st === 'rejouer') { s += 2; raisons.push('Tu voulais y rejouer'); }
      if (st === 'aie') raisons.push('Tu l’as, pas encore commencé');
      if (jeu.t >= 2) raisons.push(ctx.donnees.niveaux[String(jeu.t)]);
      const duree = jeu.rawg?.duree ?? null;
      if (e.temps === 'court') {
        if (st === 'encours') s += 2;
        if (duree != null && duree <= 15) { s += 3; raisons.push(`Court : environ ${duree} h au total (RAWG)`); }
        if (jeu.m.includes('e') || jeu.m.includes('o')) { s += 2; raisons.push('Parties rapides en ligne'); }
      } else if (e.temps === 'long') {
        if (duree != null && duree >= 30) { s += 3; raisons.push(`Long : environ ${duree} h (RAWG)`); }
        if (jeu.g === 'rpg') s += 2;
      }
      if (e.genre) { if (jeu.g === e.genre) { s += 5; raisons.push(ctx.donnees.genres[jeu.g]); } else s -= 4; }
      if (e.avec === 'coop') { if (/[lc]/.test(jeu.m)) { s += 5; raisons.push('Jouable à plusieurs'); } else s -= 6; }
      if (e.avec === 'solo') { if (jeu.m.includes('s')) s += 2; else s -= 6; }
      const perso = ctx.choix[gid(jeu.n)]?.perso;
      if (perso) { s += (perso - 5) / 2; raisons.push(`Ta note : ${perso}/10`); }
      const c = ctx.choix[gid(jeu.n)];
      if (c?.pause) { s -= 3; raisons.push('En pause'); }
      if (c?.installe) { s += 1; raisons.push(`Déjà installé sur ${c.installe.toUpperCase()}`); }
      if (c?.reprise) raisons.unshift(`La dernière fois : ${c.reprise}`);
      if (bonus) { const b = bonus(jeu); s += b.s; if (b.raison) raisons.unshift(b.raison); }
      return { jeu, score: s, raisons: raisons.slice(0, 3) };
    })
    .sort((x, y) => y.score - x.score || compareNom(x.jeu.n, y.jeu.n))
    .slice(0, nb);
}

/* =========================================================
   Recommandations expliquées (pas de pourcentage de compatibilité)
   ========================================================= */

export function recommandations(ctx: Contexte, p: Profil, nb = 8): Suggestion[] {
  const tauxGlobal = p.taux ?? 0.3;
  return ctx.donnees.jeux
    .filter((j) => aTrier(ctx, j))
    .map((jeu) => {
      const g = p.genres.find((x) => x.code === jeu.g);
      const raisons: string[] = [];
      let s = VALEUR_NIVEAU[jeu.t] ?? 0;
      if (g && g.veux + g.non >= 3 && g.taux != null) {
        s += (g.taux - tauxGlobal) * 20;
        if (g.taux > tauxGlobal) raisons.push(`Tu gardes ${g.veux} ${g.label} sur ${g.veux + g.non}`);
      }
      if (jeu.t === 3) raisons.push('Incontournable');
      const n = noteSur100(jeu);
      if (n >= 85) raisons.push(`Note ${Math.round(n)}/100 (RAWG)`);
      if (jeu.y >= 2020 && (p.facon.recentsVeux ?? 0) > (p.facon.recentsNon ?? 0)) { s += 1; raisons.push('Récent, comme tes Je veux'); }
      if ((a(jeu.k, 'z') || a(jeu.k, 'f')) && p.facon.zfNon > p.facon.zfVeux) s -= 3;
      return { jeu, score: s + n / 50, raisons: raisons.slice(0, 2) };
    })
    .filter((x) => x.raisons.length)
    .sort((x, y) => y.score - x.score || compareNom(x.jeu.n, y.jeu.n))
    .slice(0, nb);
}

/* =========================================================
   Franchises (regroupées d'après le nom : approché, pas une donnée officielle)
   ========================================================= */

const MOTS_SERIE = /\b(\d+|ii|iii|iv|v|vi|vii|viii|ix|x|xv|xvi|remastered|remake|definitive|edition|collection|complete|deluxe|goty|enhanced|trilogy|the|of|game|year|hd|director s cut)\b/g;

export function cleFranchise(n: string): string {
  const base = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\([^)]*\)/g, ' ').split(/[:\u2013\u2014]| - /)[0];
  // Les deux premiers mots qui comptent : « Far Cry New Dawn » et « Far Cry 5 » vont ensemble.
  const mots = base.replace(/[^a-z0-9 ]+/g, ' ').replace(MOTS_SERIE, ' ').split(/\s+/).filter((m) => m.length >= 2);
  return mots.slice(0, 2).join(' ');
}

export interface Franchise { cle: string; nom: string; jeux: Jeu[]; possedes: number; finis: number; veux: number }

export function franchises(ctx: Contexte): Franchise[] {
  const m = new Map<string, Jeu[]>();
  for (const j of ctx.donnees.jeux) {
    const k = cleFranchise(j.n);
    if (k.length < 3) continue;
    m.set(k, [...(m.get(k) ?? []), j]);
  }
  return [...m.entries()]
    .filter(([, l]) => l.length >= 2 && l.some((j) => !estDecouverte(j) || statutDe(ctx, j)))
    .map(([cle, l]) => {
      const jeux = [...l].sort((x, y) => x.y - y.y || compareNom(x.n, y.n));
      // Nom de la série : les mots que tous les titres ont en commun au début (« Far Cry »).
      const decoupes = l.map((j) => j.n.split(/[:(]/)[0].trim().split(/\s+/));
      const communs: string[] = [];
      for (let i = 0; decoupes.every((m) => m[i] && m[i].toLowerCase() === decoupes[0][i].toLowerCase()); i++) communs.push(decoupes[0][i]);
      const nomCourt = (communs.join(' ') || [...l].sort((x, y) => x.n.length - y.n.length)[0].n.split(/[:(]/)[0]).replace(/\s+(\d+|part)$/i, '').trim();
      return {
        cle,
        nom: nomCourt,
        jeux,
        possedes: jeux.filter((j) => estPossede(statutDe(ctx, j))).length,
        finis: jeux.filter((j) => statutDe(ctx, j) === 'fini').length,
        veux: jeux.filter((j) => statutDe(ctx, j) === 'veux').length,
      };
    })
    .sort((x, y) => y.jeux.length - x.jeux.length || compareNom(x.nom, y.nom));
}

/* =========================================================
   Textes à copier et export tableur
   ========================================================= */

export function texteJeVeux(ctx: Contexte): string {
  const lignes = panier(ctx, 'prix');
  const total = lignes.reduce((s, l) => s + (l.prix ?? 0), 0);
  const sansPrix = lignes.filter((l) => l.prix == null).length;
  const out = [`Mon panier : ${lignes.length} jeux, du moins cher au plus cher`, ''];
  for (const l of lignes) {
    const p = prixDe(ctx, l.jeu).principal;
    out.push(p ? `- ${l.jeu.n} : ${euros(p.prix)} (${p.libelle}${p.detail ? ', ' + p.detail : ''})` : `- ${l.jeu.n} : prix inconnu`);
  }
  out.push('', `Total des prix connus : ${euros(Math.round(total * 100) / 100)}`);
  if (sansPrix) out.push(`${sansPrix} jeu(x) sans prix connu.`);
  return out.join('\n');
}

/** caches : les jeux cachés par le tri (21/12) ; tes choix sur eux sont aussi dans l'export, sinon Claude croit qu'ils sont libres */
export function texteClaude(ctx: Contexte, caches: Jeu[] = []): string {
  const p = profil(ctx);
  const d = ctx.donnees;
  const vus = new Set(d.jeux.map((j) => gid(j.n)));
  const tous = [...d.jeux, ...caches.filter((j) => j?.n && !vus.has(gid(j.n)) && (vus.add(gid(j.n)), true))];
  const noms = (f: (s: Statut) => boolean) =>
    tous.filter((j) => f(statutDe(ctx, j))).map((j) => `${j.n} (${j.y || '?'}, ${d.genres[j.g] ?? j.g})`);
  const out: string[] = [];
  out.push('Mon profil de joueur PS5');
  out.push(`- Taux de oui : ${pourcent(p.taux)} (${p.veux} gardés, ${p.non} écartés)`);
  if (p.ouiPlus.length) out.push(`- Je dis oui plus souvent à : ${p.ouiPlus.map((g) => g.label).join(', ')}`);
  if (p.presqueNon.length) out.push(`- Je dis presque toujours non à : ${p.presqueNon.map((g) => g.label).join(', ')}`);
  out.push(`- Je veux sortis depuis 2020 : ${pourcent(p.facon.recentsVeux)} (écartés : ${pourcent(p.facon.recentsNon)})`);
  out.push(`- Je veux jouables en solo : ${pourcent(p.facon.soloVeux)}`);
  out.push(`- Incontournables : ${pourcent(p.facon.incontournables)} · au moins très bons : ${pourcent(p.facon.tresBons)}`);
  out.push(`- Zombies ou fantasy : ${p.facon.zfVeux} gardés, ${p.facon.zfNon} écartés`);
  out.push('', 'Par genre (gardés / écartés)');
  for (const g of p.genres) out.push(`- ${g.label} : ${g.veux} / ${g.non}`);
  out.push('', 'Ce que j’ai déjà');
  for (const b of d.bibliotheque) out.push(`- ${b}`);
  for (const n of noms(estPossede)) out.push(`- ${n}`);
  out.push('', 'Ce que je veux');
  for (const n of noms((s) => s === 'veux')) out.push(`- ${n}`);
  out.push('', 'Ce que je ne veux pas');
  for (const n of noms((s) => s === 'non')) out.push(`- ${n}`);
  out.push('', "Propose-moi d'autres jeux PS4 ou PS5 dans ce style, sans reprendre ceux de ces trois listes.");
  return out.join('\n');
}

const csv = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Export tableur (séparateur « ; » pour Excel en français). */
export function texteCSV(ctx: Contexte): string {
  const t = ['Nom;Année;Plateforme;Genre;Niveau;Statut;Prix;Source du prix;Priorité;Prix cible;Ma note;Support;Collections;Remarque;Origine'];
  for (const j of ctx.donnees.jeux) {
    const st = statutDe(ctx, j);
    const c = ctx.choix[gid(j.n)] ?? {};
    if (!st && c.prix == null) continue;
    const p = prixDe(ctx, j).principal;
    t.push([
      j.n, j.y || '', libellePlateforme(j.p), ctx.donnees.genres[j.g] ?? j.g, ctx.donnees.niveaux[String(j.t)] ?? j.t,
      st ? STATUTS[st as Exclude<Statut, ''>].label : '', p ? p.prix.toFixed(2).replace('.', ',') : '', p?.libelle ?? '',
      c.prio ?? '', c.cible != null ? c.cible.toFixed(2).replace('.', ',') : '', c.perso ?? '', c.support ?? '',
      (c.tags ?? []).join(', '), c.note ?? '', estDecouverte(j) ? 'Découverte RAWG' : 'Ma liste',
    ].map(csv).join(';'));
  }
  return '\ufeff' + t.join('\r\n');
}

/* =========================================================
   Extras (v3) : argent, bilan, défis, pote, calendrier, santé
   ========================================================= */

/** Achats notés dans le mois (date de passage à « à toi »). */
export function depensesMois(ctx: Contexte, maintenant = ctx.maintenant) {
  const m = maintenant.toISOString().slice(0, 7);
  const l = ctx.donnees.jeux
    .map((j) => ({ jeu: j, achat: ctx.choix[gid(j.n)]?.achat }))
    .filter((x) => x.achat && x.achat[0].slice(0, 7) === m) as { jeu: Jeu; achat: [string, number | null] }[];
  return { jeux: l, total: Math.round(l.reduce((t, x) => t + (x.achat[1] ?? 0), 0) * 100) / 100, sansPrix: l.filter((x) => x.achat[1] == null).length };
}

/** Bilan d'une année : jeux finis, achetés, heures notées, genre préféré. */
export function bilanAnnee(ctx: Contexte, annee: number) {
  const a = String(annee);
  const finis: Jeu[] = [];
  const achetes: { jeu: Jeu; prix: number | null }[] = [];
  let heures = 0;
  const genres = new Map<string, number>();
  let veux = 0;
  let non = 0;
  for (const j of ctx.donnees.jeux) {
    const c = ctx.choix[gid(j.n)];
    if (!c) continue;
    if (c.fin?.startsWith(a)) { finis.push(j); genres.set(j.g, (genres.get(j.g) ?? 0) + 1); }
    if (c.achat?.[0].startsWith(a)) achetes.push({ jeu: j, prix: c.achat[1] });
    if (c.heures && (c.maj?.startsWith(a) || c.fin?.startsWith(a))) heures += c.heures;
    if (c.maj?.startsWith(a)) { if (c.statut === 'veux') veux++; if (c.statut === 'non') non++; }
  }
  const top = [...genres.entries()].sort((x, y) => y[1] - x[1])[0];
  return {
    annee, finis, achetes, heures, veux, non,
    depense: Math.round(achetes.reduce((t, x) => t + (x.prix ?? 0), 0) * 100) / 100,
    genre: top ? ctx.donnees.genres[top[0]] : null,
  };
}

export function texteBilan(b: ReturnType<typeof bilanAnnee>): string {
  return [
    `Mon année ${b.annee} sur PS5`,
    `${b.finis.length} jeu(x) fini(s)${b.finis.length ? ' : ' + b.finis.map((j) => j.n).join(', ') : ''}`,
    `${b.achetes.length} jeu(x) acheté(s), ${euros(b.depense)} notés`,
    b.heures ? `${b.heures} h de jeu notées` : '',
    b.genre ? `Genre le plus fini : ${b.genre}` : '',
    `${b.veux} Je veux et ${b.non} Non cette année`,
  ].filter(Boolean).join('\n');
}

/** Profil de joueur en une phrase (d'après tes choix). */
export function profilJoueur(p: Profil): { titre: string; detail: string } {
  // taux et soloVeux sont des parts entre 0 et 1
  const g = p.ouiPlus[0] ?? [...p.genres].filter((x) => x.veux > 0).sort((a, b) => b.veux - a.veux)[0];
  const solo = p.facon.soloVeux;
  const type = solo == null ? 'Joueur' : solo >= 0.7 ? 'Aventurier solo' : solo <= 0.4 ? 'Joueur d’équipe' : 'Joueur polyvalent';
  const exigence = p.taux == null ? '' : p.taux < 0.25 ? 'très exigeant' : p.taux < 0.45 ? 'exigeant' : 'curieux';
  return {
    titre: [type, g ? `fan de ${g.label}` : ''].filter(Boolean).join(' · '),
    detail: [exigence && `Plutôt ${exigence}`, p.taux != null && `${Math.round(p.taux * 100)} % de oui`, solo != null && `${Math.round(solo * 100)} % de solo dans tes Je veux`].filter(Boolean).join(' · '),
  };
}

/** Jeux proches : même genre, niveau proche, pas encore triés, meilleurs d'abord. */
export function similaires(ctx: Contexte, j: Jeu, genresRawg: (x: Jeu) => string[] = (x) => x.rawg?.genres ?? [], n = 10): Jeu[] {
  const gr = new Set(genresRawg(j));
  return ctx.donnees.jeux
    .filter((x) => x.n !== j.n && x.g === j.g && aTrier(ctx, x))
    .map((x) => ({ x, s: (genresRawg(x).filter((g) => gr.has(g)).length) * 2 + x.t - Math.abs(x.t - j.t) + (Math.abs(x.y - j.y) <= 3 ? 1 : 0) + noteSur100(x) / 50 }))
    .sort((a, b) => b.s - a.s || compareNom(a.x.n, b.x.n))
    .slice(0, n)
    .map((a) => a.x);
}

export interface Defi { id: string; nom: string; actuel: number; cible: number; reussi: boolean }

/** Défis du moment (mois et semaine en cours). */
export function defis(ctx: Contexte, jours: Record<string, number>, maintenant = ctx.maintenant): Defi[] {
  const mois = maintenant.toISOString().slice(0, 7);
  const finisMois = Object.values(ctx.choix).filter((c) => c.fin?.startsWith(mois)).length;
  const achatsMois = Object.values(ctx.choix).filter((c) => c.achat?.[0].startsWith(mois)).length;
  const lundi = new Date(maintenant);
  lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7));
  let semaine = 0;
  for (let d = new Date(lundi); d <= maintenant; d.setDate(d.getDate() + 1)) {
    semaine += jours[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`] ?? 0;
  }
  const l: Omit<Defi, 'reussi'>[] = [
    { id: 'finir', nom: 'Finir 1 jeu ce mois-ci', actuel: finisMois, cible: 1 },
    { id: 'trier', nom: 'Trier 100 jeux cette semaine', actuel: semaine, cible: 100 },
    { id: 'sobre', nom: 'Aucun achat ce mois-ci', actuel: achatsMois === 0 ? 1 : 0, cible: 1 },
  ];
  return l.map((d) => ({ ...d, actuel: Math.min(d.actuel, d.cible), reussi: d.actuel >= d.cible }));
}

/** Comparaison avec la sauvegarde d'un pote. */
export function comparerPote(ctx: Contexte, pote: MesChoix) {
  const st = (c: MesChoix, j: Jeu) => (c[gid(j.n)]?.statut ?? '') as Statut | '';
  const moiPossede = (j: Jeu) => estPossede(statutDe(ctx, j));
  const luiPossede = (j: Jeu) => estPossede(st(pote, j)) || st(pote, j) === 'aie';
  const tous = ctx.donnees.jeux;
  const enCommun = tous.filter((j) => moiPossede(j) && luiPossede(j));
  return {
    enCommun,
    coop: enCommun.filter((j) => /[lce]/.test(j.m)),
    tuAsIlVeut: tous.filter((j) => moiPossede(j) && st(pote, j) === 'veux'),
    ilATuVeux: tous.filter((j) => luiPossede(j) && statutDe(ctx, j) === 'veux'),
    vousVoulez: tous.filter((j) => statutDe(ctx, j) === 'veux' && st(pote, j) === 'veux'),
  };
}

/** Fichier calendrier (.ics) des sorties : ton fichier + jeux de ta liste pas encore sortis (date RAWG). */
export function texteICS(sorties: { nom: string; date: string; detail?: string }[], maintenant = new Date()): string {
  const echap = (t: string) => t.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const stamp = maintenant.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ev = sorties
    .filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.date))
    .map((x) => {
      const d = x.date.replace(/-/g, '');
      const fin = new Date(Date.UTC(+x.date.slice(0, 4), +x.date.slice(5, 7) - 1, +x.date.slice(8, 10) + 1)).toISOString().slice(0, 10).replace(/-/g, '');
      return ['BEGIN:VEVENT', `UID:${gid(x.nom)}-${d}@ta-liste-ps5`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${fin}`, `SUMMARY:${echap('Sortie : ' + x.nom)}`, x.detail ? `DESCRIPTION:${echap(x.detail)}` : '', 'BEGIN:VALARM', 'TRIGGER:-PT12H', 'ACTION:DISPLAY', `DESCRIPTION:${echap(x.nom + ' sort demain')}`, 'END:VALARM', 'END:VEVENT'].filter(Boolean).join('\r\n');
    });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ta liste PS5//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Sorties PS5', ...ev, 'END:VCALENDAR'].join('\r\n');
}

/** Dates du fichier « sorties2027 » (ex. « 12 mars 2027 ») converties en AAAA-MM-JJ quand c'est un jour précis. */
const MOIS_FR = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
export function dateFr(t: string): string | null {
  const m = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/(\d{1,2})(?:er)?\s+([a-z]+)\.?\s+(\d{4})/);
  if (!m) return null;
  // « janv. », « févr. » : on compare le début du mot
  const mo = MOIS_FR.findIndex((x) => x.startsWith(m[2]));
  return mo < 0 ? null : `${m[3]}-${String(mo + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

/** Texte pour une liste de cadeaux (priorités d'abord, avec un lien de recherche). */
export function texteCadeaux(ctx: Contexte): string {
  const l = panier(ctx, 'prio');
  const out = ['Ma liste de cadeaux PS5 🎁', ''];
  for (const x of l) {
    const p = x.prix != null ? ` (≈ ${euros(x.prix)})` : '';
    out.push(`${x.prio === 1 ? '★ ' : '- '}${x.jeu.n}${p}`);
  }
  out.push('', '★ = ceux qui me font le plus envie');
  return out.join('\n');
}

/** Annonce de revente prête à coller (Leboncoin, Vinted…). */
export function texteAnnonce(j: Jeu, prix: number | null, support: string | null | undefined): string {
  return [
    `${j.n} – ${j.p === 'PS4' ? 'PS4 (compatible PS5)' : j.p.includes('PS5') ? 'PS5' : j.p}`,
    `${support === 'numerique' ? 'Version numérique' : 'Jeu en boîte, très bon état'}.`,
    prix != null ? `Prix : ${euros(prix)}.` : '',
    'Remise en main propre ou envoi.',
  ].filter(Boolean).join('\n');
}

/** Contrôle de tes données : ce qui manque ou cloche. */
export function santeDonnees(ctx: Contexte, aImage: (j: Jeu) => boolean) {
  const miens = ctx.donnees.jeux.filter((j) => !estDecouverte(j));
  const veux = ctx.donnees.jeux.filter((j) => statutDe(ctx, j) === 'veux');
  const noms = new Map<string, string[]>();
  for (const j of ctx.donnees.jeux) {
    const k = gid(j.n).replace(/-(ps4|ps5|remastered|edition|deluxe)$/g, '');
    noms.set(k, [...(noms.get(k) ?? []), j.n]);
  }
  return {
    sansImage: miens.filter((j) => !aImage(j)),
    veuxSansPrix: veux.filter((j) => prixNombre(ctx, j) == null),
    doublons: [...noms.values()].filter((l) => l.length > 1),
    corriges: ctx.donnees.jeux.filter((j) => j.corr),
    sansAvis: miens.filter((j) => j.t === -1),
  };
}

/** Actus : celles qui citent tes jeux d'abord. */
export function actusPourMoi<T extends { jeux: string[]; date: string | null }>(ctx: Contexte, items: T[]): (T & { score: number })[] {
  const poids = (n: string) => {
    const j = ctx.donnees.jeux.find((x) => x.n === n);
    if (!j) return 0;
    const s = statutDe(ctx, j);
    return s === 'veux' ? 3 : estPossede(s) ? 2 : estDecouverte(j) ? 0 : 1;
  };
  return items.map((x) => ({ ...x, score: Math.max(0, ...x.jeux.map(poids)) }));
}

/** Jeu de l'index de recherche (hors de ta liste) au format de l'appli. Données RAWG uniquement. */
export function depuisIndex(e: EntreeIndex, prefixeImage: string): Jeu {
  return {
    n: e.n, y: e.y || 0, p: e.p, g: e.g, m: e.m, t: e.t, d: '', src: 'rawg',
    rawg: { slug: e.s ?? '', image: e.i ? prefixeImage + e.i : null, captures: [], metacritic: e.c ?? null, released: null, note: e.r ?? null, genres: e.e ?? [], duree: e.h ?? null },
  };
}

/** Genres détaillés (rangées de Collection), en français. Un jeu peut en avoir plusieurs. */
export const GENRES_DETAIL: { id: string; label: string; rawg?: string[] }[] = [
  { id: 'action', label: 'Action', rawg: ['Action'] },
  { id: 'aventure', label: 'Aventure', rawg: ['Adventure'] },
  { id: 'rpg', label: 'RPG et quêtes', rawg: ['RPG'] },
  { id: 'tir', label: 'Tir', rawg: ['Shooter'] },
  { id: 'coop', label: 'À plusieurs (coop)' },
  { id: 'course', label: 'Course', rawg: ['Racing'] },
  { id: 'sport', label: 'Sport', rawg: ['Sports'] },
  { id: 'plateforme', label: 'Plateforme', rawg: ['Platformer'] },
  { id: 'simulation', label: 'Simulation', rawg: ['Simulation'] },
  { id: 'strategie', label: 'Stratégie', rawg: ['Strategy'] },
  { id: 'mmo', label: 'Multijoueur en ligne', rawg: ['Massively Multiplayer'] },
  { id: 'inde', label: 'Indé', rawg: ['Indie'] },
  { id: 'detente', label: 'Détente', rawg: ['Casual', 'Family'] },
  { id: 'arcade', label: 'Arcade', rawg: ['Arcade'] },
  { id: 'reflexion', label: 'Réflexion', rawg: ['Puzzle', 'Board Games', 'Card'] },
  { id: 'combat', label: 'Combat', rawg: ['Fighting'] },
];
/** Sans genre RAWG : on déduit de ta catégorie */
const GENRE_DETAIL_DE_CATEGORIE: Record<string, string[]> = {
  tir: ['action', 'tir'], rpg: ['rpg'], course: ['course'], aventure: ['action', 'aventure'], inde: ['inde'],
  sf: ['action'], postapo: ['action'], horreur: ['action'], coop: [],
};

export function genresDetail(j: Jeu, genresRawg: string[] = []): string[] {
  const l = GENRES_DETAIL.filter((g) => g.rawg?.some((x) => genresRawg.includes(x))).map((g) => g.id);
  const r = l.length ? l : [...(GENRE_DETAIL_DE_CATEGORIE[j.g] ?? ['aventure'])];
  if ((j.m.includes('c') || j.m.includes('l')) && !r.includes('coop')) r.push('coop');
  return r;
}

/** Recherche par nom (tous les mots, sans accents). */
export function nomCorrespond(nom: string, q: string): boolean {
  const n = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const nn = n(nom).replace(/[^a-z0-9]+/g, ' ');
  const mots = n(q).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean);
  return mots.length > 0 && mots.every((m) => nn.includes(m));
}

/** Jeux de départ des rangées « Parce que tu aimes… » : tes meilleurs jeux à toi et tes Je veux. Change chaque jour. */
export function jeuxAimes(ctx: Contexte, n = 3, jour = Math.floor(ctx.maintenant.getTime() / 86400000)): Jeu[] {
  const l = ctx.donnees.jeux
    .filter((j) => { const st = statutDe(ctx, j); return (st === 'veux' || ((st === 'fini' || st === 'encours' || st === 'aie' || st === 'rejouer') && j.t >= 2)); })
    .sort((a, b) => b.t - a.t || compareNom(a.n, b.n));
  if (l.length <= n) return l;
  const depart = (jour * 7) % l.length;
  return Array.from({ length: n }, (_, i) => l[(depart + i * Math.max(1, Math.floor(l.length / n))) % l.length]);
}
