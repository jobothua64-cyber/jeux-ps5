import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import brut from '../data/jeux-ps5-donnees.json';
import type { Catalogue, Choix, Donnees, DonneesRawg, InfoRawg, Jeu, MesChoix, Statut } from './types';
import { appliquerCorrections, gid, profil, STATUTS, trophees, xp, type Contexte, type Profil, type Trophee } from './logique';
import { ajouterJournal, chargerChoix, enregistrerChoix, noterTrophees, trophesVus } from './sauvegarde';

/** Tes données, telles que dans le fichier (373 jeux). */
export const donneesBase = brut as unknown as Donnees;

export interface ActionToast { label: string; faire: () => void }
interface Toast { id: number; titre: string; texte: string; action?: ActionToast }

interface Etat {
  ctx: Contexte;
  choix: MesChoix;
  definirStatut: (j: Jeu, s: Statut) => void;
  definirPrix: (j: Jeu, p: number | null) => void;
  modifierChoix: (j: Jeu, p: Partial<Choix>) => void;
  remplacerChoix: (c: MesChoix) => void;
  profil: Profil;
  trophees: Trophee[];
  xp: number;
  rawg: DonneesRawg | null;
  catalogue: Catalogue | null;
  infoRawg: (j: Jeu) => InfoRawg | undefined;
  toasts: Toast[];
  notifier: (titre: string, texte: string, action?: ActionToast) => void;
  fermerToast: (id: number) => void;
  journalVersion: number;
}

const C = createContext<Etat | null>(null);

export function useEtat() {
  const e = useContext(C);
  if (!e) throw new Error('Etat manquant');
  return e;
}

function useMaintenant(periode = 30000) {
  const [m, setM] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setM(new Date()), periode);
    return () => clearInterval(t);
  }, [periode]);
  return m;
}

const nomStatut = (s: Statut | '' | null | undefined) => (s ? STATUTS[s as Exclude<Statut, ''>]?.label ?? s : 'Sans statut');

