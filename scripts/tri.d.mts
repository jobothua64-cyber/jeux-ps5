export const VERSION_TRI: number;
export const GARDES: string[];
export const HORREUR_MIN: number;
export const HORREUR_JOUEURS_MIN: number;
export const ANNEE_MIN: number;
export const AVIS_MIN: number;
export const TAGS_UTILES: string[];
export interface InfoTri { metacritic?: number | null; note?: number | null; votes?: number | null; genres?: string[]; tags?: string[]; mobile?: boolean; parents?: number }
export function raisonTri(jeu: { n: string; y?: number; g?: string; k?: string }, info?: InfoTri | null, opts?: { decouverte?: boolean }): string | null;
export function noteTri(info?: InfoTri | null): number;
export function estMeilleur(info?: InfoTri | null): boolean;
export function cleEdition(nom: string): string;
export function groupeDe(jeu: { n: string; y?: number }, info?: InfoTri | null): { cle: string; libelle: string } | null;
export function garderMeilleurs(liste: { jeu: { n: string; y?: number }; info?: InfoTri | null; protege?: boolean; choisi?: boolean; mien?: boolean; refuse?: boolean }[]): Map<string, string>;
export function raisonMolle(raison: string | null | undefined): boolean;
export function cleSerie(nom: string): string;
export function studioDe(info?: (InfoTri & { devs?: string[] }) | null): string;
export function selonGouts(jeu: { n: string }, info: (InfoTri & { devs?: string[] }) | null | undefined, refs: { jeu: { n: string }; info?: (InfoTri & { devs?: string[] }) | null; aime: boolean }[]): string | null;
