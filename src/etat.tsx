import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import brut from '../data/jeux-ps5-donnees.json';
import type { Actus, Catalogue, Choix, Donnees, DonneesRawg, IndexJeux, InfoRawg, Jeu, MesChoix, Statut } from './types';
import { appliquerCorrections, depuisIndex, pioche, estPossede, gid, prixNombre, profil, STATUTS, trophees, xp, type Contexte, type Profil, type Trophee } from './logique';
import { raisonTri, garderMeilleurs, raisonMolle, selonGouts, classerGouts, noteTri, NOTE_MIN_DECOUVERTE, PAS_REPECHABLE, cleVariante, cleSerie, estVR } from '../scripts/tri.mjs';
import { ajouterJournal, chargerChoix, enregistrerAjouts, enregistrerChoix, lireAjouts, noterTri, noterTrophees, prendreCopie, trophesVus } from './sauvegarde';

/** Tes données, telles que dans le fichier (373 jeux). */
export const donneesBase = brut as unknown as Donnees;
const CLE_REPECHES = 'ta-liste-ps5:repeches';
const CLE_MASQUES = 'ta-liste-ps5:decouvertes-masquees';

export interface ActionToast { label: string; faire: () => void }
interface Toast { id: number; titre: string; texte: string; action?: ActionToast }

