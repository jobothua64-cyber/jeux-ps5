import type { Choix, Jeu, MesChoix, Statut } from './types';

export const CLE_CHOIX = 'ta-liste-ps5:choix';
export const CLE_EXPORT = 'ta-liste-ps5:dernier-export';
export const CLE_DEBUT = 'ta-liste-ps5:premier-lancement';
export const CLE_TROPHEES = 'ta-liste-ps5:trophees-vus';

const STATUTS: Statut[] = ['veux', 'non', 'plustard', 'aie', 'encours', 'fini', 'abandon', 'rejouer', 'vendre', 'prete'];
export const CLE_JOURNAL = 'ta-liste-ps5:journal';

export interface Stockage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

function lireJSON<T>(s: Stockage, k: string): T | null {
  try {
    const v = s.getItem(k);
    return v == null ? null : (JSON.parse(v) as T);
  } catch {
    return null;
  }
}

/** Nettoie un objet de choix : garde seulement les statuts et prix valides. */
export function nettoyer(brut: unknown): MesChoix {
  const r: MesChoix = {};
  if (!brut || typeof brut !== 'object') return r;
  const nombre = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null);
  const date = (x: unknown) => (typeof x === 'string' && !Number.isNaN(Date.parse(x)) ? x : null);
  for (const [id, c] of Object.entries(brut as Record<string, unknown>)) {
    if (!c || typeof c !== 'object') continue;
    const o = c as Choix;
    const st = STATUTS.includes(o.statut as Statut) ? (o.statut as Statut) : '';
    const v: Choix = { statut: st || null, prix: nombre(o.prix) };
    if ([1, 2, 3].includes(o.prio as number)) v.prio = o.prio;
    if (nombre(o.cible) != null) v.cible = nombre(o.cible);
    if (typeof o.perso === 'number' && o.perso >= 1 && o.perso <= 10) v.perso = Math.round(o.perso);
    if (typeof o.note === 'string' && o.note.trim()) v.note = o.note.slice(0, 500);
    if (o.support === 'physique' || o.support === 'numerique') v.support = o.support;
    if (Array.isArray(o.tags)) { const t = o.tags.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, 40)).slice(0, 10); if (t.length) v.tags = t; }
    for (const k of ['debut', 'fin', 'maj'] as const) if (date(o[k])) v[k] = date(o[k]);
    if (Array.isArray(o.prixVus)) {
      const h = o.prixVus.filter((x) => Array.isArray(x) && date(x[0]) && nombre(x[1]) != null).slice(-20) as [string, number][];
      if (h.length) v.prixVus = h;
    }
    if (o.corr && typeof o.corr === 'object') {
      const k: NonNullable<Choix['corr']> = {};
      if (typeof o.corr.g === 'string' && /^[a-z]{2,20}$/.test(o.corr.g)) k.g = o.corr.g;
      if (typeof o.corr.t === 'number' && Number.isInteger(o.corr.t) && o.corr.t >= -2 && o.corr.t <= 3) k.t = o.corr.t;
      if (k.g || k.t != null) v.corr = k;
    }
    if (Array.isArray(o.achat) && date(o.achat[0])) v.achat = [o.achat[0], nombre(o.achat[1])];
    if (nombre(o.heures) != null) v.heures = Math.min(9999, nombre(o.heures)!);
    if (nombre(o.avance) != null) v.avance = Math.min(100, Math.round(nombre(o.avance)!));
    if (nombre(o.revente) != null) v.revente = nombre(o.revente)!;
    if (typeof o.pretA === 'string' && o.pretA.trim()) v.pretA = o.pretA.trim().slice(0, 40);
    if (date(o.pretLe)) v.pretLe = date(o.pretLe)!;
    // Carnet (v4)
    const texte = (x: unknown, n: number) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : null);
    if (texte(o.reprise, 300)) v.reprise = texte(o.reprise, 300)!;
    if (texte(o.pourquoi, 300)) v.pourquoi = texte(o.pourquoi, 300)!;
    if (Array.isArray(o.sessions)) {
      const l = o.sessions
        .filter((x) => Array.isArray(x) && date(x[0]) && nombre(x[1]) != null)
        .map((x) => [x[0], Math.min(1440, nombre(x[1])!), [1, 2, 3].includes(x[2] as number) ? x[2] : null, nombre(x[3]) != null ? Math.min(100, nombre(x[3])!) : null] as [string, number, number | null, number | null])
        .slice(-200);
      if (l.length) v.sessions = l;
    }
    if (o.installe === 'ps4' || o.installe === 'ps5') v.installe = o.installe;
    if (['achat', 'cadeau', 'psplus', 'gratuit', 'occasion'].includes(o.origine as string)) v.origine = o.origine;
    if (Array.isArray(o.souvenirs)) { const l = o.souvenirs.map((x) => texte(x, 200)).filter(Boolean).slice(0, 30) as string[]; if (l.length) v.souvenirs = l; }
    if (Array.isArray(o.humeurs)) { const l = o.humeurs.filter((x) => typeof x === 'string' && /^[a-z]{2,12}$/.test(x)).slice(0, 6); if (l.length) v.humeurs = l; }
    if (nombre(o.frais) != null) v.frais = nombre(o.frais)!;
    if (Array.isArray(o.vendu) && date(o.vendu[0]) && nombre(o.vendu[1]) != null) v.vendu = [o.vendu[0], nombre(o.vendu[1])!];
    if (date(o.pause)) v.pause = date(o.pause)!;
    const utile = st || v.prix != null || Object.keys(v).length > 2;
    if (utile) r[id] = v;
  }
  return r;
}

