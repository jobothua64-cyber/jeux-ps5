import type { Donnees, Jeu, LignePanier, MesChoix, Statut } from './types';

/* ---------- Identifiant ---------- */

/** Identifiant stable d'un jeu. Ne jamais renommer un jeu : son choix serait perdu. */
export function gid(n: string): string {
  return n
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* ---------- Libellés ---------- */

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

export function libellePlateforme(p: Jeu['p']): string {
  return p === 'PS4' ? 'PS4 sur PS5' : p;
}

export function libelleModes(m: string): string {
  return m
    .split('')
    .map((c) => MODES[c])
    .filter(Boolean)
    .join(' · ');
}

export const a = (k: string | undefined, c: string) => (k ?? '').includes(c);

/* ---------- Statuts ---------- */

export interface Contexte {
  donnees: Donnees;
  choix: MesChoix;
  maintenant: Date;
}

export function possede(d: Donnees, j: Jeu): boolean {
  return d.dejaAMoi.includes(j.n);
}

export function statutDe(ctx: Contexte, j: Jeu): Statut {
  const c = ctx.choix[gid(j.n)]?.statut ?? '';
  if (possede(ctx.donnees, j)) return c === 'fini' ? 'fini' : 'aie';
  return (c || '') as Statut;
}

export function estTrie(ctx: Contexte, j: Jeu) {
  return statutDe(ctx, j) !== '';
}

/* ---------- Pioche ---------- */

export const PIOCHE_MAX = 200;

export function eligiblePioche(ctx: Contexte, j: Jeu): boolean {
  if (statutDe(ctx, j) !== '' || possede(ctx.donnees, j)) return false;
  const zf = a(j.k, 'z') || a(j.k, 'f');
  return j.s === 'p' || j.t >= 2 || (j.t >= 1 && !zf) || (j.t === -1 && j.y >= 2026);
}

function groupePioche(j: Jeu) {
  if (j.s === 'p') return 0;
  return a(j.k, 'z') || a(j.k, 'f') ? 2 : 1;
}

export function compareNom(x: string, y: string) {
  return x.localeCompare(y, 'fr', { sensitivity: 'base' });
}

export function pioche(ctx: Contexte): Jeu[] {
  return ctx.donnees.jeux
    .filter((j) => eligiblePioche(ctx, j))
    .sort(
      (x, y) =>
        groupePioche(x) - groupePioche(y) || y.t - x.t || y.y - x.y || compareNom(x.n, y.n),
    )
    .slice(0, PIOCHE_MAX);
}

/* ---------- Onglets de « Ma liste » ---------- */

export const ONGLETS = [
  { id: 'veux', label: 'Je veux' },
  { id: 'trier', label: 'À trier' },
  { id: 'panier', label: 'Mon panier' },
  { id: 'aie', label: "Je l'ai" },
  { id: 'fini', label: 'Fini' },
  { id: 'non', label: 'Écartés' },
] as const;
export type Onglet = (typeof ONGLETS)[number]['id'];

export function dansOnglet(ctx: Contexte, j: Jeu, o: Onglet, piocheIds?: Set<string>): boolean {
  const st = statutDe(ctx, j);
  switch (o) {
    case 'veux':
      return st === 'veux';
    case 'trier':
      return st === '' && (piocheIds ? piocheIds.has(gid(j.n)) : pioche(ctx).includes(j));
    case 'panier':
      return j.s === 'p' && st !== 'non' && st !== 'aie' && st !== 'fini';
    case 'aie':
      return st === 'aie' || st === 'fini';
    case 'fini':
      return st === 'fini';
    case 'non':
      return st === 'non';
  }
}

export function compteurs(ctx: Contexte): Record<Onglet, number> {
  const ids = new Set(pioche(ctx).map((j) => gid(j.n)));
  const r = { veux: 0, trier: 0, panier: 0, aie: 0, fini: 0, non: 0 } as Record<Onglet, number>;
  for (const j of ctx.donnees.jeux)
    for (const o of ONGLETS) if (dansOnglet(ctx, j, o.id, ids)) r[o.id]++;
  return r;
}

/* ---------- Prix ---------- */

export interface OffrePrix {
  prix: number;
  source: 'tape' | 'amazon' | 'soldes' | 'alerte';
  libelle: string;
  detail?: string;
}

export function soldesActives(d: Donnees, maintenant: Date) {
  return maintenant.getTime() < new Date(d.soldesPSStore.finLe).getTime();
}

export function lignePanier(d: Donnees, nom: string): LignePanier | undefined {
  return d.panierAmazon.find((l) => l.n === nom);
}

/** Toutes les offres connues d'un jeu, hors prix tapé. */
export function offres(ctx: Contexte, j: Jeu): OffrePrix[] {
  const d = ctx.donnees;
  const r: OffrePrix[] = [];
  const lp = lignePanier(d, j.n);
  if (lp && lp.p != null) r.push({ prix: lp.p, source: 'amazon', libelle: 'Panier Amazon' });
  if (soldesActives(d, ctx.maintenant)) {
    const s = d.soldesPSStore.prix[j.n];
    if (s) r.push({ prix: s[0], source: 'soldes', libelle: 'Soldes PS Store', detail: s[1] });
  }
  const al = d.alertesDealabs[j.n];
  if (al)
    r.push({
      prix: al[0],
      source: 'alerte',
      libelle: 'Vu sur ton alerte, à revérifier',
      detail: String(al[1]),
    });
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

/* ---------- Panier ---------- */

export const VERDICTS: Record<LignePanier['v'], string> = {
  r: 'Retirer',
  v: 'À vérifier',
  o: 'Facultatif',
  g: 'Garder',
};

export interface VerdictPanier {
  ligne: LignePanier;
  jeu: Jeu | undefined;
  verdict: LignePanier['v'];
  explication: string;
  change: boolean;
}

const RAISON: Record<string, string> = {
  non: 'Tu l’as écarté',
  aie: 'Tu l’as déjà',
  fini: 'Tu l’as déjà fini',
};

export function verdictsPanier(ctx: Contexte): VerdictPanier[] {
  const d = ctx.donnees;
  const r = d.panierAmazon.map((ligne) => {
    const jeu = d.jeux.find((j) => j.n === ligne.n);
    const st = jeu ? statutDe(ctx, jeu) : '';
    if (st === 'non' || st === 'aie' || st === 'fini') {
      return {
        ligne,
        jeu,
        verdict: 'r' as const,
        explication: `${RAISON[st]} : à retirer du panier.`,
        change: ligne.v !== 'r',
      };
    }
    return { ligne, jeu, verdict: ligne.v, explication: ligne.w, change: false };
  });
  return r.sort((x, y) => {
    const px = x.ligne.p, py = y.ligne.p;
    if (px == null && py == null) return compareNom(x.ligne.n, y.ligne.n);
    if (px == null) return 1;
    if (py == null) return -1;
    return px - py || compareNom(x.ligne.n, y.ligne.n);
  });
}

/* ---------- Budget (sac à dos) ---------- */

export const VALEUR_NIVEAU: Record<number, number> = { 3: 10, 2: 6, 1: 3, 0: 1, [-1]: 3, [-2]: 0 };
export const BUDGET_MAX = 2000;

export type SourceBudget = 'veuxPanier' | 'veux' | 'panier' | 'tous';
export const SOURCES_BUDGET: { id: SourceBudget; label: string }[] = [
  { id: 'veuxPanier', label: 'Mes Je veux et mon panier' },
  { id: 'veux', label: 'Seulement mes Je veux' },
  { id: 'panier', label: 'Seulement mon panier' },
  { id: 'tous', label: 'Tous les jeux qui ont un prix' },
];

export function valeurJeu(ctx: Contexte, j: Jeu): number {
  let v = VALEUR_NIVEAU[j.t] ?? 0;
  if (statutDe(ctx, j) === 'veux') v += 4;
  if (j.s === 'p') v += 1;
  return v;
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
      if (st === 'aie' || st === 'fini' || st === 'non') return false;
      if (prixNombre(ctx, j) == null) return false;
      const veux = st === 'veux';
      const panier = j.s === 'p';
      if (source === 'veuxPanier') return veux || panier;
      if (source === 'veux') return veux;
      if (source === 'panier') return panier;
      return true;
    })
    .map((jeu) => ({ jeu, prix: prixNombre(ctx, jeu) as number, valeur: valeurJeu(ctx, jeu) }));
}