interface Etat {
  /** Tous les autres jeux PS4/PS5 vus sur RAWG (recherche), chargés à la demande */
  indexJeux: Jeu[] | null;
  chargerIndex: () => void;
  ctx: Contexte;
  choix: MesChoix;
  definirStatut: (j: Jeu, s: Statut) => void;
  definirPrix: (j: Jeu, p: number | null) => void;
  modifierChoix: (j: Jeu, p: Partial<Choix>) => void;
  /** Même changement sur plusieurs jeux d'un coup */
  modifierPlusieurs: (jeux: Jeu[], p: Partial<Choix>) => void;
  /** Annule la dernière action (jusqu'à 20 en arrière) */
  annuler: () => string | null;
  nbAnnulables: number;
  ajouts: Jeu[];
  ajouterJeu: (j: Jeu) => void;
  retirerAjout: (n: string) => void;
  remplacerAjouts: (l: Jeu[]) => void;
  actus: Actus | null;
  remplacerChoix: (c: MesChoix) => void;
  profil: Profil;
  trophees: Trophee[];
  xp: number;
  rawg: DonneesRawg | null;
  catalogue: Catalogue | null;
  infoRawg: (j: Jeu) => InfoRawg | undefined;
  /** Jeux enlevés par le tri du 18/12/2026, avec la raison ; « repêcher » les remet */
  enleves: { jeu: Jeu; raison: string }[];
  /** Jeux remis dans le swipe selon tes goûts (nom → « même série que … ») */
  gouts: Record<string, string>;
  /** Jeux possibles selon tes goûts pas encore triés, au-delà des 300 du swipe */
  reserveGouts: number;
  /** Découvertes cachées hors des 50 meilleures (31/12) ; remettre = les remettre toutes */
  nbMasques: number;
  remettreMasques: () => void;
  repeches: string[];
  repecher: (nom: string, remettre: boolean) => void;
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
  const [ajouts, setAjouts] = useState<Jeu[]>(() => lireAjouts(localStorage));
  const [actus, setActus] = useState<Actus | null>(null);
  // Pile d'annulation : l'état d'avant de chaque jeu touché (20 actions max)
  const choixRef = useRef(choix);
  choixRef.current = choix;
  const pile = useRef<{ avant: Record<string, Choix | undefined>; quoi: string }[]>([]);
  const [nbAnnulables, setNbAnnulables] = useState(0);
  const empiler = (ids: string[], c: MesChoix, quoi: string) => {
    pile.current = [...pile.current, { avant: Object.fromEntries(ids.map((id) => [id, c[id]])), quoi }].slice(-20);
    setNbAnnulables(pile.current.length);
  };
  // Copie automatique de tes choix, une fois par jour
  useEffect(() => { prendreCopie(localStorage, choix); }, [choix]);
  const maintenant = useMaintenant();
  const [rawg, setRawg] = useState<DonneesRawg | null>(null);
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [indexJeux, setIndexJeux] = useState<Jeu[] | null>(null);
  const indexDemande = useRef(false);
  const [indexMeta, setIndexMeta] = useState<Map<string, { q: number; x: number; w: boolean }>>(() => new Map());
  const chargerIndex = useCallback(() => {
    if (indexDemande.current) return;
    indexDemande.current = true;
    fetch(`${import.meta.env.BASE_URL}index-jeux.json`).then((r) => (r.ok ? r.json() : null))
      .then((x: IndexJeux | null) => {
        const l = (x?.jeux ?? []).filter((e) => e?.n);
        setIndexMeta(new Map(l.map((e) => [e.n, { q: e.q ?? 0, x: e.x ?? 0, w: !!e.w }])));
        setIndexJeux(l.map((e) => depuisIndex(e, x!.prefixeImage)));
      })
      .catch(() => { setIndexJeux([]); });
  }, []);
  // L'index (tous les jeux PS4/PS5 de RAWG) sert au swipe « selon tes goûts » : chargé dès l'ouverture
  useEffect(() => { chargerIndex(); }, [chargerIndex]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [journalVersion, setJV] = useState(0);
  const idToast = useRef(0);

  useEffect(() => {
    let fini = false;
    const charger = <T,>(f: string, ok: (j: T) => void) =>
      fetch(`${import.meta.env.BASE_URL}${f}`).then((r) => (r.ok ? r.json() : null)).then((j) => { if (!fini && j) ok(j as T); }).catch(() => {});
    charger<DonneesRawg>('rawg.json', setRawg);
    charger<Catalogue>('catalogue.json', setCatalogue);
    charger<Actus>('actus.json', setActus);
    return () => { fini = true; };
  }, []);

  // Jeux remis à la main après le tri (Moi → Diagnostic)
  const [repeches, setRepeches] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(CLE_REPECHES) ?? '[]'); } catch { return []; } });
  const repecher = useCallback((nom: string, remettre: boolean) => setRepeches((l) => {
    const n = remettre ? [...new Set([...l, nom])] : l.filter((x) => x !== nom);
    localStorage.setItem(CLE_REPECHES, JSON.stringify(n));
    return n;
  }), []);

  // Tes jeux à toi (Je l'ai, En cours, Fini…) : jamais enlevés par le tri
  const clePossedes = useMemo(() => [...donneesBase.dejaAMoi.map(gid), ...(donneesBase.possedesDecouvertes ?? []).map(gid), ...Object.entries(choix).filter(([, c]) => estPossede((c?.statut ?? '') as Statut)).map(([k]) => k)].sort().join('|'), [choix]);

  // Tes « Je veux » : jamais enlevés, et dans une catégorie (rallye, Star Wars…) c'est ton choix qui reste
  const cleChoisis = useMemo(() => Object.entries(choix).filter(([, c]) => c?.statut === 'veux').map(([k]) => k).sort().join('|'), [choix]);
  // Tes « Non » : ils ne prennent jamais la place d'un autre jeu de leur catégorie
  const cleTries = useMemo(() => Object.entries(choix).filter(([, c]) => c?.statut).map(([k]) => k).sort().join('|'), [choix]);
  const cleRefuses = useMemo(() => Object.entries(choix).filter(([, c]) => c?.statut === 'non').map(([k]) => k).sort().join('|'), [choix]);

  // Tes jeux + les découvertes RAWG (jamais de doublon de nom), moins ceux enlevés par le tri,
  // puis un seul par catégorie (rallye, NFL, licence Marvel…). Tes ajouts à la main ne sont jamais enlevés.
  const { donnees, enleves, gouts, rangGouts, reserveGouts, selection, repris } = useMemo(() => {
    // Sélection Claude (20/12) : choisis à la main d'après tes listes, jamais enlevés par le tri
    const selGid = new Map((catalogue?.selection ?? []).filter((j) => j?.n && j.sel).map((j) => [gid(j.n), j.sel as string]));
    const garde = new Set(repeches);
    const possedes = new Set(clePossedes.split('|'));
    const choisis = new Set(cleChoisis.split('|'));
    const refuses = new Set(cleRefuses.split('|'));
    const enleves: { jeu: Jeu; raison: string }[] = [];
    type Item = { jeu: Jeu; info: Jeu['rawg']; protege: boolean; choisi: boolean; mien: boolean; libre: boolean; refuse: boolean };
    const tousItems: Item[] = [];
    const caches: { it: Item; raison: string }[] = [];
    const trier = (l: Jeu[], decouverte: boolean): Item[] => l.flatMap((j) => {
      const info = decouverte ? j.rawg : j.rawg ?? rawg?.jeux[gid(j.n)];
      const protege = garde.has(j.n) || possedes.has(gid(j.n)) || choisis.has(gid(j.n)) || selGid.has(gid(j.n)); // tes « Je veux » restent toujours
      const it = { jeu: j, info, protege, choisi: choisis.has(gid(j.n)), mien: !decouverte, libre: false, refuse: refuses.has(gid(j.n)) };
      tousItems.push(it);
      if (protege) return [it];
      const raison = raisonTri(j, info, { decouverte });
      if (raison) { caches.push({ it, raison }); return []; }
      return [it];
    });
    const ids = new Set(donneesBase.jeux.map((j) => gid(j.n)));
    const sans = (l: Jeu[]) => l.filter((j) => j?.n && !ids.has(gid(j.n)) && (ids.add(gid(j.n)), true));
    const perso: Item[] = sans(ajouts).map((j) => ({ jeu: j, info: j.rawg, protege: true, choisi: false, mien: true, libre: true, refuse: refuses.has(gid(j.n)) }));
    const tous = [...trier(donneesBase.jeux, false), ...perso, ...trier(sans([...(catalogue?.selection ?? []), ...(catalogue?.jeux ?? [])]), true)];
    // Un jeu remis à la main reste toujours, mais ne fait pas partir les autres de sa catégorie
    const parGroupe = garderMeilleurs(tous.filter((x) => !x.libre && !garde.has(x.jeu.n)));
    const gardes = tous.filter((x) => {
      const r = x.protege ? null : parGroupe.get(x.jeu.n);
      if (r) caches.push({ it: x, raison: r });
      return !r;
    });
    // Selon tes goûts (20/12) : un jeu caché pour une raison « molle » revient s'il est de la même série
    // ou du même studio que des jeux que tu as ou que tu veux (tes refus fermes ne reviennent jamais)
    const refs = [...tousItems, ...perso].filter((x) => possedes.has(gid(x.jeu.n)) || choisis.has(gid(x.jeu.n)) || x.refuse)
      .map((x) => ({ jeu: x.jeu, info: x.info, aime: !x.refuse }));
    const gouts: Record<string, string> = {};
    const remis = new Set<string>();
    for (const { it, raison } of caches) {
      const g = raisonMolle(raison) ? selonGouts(it.jeu, it.info, refs) : null;
      if (g) { gouts[it.jeu.n] = g; remis.add(it.jeu.n); } else enleves.push({ jeu: it.jeu, raison });
    }
    // Ordre d'origine gardé : tes jeux, tes ajouts, puis les Découvertes
    const visibles = new Set([...gardes, ...caches.filter((c) => remis.has(c.it.jeu.n)).map((c) => c.it)]);
    const jeux = [...tousItems.filter((x) => x.mien), ...perso, ...tousItems.filter((x) => !x.mien)].filter((x) => visibles.has(x)).map((x) => x.jeu);
    const rangGouts: Record<string, number> = {};
    Object.keys(gouts).forEach((n, k) => { rangGouts[n] = k; });
    // Les 300 meilleurs selon tes goûts (20/12) : tout ce qui reste à trier (tes jeux, les Découvertes, et tous les
    // autres jeux PS4/PS5 de RAWG sans tes refus fermes, note ≥ 60, depuis 2010) est classé ensemble ;
    // les jeux de RAWG hors des 300 attendent (« 300 de plus »), ceux que tu as déjà triés restent dans tes listes
    const tries = new Set(cleTries.split('|'));
    const libre = (j: Jeu) => !tries.has(gid(j.n)) && !possedes.has(gid(j.n));
    let reserveGouts = 0;
    const libres = (indexJeux ?? []).filter((j) => !ids.has(gid(j.n)) && (ids.add(gid(j.n)), true));
    const dejaTries = libres.filter((j) => !libre(j));
    const refsTout = [...refs, ...dejaTries.map((j) => ({ jeu: j, info: j.rawg, aime: !refuses.has(gid(j.n)) }))];
    const infoDe = (x: { jeu: Jeu; info: Jeu['rawg'] }) => x.info ?? x.jeu.rawg;
    // la Sélection Claude passe avant tout le reste du swipe
    const selection: Record<string, string> = {};
    for (const x of visibles) { const p = selGid.get(gid(x.jeu.n)); if (p) { selection[x.jeu.n] = p; rangGouts[x.jeu.n] = -100000 + [...selGid.keys()].indexOf(gid(x.jeu.n)); } }
    // Repêchés (20/12 soir) : les 50 mieux notés des catégories enlevées que tu n'as pas encore triés,
    // au plus 5 par catégorie ; juste après la Sélection Claude. S'il n'en reste presque rien à garder, tu as fait le tour.
    const repris: Record<string, string> = {};
    {
      const cands = [
        ...enleves.map((e) => ({ jeu: e.jeu, info: e.jeu.rawg ?? rawg?.jeux[gid(e.jeu.n)], raison: e.raison, dehors: false })),
        ...(catalogue?.repeche ?? []).filter((j) => j?.n && !jeux.some((x) => gid(x.n) === gid(j.n))).map((j) => ({ jeu: j, info: j.rawg, raison: j.rep ?? '', dehors: true })),
      ].filter((c) => c.raison && !PAS_REPECHABLE.test(c.raison) && !estVR(c.jeu.n, c.info) && libre(c.jeu) && !selGid.has(gid(c.jeu.n)) && noteTri(c.info) > 0)
        .sort((a, b) => noteTri(b.info) - noteTri(a.info));
      const parRaison: Record<string, number> = {};
      // déjà trié sous un autre nom (« Dishonored » = « Dishonored Definitive Edition » que tu as écarté) : pas repêché
      const pris = new Set<string>([...tousItems.map((x) => x.jeu), ...perso.map((x) => x.jeu), ...dejaTries].filter((j) => !libre(j)).map((j) => cleVariante(j.n)));
      for (const c of cands) {
        if (Object.keys(repris).length >= 50) break;
        const r = c.raison.replace(/ \(sauf les meilleurs\)/, '');
        const serie = 'serie:' + cleSerie(c.jeu.n); // un seul par série
        if ((parRaison[r] ?? 0) >= 5 || pris.has(cleVariante(c.jeu.n)) || pris.has(serie)) continue;
        parRaison[r] = (parRaison[r] ?? 0) + 1; pris.add(cleVariante(c.jeu.n)); pris.add(serie);
        repris[c.jeu.n] = r;
        rangGouts[c.jeu.n] = -50000 + Object.keys(repris).length;
        visibles.add({ jeu: c.jeu, info: c.info, protege: true, choisi: false, mien: !c.dehors, libre: false, refuse: false });
        if (!c.dehors) { const k = enleves.findIndex((e) => e.jeu === c.jeu); if (k >= 0) enleves.splice(k, 1); }
        if (!jeux.includes(c.jeu)) jeux.push(c.jeu);
      }
    }
    const candsListe = [...visibles].filter((x) => libre(x.jeu) && !gouts[x.jeu.n] && !selection[x.jeu.n] && !repris[x.jeu.n])
      .map((x) => ({ jeu: x.jeu, info: infoDe(x), q: noteTri(infoDe(x)), molle: false }));
    const candsRawg = libres.filter((j) => { const m = indexMeta.get(j.n); return libre(j) && m && !m.x && m.q >= NOTE_MIN_DECOUVERTE && (j.y ?? 0) >= 2010; })
      .map((j) => ({ jeu: j, info: j.rawg, q: indexMeta.get(j.n)?.q ?? 0, molle: !!indexMeta.get(j.n)?.w }));
    const classes = classerGouts([...candsListe, ...candsRawg], refsTout, 300, donneesBase.genres);
    const pris = new Set(classes.map((c) => c.jeu.n));
    const debut = Object.keys(rangGouts).length;
    classes.forEach((c, k) => { gouts[c.jeu.n] = c.raison; rangGouts[c.jeu.n] = debut + k; });
    // Top 200 (21/12) : les 200 meilleurs selon tes goûts de TOUT ce qui reste dans la base (vieux, mal notés, sans note,
    // et les catégories d'habitude cachées, qui passent après) ; jamais les extensions, doublons, VR (x = 2)
    const dejaPris = new Set([...pris, ...Object.keys(selection), ...Object.keys(repris)]);
    const candsTout = libres.filter((j) => { const m = indexMeta.get(j.n); return libre(j) && m && m.x !== 2 && !dejaPris.has(j.n); })
      .map((j) => { const m = indexMeta.get(j.n)!; return { jeu: j, info: j.rawg, q: m.q, molle: m.w || m.x === 1 }; });
    // 31/12 : tu les trouvais nuls ; on ne garde du top 200 que les jeux hors des catégories que tu caches (x = 1 retirés)
    const top = classerGouts(candsTout, refsTout, 200, donneesBase.genres).filter((c) => indexMeta.get(c.jeu.n)?.x !== 1);
    const debutTop = debut + classes.length;
    top.forEach((c, k) => { gouts[c.jeu.n] = c.raison; rangGouts[c.jeu.n] = debutTop + k; });
    const prisTop = new Set(top.map((c) => c.jeu.n));
    reserveGouts = candsRawg.filter((c) => !pris.has(c.jeu.n) && !prisTop.has(c.jeu.n)).length;
    const listeIds = new Set(jeux.map((j) => j.n));
    jeux.push(...dejaTries, ...[...classes, ...top].filter((c) => !listeIds.has(c.jeu.n)).map((c) => c.jeu));
    return { donnees: { ...donneesBase, jeux } as Donnees, enleves, gouts, rangGouts, reserveGouts, selection, repris };
  }, [catalogue, ajouts, rawg, repeches, clePossedes, cleChoisis, cleRefuses, cleTries, indexJeux, indexMeta]);

  const ajouterJeu = useCallback((j: Jeu) => setAjouts((l) => { const n = [...l.filter((x) => gid(x.n) !== gid(j.n)), j]; enregistrerAjouts(localStorage, n); return n; }), []);
  const retirerAjout = useCallback((nom: string) => setAjouts((l) => { const n = l.filter((x) => x.n !== nom); enregistrerAjouts(localStorage, n); return n; }), []);
  const remplacerAjouts = useCallback((l: Jeu[]) => { enregistrerAjouts(localStorage, l); setAjouts(l); }, []);
  const ctxRef = useRef<Contexte | null>(null);

  const maj = useCallback((f: (c: MesChoix) => MesChoix) => {
    setChoix((avant) => {
      const apres = f(avant);
      enregistrerChoix(localStorage, apres);
      return apres;
    });
  }, []);

  const nettoie = (c: Choix) => {
    const vide = (v: unknown) => v == null || v === '' || (Array.isArray(v) && !v.length);
    const garde = c.statut || Object.entries(c).some(([k, v]) => !['statut', 'maj', 'debut', 'fin', 'pretLe'].includes(k) && !vide(v));
    return garde ? c : null;
  };

  const definirStatut = useCallback((j: Jeu, s: Statut) => {
    const id = gid(j.n);
    const now = new Date().toISOString();
    empiler([id], choixRef.current, j.n);
    maj((c) => {
      const avant = c[id] ?? {};
      const v: Choix = { ...avant, statut: s || null, maj: now };
      if (s === 'encours' && !v.debut) v.debut = now;
      if (s === 'fini') v.fin = now;
      if (s === 'prete' && avant.statut !== 'prete') v.pretLe = now;
      // Achat noté quand le jeu devient « à toi » (prix connu au moment du changement)
      const devientAMoi = s && estPossede(s) && !estPossede((avant.statut ?? '') as Statut);
      if (devientAMoi && !v.achat && ctxRef.current) v.achat = [now, prixNombre(ctxRef.current, j)];
      const n = { ...c };
      const ok = nettoie(v);
      if (ok) n[id] = ok; else delete n[id];
      return n;
    });
    ajouterJournal(localStorage, { d: now, n: j.n, de: nomStatut(choix[id]?.statut), a: nomStatut(s) });
    if (s) noterTri(localStorage);
    setJV((v) => v + 1);
  }, [maj, choix]);

  const definirPrix = useCallback((j: Jeu, p: number | null) => { empiler([gid(j.n)], choixRef.current, j.n); maj((c) => {
    const id = gid(j.n);
    const avant = c[id] ?? {};
    const v: Choix = { ...avant, prix: p, maj: new Date().toISOString() };
    if (p != null && avant.prix !== p) v.prixVus = [...(avant.prixVus ?? []), [new Date().toISOString(), p] as [string, number]].slice(-20);
    const n = { ...c };
    const ok = nettoie(v);
    if (ok) n[id] = ok; else delete n[id];
    return n;
  }); }, [maj]);

  const modifierPlusieurs = useCallback((jeux: Jeu[], p: Partial<Choix>) => { empiler(jeux.map((j) => gid(j.n)), choixRef.current, jeux.length === 1 ? jeux[0].n : `${jeux.length} jeux`); maj((c) => {
    const ids = jeux.map((j) => gid(j.n));
    const n = { ...c };
    for (const id of ids) {
      const v: Choix = { statut: null, prix: null, ...c[id], ...p };
      if (p.corr) v.corr = { ...c[id]?.corr, ...p.corr };
      const ok = nettoie(v);
      if (ok) n[id] = ok; else delete n[id];
    }
    return n;
  }); }, [maj]);
  const modifierChoix = useCallback((j: Jeu, p: Partial<Choix>) => modifierPlusieurs([j], p), [modifierPlusieurs]);

  const annuler = useCallback(() => {
    const e = pile.current.pop();
    setNbAnnulables(pile.current.length);
    if (!e) return null;
    maj((c) => {
      const n = { ...c };
      for (const [id, v] of Object.entries(e.avant)) { if (v) n[id] = v; else delete n[id]; }
      return n;
    });
    return e.quoi;
  }, [maj]);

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
  // 31/12 : « laisse vraiment les 50 meilleurs selon mes goûts dans Découverte ». Calculé une seule fois, quand
  // toutes les données sont là, puis figé : ce qu'il reste ne se remplit plus. Les nouveautés arrivées après passent.
  const [masques, setMasques] = useState<Set<string> | null>(() => {
    try { const v = JSON.parse(localStorage.getItem(CLE_MASQUES) ?? 'null'); return v?.gids ? new Set<string>(v.gids) : null; } catch { return null; }
  });
  const ctxBase = useMemo<Contexte>(() => ({ donnees: donneesCorrigees, choix, maintenant, gouts, rangGouts, selection, repris }), [donneesCorrigees, choix, maintenant, gouts, rangGouts, selection, repris]);
  useEffect(() => {
    if (masques || !catalogue || !rawg || !indexJeux?.length) return;
    const reste = pioche(ctxBase, 'decouvertes').filter((j) => !selection[j.n]).slice(50).map((j) => gid(j.n));
    localStorage.setItem(CLE_MASQUES, JSON.stringify({ le: new Date().toISOString(), gids: reste }));
    setMasques(new Set(reste));
  }, [masques, catalogue, rawg, indexJeux, ctxBase, selection]);
  const remettreMasques = useCallback(() => { localStorage.setItem(CLE_MASQUES, JSON.stringify({ le: new Date().toISOString(), gids: [] })); setMasques(new Set()); }, []);
  const ctx = useMemo<Contexte>(() => (masques?.size ? { ...ctxBase, masques } : ctxBase), [ctxBase, masques]);
  ctxRef.current = ctx;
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

  const v: Etat = { indexJeux, chargerIndex, ctx, choix, definirStatut, definirPrix, modifierChoix, modifierPlusieurs, annuler, nbAnnulables, ajouts, ajouterJeu, retirerAjout, remplacerAjouts, actus, remplacerChoix, profil: p, trophees: tr, xp: x, rawg, catalogue, infoRawg, enleves, gouts, reserveGouts, nbMasques: masques?.size ?? 0, remettreMasques, repeches, repecher, toasts, notifier, fermerToast, journalVersion };
  return <C.Provider value={v}>{children}</C.Provider>;
}

/** Conservé pour les écrans qui lisent les libellés de base. */
export const donnees = donneesBase;
