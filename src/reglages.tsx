import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Theme = 'sobre' | 'neon' | 'clair' | 'oled';
export const THEMES: { id: Theme; label: string; apercu: [string, string, string] }[] = [
  { id: 'sobre', label: 'Sobre', apercu: ['#101218', '#1b1e27', '#7c8cff'] },
  { id: 'neon', label: 'Néon', apercu: ['#07060d', '#ff2a9d', '#19f0ff'] },
  { id: 'clair', label: 'Clair', apercu: ['#f5f6fa', '#ffffff', '#4f46e5'] },
  { id: 'oled', label: 'Noir OLED', apercu: ['#000000', '#0d0d0d', '#e8e8e8'] },
];

export const WIDGETS = [
  { id: 'niveau', label: 'Niveau et trophée suivant' },
  { id: 'compteurs', label: 'Compteurs' },
  { id: 'swipe', label: 'Bouton Swipe' },
  { id: 'jouer', label: 'Quel jeu jouer maintenant ?' },
  { id: 'encours', label: 'Jeux en cours' },
  { id: 'soldes', label: 'Soldes et alertes de prix' },
  { id: 'achat', label: 'Prochain achat' },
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
}

const CLE = 'ta-liste-ps5:reglages';
const DEFAUT: Reglages = {
  theme: 'sobre',
  jourNuit: false,
  texte: 'normal',
  animations: 'auto',
  densite: 'aeree',
  widgets: WIDGETS.map((w) => ({ id: w.id, visible: true })),
};

function lire(): Reglages {
  try {
    const r = { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE) || '{}') } as Reglages;
    // ajoute les nouveaux blocs qui n'existaient pas encore
    const connus = new Set(r.widgets.map((w) => w.id));
    r.widgets = [...r.widgets.filter((w) => WIDGETS.some((x) => x.id === w.id)), ...WIDGETS.filter((w) => !connus.has(w.id)).map((w) => ({ id: w.id, visible: true }))];
    return r;
  } catch {
    return DEFAUT;
  }
}

const C = createContext<{ r: Reglages; maj: (p: Partial<Reglages>) => void; themeActif: Theme } | null>(null);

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
  const sombre = useSombreSysteme();
  const themeActif: Theme = r.jourNuit ? (sombre ? (r.theme === 'clair' ? 'sobre' : r.theme) : 'clair') : r.theme;
  useEffect(() => { localStorage.setItem(CLE, JSON.stringify(r)); }, [r]);
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = themeActif;
    el.dataset.texte = r.texte;
    el.dataset.anim = r.animations;
    el.dataset.densite = r.densite;
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', getComputedStyle(el).getPropertyValue('--fond').trim() || '#101218');
  }, [themeActif, r.texte, r.animations, r.densite]);
  const maj = (p: Partial<Reglages>) => setR((v) => ({ ...v, ...p }));
  return <C.Provider value={{ r, maj, themeActif }}>{children}</C.Provider>;
}
