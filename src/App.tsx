import { useEffect, useMemo, useState } from 'react';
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
import { compteurs, gid, statutDe } from './logique';
import { derniereActivite } from './analyse';
import { Ico, type NomIcone } from './icones';
import { accentDeJaquette, accentDeTeinte } from './couleur';

export type Ecran = 'accueil' | 'swipe' | 'liste' | 'panier' | 'profil' | 'jouer' | 'series' | 'actus' | 'pote' | 'labo' | 'explorer' | 'mur';
const PARENT: Partial<Record<Ecran, Ecran>> = { jouer: 'accueil', series: 'liste', actus: 'accueil', pote: 'profil', labo: 'profil', explorer: 'accueil', mur: 'liste' };

const ONGLETS: { id: Ecran; label: string; icone: NomIcone }[] = [
  { id: 'accueil', label: 'Accueil', icone: 'accueil' },
  { id: 'swipe', label: 'Swipe', icone: 'swipe' },
  { id: 'liste', label: 'Collection', icone: 'collection' },
  { id: 'panier', label: 'Panier', icone: 'panier' },
  { id: 'profil', label: 'Moi', icone: 'profil' },
];
// Sous-onglets : tout ce qui touche ta collection, et tout ce qui te concerne, au même endroit
const SOUS: Partial<Record<Ecran, { id: Ecran; label: string; icone: NomIcone }[]>> = {
  liste: [{ id: 'liste', label: 'Liste', icone: 'liste' }, { id: 'mur', label: 'Mur', icone: 'musee' }, { id: 'series', label: 'Séries', icone: 'series' }],
  profil: [{ id: 'profil', label: 'Profil', icone: 'profil' }, { id: 'labo', label: 'Labo', icone: 'labo' }, { id: 'pote', label: 'Pote', icone: 'pote' }],
};
const TOUS: Ecran[] = ['accueil', 'swipe', 'liste', 'panier', 'profil', 'jouer', 'series', 'actus', 'pote', 'labo', 'explorer', 'mur'];

function lireHash(): Ecran {
  const h = location.hash.replace('#', '').split('?')[0] as Ecran;
  return TOUS.includes(h) ? h : 'accueil';
}

function Coquille() {
  const { ctx, annuler, notifier, infoRawg } = useEtat();
  const [cherche, setCherche] = useState(false);
  const { r, themeActif, setAccentJaquette } = useReglages();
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
  // Fond vitrine : la jaquette du jeu en cours le plus récent, sinon du premier jeu du panier
  const vitrine = useMemo(() => {
    const avecImage = ctx.donnees.jeux.filter((j) => infoRawg(j)?.image);
    const enCours = avecImage.filter((j) => statutDe(ctx, j) === 'encours');
    enCours.sort((x, y) => (derniereActivite(ctx.choix[gid(y.n)] ?? {}) ?? '').localeCompare(derniereActivite(ctx.choix[gid(x.n)] ?? {}) ?? ''));
    const j = enCours[0] ?? avecImage.find((x) => statutDe(ctx, x) === 'veux') ?? avecImage.find((x) => statutDe(ctx, x) === 'fini');
    return j ? { image: infoRawg(j)!.image!, teinte: infoRawg(j)?.teinte ?? null } : null;
  }, [ctx, infoRawg]);
  // Sur le Swipe, la couleur suit la carte affichée
  const [carte, setCarte] = useState<{ image: string | null; teinte: number | null } | null>(null);
  useEffect(() => {
    const f = (e: Event) => setCarte((e as CustomEvent).detail ?? null);
    window.addEventListener('jaquette-swipe', f);
    return () => window.removeEventListener('jaquette-swipe', f);
  }, []);
  const source = ecran === 'swipe' && carte ? carte : vitrine;
  const sous = SOUS[actif];
  // Couleur d'accent tirée de la jaquette du moment (réglage « Jaquette du moment »)
  useEffect(() => {
    if (r.accent !== 'auto' || !source) { setAccentJaquette(null); return; }
    const clair = themeActif === 'clair';
    // Couleur calculée à la publication si possible, sinon lue dans le navigateur
    if (source.teinte != null) { setAccentJaquette(accentDeTeinte(source.teinte, clair)); return; }
    if (!source.image) { setAccentJaquette(null); return; }
    let fini = false;
    accentDeJaquette(source.image, clair).then((a) => { if (!fini) setAccentJaquette(a); });
    return () => { fini = true; };
  }, [r.accent, source?.image, source?.teinte, themeActif, setAccentJaquette]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <MotionConfig reducedMotion={r.animations === 'non' ? 'always' : r.animations === 'oui' ? 'never' : 'user'}>
      {r.vitrine && vitrine && ecran !== 'swipe' && <div key={vitrine.image} className="fond-vitrine" aria-hidden style={{ backgroundImage: `url(${JSON.stringify(vitrine.image)})` }} />}
      <div className="fond-grille" aria-hidden />
      <div className="balayage" aria-hidden />
      <Toasts />
      <main className={`appli ${ecran === 'accueil' ? 'large-ecran' : ''}`}>
        {sous && (
          <nav className="sous-nav" aria-label="Sous-rubriques">
            {sous.map((o) => (
              <button key={o.id} aria-current={ecran === o.id ? 'page' : undefined} onClick={() => aller(o.id)}><Ico n={o.icone} taille={16} />{o.label}</button>
            ))}
          </nav>
        )}
        {ecran === 'accueil' && <Accueil aller={aller} />}
        {ecran === 'swipe' && <Swipe />}
        {ecran === 'liste' && <MaListe />}
        {ecran === 'panier' && <Panier />}
        {ecran === 'profil' && <ProfilEcran />}
        {ecran === 'jouer' && <Jouer retour={() => aller('accueil')} />}
        {ecran === 'series' && <Series retour={() => aller('liste')} />}
        {ecran === 'actus' && <Actus retour={() => aller('accueil')} />}
        {ecran === 'pote' && <Pote retour={() => aller('profil')} />}
        {ecran === 'labo' && <Labo retour={() => aller('profil')} />}
        {ecran === 'explorer' && <Explorer retour={() => aller('accueil')} />}
        {ecran === 'mur' && <Mur retour={() => aller('liste')} />}
      </main>
      {ecran !== 'swipe' && (
        <button className="fab" aria-label="Rechercher" title="Rechercher (touche /)" onClick={() => setCherche(true)}>
          <Ico n="chercher" taille={22} />
        </button>
      )}
      {cherche && <Recherche fermer={() => setCherche(false)} />}
      <nav className="onglets-bas" aria-label="Navigation principale">
        {ONGLETS.map((o) => (
          <button key={o.id} aria-current={actif === o.id ? 'page' : undefined} onClick={() => aller(o.id)}>
            <Ico n={o.icone} taille={22} />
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
