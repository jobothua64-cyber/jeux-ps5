import { useEffect, useState, type ReactElement } from 'react';
import { MotionConfig } from 'framer-motion';
import { FournisseurEtat, useEtat } from './etat';
import { FournisseurReglages, useReglages } from './reglages';
import { Toasts } from './composants';
import { Accueil } from './ecrans/Accueil';
import { Swipe } from './ecrans/Swipe';
import { MaListe } from './ecrans/MaListe';
import { Panier } from './ecrans/Panier';
import { ProfilEcran } from './ecrans/Profil';
import { Jouer } from './ecrans/Jouer';
import { Series } from './ecrans/Series';
import { Actus } from './ecrans/Actus';
import { Pote } from './ecrans/Pote';
import { Recherche } from './ecrans/Recherche';
import { Labo } from './ecrans/Labo';
import { Explorer } from './ecrans/Explorer';
import { Mur } from './ecrans/Mur';
import { compteurs } from './logique';

export type Ecran = 'accueil' | 'swipe' | 'liste' | 'panier' | 'profil' | 'jouer' | 'series' | 'actus' | 'pote' | 'labo' | 'explorer' | 'mur';
const PARENT: Partial<Record<Ecran, Ecran>> = { jouer: 'accueil', series: 'accueil', actus: 'accueil', pote: 'profil', labo: 'profil', explorer: 'accueil', mur: 'profil' };

const ICONES: Record<string, ReactElement> = {
  accueil: <path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" />,
  swipe: <><rect x="6" y="3" width="12" height="17" rx="2.5" /><path d="M2 8l2 3-2 3M22 8l-2 3 2 3" /></>,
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
const TOUS: Ecran[] = ['accueil', 'swipe', 'liste', 'panier', 'profil', 'jouer', 'series', 'actus', 'pote', 'labo', 'explorer', 'mur'];

function lireHash(): Ecran {
  const h = location.hash.replace('#', '').split('?')[0] as Ecran;
  return TOUS.includes(h) ? h : 'accueil';
}

function Coquille() {
  const { ctx, annuler, notifier } = useEtat();
  const [cherche, setCherche] = useState(false);
  const { r } = useReglages();
  const [ecran, setEcran] = useState<Ecran>(lireHash);
  useEffect(() => {
    const f = () => setEcran(lireHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    const f = () => setCherche(true);
    window.addEventListener('ouvrir-recherche', f);
    return () => window.removeEventListener('ouvrir-recherche', f);
  }, []);
  const aller = (e: Ecran) => {
    if (location.hash !== `#${e}`) history.pushState(null, '', `#${e}`);
    setEcran(e);
    window.scrollTo(0, 0);
  };
  // Raccourcis clavier sur PC : 1 à 5 pour les onglets
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement;
      if (cible.closest('input, textarea, select')) return;
      // Ctrl+Z (ou Cmd+Z) : annuler la dernière action
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        const q = annuler();
        notifier('Annulé', q ? `Retour en arrière : ${q}` : 'Rien à annuler');
        return;
      }
      if (e.key === '/') { e.preventDefault(); setCherche(true); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < ONGLETS.length) aller(ONGLETS[i].id);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [annuler, notifier]);
  const veux = compteurs(ctx).veux;
  const actif = PARENT[ecran] ?? ecran;
  return (
    <MotionConfig reducedMotion={r.animations === 'non' ? 'always' : r.animations === 'oui' ? 'never' : 'user'}>
      <div className="fond-grille" aria-hidden />
      <div className="balayage" aria-hidden />
      <Toasts />
      <main className={`appli ${ecran === 'accueil' ? 'large-ecran' : ''}`}>
        {ecran === 'accueil' && <Accueil aller={aller} />}
        {ecran === 'swipe' && <Swipe />}
        {ecran === 'liste' && <MaListe />}
        {ecran === 'panier' && <Panier />}
        {ecran === 'profil' && <ProfilEcran />}
        {ecran === 'jouer' && <Jouer retour={() => aller('accueil')} />}
        {ecran === 'series' && <Series retour={() => aller('accueil')} />}
        {ecran === 'actus' && <Actus retour={() => aller('accueil')} />}
        {ecran === 'pote' && <Pote retour={() => aller('profil')} />}
        {ecran === 'labo' && <Labo retour={() => aller('profil')} />}
        {ecran === 'explorer' && <Explorer retour={() => aller('accueil')} />}
        {ecran === 'mur' && <Mur retour={() => aller('profil')} />}
      </main>
      {ecran !== 'swipe' && (
        <button className="fab" aria-label="Rechercher" title="Rechercher (touche /)" onClick={() => setCherche(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        </button>
      )}
      {cherche && <Recherche fermer={() => setCherche(false)} />}
      <nav className="onglets-bas" aria-label="Navigation principale">
        {ONGLETS.map((o) => (
          <button key={o.id} aria-current={actif === o.id ? 'page' : undefined} onClick={() => aller(o.id)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONES[o.id]}</svg>
            {o.label}
            {o.id === 'panier' && veux > 0 && <span className="badge" aria-label={`${veux} jeux`}>{veux}</span>}
          </button>
        ))}
      </nav>
    </MotionConfig>
  );
}

export function App() {
  return (
    <FournisseurReglages>
      <FournisseurEtat>
        <Coquille />
      </FournisseurEtat>
    </FournisseurReglages>
  );
}
