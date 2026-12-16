import { useEffect, useState, type ReactElement } from 'react';
import { MotionConfig } from 'framer-motion';
import { FournisseurEtat } from './etat';
import { Toasts } from './composants';
import { Accueil } from './ecrans/Accueil';
import { Swipe } from './ecrans/Swipe';
import { MaListe } from './ecrans/MaListe';
import { Panier } from './ecrans/Panier';
import { ProfilEcran } from './ecrans/Profil';

export type Ecran = 'accueil' | 'swipe' | 'liste' | 'panier' | 'profil';

const ICONES: Record<Ecran, ReactElement> = {
  accueil: <path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" />,
  swipe: <><rect x="6" y="3" width="12" height="17" rx="1" /><path d="M2 8l2 3-2 3M22 8l-2 3 2 3" /></>,
  liste: <path d="M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11" />,
  panier: <><path d="M3 4h3l2 11h11l2-8H7" /><circle cx="9" cy="19" r="1.5" /><circle cx="18" cy="19" r="1.5" /></>,
  profil: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
};

const ONGLETS: { id: Ecran; label: string }[] = [
  { id: 'accueil', label: 'Accueil' },
  { id: 'swipe', label: 'Swipe' },
  { id: 'liste', label: 'Ma liste' },
  { id: 'panier', label: 'Panier' },
  { id: 'profil', label: 'Profil' },
];

function lireHash(): Ecran {
  const h = location.hash.replace('#', '') as Ecran;
  return ONGLETS.some((o) => o.id === h) ? h : 'accueil';
}

export function App() {
  const [ecran, setEcran] = useState<Ecran>(lireHash);
  useEffect(() => {
    const f = () => setEcran(lireHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  const aller = (e: Ecran) => {
    if (location.hash !== `#${e}`) history.pushState(null, '', `#${e}`);
    setEcran(e);
    window.scrollTo(0, 0);
  };
  return (
    <MotionConfig reducedMotion="user">
      <FournisseurEtat>
        <div className="fond-grille" aria-hidden />
        <div className="balayage" aria-hidden />
        <Toasts />
        <main className="appli">
          {ecran === 'accueil' && <Accueil aller={aller} />}
          {ecran === 'swipe' && <Swipe />}
          {ecran === 'liste' && <MaListe />}
          {ecran === 'panier' && <Panier />}
          {ecran === 'profil' && <ProfilEcran />}
        </main>
        <nav className="onglets-bas" aria-label="Navigation principale">
          {ONGLETS.map((o) => (
            <button key={o.id} aria-current={ecran === o.id ? 'page' : undefined} onClick={() => aller(o.id)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONES[o.id]}</svg>
              {o.label}
            </button>
          ))}
        </nav>
      </FournisseurEtat>
    </MotionConfig>
  );
}
