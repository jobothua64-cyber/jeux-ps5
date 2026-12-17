import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Accent } from './couleur';

export type Theme = 'sobre' | 'neon' | 'clair' | 'oled';
export const THEMES: { id: Theme; label: string; apercu: [string, string, string] }[] = [
  { id: 'sobre', label: 'Sobre', apercu: ['#101218', '#1b1e27', '#7c8cff'] },
  { id: 'neon', label: 'Néon', apercu: ['#07060d', '#ff2a9d', '#19f0ff'] },
  { id: 'clair', label: 'Clair', apercu: ['#f5f6fa', '#ffffff', '#4f46e5'] },
  { id: 'oled', label: 'Noir OLED', apercu: ['#000000', '#0d0d0d', '#e8e8e8'] },
];

/** Couleurs d'accent : '' = celle du style. Texte sur l'accent choisi pour rester lisible. */
export const ACCENTS: { id: string; label: string; c: string; texte: string }[] = [
  { id: 'auto', label: 'Jaquette du moment', c: '', texte: '' },
  { id: '', label: 'Du style', c: '', texte: '' },
  { id: 'bleu', label: 'Bleu', c: '#3b82f6', texte: '#ffffff' },
  { id: 'vert', label: 'Vert', c: '#22c55e', texte: '#04130a' },
  { id: 'orange', label: 'Orange', c: '#f97316', texte: '#1a0a00' },
  { id: 'rouge', label: 'Rouge', c: '#ef4444', texte: '#ffffff' },
  { id: 'violet', label: 'Violet', c: '#a855f7', texte: '#ffffff' },
  { id: 'or', label: 'Or', c: '#eab308', texte: '#1a1400' },
];

export const WIDGETS = [
  { id: 'une', label: 'À la une' },
  { id: 'nouveautes', label: 'Raccourcis' },
  { id: 'conseil', label: 'Conseil du jour' },
  { id: 'savais', label: 'Le savais-tu ?' },
  { id: 'niveau', label: 'Niveau et trophée suivant' },
  { id: 'compteurs', label: 'Compteurs' },
  { id: 'swipe', label: 'Bouton Swipe' },
  { id: 'jouer', label: 'Quel jeu jouer maintenant ?' },
  { id: 'encours', label: 'Jeux en cours' },
  { id: 'soldes', label: 'Soldes et alertes de prix' },
  { id: 'achat', label: 'Prochain achat' },
  { id: 'sauvegarde', label: 'Rappel de sauvegarde' },
  { id: 'objectif', label: 'Objectif du jour' },
  { id: 'actus', label: 'Actus de tes jeux' },
  { id: 'prets', label: 'Jeux prêtés' },
  { id: 'reco', label: 'Pour toi' },
  { id: 'decouvertes', label: 'Découvertes RAWG' },
  { id: 'sorties', label: 'Sorties à venir' },
  { id: 'activite', label: 'Activité récente' },
  { id: 'franchises', label: 'Mes séries' },
] as const;
export type Widget = (typeof WIDGETS)[number]['id'];

export interface Reglages {
  theme: Theme;
  /** Suit le jour et la nuit de l'appareil : clair le jour, ton thème la nuit. */
  jourNuit: boolean;
  texte: 'petit' | 'normal' | 'grand';
  animations: 'auto' | 'oui' | 'non';
  densite: 'aeree' | 'serree';
  widgets: { id: Widget; visible: boolean }[];
  accent: string;
  /** Mode une main : fenêtres qui montent du bas, gros boutons en bas */
  uneMain: boolean;
  /** Cacher les notes (presse, joueurs) pour choisir sans influence */
  sansNotes: boolean;
  /** Fond flouté avec la jaquette de ton jeu du moment */
  vitrine: boolean;
  /** Version du rangement de l'accueil (3 = nouveaux blocs remontés, 4 = Labo, Explorer, Mur) */
  v?: number;
}

const CLE = 'ta-liste-ps5:reglages';
const DEFAUT: Reglages = {
  theme: 'sobre',
  jourNuit: false,
  texte: 'normal',
  animations: 'auto',
  densite: 'aeree',
  widgets: WIDGETS.map((w) => ({ id: w.id, visible: true })),
  accent: 'auto',
  uneMain: false,
  sansNotes: false,
  vitrine: true,
  v: 6,
};

