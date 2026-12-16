import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import brut from '../data/jeux-ps5-donnees.json';
import type { Donnees, DonneesRawg, InfoRawg, Jeu, MesChoix, Statut } from './types';
import { gid, profil, trophees, xp, type Contexte, type Profil, type Trophee } from './logique';
import { chargerChoix, enregistrerChoix, noterTrophees, trophesVus } from './sauvegarde';

export const donnees = brut as unknown as Donnees;

export interface ActionToast { label: string; faire: () => void }
interface Toast { id: number; titre: string; texte: string; action?: ActionToast }

interface Etat {
  ctx: Contexte;
  choix: MesChoix;
  definirStatut: (j: Jeu, s: Statut) => void;
  definirPrix: (j: Jeu, p: number | null) => void;
  remplacerChoix: (c: MesChoix) => void;
  profil: Profil;
  trophees: Trophee[];
  xp: number;
  rawg: DonneesRawg | null;
  infoRawg: (j: Jeu) => InfoRawg | undefined;
  toasts: Toast[];
  notifier: (titre: string, texte: string, action?: ActionToast) => void;
  fermerToast: (id: number) => void;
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

export function FournisseurEtat({ children }: { children: ReactNode }) {
  const premier = useRef<boolean>(false);
  const [choix, setChoix] = useState<MesChoix>(() => {
    const r = chargerChoix(localStorage, donnees.mesChoix);
    premier.current = r.premierLancement;
    return r.choix;
  });
  const maintenant = useMaintenant();
  const [rawg, setRawg] = useState<DonneesRawg | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idToast = useRef(0);

  useEffect(() => {
    let fini = false;
    fetch(`${import.meta.env.BASE_URL}rawg.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (!fini && j) setRawg(j as DonneesRawg); })
      .catch(() => {});
    return () => { fini = true; };
  }, []);

  const maj = useCallback((f: (c: MesChoix) => MesChoix) => {
    setChoix((avant) => {
      const apres = f(avant);
      enregistrerChoix(localStorage, apres);
      return apres;
    });
  }, []);

  const definirStatut = useCallback((j: Jeu, s: Statut) => maj((c) => {
    const id = gid(j.n);
    const prix = c[id]?.prix ?? null;
    const n = { ...c };
    if (!s && prix == null) delete n[id];
    else n[id] = { statut: s || null, prix };
    return n;
  }), [maj]);

  const definirPrix = useCallback((j: Jeu, p: number | null) => maj((c) => {
    const id = gid(j.n);
    const statut = c[id]?.statut ?? null;
    const n = { ...c };
    if (!statut && p == null) delete n[id];
    else n[id] = { statut, prix: p };
    return n;
  }), [maj]);

  const remplacerChoix = useCallback((c: MesChoix) => maj(() => c), [maj]);

  const notifier = useCallback((titre: string, texte: string, action?: ActionToast) => {
    const id = ++idToast.current;
    // une seule notification d'annulation à la fois
    setToasts((t) => [...t.filter((x) => !(action && x.action)), { id, titre, texte, action }].slice(-3));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 5000 : 4500);
  }, []);
  const fermerToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const ctx = useMemo<Contexte>(() => ({ donnees, choix, maintenant }), [choix, maintenant]);
  const p = useMemo(() => profil(ctx), [ctx]);
  const tr = useMemo(() => trophees(ctx), [ctx]);
  const x = useMemo(() => xp(ctx), [ctx]);

  // Notifications de trophées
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

  const infoRawg = useCallback((j: Jeu) => rawg?.jeux[gid(j.n)], [rawg]);

  const v: Etat = { ctx, choix, definirStatut, definirPrix, remplacerChoix, profil: p, trophees: tr, xp: x, rawg, infoRawg, toasts, notifier, fermerToast };
  return <C.Provider value={v}>{children}</C.Provider>;
}