/**
 * Charge les choix du téléphone. Au tout premier lancement, et seulement là,
 * on importe les choix du fichier de données.
 */
export function chargerChoix(s: Stockage, depuisFichier: MesChoix, maintenant = new Date()) {
  const local = lireJSON<{ choix: MesChoix }>(s, CLE_CHOIX);
  if (local && local.choix) return { choix: nettoyer(local.choix), premierLancement: false };
  const choix = nettoyer(depuisFichier);
  s.setItem(CLE_CHOIX, JSON.stringify({ version: 1, choix }));
  if (!s.getItem(CLE_DEBUT)) s.setItem(CLE_DEBUT, maintenant.toISOString());
  return { choix, premierLancement: true };
}

export function enregistrerChoix(s: Stockage, choix: MesChoix) {
  s.setItem(CLE_CHOIX, JSON.stringify({ version: 1, choix }));
}

export interface FichierSauvegarde {
  appli: 'ta-liste-ps5';
  version: 1;
  date: string;
  choix: MesChoix;
  /** Empreinte des choix : vérifie qu'une sauvegarde n'a pas été abîmée */
  empreinte?: string;
  /** Jeux que tu as ajoutés toi-même */
  ajouts?: Jeu[];
}

export function creerSauvegarde(choix: MesChoix, maintenant = new Date(), ajouts: Jeu[] = lireAjouts(globalThis.localStorage)): FichierSauvegarde {
  return { appli: 'ta-liste-ps5', version: 1, date: maintenant.toISOString(), empreinte: empreinte(JSON.stringify(choix)), choix, ...(ajouts.length ? { ajouts } : {}) };
}

/* ---------- Jeux ajoutés à la main ---------- */

export const CLE_AJOUTS = 'ta-liste-ps5:mes-ajouts';
const PLATEFORMES = ['PS5', 'PS4', 'PS4/PS5'];

