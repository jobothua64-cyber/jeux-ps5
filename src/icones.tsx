import type { ReactElement } from 'react';

/** Icônes dessinées (trait unique, 24 × 24) : elles prennent la couleur du texte. */
const O = (d: string) => <circle cx="12" cy="12" r="9" key={d} />;
const visage = (bouche: string) => <>{O('v')}<path d={`${bouche}M9 9.5h.01M15 9.5h.01`} /></>;

export const ICONES = {
  accueil: <path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" />,
  swipe: <><rect x="6" y="3" width="12" height="17" rx="2.5" /><path d="M2 8l2 3-2 3M22 8l-2 3 2 3" /></>,
  collection: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  rangees: <><rect x="3" y="4" width="5" height="6" rx="1" /><rect x="10" y="4" width="5" height="6" rx="1" /><rect x="17" y="4" width="4" height="6" rx="1" /><rect x="3" y="14" width="5" height="6" rx="1" /><rect x="10" y="14" width="5" height="6" rx="1" /><rect x="17" y="14" width="4" height="6" rx="1" /></>,
  liste: <path d="M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11" />,
  panier: <><path d="M3 4h3l2 11h11l2-8H7" /><circle cx="9" cy="19" r="1.5" /><circle cx="18" cy="19" r="1.5" /></>,
  profil: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  labo: <><path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3" /><path d="M7 15h10" /></>,
  explorer: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  musee: <path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2 10h20L12 3z" />,
  chercher: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  manette: <><path d="M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 15h-4l-1 .6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4z" /><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 13.5h.01" /></>,
  de: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01" /></>,
  actus: <><path d="M4 5h13v14a1 1 0 0 0 1 1H6a2 2 0 0 1-2-2z" /><path d="M17 9h3v9a2 2 0 0 1-2 2" /><path d="M7 9h7M7 13h7M7 17h4" /></>,
  pote: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.4 3.5 5.2" /></>,
  series: <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></>,
  cartes: <><rect x="8" y="3" width="11" height="15" rx="2" /><path d="M6 6.5 4.3 7a1.5 1.5 0 0 0-1 1.9l3.3 10.2a1.5 1.5 0 0 0 1.9 1L13 18.5" /></>,
  horloge: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  sablier: <path d="M6 3h12M6 21h12M7 3v3l5 6 5-6V3M7 21v-3l5-6 5 6v3" />,
  euro: <path d="M17 6.5A7 7 0 1 0 17 17.5M4 10h9M4 14h9" />,
  coeur: <path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z" />,
  calendrier: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  cadeau: <><rect x="3" y="8" width="18" height="5" rx="1" /><path d="M5 13v8h14v-8M12 8v13M12 8S10.5 3 8 4s0 4 4 4zM12 8s1.5-5 4-4 0 4-4 4z" /></>,
  lien: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5" />,
  chrono: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M10 2h4" /></>,
  route: <><circle cx="6" cy="19" r="2" /><circle cx="18" cy="5" r="2" /><path d="M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8" /></>,
  melanger: <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />,
  carnet: <><path d="M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5z" /><path d="M9 3v18M12 8h4M12 12h4" /></>,
  pause: <path d="M9 5v14M15 5v14" />,
  reprendre: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></>,
  cible: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><path d="M12 12h.01" /></>,
  alerte: <><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17h.01" /></>,
  recu: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  etiquette: <><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" /><path d="M7.5 7.5h.01" /></>,
  etoile: <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" />,
  trophee: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6" /></>,
  boite: <><path d="M3 7l9-4 9 4v10l-9 4-9-4z" /><path d="M3 7l9 4 9-4M12 11v10" /></>,
  pile: <><rect x="4" y="4" width="12" height="12" rx="2" /><path d="M8 20h10a2 2 0 0 0 2-2V8" /></>,
  echange: <path d="M4 8h14l-3-3M20 16H6l3 3" />,
  drapeau: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  billet: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>,
  lecture: <path d="M7 4v16l13-8z" />,
  feuille: <><path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15z" /><path d="M5 19l8-8" /></>,
  flamme: <path d="M12 21a7 7 0 0 0 7-7c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8a7 7 0 0 0 7 7z" />,
  livre: <path d="M3 5a2 2 0 0 1 2-2h6v17H5a2 2 0 0 0-2 2zM21 5a2 2 0 0 0-2-2h-6v17h6a2 2 0 0 1 2 2z" />,
  rire: visage('M8 14a4.5 4.5 0 0 0 8 0'),
  fantome: <><path d="M5 21V10a7 7 0 0 1 14 0v11l-2.5-2-2.3 2-2.2-2-2.2 2-2.3-2z" /><path d="M9.5 10h.01M14.5 10h.01" /></>,
  ampoule: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z" />,
  triste: visage('M8 16a4.5 4.5 0 0 1 8 0'),
  bof: visage('M8.5 15h7'),
  super: visage('M7.5 13h9a4.5 4.5 0 0 1-9 0z'),
  imprimer: <><path d="M7 9V3h10v6M7 17H4v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6h-3" /><rect x="7" y="14" width="10" height="7" /></>,
  archive: <><rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4" /></>,
  carteId: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2.5" /><path d="M5.5 17c.6-2 1.8-3 3.5-3s2.9 1 3.5 3M15 10h3M15 14h3" /></>,
  etincelle: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />,
  palette: <><path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z" /><path d="M7.5 11h.01M10 7h.01M15 7h.01" /></>,
  disquette: <><path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M8 3v5h7V3M8 21v-7h8v7" /></>,
  film: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></>,
  coche: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  croix: <path d="M6 6l12 12M18 6 6 18" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  suivant: <path d="M5 5l10 7-10 7zM19 5v14" />,
  annuler: <><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>,
  haut: <path d="M12 19V5M5 12l7-7 7 7" />,
  bas: <path d="M12 5v14M19 12l-7 7-7-7" />,
  fleche: <path d="M9 6l6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  vide: <><circle cx="12" cy="12" r="9" /><path d="M5.6 18.4 18.4 5.6" /></>,
  partager: <><path d="M12 3v13M7 8l5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></>,
} satisfies Record<string, ReactElement>;

export type NomIcone = keyof typeof ICONES;

export function Ico({ n, taille = 20, className = '' }: { n: NomIcone; taille?: number; className?: string }) {
  return (
    <svg className={`ico-svg ${className}`} width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      {ICONES[n]}
    </svg>
  );
}