function lire(): Reglages {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE) || 'null') as Partial<Reglages> | null;
    if (!brut) return DEFAUT;
    const r = { ...DEFAUT, ...brut, v: brut.v ?? 0 } as Reglages;
    // ajoute les nouveaux blocs qui n'existaient pas encore
    const connus = new Set(r.widgets.map((w) => w.id));
    r.widgets = [...r.widgets.filter((w) => WIDGETS.some((x) => x.id === w.id)), ...WIDGETS.filter((w) => !connus.has(w.id)).map((w) => ({ id: w.id, visible: true }))];
    // Accueils rangés avant la v3 : les nouveaux blocs remontent juste sous « Lancer le swipe », « Nouveautés » tout en haut
    if ((r.v ?? 0) < 3) {
      const nouveaux = ['objectif', 'actus', 'decouvertes', 'prets', 'sauvegarde'];
      const haut = r.widgets.filter((w) => w.id === 'nouveautes').map((w) => ({ ...w, visible: true }));
      const reste = r.widgets.filter((w) => w.id !== 'nouveautes' && !nouveaux.includes(w.id));
      const remontes = nouveaux.map((id) => r.widgets.find((w) => w.id === id)!).filter(Boolean).map((w) => ({ ...w, visible: true }));
      const i = reste.findIndex((w) => w.id === 'jouer');
      r.widgets = [...haut, ...reste.slice(0, i + 1), ...remontes, ...reste.slice(i + 1)];
      r.v = 3;
    }
    // v4 : « Nouveautés » réaffiché en haut, suivi du conseil du jour
    if ((r.v ?? 0) < 4) {
      const haut = ['nouveautes', 'conseil'].map((id) => ({ id: id as Widget, visible: true }));
      r.widgets = [...haut, ...r.widgets.filter((w) => !['nouveautes', 'conseil'].includes(w.id))];
      r.v = 4;
    }
    // v5 (vitrine) : « À la une » puis les raccourcis tout en haut
    if ((r.v ?? 0) < 5) {
      const haut = ['une', 'nouveautes'].map((id) => ({ id: id as Widget, visible: true }));
      r.widgets = [...haut, ...r.widgets.filter((w) => !['une', 'nouveautes'].includes(w.id))];
      r.v = 5;
    }
    // v6 : la couleur suit la jaquette du jeu du moment, sauf si une couleur a été choisie
    if ((r.v ?? 0) < 6) {
      if (!r.accent) r.accent = 'auto';
      r.v = 6;
    }
    return r;
  } catch {
    return DEFAUT;
  }
}

const C = createContext<{ r: Reglages; maj: (p: Partial<Reglages>) => void; themeActif: Theme; setAccentJaquette: (a: Accent | null) => void } | null>(null);

export function useReglages() {
  const c = useContext(C);
  if (!c) throw new Error('Réglages manquants');
  return c;
}

function useSombreSysteme() {
  const q = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const [s, setS] = useState(q ? q.matches : true);
  useEffect(() => {
    if (!q) return;
    const f = (e: MediaQueryListEvent) => setS(e.matches);
    q.addEventListener?.('change', f);
    return () => q.removeEventListener?.('change', f);
  }, [q]);
  return s;
}

export function FournisseurReglages({ children }: { children: ReactNode }) {
  const [r, setR] = useState<Reglages>(lire);
  const [accentJaquette, setAccentJaquette] = useState<Accent | null>(null);
  const sombre = useSombreSysteme();
  const themeActif: Theme = r.jourNuit ? (sombre ? (r.theme === 'clair' ? 'sobre' : r.theme) : 'clair') : r.theme;
  useEffect(() => { localStorage.setItem(CLE, JSON.stringify(r)); }, [r]);
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = themeActif;
    el.dataset.texte = r.texte;
    el.dataset.anim = r.animations;
    el.dataset.densite = r.densite;
    el.dataset.uneMain = r.uneMain ? 'oui' : 'non';
    el.dataset.sansNotes = r.sansNotes ? 'oui' : 'non';
    const a = r.accent === 'auto' ? accentJaquette : ACCENTS.find((x) => x.id === r.accent);
    if (a?.c) { el.style.setProperty('--accent', a.c); el.style.setProperty('--accent-texte', a.texte); }
    else { el.style.removeProperty('--accent'); el.style.removeProperty('--accent-texte'); }
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', getComputedStyle(el).getPropertyValue('--fond').trim() || '#101218');
  }, [themeActif, r.texte, r.animations, r.densite, r.uneMain, r.accent, r.sansNotes, accentJaquette]);
  const maj = (p: Partial<Reglages>) => setR((v) => ({ ...v, ...p }));
  return <C.Provider value={{ r, maj, themeActif, setAccentJaquette }}>{children}</C.Provider>;
}