/**
 * Sac à dos exact au centime : programmation dynamique sur la valeur
 * (coût minimal en centimes pour atteindre chaque valeur), budget plafonné à 2000 €.
 */
export function budget(ctx: Contexte, euro: number, source: SourceBudget): ResultatBudget {
  const b = Math.max(0, Math.min(BUDGET_MAX, Number.isFinite(euro) ? euro : 0));
  const cap = Math.round(b * 100);
  const items = candidatsBudget(ctx, source).filter((i) => i.valeur > 0);
  const cents = items.map((i) => Math.round(i.prix * 100));
  const V = items.reduce((s, i) => s + i.valeur, 0);
  const INF = Number.MAX_SAFE_INTEGER;
  const n = items.length;
  // cout[k][v] : coût minimal avec les k premiers jeux pour la valeur v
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
  return {
    jeux: pris,
    total: totalC / 100,
    reste: (cap - totalC) / 100,
    valeur: best,
    budget: b,
    candidats: items.length,
  };
}

/* ---------- Profil ---------- */

export interface StatGenre {
  code: string;
  label: string;
  veux: number;
  non: number;
  taux: number | null;
}

export interface Profil {
  veux: number;
  non: number;
  aie: number;
  fini: number;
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
  const ouiPlus =
    taux == null ? [] : assez.filter((g) => g.taux! >= taux * 1.25 && g.taux! > taux);
  const presqueNon = taux == null ? [] : assez.filter((g) => g.taux! <= taux * 0.6);
  const zf = (j: Jeu) => a(j.k, 'z') || a(j.k, 'f');
  const prixVeux = veux.map((j) => prixNombre(ctx, j)).filter((p): p is number => p != null);
  const totalPrix = Math.round(prixVeux.reduce((s, p) => s + p, 0) * 100) / 100;
  return {
    veux: veux.length,
    non: non.length,
    aie: jeux.filter((j) => st.get(j) === 'aie').length,
    fini: jeux.filter((j) => st.get(j) === 'fini').length,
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

/* ---------- XP, niveaux ---------- */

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
export function niveau(x: number) {
  return Math.floor(x / XP_PAR_NIVEAU) + 1;
}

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

/* ---------- Trophées ---------- */

export type NiveauTrophee = 'Bronze' | 'Argent' | 'Or' | 'Platine';
export interface Trophee {
  id: string;
  niveau: NiveauTrophee;
  nom: string;
  condition: string;
  actuel: number;
  cible: number;
  debloque: boolean;
}

export function trophees(ctx: Contexte): Trophee[] {
  const jeux = ctx.donnees.jeux;
  const st = jeux.map((j) => statutDe(ctx, j));
  const nb = (s: Statut) => st.filter((x) => x === s).length;
  const tries = st.filter(Boolean).length;
  const prixTapes = jeux.filter((j) => ctx.choix[gid(j.n)]?.prix != null).length;
  const genresVeux = new Set(jeux.filter((_, i) => st[i] === 'veux').map((j) => j.g)).size;
  const panier = jeux.filter((j) => j.s === 'p');
  const panierTrie = panier.filter((j) => statutDe(ctx, j) !== '').length;
  const aTrier = compteurs(ctx).trier;
  const triParfait = aTrier === 0 ? 1 : 0;
  const base: Omit<Trophee, 'debloque'>[] = [
    { id: 'premier', niveau: 'Bronze', nom: 'Premier tri', condition: '1 jeu trié', actuel: tries, cible: 1 },
    { id: 'commence', niveau: 'Bronze', nom: 'Ça commence', condition: '25 jeux triés', actuel: tries, cible: 25 },
    { id: 'exigeant', niveau: 'Bronze', nom: 'Exigeant', condition: '25 écartés', actuel: nb('non'), cible: 25 },
    { id: 'collection', niveau: 'Bronze', nom: 'Ma collection', condition: '10 jeux à toi', actuel: nb('aie') + nb('fini'), cible: 10 },
    { id: 'marche', niveau: 'Bronze', nom: 'Œil du marché', condition: '5 prix tapés', actuel: prixTapes, cible: 5 },
    { id: 'centurion', niveau: 'Argent', nom: 'Centurion', condition: '100 jeux triés', actuel: tries, cible: 100 },
    { id: 'grosse', niveau: 'Argent', nom: 'Grosse liste', condition: '50 Je veux', actuel: nb('veux'), cible: 50 },
    { id: 'pitie', niveau: 'Argent', nom: 'Sans pitié', condition: '100 écartés', actuel: nb('non'), cible: 100 },
    { id: 'touche', niveau: 'Argent', nom: 'Touche-à-tout', condition: 'Des Je veux dans 6 genres', actuel: genresVeux, cible: 6 },
    { id: 'panier', niveau: 'Or', nom: 'Panier propre', condition: 'Tout le panier trié', actuel: panierTrie, cible: panier.length },
    { id: 'mission', niveau: 'Or', nom: 'Mission accomplie', condition: '5 jeux finis', actuel: nb('fini'), cible: 5 },
    { id: 'parfait', niveau: 'Or', nom: 'Tri parfait', condition: '« À trier » vide', actuel: triParfait, cible: 1 },
  ];
  const liste: Trophee[] = base.map((t) => ({
    ...t,
    actuel: Math.min(t.actuel, t.cible),
    debloque: t.actuel >= t.cible,
  }));
  const faits = liste.filter((t) => t.debloque).length;
  liste.push({
    id: 'platine',
    niveau: 'Platine',
    nom: 'Platine',
    condition: 'Tous les autres trophées',
    actuel: faits,
    cible: liste.length,
    debloque: faits === liste.length,
  });
  return liste;
}

/* ---------- Prochain achat ---------- */

export const COEF_ACHAT: Record<number, number> = { 3: 1, 2: 0.82, 1: 0.6, 0: 0.35, [-1]: 0.45, [-2]: 0 };

export function prochainAchat(ctx: Contexte, nb = 3) {
  return ctx.donnees.jeux
    .filter((j) => statutDe(ctx, j) === 'veux' && prixNombre(ctx, j) != null)
    .map((j) => {
      const p = prixNombre(ctx, j) as number;
      return { jeu: j, prix: p, score: (COEF_ACHAT[j.t] ?? 0) / Math.sqrt(Math.max(p, 5)) };
    })
    .sort((x, y) => y.score - x.score || x.prix - y.prix || compareNom(x.jeu.n, y.jeu.n))
    .slice(0, nb);
}

export function veuxEnSoldes(ctx: Contexte): Jeu[] {
  if (!soldesActives(ctx.donnees, ctx.maintenant)) return [];
  return ctx.donnees.jeux.filter(
    (j) => statutDe(ctx, j) === 'veux' && ctx.donnees.soldesPSStore.prix[j.n],
  );
}

export function compteARebours(finLe: string, maintenant: Date) {
  const ms = Math.max(0, new Date(finLe).getTime() - maintenant.getTime());
  const s = Math.floor(ms / 1000);
  return { fini: ms === 0, j: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function dateParis(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

/* ---------- Textes à copier ---------- */

export function texteJeVeux(ctx: Contexte): string {
  const lignes = ctx.donnees.jeux
    .filter((j) => statutDe(ctx, j) === 'veux')
    .map((j) => ({ j, p: prixDe(ctx, j).principal }))
    .sort((x, y) => {
      if (!x.p && !y.p) return compareNom(x.j.n, y.j.n);
      if (!x.p) return 1;
      if (!y.p) return -1;
      return x.p.prix - y.p.prix || compareNom(x.j.n, y.j.n);
    });
  const total = lignes.reduce((s, l) => s + (l.p?.prix ?? 0), 0);
  const sansPrix = lignes.filter((l) => !l.p).length;
  const out = [`Mes Je veux (${lignes.length} jeux, du moins cher au plus cher)`, ''];
  for (const { j, p } of lignes) {
    out.push(
      p
        ? `- ${j.n} : ${euros(p.prix)} (${p.libelle}${p.detail ? ', ' + p.detail : ''})`
        : `- ${j.n} : prix inconnu`,
    );
  }
  out.push('', `Total des prix connus : ${euros(Math.round(total * 100) / 100)}`);
  if (sansPrix) out.push(`${sansPrix} jeu(x) sans prix connu.`);
  return out.join('\n');
}

export function texteClaude(ctx: Contexte): string {
  const p = profil(ctx);
  const d = ctx.donnees;
  const nomsPar = (s: Statut[]) =>
    d.jeux.filter((j) => s.includes(statutDe(ctx, j))).map((j) => `${j.n} (${j.y}, ${d.genres[j.g] ?? j.g})`);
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
  for (const n of nomsPar(['aie', 'fini'])) out.push(`- ${n}`);
  out.push('', 'Ce que je veux');
  for (const n of nomsPar(['veux'])) out.push(`- ${n}`);
  out.push('', 'Ce que je ne veux pas');
  for (const n of nomsPar(['non'])) out.push(`- ${n}`);
  out.push('', 'Propose-moi d\'autres jeux PS4 ou PS5 dans ce style, sans reprendre ceux de ces trois listes.');
  return out.join('\n');
}