export function FournisseurEtat({ children }: { children: ReactNode }) {
  const [choix, setChoix] = useState<MesChoix>(() => chargerChoix(localStorage, donneesBase.mesChoix).choix);
  const maintenant = useMaintenant();
  const [rawg, setRawg] = useState<DonneesRawg | null>(null);
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [journalVersion, setJV] = useState(0);
  const idToast = useRef(0);

  useEffect(() => {
    let fini = false;
    const charger = <T,>(f: string, ok: (j: T) => void) =>
      fetch(`${import.meta.env.BASE_URL}${f}`).then((r) => (r.ok ? r.json() : null)).then((j) => { if (!fini && j) ok(j as T); }).catch(() => {});
    charger<DonneesRawg>('rawg.json', setRawg);
    charger<Catalogue>('catalogue.json', setCatalogue);
    return () => { fini = true; };
  }, []);

  // Tes 373 jeux + les découvertes RAWG (jamais de doublon de nom).
  const donnees = useMemo<Donnees>(() => {
    if (!catalogue?.jeux?.length) return donneesBase;
    const ids = new Set(donneesBase.jeux.map((j) => gid(j.n)));
    const ajout = catalogue.jeux.filter((j) => j?.n && !ids.has(gid(j.n)) && (ids.add(gid(j.n)), true));
    return { ...donneesBase, jeux: [...donneesBase.jeux, ...ajout] };
  }, [catalogue]);

  const maj = useCallback((f: (c: MesChoix) => MesChoix) => {
    setChoix((avant) => {
      const apres = f(avant);
      enregistrerChoix(localStorage, apres);
      return apres;
    });
  }, []);

  const nettoie = (c: Choix) => {
    const garde = c.statut || c.prix != null || c.prio || c.cible != null || c.perso || c.note || c.support || c.tags?.length || c.corr;
    return garde ? c : null;
  };

  const definirStatut = useCallback((j: Jeu, s: Statut) => {
    const id = gid(j.n);
    const now = new Date().toISOString();
    maj((c) => {
      const avant = c[id] ?? {};
      const v: Choix = { ...avant, statut: s || null, maj: now };
      if (s === 'encours' && !v.debut) v.debut = now;
      if (s === 'fini') v.fin = now;
      const n = { ...c };
      const ok = nettoie(v);
      if (ok) n[id] = ok; else delete n[id];
      return n;
    });
    ajouterJournal(localStorage, { d: now, n: j.n, de: nomStatut(choix[id]?.statut), a: nomStatut(s) });
    setJV((v) => v + 1);
  }, [maj, choix]);

  const definirPrix = useCallback((j: Jeu, p: number | null) => maj((c) => {
    const id = gid(j.n);
    const avant = c[id] ?? {};
    const v: Choix = { ...avant, prix: p, maj: new Date().toISOString() };
    if (p != null && avant.prix !== p) v.prixVus = [...(avant.prixVus ?? []), [new Date().toISOString(), p] as [string, number]].slice(-20);
    const n = { ...c };
    const ok = nettoie(v);
    if (ok) n[id] = ok; else delete n[id];
    return n;
  }), [maj]);

  const modifierChoix = useCallback((j: Jeu, p: Partial<Choix>) => maj((c) => {
    const id = gid(j.n);
    const v: Choix = { statut: null, prix: null, ...c[id], ...p };
    const n = { ...c };
    const ok = nettoie(v);
    if (ok) n[id] = ok; else delete n[id];
    return n;
  }), [maj]);

  const remplacerChoix = useCallback((c: MesChoix) => maj(() => c), [maj]);

  const notifier = useCallback((titre: string, texte: string, action?: ActionToast) => {
    const id = ++idToast.current;
    setToasts((t) => [...t.filter((x) => !(action && x.action)), { id, titre, texte, action }].slice(-3));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 5000 : 4500);
  }, []);
  const fermerToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  // Tes corrections de genre / niveau : recalculées seulement quand elles changent.
  const cleCorr = useMemo(() => JSON.stringify(Object.entries(choix).filter(([, c]) => c.corr).map(([id, c]) => [id, c.corr])), [choix]);
  const donneesCorrigees = useMemo(() => appliquerCorrections(donnees, choix), [donnees, cleCorr]); // eslint-disable-line react-hooks/exhaustive-deps
  const ctx = useMemo<Contexte>(() => ({ donnees: donneesCorrigees, choix, maintenant }), [donneesCorrigees, choix, maintenant]);
  const p = useMemo(() => profil(ctx), [ctx]);
  const tr = useMemo(() => trophees(ctx), [ctx]);
  const x = useMemo(() => xp(ctx), [ctx]);

  // Notifications de trophées (un seul message groupé au tout premier lancement)
  useEffect(() => {
    const debloques = tr.filter((t) => t.debloque).map((t) => t.id);
    const vus = trophesVus(localStorage);
    if (vus == null) {
      if (debloques.length) notifier('Trophées', `${debloques.length} trophées débloqués d’un coup`);
    } else {
      for (const t of tr) if (t.debloque && !vus.includes(t.id)) notifier(`Trophée ${t.niveau}`, `${t.nom} débloqué !`);
    }
    noterTrophees(localStorage, Array.from(new Set([...(vus ?? []), ...debloques])));
  }, [tr, notifier]);

  const infoRawg = useCallback((j: Jeu) => j.rawg ?? rawg?.jeux[gid(j.n)], [rawg]);

  const v: Etat = { ctx, choix, definirStatut, definirPrix, modifierChoix, remplacerChoix, profil: p, trophees: tr, xp: x, rawg, catalogue, infoRawg, toasts, notifier, fermerToast, journalVersion };
  return <C.Provider value={v}>{children}</C.Provider>;
}

/** Conservé pour les écrans qui lisent les libellés de base. */
export const donnees = donneesBase;