/** Vérifie un jeu ajouté à la main (ou lu dans une sauvegarde). */
export function nettoyerAjout(x: unknown): Jeu | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const n = typeof o.n === 'string' ? o.n.trim().slice(0, 80) : '';
  if (n.length < 2) return null;
  const y = typeof o.y === 'number' && o.y >= 1990 && o.y <= 2040 ? Math.round(o.y) : 0;
  const p = PLATEFORMES.includes(o.p as string) ? (o.p as Jeu['p']) : 'PS5';
  const g = typeof o.g === 'string' && /^[a-z]{2,20}$/.test(o.g) ? o.g : 'aventure';
  const m = typeof o.m === 'string' && /^[slceo]{1,5}$/.test(o.m) ? o.m : 's';
  const t = typeof o.t === 'number' && Number.isInteger(o.t) && o.t >= -2 && o.t <= 3 ? o.t : -1;
  const d = typeof o.d === 'string' ? o.d.slice(0, 200) : '';
  const j: Jeu = { n, y, p, g, m, t, d, src: 'perso' };
  // Jeu ajouté depuis la recherche : on garde sa fiche RAWG (image sur media.rawg.io seulement)
  const r = o.rawg as Record<string, unknown> | undefined;
  if (r && typeof r === 'object' && typeof r.slug === 'string' && /^[a-z0-9-]{1,120}$/.test(r.slug)) {
    const num = (v: unknown, max: number) => (typeof v === 'number' && v >= 0 && v <= max ? v : null);
    j.rawg = {
      slug: r.slug,
      image: typeof r.image === 'string' && r.image.startsWith('https://media.rawg.io/') ? r.image.slice(0, 300) : null,
      captures: [],
      metacritic: num(r.metacritic, 100),
      released: null,
      note: num(r.note, 5),
      duree: num(r.duree, 1000),
      genres: Array.isArray(r.genres) ? r.genres.filter((x): x is string => typeof x === 'string').slice(0, 3).map((x) => x.slice(0, 40)) : [],
    };
  }
  return j;
}

export function lireAjouts(s: Stockage | undefined): Jeu[] {
  if (!s) return [];
  const l = lireJSON<unknown[]>(s, CLE_AJOUTS);
  return Array.isArray(l) ? (l.map(nettoyerAjout).filter(Boolean) as Jeu[]) : [];
}

export function enregistrerAjouts(s: Stockage, l: Jeu[]) {
  s.setItem(CLE_AJOUTS, JSON.stringify(l));
}

/* ---------- Copies automatiques (une par jour, 7 gardées) ---------- */

export const CLE_COPIES = 'ta-liste-ps5:copies';
export interface Copie { date: string; nb: number; texte: string }

export function lireCopies(s: Stockage): Copie[] {
  return lireJSON<Copie[]>(s, CLE_COPIES) ?? [];
}

export function prendreCopie(s: Stockage, choix: MesChoix, maintenant = new Date()) {
  const l = lireCopies(s);
  const jour = maintenant.toISOString().slice(0, 10);
  if (l[0]?.date.slice(0, 10) === jour || !Object.keys(choix).length) return false;
  l.unshift({ date: maintenant.toISOString(), nb: Object.keys(choix).length, texte: JSON.stringify(creerSauvegarde(choix, maintenant, lireAjouts(s))) });
  try { s.setItem(CLE_COPIES, JSON.stringify(l.slice(0, 7))); } catch { s.setItem(CLE_COPIES, JSON.stringify(l.slice(0, 2))); }
  return true;
}

/* ---------- Jours de tri (objectif du jour et série) ---------- */

export const CLE_JOURS = 'ta-liste-ps5:jours';
export const CLE_OBJECTIF = 'ta-liste-ps5:objectif';

export function lireJours(s: Stockage): Record<string, number> {
  return lireJSON<Record<string, number>>(s, CLE_JOURS) ?? {};
}

export const jourLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function noterTri(s: Stockage, maintenant = new Date()) {
  const j = lireJours(s);
  const k = jourLocal(maintenant);
  j[k] = (j[k] ?? 0) + 1;
  const cles = Object.keys(j).sort().slice(-120);
  s.setItem(CLE_JOURS, JSON.stringify(Object.fromEntries(cles.map((c) => [c, j[c]]))));
}

