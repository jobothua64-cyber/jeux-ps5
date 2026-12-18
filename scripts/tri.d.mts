export const VERSION_TRI: number;
export const GARDES: string[];
export const HORREUR_MIN: number;
export const HORREUR_JOUEURS_MIN: number;
export const ANNEE_MIN: number;
export const AVIS_MIN: number;
export const TAGS_UTILES: string[];
export interface InfoTri { metacritic?: number | null; note?: number | null; votes?: number | null; genres?: string[]; tags?: string[]; mobile?: boolean; parents?: number }
export function raisonTri(jeu: { n: string; y?: number; g?: string }, info?: InfoTri | null, opts?: { decouverte?: boolean }): string | null;
