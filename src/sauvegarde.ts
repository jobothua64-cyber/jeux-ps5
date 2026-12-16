import type { Choix, MesChoix, Statut } from './types';

export const CLE_CHOIX = 'ta-liste-ps5:choix';
export const CLE_EXPORT = 'ta-liste-ps5:dernier-export';
export const CLE_DEBUT = 'ta-liste-ps5:premier-lancement';
export const CLE_TROPHEES = 'ta-liste-ps5:trophees-vus';

const STATUTS: Statut[] = ['veux', 'aie', 'fini', 'non'];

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
  for (const [id, c] of Object.entries(brut as Record<string, unknown>)) {
    if (!c || typeof c !== 'object') continue;
    const { statut, prix } = c as Choix;
    const st = STATUTS.includes(statut as Statut) ? (statut as Statut) : '';
    const p = typeof prix === 'number' && Number.isFinite(prix) && prix >= 0 ? prix : null;
    if (st || p != null) r[id] = { statut: st || null, prix: p };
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
}

export function creerSauvegarde(choix: MesChoix, maintenant = new Date()): FichierSauvegarde {
  return { appli: 'ta-liste-ps5', version: 1, date: maintenant.toISOString(), choix };
}

export function nomFichierSauvegarde(maintenant = new Date()) {
  const d = maintenant.toISOString().slice(0, 10);
  return `ta-liste-ps5-sauvegarde-${d}.json`;
}

/** Lit une sauvegarde collée ou chargée : notre format, ou un objet « mesChoix » brut. */
export function lireSauvegarde(texte: string): { choix: MesChoix; date: string | null } | null {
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
  return { choix, date: typeof o.date === 'string' ? o.date : null };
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