/** Nombre de jours d'affilée (jusqu'à aujourd'hui ou hier) où l'objectif a été atteint. */
export function serie(jours: Record<string, number>, objectif: number, maintenant = new Date()): number {
  const d = new Date(maintenant);
  if ((jours[jourLocal(d)] ?? 0) < objectif) d.setDate(d.getDate() - 1);
  let n = 0;
  while ((jours[jourLocal(d)] ?? 0) >= objectif) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function nomFichierSauvegarde(maintenant = new Date()) {
  const d = maintenant.toISOString().slice(0, 10);
  return `ta-liste-ps5-sauvegarde-${d}.json`;
}

/** Lit une sauvegarde collée ou chargée : notre format, ou un objet « mesChoix » brut. */
/** Empreinte courte d'un texte (contrôle d'intégrité, pas un chiffrement). */
export function empreinte(t: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

/** Ce qui change entre tes choix actuels et une sauvegarde. */
export function diffChoix(avant: MesChoix, apres: MesChoix) {
  const ids = new Set([...Object.keys(avant), ...Object.keys(apres)]);
  const statuts: { id: string; de: string; a: string }[] = [];
  const nouveaux: string[] = [];
  const perdus: string[] = [];
  let autres = 0;
  for (const id of ids) {
    const x = avant[id], y = apres[id];
    if (!x) { nouveaux.push(id); continue; }
    if (!y) { perdus.push(id); continue; }
    if ((x.statut ?? '') !== (y.statut ?? '')) statuts.push({ id, de: x.statut ?? '', a: y.statut ?? '' });
    else if (JSON.stringify({ ...x, maj: 0 }) !== JSON.stringify({ ...y, maj: 0 })) autres++;
  }
  return { statuts, nouveaux, perdus, autres };
}

export function lireSauvegarde(texte: string): { choix: MesChoix; date: string | null; ajouts: Jeu[]; integre?: boolean | null } | null {
  let brut: unknown;
  try {
    brut = JSON.parse(texte.trim());
  } catch {
    return null;
  }
  if (!brut || typeof brut !== 'object') return null;
  const o = brut as Record<string, unknown>;
  const source = (o.choix ?? o.mesChoix ?? o) as unknown;
  const choix = nettoyer(source);
  if (!Object.keys(choix).length) return null;
  const ajouts = Array.isArray(o.ajouts) ? (o.ajouts.map(nettoyerAjout).filter(Boolean) as Jeu[]) : [];
  const integre = typeof o.empreinte === 'string' && o.choix ? empreinte(JSON.stringify(o.choix)) === o.empreinte : null;
  return { choix, date: typeof o.date === 'string' ? o.date : null, ajouts, integre };
}

export function noterExport(s: Stockage, maintenant = new Date()) {
  s.setItem(CLE_EXPORT, maintenant.toISOString());
}

/** Vrai si la dernière exportation (ou le premier lancement) date de plus de 14 jours. */
export function rappelExport(s: Stockage, maintenant = new Date()): boolean {
  const ref = s.getItem(CLE_EXPORT) ?? s.getItem(CLE_DEBUT);
  if (!ref) return false;
  return maintenant.getTime() - new Date(ref).getTime() > 14 * 86400000;
}

export function trophesVus(s: Stockage): string[] | null {
  return lireJSON<string[]>(s, CLE_TROPHEES);
}

export function noterTrophees(s: Stockage, ids: string[]) {
  s.setItem(CLE_TROPHEES, JSON.stringify(ids));
}

/* ---------- Journal des actions (activité récente) ---------- */

export interface Evenement { d: string; n: string; de: string; a: string }

export function lireJournal(s: Stockage): Evenement[] {
  return lireJSON<Evenement[]>(s, CLE_JOURNAL) ?? [];
}

export function ajouterJournal(s: Stockage, e: Evenement) {
  const j = lireJournal(s);
  j.unshift(e);
  s.setItem(CLE_JOURNAL, JSON.stringify(j.slice(0, 200)));
}
